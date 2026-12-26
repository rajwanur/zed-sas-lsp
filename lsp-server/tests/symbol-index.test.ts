import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { SymbolIndex } from "../src/symbol-index.js";
import { findNodeAtPosition } from "../src/analysis/ast-helpers.js";
import { SYMBOL_KINDS } from "../src/analysis/node-types.js";
import { reindexOrRemoveClosedFile, setParser } from "../src/documents.js";
import { URI } from "vscode-uri";
import fs from "node:fs";
import os from "node:os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("findNodeAtPosition", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  it("returns the deepest node containing (row, column)", () => {
    const code = `%macro foo;\n  x = 1;\n%mend foo;\n`;
    const tree = parser.parse(code);
    // Position at "foo" in %macro foo (line 0, around column 7)
    const node = findNodeAtPosition(tree!.rootNode, 0, 7);
    expect(node).not.toBeNull();
    expect(node!.text).toBe("foo");
  });

  it("returns null when no node contains the position", () => {
    const code = `%macro foo;\n%mend foo;\n`;
    const tree = parser.parse(code);
    // Row beyond file content
    const node = findNodeAtPosition(tree!.rootNode, 99, 0);
    expect(node).toBeNull();
  });

  it("returns the leaf node when nested (identifier inside macro_definition)", () => {
    const code = `%macro mymacro(param1);\n  %let x = 1;\n%mend mymacro;\n`;
    const tree = parser.parse(code);
    // Position at "param1" inside macro_parameters (line 0, around column 18)
    const node = findNodeAtPosition(tree!.rootNode, 0, 18);
    expect(node).not.toBeNull();
    // Should be the deepest node, not the macro_definition wrapper
    expect(node!.type).not.toBe("macro_definition");
    expect(node!.text).toContain("param1");
  });
});

describe("SYMBOL_KINDS", () => {
  it("defines MACRO, VARIABLE, PARAMETER kinds", () => {
    expect(SYMBOL_KINDS.MACRO).toBe("macro");
    expect(SYMBOL_KINDS.VARIABLE).toBe("variable");
    expect(SYMBOL_KINDS.PARAMETER).toBe("parameter");
  });
});

describe("SymbolIndex", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function parseAndIndex(code: string, uri: string = "file:///test.sas") {
    const tree = parser.parse(code);
    const index = new SymbolIndex();
    index.updateFile(uri, tree!.rootNode);
    return { tree: tree!, index };
  }

  describe("Symbol Extraction", () => {
    it("extracts %MACRO definitions with name, kind, URI, range, scope", () => {
      const { index } = parseAndIndex("%macro mymacro;\n  x = 1;\n%mend mymacro;\n");
      const results = index.lookup("mymacro");
      expect(results.length).toBeGreaterThan(0);
      const macro = results.find(e => e.kind === SYMBOL_KINDS.MACRO);
      expect(macro).toBeDefined();
      expect(macro!.name).toBe("mymacro");
      expect(macro!.kind).toBe("macro");
      expect(macro!.uri).toBe("file:///test.sas");
      expect(macro!.scope).toBe("global");
      expect(macro!.range).toBeDefined();
      expect(macro!.range.start.line).toBe(0);
    });

    it("extracts top-level %LET declarations (kind=variable, scope=global)", () => {
      const { index } = parseAndIndex("%let myvar = 42;\n");
      const results = index.lookup("myvar");
      expect(results.length).toBeGreaterThan(0);
      const variable = results.find(e => e.kind === SYMBOL_KINDS.VARIABLE);
      expect(variable).toBeDefined();
      expect(variable!.name).toBe("myvar");
      expect(variable!.kind).toBe("variable");
      expect(variable!.scope).toBe("global");
    });

    it("skips %LET inside macro bodies", () => {
      const code = "%macro foo;\n  %let innerVar = 1;\n%mend foo;\n";
      const { index } = parseAndIndex(code);
      const results = index.lookup("innerVar");
      // No variable entry -- only macro entry for "foo"
      const variable = results.find(e => e.kind === SYMBOL_KINDS.VARIABLE);
      expect(variable).toBeUndefined();
    });

    it("extracts macro parameters with parent macro scope", () => {
      const code = "%macro mymacro(paramA, paramB);\n  x = 1;\n%mend mymacro;\n";
      const { index } = parseAndIndex(code);
      const paramA = index.lookup("paramA");
      const param = paramA.find(e => e.kind === SYMBOL_KINDS.PARAMETER);
      expect(param).toBeDefined();
      expect(param!.name).toBe("paramA");
      expect(param!.kind).toBe("parameter");
      expect(param!.scope).toBe("mymacro");
    });

    it("extracts multiple macros in same file", () => {
      const code = "%macro alpha;\n%mend alpha;\n%macro beta;\n%mend beta;\n";
      const { index } = parseAndIndex(code);
      expect(index.lookup("alpha").length).toBeGreaterThan(0);
      expect(index.lookup("beta").length).toBeGreaterThan(0);
    });
  });

  describe("Case-Insensitive Lookup", () => {
    it("lookup('MYVAR') finds symbol defined as %LET myvar", () => {
      const { index } = parseAndIndex("%let myvar = 42;\n");
      const results = index.lookup("MYVAR");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toBe("myvar");
    });

    it("lookup('mymacro') finds %MACRO MyMacro", () => {
      const { index } = parseAndIndex("%macro MyMacro;\n%mend MyMacro;\n");
      const results = index.lookup("mymacro");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toBe("MyMacro");
    });

    it("lookup('nonexistent') returns empty array", () => {
      const { index } = parseAndIndex("%let x = 1;\n");
      expect(index.lookup("nonexistent")).toEqual([]);
    });
  });

  describe("Incremental Updates", () => {
    it("updateFile replaces all symbols for a URI", () => {
      const tree1 = parser.parse("%let oldVar = 1;\n");
      const tree2 = parser.parse("%let newVar = 2;\n");
      const index = new SymbolIndex();
      index.updateFile("file:///test.sas", tree1!.rootNode);
      expect(index.lookup("oldVar").length).toBeGreaterThan(0);
      index.updateFile("file:///test.sas", tree2!.rootNode);
      expect(index.lookup("oldVar")).toEqual([]);
      expect(index.lookup("newVar").length).toBeGreaterThan(0);
    });

    it("removeFile clears all symbols for a URI", () => {
      const tree = parser.parse("%let removeMe = 1;\n%macro remMacro;\n%mend remMacro;\n");
      const index = new SymbolIndex();
      index.updateFile("file:///test.sas", tree!.rootNode);
      expect(index.lookup("removeMe").length).toBeGreaterThan(0);
      expect(index.lookup("remMacro").length).toBeGreaterThan(0);
      index.removeFile("file:///test.sas");
      expect(index.lookup("removeMe")).toEqual([]);
      expect(index.lookup("remMacro")).toEqual([]);
    });

    it("updating one file does not affect another file's symbols", () => {
      const treeA = parser.parse("%let varA = 1;\n");
      const treeB = parser.parse("%let varB = 2;\n");
      const index = new SymbolIndex();
      index.updateFile("file:///a.sas", treeA!.rootNode);
      index.updateFile("file:///b.sas", treeB!.rootNode);
      // Update file A with different content
      const treeA2 = parser.parse("%macro newMacro;\n%mend newMacro;\n");
      index.updateFile("file:///a.sas", treeA2!.rootNode);
      // File B's symbols should be untouched
      expect(index.lookup("varB").length).toBeGreaterThan(0);
    });
  });

  describe("findReferences", () => {
    it("finds macro_variable_reference locations for a variable", () => {
      const code = "%let myvar = 1;\ndata a;\n  x = &myvar;\nrun;\n";
      const { tree, index } = parseAndIndex(code);
      const textMap = new Map<string, string>();
      textMap.set("file:///test.sas", code);

      const locations = index.findReferences(
        "myvar",
        SYMBOL_KINDS.VARIABLE,
        (uri) => textMap.get(uri),
        (text) => { const t = parser.parse(text); return t ? t.rootNode : null; }
      );
      // Should include definition site + reference site
      const defSite = locations.find(l => l.uri === "file:///test.sas" && l.range.start.line === 0);
      expect(defSite).toBeDefined();
      // Should also include the &myvar reference
      const refSite = locations.find(l => l.uri === "file:///test.sas" && l.range.start.line === 2);
      expect(refSite).toBeDefined();
    });

    it("finds macro call sites via text scanning", () => {
      const code = "%macro mymacro;\n  x = 1;\n%mend mymacro;\n%mymacro;\n";
      const { index } = parseAndIndex(code);
      const textMap = new Map<string, string>();
      textMap.set("file:///test.sas", code);

      const locations = index.findReferences(
        "mymacro",
        SYMBOL_KINDS.MACRO,
        (uri) => textMap.get(uri),
        (text) => { const t = parser.parse(text); return t ? t.rootNode : null; }
      );
      // Should include definition + call site
      expect(locations.length).toBeGreaterThanOrEqual(2);
      // Call site should be on line 3
      const callSite = locations.find(l => l.range.start.line === 3);
      expect(callSite).toBeDefined();
    });

    it("includes the definition site in results", () => {
      const code = "%let defvar = 10;\n";
      const { index } = parseAndIndex(code);
      const textMap = new Map<string, string>();
      textMap.set("file:///test.sas", code);

      const locations = index.findReferences(
        "defvar",
        SYMBOL_KINDS.VARIABLE,
        (uri) => textMap.get(uri),
        (text) => { const t = parser.parse(text); return t ? t.rootNode : null; }
      );
      // Definition site should always be included
      expect(locations.length).toBeGreaterThanOrEqual(1);
      expect(locations[0].uri).toBe("file:///test.sas");
    });

    it("excludes built-in keyword matches", () => {
      const code = "%macro let;\n  x = 1;\n%mend let;\n";
      const { index } = parseAndIndex(code);
      const textMap = new Map<string, string>();
      textMap.set("file:///test.sas", code);

      const locations = index.findReferences(
        "let",
        SYMBOL_KINDS.MACRO,
        (uri) => textMap.get(uri),
        (text) => { const t = parser.parse(text); return t ? t.rootNode : null; }
      );
      // Should NOT include %let text matches since "let" is a built-in keyword
      // Only the definition site should appear
      const nonDefLocations = locations.filter(
        l => !(l.range.start.line === 0 && l.range.start.character < 15)
      );
      expect(nonDefLocations.length).toBe(0);
    });

    it("extracts dataset entry from DATA step with simple name", () => {
      const { index } = parseAndIndex("data mydata; x=1; run;\n");
      const results = index.lookup("mydata");
      const dataset = results.find(e => e.kind === SYMBOL_KINDS.DATASET);
      expect(dataset).toBeDefined();
      expect(dataset!.name).toBe("mydata");
      expect(dataset!.kind).toBe("dataset");
      expect(dataset!.scope).toBe("work");
    });

    it("extracts library entry from LIBNAME statement", () => {
      const { index } = parseAndIndex("libname mylib '/path';\n");
      const results = index.lookup("mylib");
      const library = results.find(e => e.kind === SYMBOL_KINDS.LIBRARY);
      expect(library).toBeDefined();
      expect(library!.name).toBe("mylib");
      expect(library!.kind).toBe("library");
      expect(library!.scope).toBe("global");
    });

    it("extracts dataset with library scope from qualified data name", () => {
      const { index } = parseAndIndex("data mylib.customers; x=1; run;\n");
      const results = index.lookup("customers");
      const dataset = results.find(e => e.kind === SYMBOL_KINDS.DATASET);
      expect(dataset).toBeDefined();
      expect(dataset!.name).toBe("customers");
      expect(dataset!.kind).toBe("dataset");
      expect(dataset!.scope).toBe("mylib");
    });

    it("skips _NULL_ data step entries", () => {
      const { index } = parseAndIndex("data _NULL_; x=1; run;\n");
      const nullResults = index.lookup("_null_");
      const dataset = nullResults.find(e => e.kind === SYMBOL_KINDS.DATASET);
      expect(dataset).toBeUndefined();
    });

    it("only extracts DATA step names, not SET targets", () => {
      const { index } = parseAndIndex("data work.results; set mylib.customers; run;\n");
      // Should have "results" dataset with scope "work"
      const results = index.lookup("results");
      const dataset = results.find(e => e.kind === SYMBOL_KINDS.DATASET);
      expect(dataset).toBeDefined();
      expect(dataset!.name).toBe("results");
      expect(dataset!.scope).toBe("work");
      // Should NOT have "customers" as a dataset (it's a SET target, not a DATA step name)
      const custResults = index.lookup("customers");
      const custDataset = custResults.find(e => e.kind === SYMBOL_KINDS.DATASET);
      expect(custDataset).toBeUndefined();
    });

    it("existing macro/variable extraction still works after dataset/library additions", () => {
      const code = "%macro mymacro;\n  x = 1;\n%mend mymacro;\n%let myvar = 42;\ndata mydata; x=1; run;\nlibname mylib '/path';\n";
      const { index } = parseAndIndex(code);
      // Macro still works
      const macro = index.lookup("mymacro").find(e => e.kind === SYMBOL_KINDS.MACRO);
      expect(macro).toBeDefined();
      expect(macro!.name).toBe("mymacro");
      // Variable still works
      const variable = index.lookup("myvar").find(e => e.kind === SYMBOL_KINDS.VARIABLE);
      expect(variable).toBeDefined();
      expect(variable!.name).toBe("myvar");
      // New dataset works
      const dataset = index.lookup("mydata").find(e => e.kind === SYMBOL_KINDS.DATASET);
      expect(dataset).toBeDefined();
      // New library works
      const library = index.lookup("mylib").find(e => e.kind === SYMBOL_KINDS.LIBRARY);
      expect(library).toBeDefined();
    });

    it("multi-file workspace: symbols from different URIs coexist", () => {
      const codeA = "%macro fileAMacro;\n%mend fileAMacro;\n";
      const codeB = "%let fileBVar = 1;\n";
      const index = new SymbolIndex();
      const treeA = parser.parse(codeA);
      const treeB = parser.parse(codeB);
      index.updateFile("file:///a.sas", treeA!.rootNode);
      index.updateFile("file:///b.sas", treeB!.rootNode);
      expect(index.lookup("fileAMacro").length).toBeGreaterThan(0);
      expect(index.lookup("fileBVar").length).toBeGreaterThan(0);
      // Each has correct URI
      expect(index.lookup("fileAMacro")[0].uri).toBe("file:///a.sas");
      expect(index.lookup("fileBVar")[0].uri).toBe("file:///b.sas");
    });

    it("preserves workspace symbols from disk when an existing file closes in the editor", () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sas-close-test-"));
      const filePath = path.join(tmpDir, "macros.sas");
      const diskCode = "%macro disk_macro;\n%mend disk_macro;\n";
      fs.writeFileSync(filePath, diskCode, "utf8");
      const uri = URI.file(filePath).toString();

      try {
        const index = new SymbolIndex();
        setParser(parser);

        const tree = parser.parse(diskCode)!;
        index.updateFile(uri, tree.rootNode, diskCode);
        expect(index.lookup("disk_macro").length).toBe(1);

        // Closing while file still exists on disk re-indexes instead of deleting.
        reindexOrRemoveClosedFile(uri, index);
        expect(index.lookup("disk_macro").length).toBe(1);

        // Deleting the file then closing removes it from the index.
        fs.unlinkSync(filePath);
        reindexOrRemoveClosedFile(uri, index);
        expect(index.lookup("disk_macro").length).toBe(0);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });
});
