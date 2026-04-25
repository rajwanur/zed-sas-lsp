import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { findNodesByType, extractParamNames, findReferencedVars } from "../src/analysis/ast-helpers.js";
import { ScopeTracker } from "../src/analysis/scope-tracker.js";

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
