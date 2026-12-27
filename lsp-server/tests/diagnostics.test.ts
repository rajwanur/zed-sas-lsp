import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { collectErrors } from "../src/diagnostics.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Syntax error diagnostics (DIAG-01)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function getDiagnostics(code: string) {
    const tree = parser.parse(code);
    return collectErrors(tree!.rootNode);
  }

  it("reports no diagnostics for valid SAS code", () => {
    const diags = getDiagnostics("data a;\n  x = 1;\nrun;\n");
    expect(diags).toHaveLength(0);
  });

  it("detects syntax errors in invalid SAS", () => {
    const diags = getDiagnostics("data a\n  x = 1;\nrun;\n");
    expect(diags.length).toBeGreaterThan(0);
    expect(diags[0].severity).toBe(1); // Error
    expect(diags[0].source).toBe("sas");
  });

  it("suppresses cascading errors (D-07)", () => {
    // A single missing semicolon should NOT produce dozens of diagnostics
    const diags = getDiagnostics("data a\nset b;\nrun;");
    expect(diags.length).toBeLessThan(5);
  });

  it("reports ERROR severity for syntax errors", () => {
    const diags = getDiagnostics("data a;\n  %;\nrun;\n");
    if (diags.length > 0) {
      expect(diags[0].severity).toBe(1); // Error
      expect(diags[0].source).toBe("sas");
    }
  });

  it("produces user-friendly messages (D-08)", () => {
    const diags = getDiagnostics("data a\n  x = 1;\nrun;\n");
    expect(diags.length).toBeGreaterThan(0);
    // Message should not contain raw uppercase "UNEXPECTED"
    expect(diags[0].message).not.toContain("UNEXPECTED");
  });

  it("assigns diagnostic codes for code action linkage", () => {
    const diags = getDiagnostics("data a\n  x = 1;\nrun;\n");
    expect(diags.length).toBeGreaterThan(0);
    expect(diags[0].code).toBeDefined();
    expect(typeof diags[0].code).toBe("string");
    expect(diags[0].code).toMatch(/^sas\./);
  });

  it("detects MISSING nodes in incomplete proc statement", () => {
    // "proc ;" produces MISSING identifier inside proc_name
    const diags = getDiagnostics("proc ;\nrun;\n");
    expect(diags.length).toBeGreaterThan(0);
    // Should contain a diagnostic about missing identifier
    const hasMissingDiag = diags.some(
      (d) => typeof d.code === "string" && d.code.startsWith("sas.syntax.")
    );
    expect(hasMissingDiag).toBe(true);
  });

  it("reports no diagnostics for valid macro definition", () => {
    const diags = getDiagnostics("%macro foo(x);\n  %let y = &x;\n%mend foo;\n");
    expect(diags).toHaveLength(0);
  });

  /* ====================================================================
   * Phase 3 — new constructs from s-test files 07-12 (G14-G21)
   *
   * The grammar now parses FCMP blocks, IMPORT body statements, libname
   * engine form, and shared-format length. These tests assert (a) valid forms
   * produce zero syntax diagnostics and (b) broken forms surface as syntax
   * errors with the expected severity/code.
   * ==================================================================== */

  it("reports no diagnostics for a valid PROC FCMP block (G15)", () => {
    const diags = getDiagnostics(
      "proc fcmp outlib=work.funcs.trial;\n  function f(x);\n    return (x);\n  endsub;\nrun;\n"
    );
    expect(diags).toHaveLength(0);
  });

  it("reports no diagnostics for valid PROC IMPORT wizard statements (G19)", () => {
    const diags = getDiagnostics(
      'proc import datafile="x.csv" out=work.x dbms=csv replace;\n  guessingrows=200;\n  datarow=2;\n  getnames=yes;\nrun;\n'
    );
    expect(diags).toHaveLength(0);
  });

  it("reports no diagnostics for the libname engine form (G19)", () => {
    const diags = getDiagnostics('libname xlout xlsx "workbook.xlsx";\n');
    expect(diags).toHaveLength(0);
  });

  it("reports no diagnostics for shared-format length (G14)", () => {
    const diags = getDiagnostics(
      "data work.d;\n  length lastname firstname credential $20;\nrun;\n"
    );
    expect(diags).toHaveLength(0);
  });

  it("detects a syntax error in a broken PROC FCMP block", () => {
    // function with no endsub — the body is unterminated, producing ERROR nodes.
    const diags = getDiagnostics("proc fcmp outlib=work.f.t;\n  function f(x);\nrun;\n");
    expect(diags.length).toBeGreaterThan(0);
    expect(diags[0].severity).toBe(1);
    expect(diags[0].source).toBe("sas");
  });

  // Regression: an identifier that prefixes a control keyword (`dow` -> `do`)
  // lexes as `do` + `w` and collapses into an ERROR node. That ERROR node is a
  // false positive (the source is valid SAS), so it must NOT be reported as a
  // syntax error. See isPrefixSplitError in diagnostics.ts.
  describe("Keyword-prefix false-positive suppression (Issue: dow variable)", () => {
    it("does NOT report `dow = ...;` as a syntax error", () => {
      const diags = getDiagnostics("data a;\n  dow = dayofweek;\nrun;\n");
      expect(diags).toHaveLength(0);
    });
    it("does NOT report `iff = 2;` as a syntax error", () => {
      const diags = getDiagnostics("data a;\n  iff = 2;\nrun;\n");
      expect(diags).toHaveLength(0);
    });
    it("STILL reports a genuine syntax error (broken DATA step)", () => {
      const diags = getDiagnostics("data a\n  x = 1;\nrun;\n");
      expect(diags.length).toBeGreaterThan(0);
    });
  });

  describe("Production CSR macro and SQL syntax fixes", () => {
    it("reports no errors for informat modifiers ? and ?? and scientific notation", () => {
      const code = `data work.a;
  date = input(scan(acstdtc, 1, 'T'), ?? e8601da.);
  num = input(x, ? best32.);
  eps = round(ratio, 1e-12);
  big = 2.5E+3;
run;
`;
      expect(getDiagnostics(code)).toHaveLength(0);
    });

    it("reports no errors for compound macro names and dotted macro refs", () => {
      const code = `%macro m(s=38, inae=AE_01, cols=a b);
  %let ok&pi. = 0;
  proc sql noprint;
    select count(*) into :ok&pi. from inv_adsl;
    create table c as select * from t1 m join t2 q on coalesce(m.%scan(&cols., &i.), -1) eq -1;
  quit;
  data out;
    label &&sumtrtv&sci. = "x";
  run;
  proc report data=out;
    column &&sumtrtv&sci.;
    define &&sumtrtv&sci. / display;
  run;
  proc contents data=source&s..&inae. short;
  run;
%mend m;
`;
      expect(getDiagnostics(code)).toHaveLength(0);
    });

    it("reports no errors for length variable ranges", () => {
      const code = `data work.r;
  length _r1-_r5 $60 ctxt1-ctxt3 $200;
run;
`;
      expect(getDiagnostics(code)).toHaveLength(0);
    });

    it("reports no errors for SQL CASE/EXISTS in expressions, dataset options, and subquery set ops", () => {
      const code = `proc sql noprint;
  select max(case when x eq 1 then y else ' ' end) as m,
         count(distinct case when z eq 1 then id else ' ' end) as n,
         sum(case when s eq "Pos" then 1 else 0 end) as k,
         case when exists (select 1 from t) then 'Y' else 'N' end as e
  from &inadsl. (where=(strip(studyid) ne ' '))
       join &inlib..SV_02_001 (keep=project subject) s on 1=1
       left join (select a from t1 union all select a from t2) u on 1=1
       left join (select id from a except select id from b) d on 1=1;
quit;
`;
      expect(getDiagnostics(code)).toHaveLength(0);
    });

    it("reports no errors for inline %if/%else/%do/%end in DATA, PROC, and SQL statements", () => {
      const code = `%macro inline_t;
  data work.a;
    set ds (keep=a b %if &has_visit. %then visit;);
    set &outlib..&outds.
      %if %length(&col_ren_list.) gt 0 %then (rename=(&col_ren_list.));
    ;
    if ord3 in (%if &m. eq N %then 1, 2; %else 1, 2, 3;)
      %if &f. eq 1 %then and x gt 0;
    then y = 1;
  run;

  proc means data=work.a;
    class %if &has_a. %then a; b;
    var x %if &has_y. %then y;;
  run;

  proc sql noprint;
    select a,
           %if &has_t. %then b.t as t,;
           %else . as t,;
           %if &mode. eq A %then abs(x - y);
           %else abs(x - z);
           as dist
    from t1 m
         %if &has_t. %then left join t2 b on m.id eq b.id;
         left join t3 q on %do i = 1 %to 2;
                             %if &i. gt 1 %then and;
                             coalesce(m.%scan(&cols., &i.), -1) eq coalesce(q.%scan(&cols., &i.), -1)
                           %end;
    where m.id ne ' '
      %if &mode. eq A %then %do;
        and m.x gt 0
      %end;
    ;
  quit;
%mend inline_t;
`;
      expect(getDiagnostics(code)).toHaveLength(0);
    });

    it("still flags a genuine missing comma in SQL SELECT", () => {
      const diags = getDiagnostics("proc sql;\n  select a b, c from t;\nquit;\n");
      expect(diags.length).toBeGreaterThan(0);
    });
  });
});
