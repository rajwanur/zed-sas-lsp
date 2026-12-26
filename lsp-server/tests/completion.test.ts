import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { SymbolIndex } from "../src/symbol-index.js";
import { handleCompletion, handleResolve } from "../src/completion.js";
import { customMacroRegistry } from "../src/custom-macros.js";
import { handleHover } from "../src/hover.js";
import { handleSignatureHelp } from "../src/signature-help.js";
import { SAS_KEYWORDS, PROC_CATALOG, FUNCTION_CATALOG, AUTO_MACRO_VARS } from "../src/catalogs.js";
import { CompletionItemKind, CompletionTriggerKind } from "vscode-languageserver/node.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Completion Handler", () => {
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

  function buildIndex(files: Map<string, string>): SymbolIndex {
    const index = new SymbolIndex();
    for (const [uri, code] of files) {
      const tree = parser.parse(code);
      index.updateFile(uri, tree!.rootNode);
    }
    return index;
  }

  describe("Default trigger (COMP-01): keywords, PROCs, functions", () => {
    it("returns keyword items with CompletionItemKind.Keyword", () => {
      const files = new Map<string, string>();
      files.set("file:///test.sas", "data mydata; x = 1; run;\n");
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 1 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      const keywords = result!.filter(i => i.kind === CompletionItemKind.Keyword);
      expect(keywords.length).toBeGreaterThan(0);
      expect(keywords.some(k => k.label === "DATA")).toBe(true);
    });

    it("returns PROC items with CompletionItemKind.Class", () => {
      const files = new Map<string, string>();
      // Phase 2 (2B): PROCs are offered at global scope. Position the cursor on
      // an empty top-level line (no enclosing DATA/PROC/macro) so the zone
      // classifier returns "global" and PROCs are included.
      files.set("file:///test.sas", "\n");
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 0 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      const procs = result!.filter(i => i.kind === CompletionItemKind.Class);
      expect(procs.length).toBeGreaterThan(0);
      expect(procs.some(p => p.label === "MEANS")).toBe(true);
    });

    it("returns function items with CompletionItemKind.Function", () => {
      const files = new Map<string, string>();
      files.set("file:///test.sas", "data mydata; x = 1; run;\n");
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 1 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      const funcs = result!.filter(i => i.kind === CompletionItemKind.Function);
      expect(funcs.length).toBeGreaterThan(0);
      expect(funcs.some(f => f.label === "SUBSTR")).toBe(true);
    });
  });

  describe("Zone-based completion (Phase 2 — 2B)", () => {
    it("inside a DATA step: omits PROCs but offers DATA-step statements", () => {
      // Cursor on line 1 (inside the DATA step body).
      const code = "data a;\n  set b;\nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);
      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 2 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index, documents, parser,
      );
      expect(result).not.toBeNull();
      const procs = result!.filter(i => i.kind === CompletionItemKind.Class);
      // No PROCs inside a DATA step.
      expect(procs.length).toBe(0);
      // DATA-step statements (SET/MERGE/...) from the adopted JSON appear.
      const stmtItems = result!.filter(i => (i.data as any)?.type === "statement");
      expect(stmtItems.length).toBeGreaterThan(0);
    });

    it("inside PROC SQL: offers SQL keywords as statements", () => {
      const code = "proc sql;\n  select * from x;\nquit;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);
      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 2 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index, documents, parser,
      );
      expect(result).not.toBeNull();
      const stmtItems = result!.filter(i => (i.data as any)?.type === "statement");
      expect(stmtItems.length).toBeGreaterThan(0);
    });

    it("inside %macro: offers macro statements + macro functions", () => {
      const code = "%macro foo();\n  %let x = 1;\n%mend;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);
      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 2 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index, documents, parser,
      );
      expect(result).not.toBeNull();
      const stmtItems = result!.filter(i => (i.data as any)?.type === "statement");
      // Macro statements + macro functions both contribute.
      expect(stmtItems.length).toBeGreaterThan(0);
      // PROCs are offered inside macros (macros often wrap PROCs).
      const procs = result!.filter(i => i.kind === CompletionItemKind.Class);
      expect(procs.length).toBeGreaterThan(0);
    });

    it("global scope offers the full set (keywords + PROCs + functions)", () => {
      const files = new Map<string, string>([["file:///test.sas", "\n"]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);
      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 0 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index, documents, parser,
      );
      expect(result).not.toBeNull();
      expect(result!.some(i => i.kind === CompletionItemKind.Keyword)).toBe(true);
      expect(result!.some(i => i.kind === CompletionItemKind.Class)).toBe(true);
      expect(result!.some(i => i.kind === CompletionItemKind.Function)).toBe(true);
    });
  });

  describe("& trigger (COMP-02): macro variables", () => {
    it("returns workspace %LET variables from SymbolIndex", () => {
      const code = "%let myvar = 1;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 5 }, context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "&" } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      const vars = result!.filter(i => i.label === "myvar");
      expect(vars.length).toBe(1);
      expect(vars[0].kind).toBe(CompletionItemKind.Variable);
    });

    it("returns AUTO_MACRO_VARS entries", () => {
      const files = new Map<string, string>();
      files.set("file:///test.sas", "data a; run;\n");
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 1 }, context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "&" } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.some(i => i.label === "SYSDATE")).toBe(true);
      expect(result!.some(i => i.detail === "(automatic)")).toBe(true);
    });

    it("macro variable items show name without &, kind=Variable, detail shows location or (automatic)", () => {
      const code = "%let myvar = 1;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 5 }, context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "&" } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      const myvar = result!.find(i => i.label === "myvar");
      expect(myvar).toBeDefined();
      expect(myvar!.label).not.toContain("&");
      expect(myvar!.kind).toBe(CompletionItemKind.Variable);
      expect(myvar!.detail).toContain("test.sas");
    });
  });

  describe("( trigger: returns null", () => {
    it("returns null for ( trigger character", () => {
      const files = new Map<string, string>();
      files.set("file:///test.sas", "data a; run;\n");
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 5 }, context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "(" } },
        index,
        documents,
        parser
      );

      expect(result).toBeNull();
    });
  });

  describe(". trigger (COMP-04): dataset completions", () => {
    it("returns datasets scoped to library when library ref matches", () => {
      const code = "libname mylib '/path';\ndata mylib.customers; x=1; run;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Simulate typing "mylib." at end of line
      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 17 }, context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "." } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.some(i => i.label === "customers")).toBe(true);
    });

    it("returns all workspace datasets as fallback for unknown library", () => {
      const code = "libname mylib '/path';\ndata mylib.customers; x=1; run;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      // Simulate typing "unknown." at a position where no library match exists
      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 8 }, context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "." } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      // Should fall back to all datasets
      expect(result!.some(i => i.label === "customers")).toBe(true);
    });
  });

  describe("Completion item data field (round-trip)", () => {
    it("each completion item has data field with type and name", () => {
      const files = new Map<string, string>();
      files.set("file:///test.sas", "data a; run;\n");
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 1 }, context: { triggerKind: CompletionTriggerKind.Invoked } },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      for (const item of result!) {
        expect(item.data).toBeDefined();
        expect((item.data as any).type).toBeDefined();
        expect((item.data as any).name).toBeDefined();
      }
    });
  });

  describe("handleResolve", () => {
    it("resolves function item: adds detail and documentation", () => {
      const item = handleResolve({
        label: "SUBSTR",
        kind: CompletionItemKind.Function,
        data: { type: "function", name: "SUBSTR" },
      });

      expect(item.detail).toBeDefined();
      expect(item.documentation).toBeDefined();
      expect(item.detail).toContain("substring");
    });

    it("resolves proc item: adds detail", () => {
      const item = handleResolve({
        label: "MEANS",
        kind: CompletionItemKind.Class,
        data: { type: "proc", name: "MEANS" },
      });

      expect(item.detail).toBeDefined();
      expect(item.detail).toContain("descriptive statistics");
    });

    it("falls back to label-based lookup when data is missing", () => {
      const item = handleResolve({
        label: "SUBSTR",
        kind: CompletionItemKind.Function,
      });

      expect(item.detail).toBeDefined();
      expect(item.documentation).toBeDefined();
    });
  });

  describe("Phase 3 completions (% trigger & PROC-specific)", () => {
    it("% trigger returns user macros, directives, and macro functions", () => {
      const code = "%macro my_helper(x, y=1);\n%mend my_helper;\n%\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 2, character: 1 },
          context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "%" },
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.some(i => i.label === "my_helper" && i.kind === CompletionItemKind.Function)).toBe(true);
      expect(result!.some(i => i.label === "let" && i.kind === CompletionItemKind.Keyword)).toBe(true);
      expect(result!.some(i => i.label.toLowerCase() === "sysfunc" && i.kind === CompletionItemKind.Function)).toBe(true);
      for (const item of result!) {
        expect((item.data as any)?.type).toBeDefined();
        expect((item.data as any)?.name).toBeDefined();
      }
    });

    it("inside PROC MEANS offers PROC-specific statements and options", () => {
      const code = "proc means data=sashelp.class;\n  var age;\nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 2 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        index,
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.some(i => i.label.toUpperCase() === "CLASS" && i.kind === CompletionItemKind.Keyword)).toBe(true);
      expect(result!.some(i => i.kind === CompletionItemKind.Property)).toBe(true);
    });

    it("inside PROC FREQ TABLES / offers statement-level options and resolves option docs", () => {
      const code = "proc freq data=sashelp.class;\n  tables sex / ;\nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 15 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        index,
        documents,
        parser,
      );

      expect(result).not.toBeNull();
      const chisq = result!.find(i => i.label.toUpperCase().replace(/=$/, "") === "CHISQ");
      expect(chisq).toBeDefined();
      expect(chisq!.kind).toBe(CompletionItemKind.Property);
      const resolved = handleResolve(chisq!);
      expect(resolved.detail).toBeTruthy();
    });

    it("inside OPTIONS statement offers global statement options", () => {
      const code = "options mprint ;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const documents = createMockDocuments(files);
      const index = buildIndex(files);

      const result = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 0, character: 15 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        index,
        documents,
        parser,
      );

      expect(result).not.toBeNull();
      expect(result!.some(i => i.label.toUpperCase().replace(/=$/, "") === "OBS" && i.kind === CompletionItemKind.Property)).toBe(true);
    });
  });

  describe("Stage 2 completions (CALL routines, Hash methods, DS2, %MACRO /, Formats)", () => {
    it("offers CALL routines after CALL keyword and resolves docs", () => {
      const code = "data _null_;\n  call \nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const result = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 7 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(result).not.toBeNull();
      const sortn = result!.find(i => i.label === "SORTN");
      expect(sortn).toBeDefined();
      expect(handleResolve(sortn!).detail).toBeTruthy();
    });

    it("offers HashPackageMethods on `.` trigger for a declared hash object", () => {
      const code = "data _null_;\n  declare hash h(dataset:'sashelp.class');\n  h.\nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const result = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 2, character: 4 },
          context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "." },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(result).not.toBeNull();
      expect(result!.some(i => i.label === "DEFINEKEY" && i.kind === CompletionItemKind.Method)).toBe(true);
      expect(result!.some(i => i.label === "FIND" && i.kind === CompletionItemKind.Method)).toBe(true);
    });

    it("offers DS2 functions/keywords inside PROC DS2 and %MACRO options after `/`", () => {
      const ds2Code = "proc ds2;\n  \nquit;\n";
      const ds2Files = new Map<string, string>([["file:///test.sas", ds2Code]]);
      const ds2Res = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 2 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(ds2Files),
        createMockDocuments(ds2Files),
        parser,
      );
      expect(ds2Res).not.toBeNull();
      expect(ds2Res!.some(i => (i.data as any)?.type === "ds2_function")).toBe(true);
      expect(ds2Res!.some(i => (i.data as any)?.type === "ds2_keyword")).toBe(true);

      const macroCode = "%macro foo(x) / ;\n%mend;\n";
      const macroFiles = new Map<string, string>([["file:///test.sas", macroCode]]);
      const macroRes = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 0, character: 16 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(macroFiles),
        createMockDocuments(macroFiles),
        parser,
      );
      expect(macroRes).not.toBeNull();
      expect(macroRes!.some(i => i.label.toUpperCase() === "PARMBUFF")).toBe(true);
    });

    it("offers SASFormats inside FORMAT statement", () => {
      const code = "data a;\n  format x ;\nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const result = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 11 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(result).not.toBeNull();
      expect(result!.some(i => (i.data as any)?.type === "format")).toBe(true);
    });
  });

  describe("Stage 3 completions (ODS destinations, tagsets, options, styles)", () => {
    it("offers ODS destinations after `ods ` and tagsets after `ods tagsets.`", () => {
      const code = "ods \n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const destRes = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 0, character: 4 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(destRes).not.toBeNull();
      expect(destRes!.some(i => i.label.toUpperCase() === "HTML5")).toBe(true);
      expect(destRes!.some(i => i.label.toUpperCase() === "PDF")).toBe(true);

      const tsCode = "ods tagsets.\n";
      const tsFiles = new Map<string, string>([["file:///test.sas", tsCode]]);
      const tsRes = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 0, character: 12 },
          context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "." },
        },
        buildIndex(tsFiles),
        createMockDocuments(tsFiles),
        parser,
      );
      expect(tsRes).not.toBeNull();
      expect(tsRes!.some(i => i.label.toUpperCase() === "EXCELXP")).toBe(true);
    });

    it("offers StyleAttributes inside style=[...] and StyleLocations inside style(...)", () => {
      const code = "proc report data=sashelp.class;\n  define age / style(header)=[backgroundcolor=white ];\nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const attrRes = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 52 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(attrRes).not.toBeNull();
      expect(attrRes!.some(i => (i.data as any)?.type === "style_attr")).toBe(true);

      const locRes = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 22 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(locRes).not.toBeNull();
      expect(locRes!.some(i => (i.data as any)?.type === "style_loc")).toBe(true);
    });
  });

  describe("Stage 4 completions (SAS/GRAPH options and SASColorValues)", () => {
    it("offers GOPTIONS options and CompletionItemKind.Color for color-typed options", () => {
      const code = "goptions cback= ;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const res = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 0, character: 15 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(res).not.toBeNull();
      expect(res!.some(i => i.kind === CompletionItemKind.Color && i.label.toUpperCase() === "NAVY")).toBe(true);
      expect(res!.some(i => i.label.toUpperCase().replace(/=$/, "") === "DEVICE" && i.kind === CompletionItemKind.Property)).toBe(true);
    });
  });

  describe("Stage 5 completions (STATGRAPH / GTL inside DEFINE STATGRAPH)", () => {
    it("offers STATGRAPH GTL statements inside DEFINE STATGRAPH", () => {
      const code = "proc template;\n  define statgraph mygraph;\n    begingraph;\n      \n    endgraph;\n  end;\nrun;\n";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const res = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 3, character: 6 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(res).not.toBeNull();
      expect(res!.some(i => i.label.toUpperCase() === "LAYOUT OVERLAY")).toBe(true);
      expect(res!.some(i => i.label.toUpperCase() === "SERIESPLOT")).toBe(true);
    });
  });

  describe("Stage 7 completions (EOF recovery, dataset options, DATA/MACRO JSON)", () => {
    it("recovers PROC GPLOT statement options at EOF after trailing whitespace", () => {
      const code = "proc gplot data=sashelp.class;\n  plot y*x / ";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const res = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 13 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(res).not.toBeNull();
      expect(res!.some(i => i.label.toUpperCase() === "OVERLAY")).toBe(true);
      expect(res!.some(i => i.label.toUpperCase().startsWith("HAXIS"))).toBe(true);
    });

    it("offers SASDataSetOptions inside data work.a(keep=x  and resolves docs", () => {
      const code = "data work.a(keep=x ";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const res = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 0, character: code.length },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      );
      expect(res).not.toBeNull();
      const whereOpt = res!.find(i => i.label === "WHERE=");
      expect(whereOpt).toBeDefined();
      expect(whereOpt!.kind).toBe(CompletionItemKind.Property);
      expect(res!.some(i => i.label === "DROP=")).toBe(true);
      const resolved = handleResolve(whereOpt!);
      expect(resolved.detail).toBeTruthy();
    });
  });

  describe("Stage 8 completions (sortText ranking & custom macros)", () => {
    it("ranks context-specific options/values (tier 0/1) ahead of global keywords/functions (tier 3)", () => {
      const code = "proc gplot data=sashelp.class;\n  plot y*x / ";
      const files = new Map<string, string>([["file:///test.sas", code]]);
      const res = handleCompletion(
        {
          textDocument: { uri: "file:///test.sas" },
          position: { line: 1, character: 13 },
          context: { triggerKind: CompletionTriggerKind.Invoked },
        },
        buildIndex(files),
        createMockDocuments(files),
        parser,
      )!;
      const overlayItem = res.find(i => i.label.toUpperCase() === "OVERLAY");
      const substrItem = res.find(i => i.label.toUpperCase() === "SUBSTR");
      expect(overlayItem?.sortText).toMatch(/^1_/);
      expect(substrItem?.sortText).toMatch(/^3_/);
      expect(overlayItem!.sortText! < substrItem!.sortText!).toBe(true);
    });

    it("supports custom macros in completion, hover, and signature help via customMacroRegistry", () => {
      customMacroRegistry.set([
        {
          name: "my_custom_mac",
          description: "Custom enterprise reporting macro",
          parameters: [
            { name: "indata", description: "Input dataset" },
            { name: "outdata", defaultValue: "work.out", description: "Output dataset" },
          ],
        },
      ]);
      try {
        const compCode = "%\n";
        const compFiles = new Map<string, string>([["file:///cm.sas", compCode]]);
        const compRes = handleCompletion(
          {
            textDocument: { uri: "file:///cm.sas" },
            position: { line: 0, character: 1 },
            context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "%" },
          },
          buildIndex(compFiles),
          createMockDocuments(compFiles),
          parser,
        )!;
        const item = compRes.find(i => i.label === "my_custom_mac");
        expect(item).toBeDefined();
        const resolved = handleResolve(item!);
        expect(resolved.detail).toContain("Custom enterprise reporting macro");

        const callCode = "%my_custom_mac(sashelp.class, );\n";
        const callFiles = new Map<string, string>([["file:///cm.sas", callCode]]);
        const docs = createMockDocuments(callFiles);
        const idx = buildIndex(callFiles);

        const hov = handleHover(
          { textDocument: { uri: "file:///cm.sas" }, position: { line: 0, character: 3 } },
          idx,
          docs,
          parser,
        );
        expect(hov).not.toBeNull();
        expect((hov!.contents as { value: string }).value).toContain("custom macro");

        const sig = handleSignatureHelp(
          { textDocument: { uri: "file:///cm.sas" }, position: { line: 0, character: 30 } },
          docs,
          parser,
          idx,
        );
        expect(sig).not.toBeNull();
        expect(sig!.signatures[0].label).toContain("%my_custom_mac(indata, outdata=work.out)");
        expect(sig!.activeParameter).toBe(1);
      } finally {
        customMacroRegistry.clear();
      }
    });
  });
});
