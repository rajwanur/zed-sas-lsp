import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { getAncestorsAtPosition } from "../src/analysis/ast-helpers.js";
import { classifyZone, identifyCursorSymbol, type Zone } from "../src/analysis/cursor-symbol.js";
import { SymbolIndex } from "../src/symbol-index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("cursor-symbol helpers (Phase 2 Task 1)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  describe("getAncestorsAtPosition", () => {
    it("returns the ancestor chain ordered nearest-first, ending at root", () => {
      // Cursor inside a DATA step body, on the assignment target.
      // Line 1: "  x = 1;"  — 'x' is at character 2.
      const code = "data work.x;\n  x = 1;\nrun;\n";
      const tree = parser.parse(code)!;
      const chain = getAncestorsAtPosition(tree.rootNode, 1, 2);
      expect(chain.length).toBeGreaterThan(0);
      // First element is the deepest node; last is the root (source_file).
      expect(chain[0].type).toBeTruthy();
      expect(chain[chain.length - 1].type).toBe("source_file");
      // The chain must be parent-linked: each[i+1] structurally equals
      // chain[i].parent. (web-tree-sitter returns equivalent — not identical —
      // node objects from .parent, so compare by type + position, not identity.)
      for (let i = 0; i < chain.length - 1; i++) {
        const parent = chain[i].parent;
        expect(parent).not.toBeNull();
        expect(chain[i + 1].type).toBe(parent!.type);
        expect(chain[i + 1].startPosition).toEqual(parent!.startPosition);
        expect(chain[i + 1].endPosition).toEqual(parent!.endPosition);
      }
    });

    it("returns a chain that includes the containing data_step for a body node", () => {
      const code = "data a;\n  set b;\nrun;\n";
      const tree = parser.parse(code)!;
      // Line 1, character 2 → the 's' of 'set'
      const chain = getAncestorsAtPosition(tree.rootNode, 1, 2);
      const types = chain.map(n => n.type);
      expect(types).toContain("data_step");
    });

    it("returns [] for a position outside the parsed tree", () => {
      const code = "data a;\nrun;\n";
      const tree = parser.parse(code)!;
      // Position far beyond the document.
      const chain = getAncestorsAtPosition(tree.rootNode, 999, 999);
      expect(chain).toEqual([]);
    });
  });

  describe("classifyZone", () => {
    it("classifies a cursor inside a DATA step as 'data'", () => {
      const code = "data a;\n  x = 1;\nrun;\n";
      const tree = parser.parse(code)!;
      const chain = getAncestorsAtPosition(tree.rootNode, 1, 2);
      const zone: Zone = classifyZone(chain);
      expect(zone).toBe("data");
    });

    it("classifies a cursor inside a PROC step as 'proc'", () => {
      const code = "proc means data=sashelp.class;\n  var age;\nrun;\n";
      const tree = parser.parse(code)!;
      // Line 1, character 2 → inside the PROC body
      const chain = getAncestorsAtPosition(tree.rootNode, 1, 2);
      const zone = classifyZone(chain);
      expect(zone).toBe("proc");
    });

    it("classifies a cursor inside a macro definition as 'macro'", () => {
      const code = "%macro foo();\n  %let x = 1;\n%mend;\n";
      const tree = parser.parse(code)!;
      // Line 1, character 2 → inside the macro body
      const chain = getAncestorsAtPosition(tree.rootNode, 1, 2);
      const zone = classifyZone(chain);
      expect(zone).toBe("macro");
    });

    it("classifies a top-level cursor with no zone ancestor as 'global'", () => {
      const code = "libname work '/tmp';\n";
      const tree = parser.parse(code)!;
      // Line 0, character 0 → top-level
      const chain = getAncestorsAtPosition(tree.rootNode, 0, 0);
      const zone = classifyZone(chain);
      expect(zone).toBe("global");
    });

    it("returns 'global' for an empty ancestor chain", () => {
      expect(classifyZone([])).toBe("global");
    });
  });

  // Regression coverage for context-aware cursor-symbol classification. These
  // cases guard against the original text-only classifier that mis-reported:
  //  - `data=` inside a PROC as the DATA *procedure* (Issue 1)
  //  - `libname`/`set`/`length` statements as *functions* (Issue 2)
  //  - a genuine `length(x)` call as a statement
  describe("identifyCursorSymbol — context-aware classification", () => {
    function identify(code: string, line: number, character: number) {
      const tree = parser.parse(code)!;
      const doc = { getText: () => code, uri: "file:///t.sas", version: 1 } as any;
      return identifyCursorSymbol({ line, character }, doc, tree.rootNode, new SymbolIndex());
    }

    it("classifies `data=` inside a PROC as OPTION, not PROC", () => {
      // proc print data=sashelp.cars;  — 'data' keyword at line 0, char 11
      const sym = identify("proc print data=sashelp.cars;\nrun;\n", 0, 11);
      expect(sym?.kind).toBe("option");
    });

    it("classifies `keep=` inside a data_set_option as OPTION", () => {
      // data b; set a(keep=x y); run;  — 'keep' at line 1, char 9
      const sym = identify("data b;\n  set a(keep=x y);\nrun;\n", 1, 9);
      expect(sym?.kind).toBe("option");
    });

    it("classifies a leading `libname` statement keyword as STATEMENT, not FUNCTION", () => {
      const sym = identify('libname mylib "c:/x";\n', 0, 2);
      expect(sym?.kind).toBe("statement");
    });

    it("classifies a leading `set` statement keyword as STATEMENT, not FUNCTION", () => {
      const sym = identify("data b;\n  set a;\nrun;\n", 1, 2);
      expect(sym?.kind).toBe("statement");
    });

    it("classifies a leading `length` statement keyword as STATEMENT, not FUNCTION", () => {
      // length x 8;  — 'length' at line 0, char 0
      const sym = identify("data a;\n  length x 8;\nrun;\n", 1, 2);
      expect(sym?.kind).toBe("statement");
    });

    it("classifies a genuine `length(x)` function call as FUNCTION, not STATEMENT", () => {
      // data a; y = length(x); run;  — 'length' at line 1, char 7
      const sym = identify("data a;\n  y = length(x);\nrun;\n", 1, 7);
      expect(sym?.kind).toBe("function");
    });
  });
});
