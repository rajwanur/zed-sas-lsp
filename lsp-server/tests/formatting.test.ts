import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  handleFormat,
  computeIndentEdits,
  computeAlignmentEdits,
  collectVerbatimRanges,
} from "../src/formatting.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Formatting (FMT-01)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  /**
   * Helper: parse code, compute formatting edits, apply them to get the result.
   */
  function formatCode(code: string, tabSize: number = 2): string {
    const tree = parser.parse(code);
    const indentEdits = computeIndentEdits(tree.rootNode, code, tabSize);
    const allEdits = computeAlignmentEdits(
      tree.rootNode,
      code,
      indentEdits,
      tabSize
    );
    return applyEdits(code, allEdits);
  }

  /**
   * Apply TextEdits in reverse order (last-to-first) to avoid position shifts.
   */
  function applyEdits(
    text: string,
    edits: Array<{ range: { start: { line: number; character: number }; end: { line: number; character: number } }; newText: string }>
  ): string {
    const lines = text.split("\n");
    // Sort edits in reverse order (last line/char first) to avoid offset shifts
    const sorted = [...edits].sort((a, b) => {
      if (a.range.start.line !== b.range.start.line) {
        return b.range.start.line - a.range.start.line;
      }
      return b.range.start.character - a.range.start.character;
    });
    for (const edit of sorted) {
      const sLine = edit.range.start.line;
      const sChar = edit.range.start.character;
      const eLine = edit.range.end.line;
      const eChar = edit.range.end.character;
      // Reconstruct text: before + newText + after
      const before = lines[sLine].substring(0, sChar);
      const after = lines[eLine].substring(eChar);
      // Replace the span with new text, joining lines if multi-line
      const replacementLines = edit.newText.split("\n");
      const newLines = [
        ...lines.slice(0, sLine),
        before + replacementLines[0],
        ...replacementLines.slice(1, -1),
        ...(replacementLines.length > 1
          ? [replacementLines[replacementLines.length - 1] + after]
          : [before + replacementLines[0] + after]),
      ];
      // Simpler approach: rebuild affected lines
      const result: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        if (i < sLine || i > eLine) {
          result.push(lines[i]);
        } else if (i === sLine && i === eLine) {
          result.push(lines[i].substring(0, sChar) + edit.newText + lines[i].substring(eChar));
        } else if (i === sLine) {
          result.push(lines[i].substring(0, sChar) + edit.newText.split("\n")[0]);
        } else if (i === eLine) {
          const nlParts = edit.newText.split("\n");
          result.push(nlParts[nlParts.length - 1] + lines[i].substring(eChar));
        }
      }
      // Replace lines array
      lines.length = 0;
      lines.push(...result);
    }
    return lines.join("\n");
  }

  // --- Indentation Tests ---

  it("formats DATA step with correct indentation", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n  x=1;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats nested DO block with cumulative indentation", () => {
    const input = "data a;\ndo i=1 to 5;\nx=i;\nend;\nrun;";
    const expected = "data a;\n  do i=1 to 5;\n    x=i;\n  end;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats PROC step body with correct indentation", () => {
    const input = "proc print;\nvar name age;\nrun;";
    const expected = "proc print;\n  var name age;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats macro definition body with correct indentation", () => {
    const input = "%macro foo(a);\nx=&a;\n%mend;";
    const expected = "%macro foo(a);\n  x=&a;\n%mend;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats deeply nested DATA + DO with cumulative indentation", () => {
    const input = "data a;\ndo i=1 to 5;\ndo j=1 to 3;\nz=i+j;\nend;\nend;\nrun;";
    const expected =
      "data a;\n  do i=1 to 5;\n    do j=1 to 3;\n      z=i+j;\n    end;\n  end;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  // --- tabSize Tests ---

  it("respects tabSize=4 for 4-space indentation per level", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n    x=1;\nrun;";
    expect(formatCode(input, 4)).toBe(expected);
  });

  it("respects tabSize=2 for 2-space indentation per level", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n  x=1;\nrun;";
    expect(formatCode(input, 2)).toBe(expected);
  });

  it("clamps tabSize=999999 to 8 (DoS mitigation T-06-01)", () => {
    const input = "data a;\nx=1;\nrun;";
    const result = formatCode(input, 999999);
    // The body of data step should be indented by 8 spaces
    const lines = result.split("\n");
    // Line 1 (x=1) should have exactly 8 leading spaces
    const leadingSpaces = lines[1].match(/^(\s*)/)?.[1].length ?? 0;
    expect(leadingSpaces).toBe(8);
  });

  it("falls back tabSize=0 to 2", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n  x=1;\nrun;";
    expect(formatCode(input, 0)).toBe(expected);
  });

  // --- CARDS/DATALINES Preservation ---

  it("preserves CARDS block content verbatim", () => {
    const input = "data a;\ninput x y;\ncards;\n1 2\n3 4\n;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Lines 3-4 ("1 2" and "3 4") must be unchanged
    expect(lines[3]).toBe("1 2");
    expect(lines[4]).toBe("3 4");
    // Opening and closing lines should still be formatted
    expect(lines[1]).toMatch(/^\s+input/); // indented
  });

  it("preserves DATALINES block content verbatim", () => {
    const input = "data a;\ninput x;\ndatalines;\nhello world\n;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Line 3 ("hello world") must be unchanged
    expect(lines[3]).toBe("hello world");
  });

  // --- Blank Line Preservation ---

  it("preserves blank lines between sections", () => {
    const input = "data a;\n\nx=1;\n\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Line 1 should still be blank
    expect(lines[1]).toBe("");
    // Line 3 should still be blank
    expect(lines[3]).toBe("");
    // Line 2 (x=1) should be indented
    expect(lines[2]).toBe("  x=1;");
  });

  // --- ERROR Node Resilience ---

  it("does not crash on ERROR nodes (missing semicolon)", () => {
    const input = "data a\nrun;";
    // Should not throw -- ERROR node should be handled gracefully
    expect(() => formatCode(input)).not.toThrow();
  });

  // --- Equals-Sign Alignment ---

  it("aligns equals signs in contiguous assignment_statement group", () => {
    const input = "data a;\nx=1;\nyyyy=2;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Both lines should have '=' at the same column
    const eqPos1 = lines[1].indexOf("=");
    const eqPos2 = lines[2].indexOf("=");
    expect(eqPos1).toBeGreaterThan(0);
    expect(eqPos1).toBe(eqPos2);
  });

  it("does NOT align equals signs inside macro_definition body", () => {
    const input = "%macro foo;\nx=1;\nyyyy=2;\n%mend;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Lines should just be indented, NOT aligned
    expect(lines[1]).toBe("  x=1;");
    expect(lines[2]).toBe("  yyyy=2;");
  });

  // --- Multi-Statement Line ---

  it("indents based on first statement when multiple statements on one line", () => {
    // SAS allows multiple statements on one line: x=1; y=2;
    const input = "data a;\nx=1; y=2;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // The line should be indented (at least the first statement)
    expect(lines[1]).toMatch(/^  /);
  });

  // --- Idempotent ---

  it("produces no edits for already-correctly-formatted code", () => {
    const input = "data a;\n  x=1;\nrun;";
    const tree = parser.parse(input);
    const edits = computeIndentEdits(tree.rootNode, input, 2);
    expect(edits).toHaveLength(0);
  });

  // --- Document Not Found ---

  it("handleFormat returns null when document not found", () => {
    const { TextDocuments } = require("vscode-languageserver/node.js");
    const { TextDocument } = require("vscode-languageserver-textdocument");
    const documents = new TextDocuments(TextDocument);
    // Mock connection using Proxy to handle any method call
    const mockConnection = new Proxy({} as any, {
      get: () => () => {},
    });
    documents.listen(mockConnection);
    const result = handleFormat(
      {
        textDocument: { uri: "file:///nonexistent.sas" },
        options: { tabSize: 2, insertSpaces: true },
      } as any,
      documents,
      parser
    );
    expect(result).toBeNull();
  });

  // --- collectVerbatimRanges ---

  it("collects CARDS block line ranges", () => {
    const input = "data a;\ninput x y;\ncards;\n1 2\n3 4\n;\nrun;";
    const tree = parser.parse(input);
    const ranges = collectVerbatimRanges(tree.rootNode);
    // Lines 2-5 should be in the verbatim range (cards_statement spans those)
    expect(ranges.size).toBeGreaterThan(0);
    // Data lines should be protected
    expect(ranges.has(3)).toBe(true); // "1 2"
    expect(ranges.has(4)).toBe(true); // "3 4"
  });
});
