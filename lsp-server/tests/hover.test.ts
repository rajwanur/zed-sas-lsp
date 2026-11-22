import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { SymbolIndex } from "../src/symbol-index.js";
import { handleHover } from "../src/hover.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Hover Handler (Phase 2 — 2A)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  // Same scaffolding pattern as navigation/completion tests.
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

  function hover(code: string, line: number, character: number) {
    const files = new Map<string, string>([["file:///t.sas", code]]);
    const documents = createMockDocuments(files);
    const index = buildIndex(files);
    return handleHover(
      { textDocument: { uri: "file:///t.sas" }, position: { line, character } },
      index,
      documents,
      parser,
    );
  }

  describe("PROC hover (HOV-01)", () => {
    it("returns documentation for PROC MEANS containing its purpose", () => {
      // "proc means data=..." — the 'm' of means is at column 5.
      const code = "proc means data=sashelp.class;\n  var age;\nrun;\n";
      const result = hover(code, 0, 5);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value;
      // MEANS description (overlay or pubsdata) must mention descriptive stats.
      expect(md.toLowerCase()).toContain("descriptive statistic");
      expect(md).toContain("PROC MEANS");
    });

    it("returns null for an unknown PROC name", () => {
      // NOTAREALPROC is not in the catalog.
      const code = "proc notarealproc data=x;\nrun;\n";
      const result = hover(code, 0, 7);
      expect(result).toBeNull();
    });
  });

  describe("Function hover (HOV-02)", () => {
    it("returns signature + description for a known function (SUBSTR)", () => {
      // "x = substr(s, 2);" — 'substr' starts at column 4.
      const code = "data _null_;\n  x = substr('abc', 2);\nrun;\n";
      const result = hover(code, 1, 6);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value;
      expect(md.toLowerCase()).toContain("substring");
    });

    it("returns null for an unknown function name", () => {
      const code = "data _null_;\n  x = notarealfunction(1);\nrun;\n";
      const result = hover(code, 1, 6);
      expect(result).toBeNull();
    });
  });

  describe("Unknown-identifier behavior (HOV-03)", () => {
    it("returns null when hovering an unknown identifier with no catalog match", () => {
      // A plain variable name has no catalog documentation.
      const code = "data a;\n  myvar = 1;\nrun;\n";
      const result = hover(code, 1, 2);
      expect(result).toBeNull();
    });
  });

  describe("Keyword/statement hover (HOV-04 — regression for anonymous-node bug)", () => {
    // Regression: keywords like 'set'/'merge'/'run' parse as ANONYMOUS grammar
    // tokens (isNamed=false). The original hover returned null for all of them
    // because the cursor-symbol classifier walked up to the parent and lost
    // the keyword. These tests pin the fix: anonymous keyword tokens are now
    // classified directly from their text.
    it("returns documentation for the SET statement", () => {
      // "set b;" on line 1 — 's' at column 2.
      const code = "data a;\n  set b;\nrun;\n";
      const result = hover(code, 1, 2);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value;
      expect(md.toLowerCase()).toContain("set");
    });

    it("returns documentation for the MERGE statement", () => {
      const code = "data a;\n  merge b c;\nrun;\n";
      const result = hover(code, 1, 2);
      expect(result).not.toBeNull();
      expect((result!.contents as { value: string }).value.toLowerCase()).toContain("merge");
    });

    it("returns documentation for the RUN statement", () => {
      // "run;" on line 2 — 'r' at column 2.
      const code = "data a;\n  x = 1;\nrun;\n";
      const result = hover(code, 2, 1);
      expect(result).not.toBeNull();
    });
  });

  // Regression: hovering a PROC/data-set OPTION keyword must show option
  // documentation, NOT the DATA *procedure* (Issue 1). And statement keywords
  // (libname/set/length) must render as statements, not functions (Issue 2).
  describe("context-aware option + statement hovers", () => {
    it("`data=` in a PROC shows OPTION documentation, not the DATA procedure", () => {
      // proc print data=sashelp.cars;  — 'data' at line 0, char 11
      const code = "proc print data=sashelp.cars;\nrun;\n";
      const result = hover(code, 0, 11);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value;
      expect(md).toContain("DATA=");
      expect(md.toLowerCase()).toContain("option");
      // Must NOT render the DATA *procedure* hover (the original bug).
      expect(md).not.toMatch(/PROC DATA/i);
      expect(md).not.toMatch(/\*\(procedure\)/i);
    });

    it("`keep=` data-set option shows data-set option documentation", () => {
      // data b; set a(keep=x y); run;  — 'keep' at line 1, char 9
      const code = "data b;\n  set a(keep=x y);\nrun;\n";
      const result = hover(code, 1, 9);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value.toLowerCase();
      expect(md).toContain("option");
    });

    it("a `libname` statement renders as a statement, not a function", () => {
      const code = 'libname mylib "c:/x";\n';
      const result = hover(code, 0, 2);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value.toLowerCase();
      expect(md).toContain("statement");
      expect(md).not.toMatch(/\*\(function\)/i);
    });

    it("a genuine `length(x)` call renders as a function, not a statement", () => {
      // data a; y = length(x); run;  — 'length' at line 1, char 7
      const code = "data a;\n  y = length(x);\nrun;\n";
      const result = hover(code, 1, 7);
      // A function hover may or may not have catalog docs, but it must never
      // classify as a statement.
      if (result) {
        const md = (result!.contents as { value: string }).value.toLowerCase();
        expect(md).not.toMatch(/\*\(statement\)/i);
      }
    });
  });

  describe("Phase 3 enriched hovers (formats, macro funcs, user macros/vars, per-PROC options, CALL routines)", () => {
    it("resolves format specifiers like best12. and yymmdd10.", () => {
      const code = "data a;\n  format x best12. dt yymmdd10.;\nrun;\n";
      const resBest = hover(code, 1, 12);
      expect(resBest).not.toBeNull();
      expect((resBest!.contents as { value: string }).value.toLowerCase()).toContain("format");

      const resDate = hover(code, 1, 24);
      expect(resDate).not.toBeNull();
      expect((resDate!.contents as { value: string }).value.toLowerCase()).toContain("yymmdd");
    });

    it("resolves macro functions like %sysfunc", () => {
      const code = "%let n = %sysfunc(today());\n";
      const res = hover(code, 0, 11);
      expect(res).not.toBeNull();
      const md = (res!.contents as { value: string }).value;
      expect(md.toUpperCase()).toContain("SYSFUNC");
    });

    it("resolves user-defined %macro signature and &var / &SYSDATE hover", () => {
      const code = `%macro summarize(ds, var=age);\n  %put &ds &sysdate;\n%mend summarize;\n%summarize(sashelp.class);\n`;
      const macroCallHover = hover(code, 3, 3);
      expect(macroCallHover).not.toBeNull();
      expect((macroCallHover!.contents as { value: string }).value).toContain("%summarize(ds, var=age)");

      const autoHover = hover(code, 1, 13);
      expect(autoHover).not.toBeNull();
      expect((autoHover!.contents as { value: string }).value).toContain("SYSDATE");

      const paramHover = hover(code, 1, 8);
      expect(paramHover).not.toBeNull();
      expect((paramHover!.contents as { value: string }).value).toContain("&ds");
    });

    it("resolves per-PROC option hover inside PROC REPORT and CALL routine hover", () => {
      const procCode = "proc report data=sashelp.class bypageno=1;\n  column name;\nrun;\n";
      const optHover = hover(procCode, 0, 33);
      expect(optHover).not.toBeNull();
      expect((optHover!.contents as { value: string }).value).toContain("PROC REPORT option");

      const callCode = "data _null_;\n  call symputx('a', 1);\nrun;\n";
      const callHover = hover(callCode, 1, 9);
      expect(callHover).not.toBeNull();
      expect((callHover!.contents as { value: string }).value).toContain("SYMPUTX");
    });
  });
});
