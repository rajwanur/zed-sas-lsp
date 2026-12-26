import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { URI } from "vscode-uri";

import { SymbolIndex } from "../src/symbol-index.js";
import {
  handleDefinition,
  handleReferences,
  handleRename,
  handlePrepareRename,
  handleDocumentSymbols,
  handleWorkspaceSymbols,
  handleDocumentHighlight,
} from "../src/navigation.js";
import { DocumentHighlightKind } from "vscode-languageserver/node.js";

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

      // Position on numeric literal "1", not a navigable symbol
      const result = handleDefinition(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 6 } },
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

      // Position on numeric literal "2", not a symbol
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

      // Position on numeric literal "2", not a symbol
      const result = handleRename(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 2, character: 6 },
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

      // Position on numeric literal "1", not a symbol
      const result = handlePrepareRename(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 6 } },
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

  describe("Phase 3 navigation, symbols & sigil-safe rename", () => {
    function applyLineEdits(text: string, edits: Array<{ range: { start: { line: number; character: number }; end: { line: number; character: number } }; newText: string }>) {
      const lines = text.split("\n");
      const sorted = [...edits].sort((a, b) =>
        b.range.start.line !== a.range.start.line
          ? b.range.start.line - a.range.start.line
          : b.range.start.character - a.range.start.character
      );
      for (const e of sorted) {
        const line = lines[e.range.start.line];
        lines[e.range.start.line] = line.slice(0, e.range.start.character) + e.newText + line.slice(e.range.end.character);
      }
      return lines.join("\n");
    }

    it("preserves % and & sigils and trailing dot during handleRename", () => {
      const code = `%macro oldmac(x);\n  %let v = &x.;\n%mend oldmac;\n%oldmac(1);\n`;
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const macEdit = handleRename(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 7 }, newName: "newmac" },
        index,
        documents,
        parser
      );
      expect(macEdit).not.toBeNull();
      const renamedMac = applyLineEdits(code, macEdit!.changes!["file:///test.sas"]);
      expect(renamedMac).toContain("%macro newmac(x);");
      expect(renamedMac).toContain("%mend newmac;");
      expect(renamedMac).toContain("%newmac(1);");

      const varCode = `%let oldv = 1;\ndata a;\n  y = &oldv.;\nrun;\n`;
      const varFiles = new Map<string, string>([["file:///v.sas", varCode]]);
      const varDocs = createMockDocuments(varFiles);
      const varIdx = buildIndex(varFiles);
      const varEdit = handleRename(
        { textDocument: { uri: "file:///v.sas" }, position: { line: 2, character: 7 }, newName: "newv" },
        varIdx,
        varDocs,
        parser
      );
      const renamedVar = applyLineEdits(varCode, varEdit!.changes!["file:///v.sas"]);
      expect(renamedVar).toContain("%let newv = 1;");
      expect(renamedVar).toContain("y = &newv.;");
    });

    it("resolves cross-file references and rename on unopened workspace files on disk", () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sas-lsp-nav-"));
      try {
        const diskPath = path.join(tmpDir, "unopened.sas");
        const diskUri = URI.file(diskPath).toString();
        const diskCode = `%let g_var = 10;\n%macro helper_disk;\n  %put &g_var;\n%mend helper_disk;\n`;
        fs.writeFileSync(diskPath, diskCode, "utf8");

        const openUri = URI.file(path.join(tmpDir, "open.sas")).toString();
        const openCode = `data a;\n  x = &g_var;\nrun;\n%helper_disk;\n`;

        const index = new SymbolIndex();
        index.updateFile(diskUri, parser.parse(diskCode)!.rootNode, diskCode);
        index.updateFile(openUri, parser.parse(openCode)!.rootNode, openCode);

        // Notice mock documents ONLY contains the open file, NOT diskUri!
        const documents = createMockDocuments(new Map([[openUri, openCode]]));

        const refs = handleReferences(
          { textDocument: { uri: openUri }, position: { line: 1, character: 7 }, context: { includeDeclaration: true } },
          index,
          documents,
          parser
        );
        expect(refs).not.toBeNull();
        expect(refs!.some(r => r.uri === diskUri && r.range.start.line === 0)).toBe(true);
        expect(refs!.some(r => r.uri === diskUri && r.range.start.line === 2)).toBe(true);
        expect(refs!.some(r => r.uri === openUri && r.range.start.line === 1)).toBe(true);

        const rename = handleRename(
          { textDocument: { uri: openUri }, position: { line: 3, character: 2 }, newName: "helper_v2" },
          index,
          documents,
          parser
        );
        expect(rename?.changes?.[diskUri]?.length).toBeGreaterThanOrEqual(2);
        expect(rename?.changes?.[openUri]?.length).toBeGreaterThanOrEqual(1);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it("returns hierarchical document symbols and workspace symbols", () => {
      const code = `
libname adam "/tmp";
%let cutoff = 2024;
%macro build(indata=adam.adsl);
  data work.out;
    set &indata;
  run;
  proc sql;
    select count(*) from work.out;
  quit;
%mend build;
proc fcmp outlib=work.f.p;
  function bmi(w, h);
    return(w / h**2);
  endsub;
run;
`;
      const files = new Map<string, string>([["file:///doc.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const docSymbols = handleDocumentSymbols(
        { textDocument: { uri: "file:///doc.sas" } },
        documents,
        parser
      );
      expect(docSymbols).not.toBeNull();
      const macroSym = docSymbols!.find(s => s.name === "%macro build");
      expect(macroSym).toBeDefined();
      expect(macroSym!.children?.some(c => c.name.includes("DATA"))).toBe(true);
      expect(macroSym!.children?.some(c => c.name === "PROC SQL")).toBe(true);

      const fcmpSym = docSymbols!.find(s => s.name === "PROC FCMP");
      expect(fcmpSym?.children?.some(c => c.name === "bmi")).toBe(true);

      const wsSymbols = handleWorkspaceSymbols({ query: "cut" }, index);
      expect(wsSymbols.some(s => s.name === "cutoff")).toBe(true);
    });
  });

  describe("Stage 8 expanded navigation (DATASET, LIBRARY, FCMP, DATA_VARIABLE, documentHighlight, outlines)", () => {
    it("supports definition, references, rename, and documentHighlight for DATASET and LIBRARY (protecting WORK/SASHELP)", () => {
      const code = [
        'libname mylib "/tmp";',
        "data mylib.sales;",
        "  x = 1;",
        "run;",
        "proc print data=mylib.sales;",
        "run;",
        "proc sql;",
        "  select * from mylib.sales;",
        "quit;",
      ].join("\n");
      const files = new Map<string, string>([["file:///ds.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Definition from PROC PRINT `sales` -> DATA mylib.sales (line 1)
      const dsDef = handleDefinition(
        { textDocument: { uri: "file:///ds.sas" }, position: { line: 4, character: 23 } },
        index,
        documents,
        parser,
      );
      expect(dsDef).not.toBeNull();
      expect(dsDef![0].range.start.line).toBe(1);

      // References for `sales` across DATA step, PROC PRINT, and PROC SQL
      const dsRefs = handleReferences(
        { textDocument: { uri: "file:///ds.sas" }, position: { line: 4, character: 23 }, context: { includeDeclaration: true } },
        index,
        documents,
        parser,
      );
      expect(dsRefs).not.toBeNull();
      expect(dsRefs!.length).toBeGreaterThanOrEqual(3);

      // Rename `mylib` library across LIBNAME, DATA, PROC PRINT, and PROC SQL
      const libRename = handleRename(
        { textDocument: { uri: "file:///ds.sas" }, position: { line: 0, character: 9 }, newName: "prodlib" },
        index,
        documents,
        parser,
      );
      expect(libRename?.changes?.["file:///ds.sas"]?.length).toBeGreaterThanOrEqual(4);

      // Built-in WORK library is protected from rename
      const workCode = "data work.tmp; x=1; run;\n";
      const workFiles = new Map<string, string>([["file:///w.sas", workCode]]);
      expect(
        handlePrepareRename(
          { textDocument: { uri: "file:///w.sas" }, position: { line: 0, character: 6 } },
          buildIndex(workFiles),
          createMockDocuments(workFiles),
          parser,
        ),
      ).toBeNull();

      // DocumentHighlight marks declaration as Write and usages as Read
      const hl = handleDocumentHighlight(
        { textDocument: { uri: "file:///ds.sas" }, position: { line: 4, character: 23 } },
        index,
        documents,
        parser,
      );
      expect(hl).not.toBeNull();
      expect(hl!.some(h => h.kind === DocumentHighlightKind.Write && h.range.start.line === 1)).toBe(true);
      expect(hl!.some(h => h.kind === DocumentHighlightKind.Read && h.range.start.line === 4)).toBe(true);
    });

    it("supports step-scoped DATA_VARIABLE definition, references, rename, and highlight without cross-step leakage", () => {
      const code = [
        "data step1;",
        "  length amt 8;",
        "  amt = 10;",
        "  total = amt * 2;",
        "run;",
        "data step2;",
        "  amt = 99;",
        "run;",
      ].join("\n");
      const files = new Map<string, string>([["file:///dv.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Definition from `amt * 2` on line 3 -> `length amt 8;` on line 1
      const def = handleDefinition(
        { textDocument: { uri: "file:///dv.sas" }, position: { line: 3, character: 11 } },
        index,
        documents,
        parser,
      );
      expect(def).not.toBeNull();
      expect(def![0].range.start.line).toBe(1);

      // Rename `amt` in step1 must NOT touch line 6 in step2
      const ren = handleRename(
        { textDocument: { uri: "file:///dv.sas" }, position: { line: 3, character: 11 }, newName: "amount" },
        index,
        documents,
        parser,
      );
      const edits = ren?.changes?.["file:///dv.sas"] ?? [];
      expect(edits.length).toBe(3);
      expect(edits.some(e => e.range.start.line === 6)).toBe(false);

      // DocumentHighlight marks writes vs reads within step1
      const hl = handleDocumentHighlight(
        { textDocument: { uri: "file:///dv.sas" }, position: { line: 3, character: 11 } },
        index,
        documents,
        parser,
      );
      expect(hl?.length).toBe(3);
      expect(hl!.some(h => h.kind === DocumentHighlightKind.Write && h.range.start.line === 1)).toBe(true);
      expect(hl!.some(h => h.kind === DocumentHighlightKind.Read && h.range.start.line === 3)).toBe(true);
    });

    it("supports FCMP function navigation and template/DS2/RSUBMIT document symbols", () => {
      const code = [
        "proc fcmp outlib=work.f.p;",
        "  function dbl(v);",
        "    return(v * 2);",
        "  endsub;",
        "run;",
        "data a;",
        "  y = dbl(5);",
        "run;",
        "proc template;",
        "  define style styles.my;",
        "  end;",
        "run;",
        "proc ds2;",
        "  data work.d;",
        "    method run();",
        "    end;",
        "  enddata;",
        "run;",
        "quit;",
        "rsubmit;",
        "  data r; x=1; run;",
        "endrsubmit;",
      ].join("\n");
      const files = new Map<string, string>([["file:///f.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const fcmpDef = handleDefinition(
        { textDocument: { uri: "file:///f.sas" }, position: { line: 6, character: 7 } },
        index,
        documents,
        parser,
      );
      expect(fcmpDef).not.toBeNull();
      expect(fcmpDef![0].range.start.line).toBe(1);

      const syms = handleDocumentSymbols({ textDocument: { uri: "file:///f.sas" } }, documents, parser) ?? [];
      const tmpl = syms.find(s => s.name === "PROC TEMPLATE");
      expect(tmpl?.children?.some(c => c.name.includes("DEFINE STYLE"))).toBe(true);
      const ds2 = syms.find(s => s.name === "PROC DS2");
      expect(ds2?.children?.some(c => c.name.startsWith("DATA"))).toBe(true);
      expect(syms.some(s => s.name === "RSUBMIT")).toBe(true);
    });
  });
});
