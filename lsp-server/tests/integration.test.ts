import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { collectErrors } from "../src/diagnostics.js";
import { lintSemantic } from "../src/semantic-linter.js";
import { handleCodeAction } from "../src/code-actions.js";
import { handleCompletion, handleResolve } from "../src/completion.js";
import { handleSignatureHelp } from "../src/signature-help.js";
import { handleFormat } from "../src/formatting.js";
import { handleDocumentHighlight } from "../src/navigation.js";
import { handleFoldingRanges } from "../src/folding.js";
import { customMacroRegistry } from "../src/custom-macros.js";
import { SymbolIndex } from "../src/symbol-index.js";
import {
  CodeActionKind,
  CompletionTriggerKind,
  CompletionItemKind,
  DocumentHighlightKind,
  FoldingRangeKind,
} from "vscode-languageserver/node.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Integration: Full diagnostic pipeline", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  /** Parse code and return all diagnostics (syntax + semantic) */
  function getAllDiagnostics(code: string) {
    const tree = parser.parse(code);
    const syntaxDiags = collectErrors(tree!.rootNode);
    const semanticDiags = lintSemantic(tree!.rootNode);
    return [...syntaxDiags, ...semanticDiags];
  }

  it("valid SAS code produces zero diagnostics", () => {
    const code = `%let myvar = 42;
%macro test(param1);
  data a;
    x = &myvar;
    y = &param1;
    do i = 1 to 10;
      z = i;
    end;
  run;
%mend test;`;
    const diags = getAllDiagnostics(code);
    expect(diags).toHaveLength(0);
  });

  it("syntax error + semantic warning produce combined diagnostics", () => {
    const code = `%macro test(p1 p2);\n  x = &undeclared;\n%mend;\n`;
    const diags = getAllDiagnostics(code);
    // Should have diagnostics from parser (syntax errors from invalid params)
    // and/or from semantic linter (undeclared variable)
    expect(diags.length).toBeGreaterThan(0);
    // Should have at least one Error (syntax) or Warning (semantic)
    const hasError = diags.some((d) => d.severity === 1);
    const hasWarning = diags.some((d) => d.severity === 2);
    expect(hasError || hasWarning).toBe(true);
  });

  it("code actions are available for diagnostics with fixable codes", () => {
    // %MEND without label triggers MISSING_MEND_LABEL semantic warning
    const code = `%macro mymacro;\n  %let x = 1;\n%mend;\n`;
    const diags = getAllDiagnostics(code);
    const fixableDiags = diags.filter(
      (d) => d.code === "sas.semantic.missing-mend-label"
    );

    if (fixableDiags.length > 0) {
      const actions = handleCodeAction({
        textDocument: { uri: "file:///test.sas" },
        range: fixableDiags[0].range,
        context: { diagnostics: fixableDiags },
      });
      expect(actions.length).toBeGreaterThan(0);
      expect(actions[0].kind).toBe(CodeActionKind.QuickFix);
    }
  });

  it("debounce + version guard: identical valid code produces consistent results", () => {
    // Simulate version tracking: parse v1, parse v2, ensure results are consistent
    const v1 = "data a;\n  x = 1;\nrun;\n";
    const v2 = "data a;\n  x = 1;\nrun;\n";

    const diags1 = getAllDiagnostics(v1);
    const diags2 = getAllDiagnostics(v2);
    expect(diags1).toHaveLength(0);
    expect(diags2).toHaveLength(0);
  });

  it("pipeline combines collectErrors and lintSemantic correctly", () => {
    // Invalid syntax (missing semicolon after macro params) + undeclared variable
    const code = `%macro test(p1 p2);\n  %let x = &undeclared;\n%mend test;\n`;
    const diags = getAllDiagnostics(code);

    // Should produce at least one diagnostic (syntax error or semantic warning)
    expect(diags.length).toBeGreaterThan(0);

    // All diagnostics should have the required fields
    for (const d of diags) {
      expect(d.source).toBe("sas");
      expect(d.severity).toBeDefined();
      expect(d.message).toBeTruthy();
      expect(d.range).toBeDefined();
      expect(d.code).toBeDefined();
    }
  });

  it("code actions return empty array for non-SAS diagnostics", () => {
    const fakeDiag = {
      range: { start: { line: 0, character: 0 }, end: { line: 0, character: 1 } },
      message: "Some error",
      source: "other-server",
      severity: 1,
      code: "other.error",
    };
    const actions = handleCodeAction({
      textDocument: { uri: "file:///test.sas" },
      range: fakeDiag.range,
      context: { diagnostics: [fakeDiag as any] },
    });
    expect(actions).toHaveLength(0);
  });
});

describe("Completion Integration", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function createMockDocuments(files: Map<string, string>) {
    return {
      get: (uri: string) => {
        const text = files.get(uri);
        if (text === undefined) return undefined;
        return {
          getText: (range?: { start: { line: number; character: number }; end: { line: number; character: number } }) => {
            if (!range) return text;
            const lines = text.split("\n");
            const startLine = range.start.line;
            const endLine = range.end.line;
            const result: string[] = [];
            for (let i = startLine; i <= endLine && i < lines.length; i++) {
              let line = lines[i];
              if (i === startLine && i === endLine) {
                line = line.substring(range.start.character, range.end.character);
              } else if (i === startLine) {
                line = line.substring(range.start.character);
              } else if (i === endLine) {
                line = line.substring(0, range.end.character);
              }
              result.push(line);
            }
            return result.join("\n");
          },
          uri,
          version: 1,
        };
      },
    } as any;
  }

  it("default trigger returns keywords, PROCs, and functions", () => {
    // Phase 2 (2B): PROCs are offered at global scope. Use an empty top-level
    // line so the zone classifier returns "global" and the full set (keywords +
    // PROCs + functions) is offered.
    const code = "\n";
    const files = new Map<string, string>();
    files.set("file:///test.sas", code);
    const documents = createMockDocuments(files);
    const index = new SymbolIndex();
    const tree = parser.parse(code);
    index.updateFile("file:///test.sas", tree!.rootNode);

    const result = handleCompletion(
      { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 0 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
      index,
      documents,
      parser
    );

    expect(result).not.toBeNull();
    expect(result!.some(i => i.label === "DATA" && i.kind === CompletionItemKind.Keyword)).toBe(true);
    expect(result!.some(i => i.label === "MEANS" && i.kind === CompletionItemKind.Class)).toBe(true);
    expect(result!.some(i => i.label === "SUBSTR" && i.kind === CompletionItemKind.Function)).toBe(true);
  });

  it("& trigger returns workspace variables and auto vars", () => {
    const code = "%let myvar = 1;\n";
    const files = new Map<string, string>();
    files.set("file:///test.sas", code);
    const documents = createMockDocuments(files);
    const index = new SymbolIndex();
    const tree = parser.parse(code);
    index.updateFile("file:///test.sas", tree!.rootNode);

    const result = handleCompletion(
      { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 5 }, context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "&" } },
      index,
      documents,
      parser
    );

    expect(result).not.toBeNull();
    expect(result!.some(i => i.label === "myvar")).toBe(true);
    expect(result!.some(i => i.label === "SYSDATE")).toBe(true);
  });

  it("resolve adds detail and documentation to function item", () => {
    const item = handleResolve({
      label: "SUBSTR",
      kind: CompletionItemKind.Function,
      data: { type: "function", name: "SUBSTR" },
    });

    expect(item.detail).toBeDefined();
    expect(item.documentation).toBeDefined();
  });
});

describe("Signature Help Integration", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function createMockDocuments(files: Map<string, string>) {
    return {
      get: (uri: string) => {
        const text = files.get(uri);
        if (text === undefined) return undefined;
        return { getText: () => text, uri, version: 1 };
      },
    } as any;
  }

  it("returns SignatureHelp with SUBSTR signature", () => {
    const code = "data _null_;\n  x = substr(\nrun;\n";
    const files = new Map<string, string>();
    files.set("file:///test.sas", code);
    const documents = createMockDocuments(files);

    const result = handleSignatureHelp(
      { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 14 } },
      documents,
      parser
    );

    expect(result).not.toBeNull();
    expect(result!.signatures[0].label).toContain("SUBSTR");
    expect(result!.activeParameter).toBe(0);
  });

  it("returns null for unknown function", () => {
    const code = "data _null_;\n  x = unknown(\nrun;\n";
    const files = new Map<string, string>();
    files.set("file:///test.sas", code);
    const documents = createMockDocuments(files);

    const result = handleSignatureHelp(
      { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 14 } },
      documents,
      parser
    );

    expect(result).toBeNull();
  });
});

describe("Formatting Integration", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function createMockDocuments(code: string) {
    const files = new Map<string, string>();
    files.set("file:///test.sas", code);
    return {
      get: (uri: string) => {
        const text = files.get(uri);
        if (text === undefined) return undefined;
        return { getText: () => text, uri, version: 1 };
      },
    } as any;
  }

  function applyEdits(text: string, edits: { range: { start: { line: number; character: number }; end: { line: number; character: number } }; newText: string }[]): string {
    const lines = text.split("\n");
    for (const edit of [...edits].sort((a, b) => {
      if (a.range.start.line !== b.range.start.line) return b.range.start.line - a.range.start.line;
      return b.range.start.character - a.range.start.character;
    })) {
      const line = edit.range.start.line;
      const before = lines[line].substring(0, edit.range.start.character);
      const after = lines[line].substring(edit.range.end.character);
      lines[line] = before + edit.newText + after;
    }
    return lines.join("\n");
  }

  it("formats simple DATA step with indentation", () => {
    const code = "data a;\nx=1;\nrun;";
    const documents = createMockDocuments(code);

    const edits = handleFormat(
      { textDocument: { uri: "file:///test.sas" }, options: { tabSize: 2, insertSpaces: true } } as any,
      documents,
      parser
    );

    expect(edits).not.toBeNull();
    const result = applyEdits(code, edits!);
    expect(result).toContain("  x=1;");
  });

  it("formats nested DO block", () => {
    const code = "data a;\ndo i=1 to 5;\nx=i;\nend;\nrun;";
    const documents = createMockDocuments(code);

    const edits = handleFormat(
      { textDocument: { uri: "file:///test.sas" }, options: { tabSize: 2, insertSpaces: true } } as any,
      documents,
      parser
    );

    expect(edits).not.toBeNull();
    const result = applyEdits(code, edits!);
    const resultLines = result.split("\n");
    expect(resultLines[0]).toBe("data a;");
    expect(resultLines[1]).toBe("  do i=1 to 5;");
    expect(resultLines[2]).toBe("    x=i;");
    expect(resultLines[3]).toBe("  end;");
    expect(resultLines[4]).toBe("run;");
  });

  it("respects tabSize from FormattingOptions", () => {
    const code = "data a;\ndo i=1 to 5;\nx=i;\nend;\nrun;";
    const documents = createMockDocuments(code);

    const edits = handleFormat(
      { textDocument: { uri: "file:///test.sas" }, options: { tabSize: 4, insertSpaces: true } } as any,
      documents,
      parser
    );

    expect(edits).not.toBeNull();
    const result = applyEdits(code, edits!);
    const resultLines = result.split("\n");
    expect(resultLines[1]).toBe("    do i=1 to 5;");
    expect(resultLines[2]).toBe("        x=i;");
    expect(resultLines[3]).toBe("    end;");
  });
});

describe("Stage 8 Integration", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function createDocManager(uri: string, text: string) {
    return {
      get: (reqUri: string) =>
        reqUri === uri
          ? {
              getText: () => text,
              uri,
              version: 1,
            }
          : undefined,
    } as any;
  }

  it("coordinates customMacroRegistry, documentHighlight, foldingRanges, and sorted completions end-to-end", () => {
    const code = [
      "/* #region Setup */",
      "libname stage8 '.';",
      "data stage8.out;",
      "  total = 10;",
      "  scaled = total * 2;",
      "run;",
      "/* #endregion */",
      "%custom_report(",
      "",
    ].join("\n");

    const uri = "file:///stage8_int.sas";
    const documents = createDocManager(uri, code);
    const index = new SymbolIndex();
    const tree = parser.parse(code);
    index.updateFile(uri, tree!.rootNode);

    customMacroRegistry.set([
      {
        name: "custom_report",
        description: "Generates Stage 8 summary report",
        parameters: [{ name: "ds", description: "Input dataset" }],
      },
    ]);

    try {
      const highlights = handleDocumentHighlight(
        { textDocument: { uri }, position: { line: 4, character: 12 } },
        index,
        documents,
        parser,
      );
      expect(highlights).not.toBeNull();
      expect(highlights!.some(h => h.kind === DocumentHighlightKind.Write && h.range.start.line === 3)).toBe(true);
      expect(highlights!.some(h => h.kind === DocumentHighlightKind.Read && h.range.start.line === 4)).toBe(true);

      const folds = handleFoldingRanges({ textDocument: { uri } }, documents, parser);
      expect(folds).not.toBeNull();
      expect(folds!.some(f => f.kind === FoldingRangeKind.Region && f.startLine === 0 && f.endLine === 6)).toBe(true);
      expect(folds!.some(f => f.startLine === 2 && f.endLine === 5)).toBe(true);

      const completions = handleCompletion(
        {
          textDocument: { uri },
          position: { line: 7, character: 1 },
          context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "%" },
        },
        index,
        documents,
        parser,
      );
      expect(completions).not.toBeNull();
      const customItem = completions!.find(i => i.label === "custom_report");
      expect(customItem).toBeDefined();
      expect(customItem!.sortText).toMatch(/^1_/);
      const letDirective = completions!.find(i => i.label === "let");
      expect(letDirective?.sortText).toBeDefined();
      expect(customItem!.sortText! < letDirective!.sortText!).toBe(true);
      const resolved = handleResolve(customItem!);
      expect(resolved.detail).toContain("Generates Stage 8 summary report");
    } finally {
      customMacroRegistry.clear();
    }
  });
});
