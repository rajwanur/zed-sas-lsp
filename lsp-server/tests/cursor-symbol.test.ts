import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { getAncestorsAtPosition } from "../src/analysis/ast-helpers.js";
import { classifyZone, type Zone } from "../src/analysis/cursor-symbol.js";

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
});
