import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { SymbolIndex } from "../src/symbol-index.js";
import { handleHover } from "../src/hover.js";
import { setEncoding } from "../src/utils/position.js";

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
    it("returns null when hovering an undeclared/unassigned identifier with no catalog match", () => {
      // An unattributed/unassigned identifier has no local or catalog metadata.
      const code = "data a;\n  set b;\n  keep totally_unknown_xyz;\nrun;\n";
      const result = hover(code, 2, 9);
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

  describe("Hover regressions (nested boundary, macro scopes, DATA vars, FCMP, UTF-8)", () => {
    it("resolves nested function calls at the exact first character after `(`", () => {
      const code = "data a;\n  k = upcase(trim(left(x)));\n  c = compbl(tranwrd(s, 'a', 'b'));\nrun;\n";
      const upcaseRes = hover(code, 1, 6);
      const trimRes = hover(code, 1, 13);
      const leftRes = hover(code, 1, 18);
      const compblRes = hover(code, 2, 6);
      const tranwrdRes = hover(code, 2, 13);

      expect((upcaseRes!.contents as { value: string }).value).toContain("### UPCASE");
      expect((trimRes!.contents as { value: string }).value).toContain("### TRIM");
      expect((leftRes!.contents as { value: string }).value).toContain("### LEFT");
      expect((compblRes!.contents as { value: string }).value).toContain("### COMPBL");
      expect((tranwrdRes!.contents as { value: string }).value).toContain("### TRANWRD");

      const sysCode = "%let d = %sysfunc(getoption(work));\n";
      const getOpt = hover(sysCode, 0, 18);
      expect(getOpt).not.toBeNull();
      expect((getOpt!.contents as { value: string }).value).toContain("### GETOPTION");
    });

    it("does not misreport outer function when hovering an argument right after `(`", () => {
      const code = "data a;\n  s = strip(unknown_arg);\nrun;\n";
      const res = hover(code, 1, 12);
      expect(res).toBeNull();
    });

    it("resolves macro-local %local/%let, %do loop vars, SQL INTO :var, CALL SYMPUTX, double-quoted &var, and param at `(` boundary", () => {
      const code = [
        "%macro calc(ds=, limit=10);",
        "  %local total;",
        "  %let total = %eval(&limit + 5);",
        "  %do idx = 1 %to &total;",
        '    %put "Item &idx of &total in &ds";',
        "  %end;",
        "  proc sql noprint;",
        "    select count(*) into :sql_cnt trimmed from &ds;",
        "  quit;",
        "  data _null_;",
        '    call symputx("dyn_var", 1);',
        "    x = &dyn_var + &sql_cnt;",
        "  run;",
        "%mend calc;",
      ].join("\n");

      // Parameter at first char after `(`: 'd' of ds at line 0, char 12
      const dsParam = hover(code, 0, 12);
      expect(dsParam).not.toBeNull();
      expect((dsParam!.contents as { value: string }).value).toContain("&ds *(macro parameter");

      // Local variable `%let` value preview at reference inside %do (line 3, &total)
      const totalRef = hover(code, 3, 19);
      expect(totalRef).not.toBeNull();
      const totalMd = (totalRef!.contents as { value: string }).value;
      expect(totalMd).toContain("local to `%calc`");
      expect(totalMd).toContain("%eval(&limit + 5)");

      // &idx inside double-quoted string in %put (and compute col dynamically)
      const putLine = code.split("\n")[4];
      const idxCol = putLine.indexOf("&idx") + 1;
      const idxInStr = hover(code, 4, idxCol);
      expect(idxInStr).not.toBeNull();
      expect((idxInStr!.contents as { value: string }).value).toContain("&idx");
      expect((idxInStr!.contents as { value: string }).value).toContain("%do");

      // Double-quoted &var inside DATA step assignment string
      const dsQuoteCode = '%let qvar = hello;\ndata _null_;\n  msg = "Say &qvar";\nrun;\n';
      const dsQuoteCol = dsQuoteCode.split("\n")[2].indexOf("&qvar") + 2;
      const dsQuoteHover = hover(dsQuoteCode, 2, dsQuoteCol);
      expect(dsQuoteHover).not.toBeNull();
      expect((dsQuoteHover!.contents as { value: string }).value).toContain("&qvar");
      expect((dsQuoteHover!.contents as { value: string }).value).toContain("hello");

      // &dyn_var and &sql_cnt inside macro DATA step (line 11)
      const dynRef = hover(code, 11, 9);
      expect(dynRef).not.toBeNull();
      expect((dynRef!.contents as { value: string }).value).toContain("CALL SYMPUT/SYMPUTX");

      const sqlRef = hover(code, 11, 20);
      expect(sqlRef).not.toBeNull();
      expect((sqlRef!.contents as { value: string }).value).toContain("PROC SQL INTO");
    });

    it("resolves DATA step variable declarations, attributes, arrays, and assignments without statement/PROC false positives", () => {
      const code = [
        "data out;",
        "  length txt $50;",
        "  format dt date9.;",
        "  informat raw yymmdd10.;",
        '  label x = "Derived";',
        "  attrib status length=$10 format=$10.;",
        "  retain seq 0;",
        "  array vals{3} v1-v3;",
        "  mean = seq + 1;",
        "  x = vals[1];",
        "run;",
      ].join("\n");

      const txtHover = hover(code, 1, 9);
      expect((txtHover!.contents as { value: string }).value).toContain("Character (`$50`)");

      const dtHover = hover(code, 2, 9);
      expect((dtHover!.contents as { value: string }).value).toContain("Format: `date9.`");

      const rawHover = hover(code, 3, 11);
      expect((rawHover!.contents as { value: string }).value).toContain("Informat: `yymmdd10.`");

      const statusHover = hover(code, 5, 10);
      expect((statusHover!.contents as { value: string }).value).toContain("`$10.`");

      const seqHover = hover(code, 6, 9);
      expect((seqHover!.contents as { value: string }).value).toContain("Retained (initial: `0`)");

      const arrHover = hover(code, 7, 9);
      expect((arrHover!.contents as { value: string }).value).toContain("DATA step array");

      // `mean` variable must NOT misclassify as PROC MEANS
      const meanHover = hover(code, 8, 3);
      expect((meanHover!.contents as { value: string }).value).toContain("DATA step variable");
      expect((meanHover!.contents as { value: string }).value).not.toContain("PROC MEANS");

      // `x` variable must NOT misclassify as global X statement
      const xHover = hover(code, 9, 2);
      expect((xHover!.contents as { value: string }).value).toContain("Label: \"Derived\"");
      expect((xHover!.contents as { value: string }).value).toContain("Assigned at line 10");
      expect((xHover!.contents as { value: string }).value).not.toContain("*(statement)*");
    });

    it("resolves user-defined PROC FCMP functions at definition and call site", () => {
      const code = [
        "proc fcmp outlib=work.funcs.math;",
        "  function bmi_calc(wt, ht);",
        "    return(wt / (ht ** 2));",
        "  endsub;",
        "run;",
        "data a;",
        "  val = bmi_calc(70, 1.75);",
        "run;",
      ].join("\n");

      const defHover = hover(code, 1, 12);
      expect(defHover).not.toBeNull();
      expect((defHover!.contents as { value: string }).value).toContain("bmi_calc(wt, ht)");
      expect((defHover!.contents as { value: string }).value).toContain("PROC FCMP function");

      const callHover = hover(code, 6, 10);
      expect(callHover).not.toBeNull();
      expect((callHover!.contents as { value: string }).value).toContain("bmi_calc(wt, ht)");
      expect((callHover!.contents as { value: string }).value).toContain("Defined in `t.sas` at line 2");
    });

    it("maps UTF-8 incoming hover positions accurately past multi-byte characters (Zed encoding)", () => {
      setEncoding("utf-8");
      try {
        // '—' is 3 UTF-8 bytes (1 UTF-16 code unit); '±' is 2 UTF-8 bytes (1 UTF-16 unit).
        const code = "data a;\n  /* — ± */ x = substr('abc', 1, 2);\nrun;\n";
        const line1 = code.split("\n")[1];
        const xUtf8Col = Buffer.byteLength(line1.slice(0, line1.indexOf("x =")), "utf8");
        const substrUtf8Col = Buffer.byteLength(line1.slice(0, line1.indexOf("substr")), "utf8");

        const xHover = hover(code, 1, xUtf8Col);
        expect(xHover).not.toBeNull();
        expect((xHover!.contents as { value: string }).value).toContain("### x *(DATA step variable)*");

        const subHover = hover(code, 1, substrUtf8Col);
        expect(subHover).not.toBeNull();
        expect((subHover!.contents as { value: string }).value).toContain("### SUBSTR");
      } finally {
        setEncoding("utf-16");
      }
    });
  });

  describe("Documentation sanitization & layout", () => {
    it("decodes HTML entities and strips italic *...* markers in function and statement syntax", () => {
      const fnCode = [
        "data a;",
        "  y = yrdif(s, e, 'ACT/ACT');",
        "  c = compress(x, ' ', 'k');",
        "  n = intck('day', s, e);",
        "  m = allcomb(5, 2, of x1-x5);",
        "run;",
      ].join("\n");

      for (const [lineIdx, fnName] of [
        [1, "yrdif"],
        [2, "compress"],
        [3, "intck"],
        [4, "allcomb"],
      ] as const) {
        const col = fnCode.split("\n")[lineIdx].indexOf(fnName) + 1;
        const res = hover(fnCode, lineIdx, col);
        expect(res).not.toBeNull();
        const md = (res!.contents as { value: string }).value;
        expect(md).not.toMatch(/&(?:lt|gt|amp|quot|apos);/i);
        expect(md).not.toMatch(/<\/?(?:i|b|sub|sup)\s*>|<br\s*\/?>/i);
        expect(md).toContain("- `");
        expect(md).not.toContain("| Name |");
      }

      const yrdifMd = (hover(fnCode, 1, fnCode.split("\n")[1].indexOf("yrdif") + 1)!.contents as { value: string }).value;
      expect(yrdifMd).toContain("YRDIF (start-date, end-date, <basis>)");

      const allcombMd = (hover(fnCode, 4, fnCode.split("\n")[4].indexOf("allcomb") + 1)!.contents as { value: string }).value;
      expect(allcombMd).toContain("ALLCOMB (count, k, variable-1, …, variable-n)");

      const lenStmtHover = hover("data a;\n  length c $10;\nrun;\n", 1, 2);
      expect(lenStmtHover).not.toBeNull();
      const lenMd = (lenStmtHover!.contents as { value: string }).value;
      expect(lenMd).not.toMatch(/&(?:lt|gt|amp|quot|apos);/i);
      expect(lenMd).toContain("LENGTH  variable-specification(s)<DEFAULT=n>;");

      const titleStmtHover = hover("title 'Summary';\n", 0, 1);
      expect(titleStmtHover).not.toBeNull();
      const titleMd = (titleStmtHover!.contents as { value: string }).value;
      expect(titleMd).not.toMatch(/&(?:lt|gt|amp|quot|apos);/i);
      expect(titleMd).toContain("TITLE <1-10><ods-format-options><text-options><'text-string'>;");
    });

    it("resolves SASProcedures-only PROCs (e.g. OLAP, NLP) and global OPTIONS/LIBNAME options", () => {
      const olapHover = hover("proc olap data=work.a;\nrun;\n", 0, 6);
      expect(olapHover).not.toBeNull();
      expect((olapHover!.contents as { value: string }).value).toContain("PROC OLAP");

      const optHover = hover("options obs=100;\n", 0, 9);
      expect(optHover).not.toBeNull();
      expect((optHover!.contents as { value: string }).value).toContain("OPTIONS statement option");
    });

    it("resolves hash package methods and %MACRO / options", () => {
      const hashCode = "data _null_;\n  declare hash h();\n  rc = h.definekey('id');\nrun;\n";
      const hashHover = hover(hashCode, 2, 11);
      expect(hashHover).not.toBeNull();
      expect((hashHover!.contents as { value: string }).value).toContain("hash package method");

      const macroOptCode = "%macro foo(x) / parmbuff;\n%mend foo;\n";
      const macroOptHover = hover(macroOptCode, 0, 17);
      expect(macroOptHover).not.toBeNull();
      expect((macroOptHover!.contents as { value: string }).value).toContain("Macro definition option");
    });

    it("resolves ODS destinations and ODS option keys", () => {
      const odsCode = 'ods html5 file="out.html" style=htmlblue;\n';
      const destHover = hover(odsCode, 0, 5);
      expect(destHover).not.toBeNull();
      expect((destHover!.contents as { value: string }).value.toUpperCase()).toContain("HTML5");

      const optHover = hover(odsCode, 0, 11);
      expect(optHover).not.toBeNull();
      expect((optHover!.contents as { value: string }).value).toContain("ODS HTML5 option");
    });

    it("resolves numbered SAS/GRAPH statements (AXIS1, SYMBOL2) and their options", () => {
      const graphCode = "goptions device=png;\naxis1 label=(a=90 'Y');\nsymbol2 value=dot color=blue;\n";
      const goptHover = hover(graphCode, 0, 10);
      expect(goptHover).not.toBeNull();
      expect((goptHover!.contents as { value: string }).value).toContain("GOPTIONS statement option");

      const axisHover = hover(graphCode, 1, 7);
      expect(axisHover).not.toBeNull();
      expect((axisHover!.contents as { value: string }).value).toContain("AXIS statement option");

      const symHover = hover(graphCode, 2, 10);
      expect(symHover).not.toBeNull();
      expect((symHover!.contents as { value: string }).value).toContain("SYMBOL statement option");
    });

    it("resolves STATGRAPH GTL statements inside DEFINE STATGRAPH", () => {
      const gtlCode = "proc template;\n  define statgraph mygraph;\n    begingraph;\n      layout overlay;\n        seriesplot x=a y=b;\n      endlayout;\n    endgraph;\n  end;\nrun;\n";
      const seriesHover = hover(gtlCode, 4, 10);
      expect(seriesHover).not.toBeNull();
      expect((seriesHover!.contents as { value: string }).value.toUpperCase()).toContain("SERIESPLOT");
    });
  });

  describe("Stage 7 hovers (proc_statement options, SAS colors, LIBNAME/DATASET, Help Center links)", () => {
    it("resolves options inside generic proc_statement (SGPLOT scatter group= and GPLOT plot / overlay)", () => {
      const sgCode = "proc sgplot data=sashelp.class;\n  scatter x=height y=weight / group=sex;\nrun;\n";
      const groupHover = hover(sgCode, 1, 32);
      expect(groupHover).not.toBeNull();
      const groupMd = (groupHover!.contents as { value: string }).value;
      expect(groupMd).toContain("GROUP=");
      expect(groupMd).toContain("PROC SGPLOT option");
      expect(groupMd).toContain("https://documentation.sas.com/");

      const gplotCode = "proc gplot data=sashelp.class;\n  plot weight*height / overlay;\nrun;\nquit;\n";
      const overlayHover = hover(gplotCode, 1, 24);
      expect(overlayHover).not.toBeNull();
      expect((overlayHover!.contents as { value: string }).value).toContain("OVERLAY");
      expect((overlayHover!.contents as { value: string }).value).toContain("PROC GPLOT option");
    });

    it("resolves SAS color values (named and cxRRGGBB) and ODS style override attributes", () => {
      const code = "goptions cback=vlibg;\npattern1 color=blue;\nproc report data=sashelp.class style(header)=[backgroundcolor=navy]; column name; run;\n";
      const vlibgHover = hover(code, 0, 16);
      expect(vlibgHover).not.toBeNull();
      expect((vlibgHover!.contents as { value: string }).value).toContain("SAS color");

      const blueHover = hover(code, 1, 16);
      expect(blueHover).not.toBeNull();
      expect((blueHover!.contents as { value: string }).value).toContain("#0000FF");

      const bgHover = hover(code, 2, 48);
      expect(bgHover).not.toBeNull();
      expect((bgHover!.contents as { value: string }).value).toContain("ODS style attribute");

      const navyHover = hover(code, 2, 64);
      expect(navyHover).not.toBeNull();
      expect((navyHover!.contents as { value: string }).value).toContain("#000080");
    });

    it("resolves LIBNAME and workspace DATASET hovers and appends SAS Documentation URLs", () => {
      const code = "libname mylib '/tmp';\ndata mylib.out; set mylib.out; run;\n";
      const libHover = hover(code, 1, 6);
      expect(libHover).not.toBeNull();
      expect((libHover!.contents as { value: string }).value).toContain("LIBNAME mylib");

      const dsHover = hover(code, 1, 12);
      expect(dsHover).not.toBeNull();
      expect((dsHover!.contents as { value: string }).value).toContain("mylib.out");

      const procHover = hover("proc means data=sashelp.class;\nrun;\n", 0, 6);
      expect(procHover).not.toBeNull();
      expect((procHover!.contents as { value: string }).value).toContain("[SAS Documentation](https://documentation.sas.com/");
    });
  });
});
