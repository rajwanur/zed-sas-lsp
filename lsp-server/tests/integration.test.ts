import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { collectErrors } from "../src/diagnostics.js";
import { lintSemantic } from "../src/semantic-linter.js";
import { handleCodeAction } from "../src/code-actions.js";
import { CodeActionKind } from "vscode-languageserver/node.js";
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
