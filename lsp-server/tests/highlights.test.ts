import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language, Query } from "web-tree-sitter";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Runtime highlight-coverage tests using real web-tree-sitter Query matching
 * with Zed's last-winning capture resolution semantics.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANG_DIR = path.resolve(__dirname, "../../languages/sas");
const HIGHLIGHTS_SCM = fs.readFileSync(path.join(LANG_DIR, "highlights.scm"), "utf8");
const NODE_TYPES_PATH = path.resolve(__dirname, "../../grammars/sas/src/node-types.json");
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("SAS highlights.scm runtime coverage", () => {
  let parser: Parser;
  let language: Language;
  let highlightQuery: Query;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
    highlightQuery = new Query(language, HIGHLIGHTS_SCM);
  });

  /**
   * Compute Zed's last-winning highlight capture covering `token` within an
   * optional `context` snippet (avoids trailing punctuation/whitespace mismatches
   * and earlier substring hits).
   */
  function effectiveCapture(source: string, token: string, context?: string): string | null {
    const tree = parser.parse(source);
    expect(tree).not.toBeNull();
    const captures = highlightQuery.captures(tree!.rootNode);

    let searchStart = 0;
    if (context !== undefined) {
      const ctxIdx = source.indexOf(context);
      if (ctxIdx < 0) throw new Error(`Context ${JSON.stringify(context)} not found`);
      searchStart = ctxIdx;
    }
    const idx = source.indexOf(token, searchStart);
    if (idx < 0) throw new Error(`Token ${JSON.stringify(token)} not found in context ${JSON.stringify(context)}`);
    const end = idx + token.length;

    let winner: string | null = null;
    for (const c of captures) {
      if (c.node.startIndex <= idx && c.node.endIndex >= end) {
        winner = c.name;
      }
    }
    return winner;
  }

  it("compiles with web-tree-sitter Query and validates every literal token against node-types.json", () => {
    if (fs.existsSync(NODE_TYPES_PATH)) {
      const raw = JSON.parse(fs.readFileSync(NODE_TYPES_PATH, "utf8")) as Array<{
        type: string;
        named: boolean;
      }>;
      const validTokens = new Set(raw.map((e) => e.type));

      const codeOnly = HIGHLIGHTS_SCM.replace(/;.*$/gm, "");
      const literalCaptures = Array.from(codeOnly.matchAll(/^\s*"([^"]+)"\s*@[\w.]+/gm)).map((m) => m[1]);
      const invalid = literalCaptures.filter((lit) => !validTokens.has(lit));

      expect(
        invalid,
        `Invalid literal node types in highlights.scm: ${invalid.join(", ")}`
      ).toEqual([]);
    }
    expect(highlightQuery.captureNames.length).toBeGreaterThan(10);
  });

  it("never captures whole container blocks that would clobber nested highlighting inside %macro", () => {
    const codeOnly = HIGHLIGHTS_SCM.replace(/;.*$/gm, "");
    for (const container of [
      "macro_definition",
      "macro_do_block",
      "macro_if_statement",
      "macro_let_statement",
      "macro_global_statement",
      "macro_local_statement",
      "macro_call_statement",
      "macro_put_statement",
    ]) {
      expect(codeOnly).not.toMatch(new RegExp(`\\(${container}\\)\\s*@preproc`));
    }
  });

  it("highlights all constructs cleanly inside %macro ... %mend without preproc override", () => {
    const sas = `%macro analyze(indata, debug=N);
  /* block comment */
  %* macro comment;
  %let n = %sysfunc(countw(&indata));
  %let q = %bquote(50% > 25%);
  %let w = %scan(&indata, 1);
  %if &n <= 5 %then %do;
    data work.out(keep=end_var);
      set &indata;
      ** line comment;
      len_val = substr(name, 1, 3);
      total = 42;
      format dt best12.;
      length label_str $20.;
      call symputx('nrecs', total);
    run;
    proc sql;
      select count(distinct id) from work.out where age eq 18;
    quit;
  %end;
  %else %put NOTE: skipped;
  %helper(a=1);
%mend analyze;
`;

    // Macro directives -> preproc
    for (const dir of ["%macro", "%let", "%if", "%then", "%do", "%end", "%else", "%put", "%mend"]) {
      expect(effectiveCapture(sas, dir), dir).toBe("preproc");
    }

    // Core SAS / SQL keywords inside %macro -> keyword (NOT preproc!)
    expect(effectiveCapture(sas, "data", "data work.out")).toBe("keyword");
    expect(effectiveCapture(sas, "set", "set &indata;")).toBe("keyword");
    expect(effectiveCapture(sas, "format", "format dt")).toBe("keyword");
    expect(effectiveCapture(sas, "length", "length label_str")).toBe("keyword");
    expect(effectiveCapture(sas, "call", "call symputx")).toBe("keyword");
    expect(effectiveCapture(sas, "run", "run;")).toBe("keyword");
    expect(effectiveCapture(sas, "proc", "proc sql;")).toBe("keyword");
    expect(effectiveCapture(sas, "select", "select count")).toBe("keyword");
    expect(effectiveCapture(sas, "distinct", "distinct id")).toBe("keyword");
    expect(effectiveCapture(sas, "from", "from work.out")).toBe("keyword");
    expect(effectiveCapture(sas, "where", "where age")).toBe("keyword");
    expect(effectiveCapture(sas, "quit", "quit;")).toBe("keyword");

    // Step names -> constructor
    expect(effectiveCapture(sas, "work.out", "data work.out")).toBe("constructor");
    expect(effectiveCapture(sas, "sql", "proc sql;")).toBe("constructor");

    // Function & macro-function calls -> function
    expect(effectiveCapture(sas, "analyze", "%macro analyze")).toBe("function");
    expect(effectiveCapture(sas, "%sysfunc")).toBe("function");
    expect(effectiveCapture(sas, "%bquote")).toBe("function");
    expect(effectiveCapture(sas, "%scan")).toBe("function");
    expect(effectiveCapture(sas, "substr", "substr(name")).toBe("function");
    expect(effectiveCapture(sas, "symputx", "call symputx")).toBe("function");
    expect(effectiveCapture(sas, "%helper")).toBe("function");

    // Variables, params, option keys, constants, formats, strings, comments, numbers, operators
    expect(effectiveCapture(sas, "indata", "(indata, debug")).toBe("variable.parameter");
    expect(effectiveCapture(sas, "debug", "(indata, debug")).toBe("variable.parameter");
    expect(effectiveCapture(sas, "len_val", "len_val =")).toBe("variable");
    expect(effectiveCapture(sas, "keep", "keep=end_var")).toBe("property");
    expect(effectiveCapture(sas, "&indata", "countw(&indata)")).toBe("constant");
    expect(effectiveCapture(sas, "&n", "%if &n <=")).toBe("constant");
    expect(effectiveCapture(sas, "best12.")).toBe("attribute");
    expect(effectiveCapture(sas, "$20.")).toBe("attribute");
    expect(effectiveCapture(sas, "'nrecs'")).toBe("string");
    expect(effectiveCapture(sas, "42", "total = 42")).toBe("number");
    expect(effectiveCapture(sas, "<=", "&n <=")).toBe("operator");
    expect(effectiveCapture(sas, "eq", "age eq 18")).toBe("operator");
    expect(effectiveCapture(sas, "=", "len_val = substr")).toBe("operator");
    expect(effectiveCapture(sas, "/* block comment */")).toBe("comment");
    expect(effectiveCapture(sas, "%* macro comment;")).toBe("comment");
    expect(effectiveCapture(sas, "** line comment;")).toBe("comment");
  });

  it("highlights FCMP, IMPORT, REPORT, SGPLOT, GTL, and MEANS/FREQ keywords via runtime captures", () => {
    const fcmpAndImport = `
proc fcmp outlib=work.funcs.pkg;
  function bmi(w, h);
    if h <= 0 then return(.);
    return(w / h**2);
  endsub;
  subroutine sub1(x);
    outargs x;
    return;
  endsub;
run;
proc import datafile="a.csv" dbms=csv out=work.imp replace;
  getnames=yes;
  datarow=2;
  guessingrows=max;
run;
proc report data=work.imp nowd;
  column trt val;
  define trt / group;
  compute after trt;
    line '---';
  endcomp;
run;
proc sgplot data=work.imp;
  scatter x=age y=ht;
  xaxis label="Age";
run;
proc template;
  define statgraph my_sg;
    begingraph;
      layout overlay;
        seriesplot x=avisit y=aval;
      endlayout;
    endgraph;
  end;
run;
proc freq data=work.imp;
  tables trt * sex / chisq;
run;
proc means data=work.imp;
  class trt;
  var age;
run;
`;

    for (const [tok, ctx] of [
      ["function", "function bmi"],
      ["endsub", "endsub;"],
      ["subroutine", "subroutine sub1"],
      ["outargs", "outargs x"],
      ["return", "return(.)"],
      ["getnames", "getnames=yes"],
      ["datarow", "datarow=2"],
      ["guessingrows", "guessingrows=max"],
      ["column", "column trt"],
      ["define", "define trt"],
      ["compute", "compute after"],
      ["endcomp", "endcomp;"],
      ["scatter", "scatter x=age"],
      ["xaxis", "xaxis label="],
      ["define", "define statgraph"],
      ["statgraph", "define statgraph"],
      ["begingraph", "begingraph;"],
      ["layout", "layout overlay"],
      ["endlayout", "endlayout;"],
      ["tables", "tables trt"],
      ["class", "class trt"],
      ["var", "var age"],
    ] as const) {
      expect(effectiveCapture(fcmpAndImport, tok, ctx), `keyword ${tok} in '${ctx}'`).toBe("keyword");
    }

    expect(effectiveCapture(fcmpAndImport, "outlib", "outlib=work.funcs.pkg")).toBe("property");
    expect(effectiveCapture(fcmpAndImport, "my_sg", "define statgraph my_sg")).toBe("type");
    expect(effectiveCapture(fcmpAndImport, ".", "return(.)")).toBe("constant.builtin");
  });

  it("highlights date/time/datetime/hex literals, missing values, and labels", () => {
    const sas = `
%macro lbl_test;
  data work.lits;
    d = '01JAN2024'd;
    t = '12:30:00't;
    dt = '01JAN2024:12:30:00'dt;
    hx = '4142'x;
    miss = .;
    goto done;
  done:
  run;
  %goto exit_m;
%exit_m:
  %return;
%mend lbl_test;
`;

    expect(effectiveCapture(sas, "'01JAN2024'd")).toBe("string.special");
    expect(effectiveCapture(sas, "'12:30:00't")).toBe("string.special");
    expect(effectiveCapture(sas, "'01JAN2024:12:30:00'dt")).toBe("string.special");
    expect(effectiveCapture(sas, "'4142'x")).toBe("string.special");
    expect(effectiveCapture(sas, ".", "miss = .;")).toBe("constant.builtin");
    expect(effectiveCapture(sas, "done", "goto done;")).toBe("label");
    expect(effectiveCapture(sas, "%exit_m", "%exit_m:")).toBe("label");
    expect(effectiveCapture(sas, "exit_m", "%goto exit_m;")).toBe("label");
  });

  it("highlights CAS, RSUBMIT, DS2, IML, OPTMODEL, and submit/endsubmit keywords", () => {
    const sas = `
cas mySession;
caslib _all_ assign;
signon remote1;
rsubmit;
  proc print data=sashelp.class; run;
endrsubmit;
signoff remote1;
proc ds2;
  data work.out;
    dcl double x;
    method run();
      x = 1;
    end;
  enddata;
run;
quit;
proc python;
  submit;
print(1)
  ENDSUBMIT;
run;
proc iml;
  start fn(a);
    return(a * 2);
  finish;
quit;
`;
    for (const [tok, ctx] of [
      ["cas", "cas mySession"],
      ["caslib", "caslib _all_"],
      ["signon", "signon remote1"],
      ["rsubmit", "rsubmit;"],
      ["endrsubmit", "endrsubmit;"],
      ["signoff", "signoff remote1"],
      ["dcl", "dcl double"],
      ["method", "method run"],
      ["enddata", "enddata;"],
      ["submit", "submit;"],
      ["ENDSUBMIT", "ENDSUBMIT;"],
      ["start", "start fn"],
      ["finish", "finish;"],
    ] as const) {
      expect(effectiveCapture(sas, tok, ctx), `keyword ${tok}`).toBe("keyword");
    }
    expect(effectiveCapture(sas, "ds2", "proc ds2;")).toBe("constructor");
    expect(effectiveCapture(sas, "python", "proc python;")).toBe("constructor");
    expect(effectiveCapture(sas, "iml", "proc iml;")).toBe("constructor");
  });
});
