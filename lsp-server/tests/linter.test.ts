import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { findNodesByType, extractParamNames, findReferencedVars } from "../src/analysis/ast-helpers.js";
import { ScopeTracker } from "../src/analysis/scope-tracker.js";
import { lintSemantic } from "../src/semantic-linter.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("AST Helpers and Scope Tracker", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  describe("AST Helpers", () => {
    it("findNodesByType finds all macro_definition nodes", () => {
      const code = `%macro foo(param1);\n  x = &param1;\n%mend foo;\n%macro bar;\n  y = 1;\n%mend;`;
      const tree = parser.parse(code);
      const nodes = findNodesByType(tree!.rootNode, "macro_definition");
      expect(nodes.length).toBe(2);
    });

    it("extractParamNames extracts parameter names from macro_parameters", () => {
      const code = `%macro test(a, b, c=default);\n%mend test;`;
      const tree = parser.parse(code);
      const macros = findNodesByType(tree!.rootNode, "macro_definition");
      expect(macros.length).toBe(1);
      const paramsNode = macros[0].childForFieldName("params");
      const paramNames = extractParamNames(paramsNode);
      expect(paramNames).toEqual(["a", "b", "c"]);
    });

    it("findReferencedVars finds all &var references in a subtree", () => {
      const code = `%macro test(a);\n  x = &a;\n  y = &b;\n%mend test;`;
      const tree = parser.parse(code);
      const macros = findNodesByType(tree!.rootNode, "macro_definition");
      expect(macros.length).toBe(1);
      const bodyNodes = macros[0].children;
      const vars = findReferencedVars(bodyNodes);
      expect(vars.has("a")).toBe(true);
      expect(vars.has("b")).toBe(true);
    });
  });

  describe("ScopeTracker", () => {
    it("tracks %LET declarations", () => {
      const tracker = new ScopeTracker();
      tracker.declareVar("MYVAR", "global");
      expect(tracker.isDeclared("myvar")).toBe(true); // case-insensitive
      expect(tracker.isDeclared("MYVAR")).toBe(true);
      expect(tracker.isDeclared("other")).toBe(false);
    });

    it("tracks macro parameters", () => {
      const tracker = new ScopeTracker();
      tracker.declareParam("param1");
      tracker.declareParam("param2");
      expect(tracker.isDeclared("param1")).toBe(true);
      expect(tracker.isDeclared("PARAM1")).toBe(true); // case-insensitive
    });

    it("handles %GLOBAL declarations", () => {
      const tracker = new ScopeTracker();
      tracker.declareGlobal("gvar1", "gvar2");
      expect(tracker.isDeclared("gvar1")).toBe(true);
      expect(tracker.isDeclared("GVAR2")).toBe(true);
    });

    it("handles %LOCAL declarations", () => {
      const tracker = new ScopeTracker();
      tracker.declareLocal("lvar1");
      expect(tracker.isDeclared("lvar1")).toBe(true);
    });
  });
});

describe("Semantic Linter Rules (DIAG-02)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function getLinterDiagnostics(code: string) {
    const tree = parser.parse(code);
    return lintSemantic(tree!.rootNode);
  }

  describe("Undeclared variable detection", () => {
    it("flags undeclared &var reference as Warning", () => {
      const diags = getLinterDiagnostics("data a;\n  x = &undeclared_var;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.undeclared-variable")).toBe(true);
      expect(diags.every(d => d.severity === 2)).toBe(true); // Warning
    });

    it("does NOT flag %LET-declared variable", () => {
      const diags = getLinterDiagnostics("%let myvar = 42;\ndata a;\n  x = &myvar;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.undeclared-variable")).toBe(false);
    });

    it("does NOT flag macro parameter", () => {
      const diags = getLinterDiagnostics("%macro test(p1);\n  x = &p1;\n%mend test;\n");
      expect(diags.some(d => d.code === "sas.semantic.undeclared-variable")).toBe(false);
    });
  });

  describe("Missing %MEND label (D-10)", () => {
    it("flags %MEND without name when %MACRO has a name", () => {
      const diags = getLinterDiagnostics("%macro mymacro;\n  x = 1;\n%mend;\n");
      expect(diags.some(d => d.code === "sas.semantic.missing-mend-label")).toBe(true);
      expect(diags.every(d => d.severity === 2)).toBe(true);
    });

    it("flags %MEND with wrong name", () => {
      const diags = getLinterDiagnostics("%macro mymacro;\n  x = 1;\n%mend wrongname;\n");
      expect(diags.some(d => d.code === "sas.semantic.missing-mend-label")).toBe(true);
    });

    it("does NOT flag %MEND with correct name", () => {
      const diags = getLinterDiagnostics("%macro mymacro;\n  x = 1;\n%mend mymacro;\n");
      expect(diags.some(d => d.code === "sas.semantic.missing-mend-label")).toBe(false);
    });
  });

  describe("Unused macro parameters (D-10)", () => {
    it("flags unused macro parameter", () => {
      const diags = getLinterDiagnostics("%macro test(unused_param);\n  x = 1;\n%mend test;\n");
      expect(diags.some(d => d.code === "sas.semantic.unused-param")).toBe(true);
      expect(diags.every(d => d.severity === 2)).toBe(true);
    });

    it("does NOT flag used macro parameter", () => {
      const diags = getLinterDiagnostics("%macro test(used_param);\n  x = &used_param;\n%mend test;\n");
      expect(diags.some(d => d.code === "sas.semantic.unused-param")).toBe(false);
    });
  });

  describe("Unmatched DO/END (D-10)", () => {
    it("flags unmatched END (no DO)", () => {
      const diags = getLinterDiagnostics("data a;\n  end;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unmatched-end")).toBe(true);
    });

    it("does NOT flag matched DO/END", () => {
      const diags = getLinterDiagnostics("data a;\n  do i = 1 to 10;\n    x = i;\n  end;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unmatched-do" || d.code === "sas.semantic.unmatched-end")).toBe(false);
    });

    it("handles nested DO/END correctly", () => {
      const diags = getLinterDiagnostics("data a;\n  do i = 1 to 10;\n    do j = 1 to 5;\n      x = i * j;\n    end;\n  end;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unmatched-do" || d.code === "sas.semantic.unmatched-end")).toBe(false);
    });
  });

  describe("Severity enforcement (D-12)", () => {
    it("all linter diagnostics use Warning severity", () => {
      const code = "%let x = 1;\ndata a;\n  y = &undeclared;\nrun;\n%macro m(p);\n%mend m;\n";
      const diags = getLinterDiagnostics(code);
      expect(diags.length).toBeGreaterThan(0);
      expect(diags.every(d => d.severity === 2)).toBe(true);
    });
  });

  it("produces zero diagnostics for valid SAS code", () => {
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
    const diags = getLinterDiagnostics(code);
    expect(diags).toHaveLength(0);
  });
});
