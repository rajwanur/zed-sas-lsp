import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import type { TextEdit } from "vscode-languageserver/node.js";

import { handleOnTypeFormat } from "../src/formatting-ontype.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("On-type formatting (Phase 2 — 2C)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  /**
   * Mock documents that return the stored text. Mirrors the scaffolding used
   * by navigation/completion/hover tests.
   */
  function mockDocuments(text: string) {
    return {
      get: (_uri: string) => ({
        getText: () => text,
        uri: "file:///t.sas",
        version: 1,
      }),
    } as any;
  }

  /** Apply a set of TextEdits to a string and return the result. */
  function applyEdits(text: string, edits: TextEdit[]): string {
    const lines = text.split("\n");
    // Sort edits by line descending so earlier offsets aren't invalidated.
    const sorted = [...edits].sort((a, b) =>
      b.range.start.line - a.range.start.line ||
      b.range.start.character - a.range.start.character,
    );
    for (const e of sorted) {
      const line = lines[e.range.start.line];
      if (line === undefined) continue;
      lines[e.range.start.line] =
        line.slice(0, e.range.start.character) +
        e.newText +
        line.slice(e.range.end.character);
    }
    return lines.join("\n");
  }

  function formatOnType(
    text: string,
    line: number,
    ch: string,
    tabSize = 2,
  ): TextEdit[] | null {
    const documents = mockDocuments(text);
    return handleOnTypeFormat(
      {
        textDocument: { uri: "file:///t.sas" },
        position: { line, character: 0 },
        ch,
        options: { tabSize, insertSpaces: true },
      },
      documents,
      parser,
    );
  }

  describe("newline trigger corrects mis-indented content on the cursor's line", () => {
    it("indents body content that is under-indented (0 -> 2 spaces)", () => {
      // Body line at 0 indent; cursor on line 1 after a newline. The full
      // formatter would fix this to 2 spaces; on-type narrows to line 1.
      const code = "data x;\ny = 1;\nrun;\n";
      const edits = formatOnType(code, 1, "\n");
      expect(edits).not.toBeNull();
      expect(edits!.length).toBeGreaterThan(0);
      const result = applyEdits(code, edits!);
      expect(result.split("\n")[1]).toBe("  y = 1;");
    });

    it("dedents over-indented body content (4 -> 2 spaces)", () => {
      const code = "data x;\n    y = 1;\nrun;\n";
      const edits = formatOnType(code, 1, "\n");
      expect(edits).not.toBeNull();
      const result = applyEdits(code, edits!);
      expect(result.split("\n")[1]).toBe("  y = 1;");
    });

    it("dedents a closing 'run;' back to depth 0 when over-indented", () => {
      // 'run;' on line 2 mistakenly indented to depth 1; on-type at line 2.
      const code = "data x;\n  y = 1;\n  run;\n";
      const edits = formatOnType(code, 2, "\n");
      expect(edits).not.toBeNull();
      const result = applyEdits(code, edits!);
      expect(result.split("\n")[2]).toBe("run;");
    });

    it("only touches the cursor's line (not the whole document)", () => {
      // Line 0 mis-indented; on-type at line 1 must NOT fix line 0.
      const code = "    data x;\ny = 1;\nrun;\n";
      const edits = formatOnType(code, 1, "\n");
      expect(edits).not.toBeNull();
      for (const e of edits!) {
        expect(e.range.start.line).toBe(1); // only line 1
      }
    });

    it("returns no edit when content is already correctly indented", () => {
      const code = "data x;\n  y = 1;\nrun;\n";
      const edits = formatOnType(code, 1, "\n");
      // The formatter emits edits only where indentation differs from target.
      // Line 1 is already at 2 spaces, so no edit for that line.
      const line1Edits = (edits ?? []).filter(e => e.range.start.line === 1);
      expect(line1Edits.length).toBe(0);
    });
  });

  describe("non-newline triggers are no-ops (first pass)", () => {
    it("returns [] for the ';' trigger (avoids mid-statement churn)", () => {
      const code = "data x;\n  y = 1;\nrun;\n";
      const edits = formatOnType(code, 1, ";");
      expect(edits).toEqual([]);
    });
  });

  describe("respects tabSize", () => {
    it("honors tabSize=4 for the body indent", () => {
      // Body content under-indented; on-type should bring it to 4 spaces.
      const code = "data x;\ny = 1;\nrun;\n";
      const edits = formatOnType(code, 1, "\n", 4);
      expect(edits).not.toBeNull();
      const result = applyEdits(code, edits!);
      expect(result.split("\n")[1]).toBe("    y = 1;"); // 4 spaces
    });

    it("indents mis-indented else and next-line if/then body on newline", () => {
      const code = [
        "data a;",
        "  if x = 1 then y = 1;",
        "else y = 2;",
        "  if x = 2 then",
        "z = 3;",
        "run;",
      ].join("\n");

      const elseEdits = formatOnType(code, 2, "\n");
      expect(elseEdits).not.toBeNull();
      expect(applyEdits(code, elseEdits!).split("\n")[2]).toBe("  else y = 2;");

      const bodyEdits = formatOnType(code, 4, "\n");
      expect(bodyEdits).not.toBeNull();
      expect(applyEdits(code, bodyEdits!).split("\n")[4]).toBe("    z = 3;");
    });
  });
});
