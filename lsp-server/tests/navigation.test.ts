import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { SymbolIndex } from "../src/symbol-index.js";
import { handleDefinition, handleReferences, handleRename, handlePrepareRename } from "../src/navigation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Navigation Handlers", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  // Helper: create a mock documents provider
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

  // Helper: build index from multiple files
  function buildIndex(files: Map<string, string>): SymbolIndex {
    const index = new SymbolIndex();
    for (const [uri, code] of files) {
      const tree = parser.parse(code);
      index.updateFile(uri, tree!.rootNode);
    }
    return index;
  }

  describe("Go-to-Definition (NAV-01)", () => {
    it("resolves &varname to %LET declaration location", () => {
      const code = "%let myvar = 42;\ndata a;\n  x = &myvar;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at "myvar" inside &myvar on line 2 (character 6 is the 'm' of &myvar)
      const result = handleDefinition(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 6 } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.length).toBeGreaterThan(0);
      // Should point to the %LET declaration (line 0)
      expect(result![0].uri).toBe("file:///test.sas");
      expect(result![0].range.start.line).toBe(0);
    });

    it("resolves %macroname to %MACRO definition location", () => {
      const code = "%macro mymacro;\n  x = 1;\n%mend mymacro;\n%mymacro;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at the %mymacro call on line 3 (character 1 is the 'm' of mymacro after %)
      const result = handleDefinition(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 3, character: 1 } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.length).toBeGreaterThan(0);
      // Should point to the %MACRO definition (line 0)
      expect(result![0].uri).toBe("file:///test.sas");
      expect(result![0].range.start.line).toBe(0);
    });

    it("resolves &param to parameter declaration", () => {
      const code = "%macro mymacro(paramA);\n  x = &paramA;\n%mend mymacro;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at &paramA on line 1
      const result = handleDefinition(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 6 } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.length).toBeGreaterThan(0);
      // Should point to the parameter definition (line 0)
      expect(result![0].range.start.line).toBe(0);
    });

    it("returns multiple definitions for duplicate macro names across files", () => {
      const code1 = "%macro dupmacro;\n  x = 1;\n%mend dupmacro;\n";
      const code2 = "%macro dupmacro;\n  y = 2;\n%mend dupmacro;\n";
      const files = new Map<string, string>();
      files.set("file:///a.sas", code1);
      files.set("file:///b.sas", code2);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Lookup from file a.sas
      const result = handleDefinition(
        { textDocument: { uri: "file:///a.sas" }, position: { line: 0, character: 7 } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.length).toBe(2);
      const uris = result!.map(r => r.uri).sort();
      expect(uris).toContain("file:///a.sas");
      expect(uris).toContain("file:///b.sas");
    });

    it("returns null when cursor is not on a navigable symbol", () => {
      const code = "%let myvar = 42;\ndata a;\n  x = 1;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position on "x" in assignment, not a symbol
      const result = handleDefinition(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 2 } },
        index,
        documents,
        parser
      );

      expect(result).toBeNull();
    });
  });

  describe("Find All References (NAV-02)", () => {
    it("finds all &varname locations across workspace", () => {
      const code1 = "%let sharedVar = 1;\n";
      const code2 = "data a;\n  x = &sharedVar;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///a.sas", code1);
      files.set("file:///b.sas", code2);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at &sharedVar in file b.sas
      const result = handleReferences(
        {
          textDocument: { uri: "file:///b.sas" },
          position: { line: 1, character: 6 },
          context: { includeDeclaration: true },
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      // Should include definition site (a.sas line 0) + reference site (b.sas line 1)
      expect(result!.length).toBeGreaterThanOrEqual(2);
    });

    it("finds macro call sites via text scanning", () => {
      const code = "%macro mymacro;\n  x = 1;\n%mend mymacro;\n%mymacro;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at the %mymacro call on line 3
      const result = handleReferences(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 3, character: 1 },
          context: { includeDeclaration: true },
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      // Should include definition + call site
      expect(result!.length).toBeGreaterThanOrEqual(2);
      // Call site should be on line 3
      const callSite = result!.find(l => l.range.start.line === 3);
      expect(callSite).toBeDefined();
    });

    it("includes definition site (D-13)", () => {
      const code = "%let defvar = 10;\ndata a;\n  y = &defvar;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at &defvar reference
      const result = handleReferences(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 2, character: 6 },
          context: { includeDeclaration: true },
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      // Definition site should be on line 0
      const defSite = result!.find(l => l.range.start.line === 0);
      expect(defSite).toBeDefined();
    });

    it("returns null when cursor is not on a symbol", () => {
      const code = "%let myvar = 1;\ndata a;\n  x = 2;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleReferences(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 2, character: 2 },
          context: { includeDeclaration: true },
        },
        index,
        documents,
        parser
      );

      expect(result).toBeNull();
    });
  });

  describe("Rename (NAV-03)", () => {
    it("renames macro: changes %MACRO name, %MEND label, and call sites", () => {
      const code = "%macro oldname;\n  x = 1;\n%mend oldname;\n%oldname;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at the macro name in %MACRO definition
      const result = handleRename(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 0, character: 7 },
          newName: "newname",
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.changes).toBeDefined();
      const changes = result!.changes!["file:///test.sas"];
      expect(changes).toBeDefined();
      expect(changes.length).toBeGreaterThanOrEqual(3);
      // All edits should use "newname"
      expect(changes.every(c => c.newText === "newname")).toBe(true);
    });

    it("renames variable: changes %LET name and all &varname references", () => {
      const code = "%let oldvar = 1;\ndata a;\n  x = &oldvar;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at &oldvar reference on line 2
      const result = handleRename(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 2, character: 6 },
          newName: "newvar",
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.changes).toBeDefined();
      const changes = result!.changes!["file:///test.sas"];
      expect(changes).toBeDefined();
      expect(changes.length).toBeGreaterThanOrEqual(2);
    });

    it("returns WorkspaceEdit with changes grouped by URI", () => {
      const codeA = "%macro sharedmacro;\n%mend sharedmacro;\n";
      const codeB = "%sharedmacro;\n";
      const files = new Map<string, string>();
      files.set("file:///a.sas", codeA);
      files.set("file:///b.sas", codeB);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleRename(
        {
          textDocument: { uri: "file:///a.sas" },
          position: { line: 0, character: 7 },
          newName: "renamed",
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.changes).toBeDefined();
      // Changes should be keyed by URI
      const uris = Object.keys(result!.changes!);
      expect(uris.length).toBeGreaterThanOrEqual(1);
    });

    it("returns null when cursor is not on a symbol", () => {
      const code = "%let myvar = 1;\ndata a;\n  x = 2;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleRename(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 2, character: 2 },
          newName: "newname",
        },
        index,
        documents,
        parser
      );

      expect(result).toBeNull();
    });
  });

  describe("Prepare Rename (NAV-03)", () => {
    it("returns range and placeholder for valid user-defined symbol", () => {
      const code = "%let myvar = 42;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at "myvar" in %let statement
      const result = handlePrepareRename(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 5 } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.range).toBeDefined();
      expect(result!.placeholder).toBe("myvar");
    });

    it("returns null when cursor not on a symbol", () => {
      const code = "%let myvar = 42;\ndata a;\n  x = 1;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handlePrepareRename(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 2 } },
        index,
        documents,
        parser
      );

      expect(result).toBeNull();
    });

    it("rejects &SYS* automatic variables", () => {
      // &SYSFUNC is a built-in automatic variable -- not in the symbol index
      const code = "data a;\n  x = &SYSFUNC;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at &SYSFUNC
      const result = handlePrepareRename(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 7 } },
        index,
        documents,
        parser
      );

      expect(result).toBeNull();
    });

    it("allows renaming user-defined variable that starts with 'sys' when in index", () => {
      const code = "%let sysdate_custom = 42;\ndata a;\n  x = &sysdate_custom;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Position at &sysdate_custom reference
      const result = handlePrepareRename(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 6 } },
        index,
        documents,
        parser
      );

      // Should allow rename since it's a user-defined variable that happens to start with 'sys'
      expect(result).not.toBeNull();
      expect(result!.placeholder).toBe("sysdate_custom");
    });
  });
});
