import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

import { findNodesByType, extractParamNames, findReferencedVars } from "../src/analysis/ast-helpers.js";
import { ScopeTracker } from "../src/analysis/scope-tracker.js";
import { lintSemantic } from "../src/semantic-linter.js";
import { SymbolIndex } from "../src/symbol-index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("AST Helpers and Scope Tracker", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  describe("AST Helpers", () => {
    it("findNodesByType finds all macro_definition nodes", () => {
      const code = `%macro foo(param1);\n  x = &param1;\n%mend foo;\n%macro bar;\n  y = 1;\n%mend;`;
      const tree = parser.parse(code);
      const nodes = findNodesByType(tree!.rootNode, "macro_definition");
      expect(nodes.length).toBe(2);
    });

    it("extractParamNames extracts parameter names from macro_parameters", () => {
      const code = `%macro test(a, b, c=default);\n%mend test;`;
      const tree = parser.parse(code);
      const macros = findNodesByType(tree!.rootNode, "macro_definition");
      expect(macros.length).toBe(1);
      const paramsNode = macros[0].childForFieldName("params");
      const paramNames = extractParamNames(paramsNode);
      expect(paramNames).toEqual(["a", "b", "c"]);
    });

    it("findReferencedVars finds all &var references in a subtree", () => {
      const code = `%macro test(a);\n  x = &a;\n  y = &b;\n%mend test;`;
      const tree = parser.parse(code);
      const macros = findNodesByType(tree!.rootNode, "macro_definition");
      expect(macros.length).toBe(1);
      const bodyNodes = macros[0].children;
      const vars = findReferencedVars(bodyNodes);
      expect(vars.has("a")).toBe(true);
      expect(vars.has("b")).toBe(true);
    });
  });

  describe("ScopeTracker", () => {
    it("tracks %LET declarations", () => {
      const tracker = new ScopeTracker();
      tracker.declareVar("MYVAR", "global");
      expect(tracker.isDeclared("myvar")).toBe(true); // case-insensitive
      expect(tracker.isDeclared("MYVAR")).toBe(true);
      expect(tracker.isDeclared("other")).toBe(false);
    });

    it("tracks macro parameters", () => {
      const tracker = new ScopeTracker();
      tracker.declareParam("param1");
      tracker.declareParam("param2");
      expect(tracker.isDeclared("param1")).toBe(true);
      expect(tracker.isDeclared("PARAM1")).toBe(true); // case-insensitive
    });

    it("handles %GLOBAL declarations", () => {
      const tracker = new ScopeTracker();
      tracker.declareGlobal("gvar1", "gvar2");
      expect(tracker.isDeclared("gvar1")).toBe(true);
      expect(tracker.isDeclared("GVAR2")).toBe(true);
    });

    it("handles %LOCAL declarations", () => {
      const tracker = new ScopeTracker();
      tracker.declareLocal("lvar1");
      expect(tracker.isDeclared("lvar1")).toBe(true);
    });
  });
});

describe("Semantic Linter Rules (DIAG-02)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function getLinterDiagnostics(code: string) {
    const tree = parser.parse(code);
    return lintSemantic(tree!.rootNode, code);
  }

  describe("Undeclared variable detection", () => {
    it("flags undeclared &var reference as Warning", () => {
      const diags = getLinterDiagnostics("data a;\n  x = &undeclared_var;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.undeclared-variable")).toBe(true);
      expect(diags.every(d => d.severity === 2)).toBe(true); // Warning
    });

    it("does NOT flag %LET-declared variable", () => {
      const diags = getLinterDiagnostics("%let myvar = 42;\ndata a;\n  x = &myvar;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.undeclared-variable")).toBe(false);
    });

    it("does NOT flag macro parameter", () => {
      const diags = getLinterDiagnostics("%macro test(p1);\n  x = &p1;\n%mend test;\n");
      expect(diags.some(d => d.code === "sas.semantic.undeclared-variable")).toBe(false);
    });
  });

  describe("Missing %MEND label (D-10)", () => {
    it("flags %MEND without name when %MACRO has a name", () => {
      const diags = getLinterDiagnostics("%macro mymacro;\n  x = 1;\n%mend;\n");
      expect(diags.some(d => d.code === "sas.semantic.missing-mend-label")).toBe(true);
      expect(diags.every(d => d.severity === 2)).toBe(true);
    });

    it("flags %MEND with wrong name", () => {
      const diags = getLinterDiagnostics("%macro mymacro;\n  x = 1;\n%mend wrongname;\n");
      expect(diags.some(d => d.code === "sas.semantic.missing-mend-label")).toBe(true);
    });

    it("does NOT flag %MEND with correct name", () => {
      const diags = getLinterDiagnostics("%macro mymacro;\n  x = 1;\n%mend mymacro;\n");
      expect(diags.some(d => d.code === "sas.semantic.missing-mend-label")).toBe(false);
    });
  });

  describe("Unused macro parameters (D-10)", () => {
    it("flags unused macro parameter", () => {
      const diags = getLinterDiagnostics("%macro test(unused_param);\n  x = 1;\n%mend test;\n");
      expect(diags.some(d => d.code === "sas.semantic.unused-param")).toBe(true);
      expect(diags.every(d => d.severity === 2)).toBe(true);
    });

    it("does NOT flag used macro parameter", () => {
      const diags = getLinterDiagnostics("%macro test(used_param);\n  x = &used_param;\n%mend test;\n");
      expect(diags.some(d => d.code === "sas.semantic.unused-param")).toBe(false);
    });
  });

  describe("Unmatched DO/END (D-10)", () => {
    it("flags unmatched END (no DO)", () => {
      const diags = getLinterDiagnostics("data a;\n  end;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unmatched-end")).toBe(true);
    });

    it("does NOT flag matched DO/END", () => {
      const diags = getLinterDiagnostics("data a;\n  do i = 1 to 10;\n    x = i;\n  end;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unmatched-do" || d.code === "sas.semantic.unmatched-end")).toBe(false);
    });

    it("handles nested DO/END correctly", () => {
      const diags = getLinterDiagnostics("data a;\n  do i = 1 to 10;\n    do j = 1 to 5;\n      x = i * j;\n    end;\n  end;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unmatched-do" || d.code === "sas.semantic.unmatched-end")).toBe(false);
    });
  });

  describe("Severity enforcement (D-12)", () => {
    it("all linter diagnostics use Warning severity", () => {
      const code = "%let x = 1;\ndata a;\n  y = &undeclared;\nrun;\n%macro m(p);\n%mend m;\n";
      const diags = getLinterDiagnostics(code);
      expect(diags.length).toBeGreaterThan(0);
      expect(diags.every(d => d.severity === 2)).toBe(true);
    });
  });

  describe("Unbalanced PROC/RUN/QUIT (Phase 2 — 2C)", () => {
    it("flags a PROC step with no RUN; or QUIT;", () => {
      const diags = getLinterDiagnostics("proc means data=x;\n  var age;\n");
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(true);
    });

    it("does NOT flag a PROC step terminated with RUN;", () => {
      const diags = getLinterDiagnostics("proc means data=x;\n  var age;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(false);
    });

    it("does NOT flag PROC SQL terminated with QUIT;", () => {
      const diags = getLinterDiagnostics("proc sql;\n  select * from x;\nquit;\n");
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(false);
    });

    // Regression: when the PROC body contains a construct the grammar does not
    // fully model, tree-sitter's error recovery pushes the trailing `run;` out
    // as a sibling `run_statement` instead of a direct `run` child. Such steps
    // ARE terminated and must not be flagged.
    it("does NOT flag PROC FORMAT with a %do loop body (run; as sibling)", () => {
      const code = `proc format;
    value outlierfmt
      %do i = 1 %to &nsubj;
        %let lbl = %sysfunc(ifc(&&cat_&i = Obese, High Risk, Standard));
        &i = "&lbl"
      %end;
      other = 'N/A';
  run;
`;
      const diags = getLinterDiagnostics(code);
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(false);
    });

    it("does NOT flag a one-line PROC PRINT with a FORMAT statement (run; as sibling)", () => {
      const code = `proc print data=work.subjects; format is_outlier best.; run;\n`;
      const diags = getLinterDiagnostics(code);
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(false);
    });
  });

  describe("Deprecated/footgun syntax (Phase 2 — 2C)", () => {
    it("flags options obs=0", () => {
      const diags = getLinterDiagnostics("options obs=0;\n");
      expect(diags.some(d => d.code === "sas.semantic.deprecated-syntax")).toBe(true);
    });

    it("does NOT flag options obs=1 (a normal value)", () => {
      const diags = getLinterDiagnostics("options obs=1;\n");
      expect(diags.some(d => d.code === "sas.semantic.deprecated-syntax")).toBe(false);
    });
  });

  describe("Naming-convention checks (Phase 2 — 2C)", () => {
    it("flags a reserved word used as a dataset name", () => {
      // _N_ as a dataset name is a reserved-word collision.
      const diags = getLinterDiagnostics("data _n_;\n  x = 1;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.naming-convention")).toBe(true);
    });

    it("flags a reserved word used as a variable name", () => {
      const diags = getLinterDiagnostics("data a;\n  _error_ = 1;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.naming-convention")).toBe(true);
    });

    it("does NOT flag ordinary names", () => {
      const diags = getLinterDiagnostics("data work.patients;\n  age = 18;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.naming-convention")).toBe(false);
    });
  });

  describe("Unreachable code after run; (Phase 2 — 2C)", () => {    it("flags statements after run; within a step", () => {
      // A statement that the grammar keeps inside the step after the run token
      // is unreachable. Construct a case the parser keeps within the step.
      // (Most real-world cases: a stray assignment after run; before the next step.)
      const diags = getLinterDiagnostics("data a;\n  x = 1;\nrun;\n  y = 2;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unreachable-after-run")).toBe(true);
    });

    it("does NOT flag code when run; is the last statement", () => {
      const diags = getLinterDiagnostics("data a;\n  x = 1;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unreachable-after-run")).toBe(false);
    });
  });

  /* ====================================================================
   * Phase 3 — constructs from s-test files 07-12 (G14-G21)
   *
   * These exercise the new grammar rules to ensure the linter produces no
   * FALSE POSITIVES on valid Phase-3 syntax (FCMP blocks, IMPORT body
   * statements, libname engine form, shared-format length) and still catches
   * genuine issues. The grammar now parses these, so the linter walks real
   * named nodes instead of ERROR subtrees.
   * ==================================================================== */
  describe("Phase 3 constructs (G14-G21)", () => {
    it("does NOT flag a valid PROC FCMP function block (G15)", () => {
      const code = `proc fcmp outlib=work.funcs.trial;
  function bmi_calc(weight_kg, height_m);
    return (weight_kg);
  endsub;
run;
`;
      const diags = getLinterDiagnostics(code);
      // The FCMP block should produce no unbalanced-proc-run (terminated by run;)
      // and no naming-convention hits on the 3-part outlib path.
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(false);
    });

    it("does NOT flag valid PROC IMPORT wizard body statements (G19)", () => {
      const code = `proc import datafile="x.csv" out=work.x dbms=csv replace;
  guessingrows=200;
  datarow=2;
  getnames=yes;
run;
`;
      const diags = getLinterDiagnostics(code);
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(false);
    });

    it("does NOT flag the libname engine + clear forms (G19)", () => {
      const code = `libname xlout xlsx "workbook.xlsx";
libname xlout clear;
`;
      const diags = getLinterDiagnostics(code);
      expect(diags).toHaveLength(0);
    });

    it("does NOT flag shared-format length statements (G14)", () => {
      // `length a b c $20;` — the $20 applies to all three names. The linter
      // should not misread this as an undeclared variable or naming issue.
      const code = `data work.d;
  length lastname firstname credential $20;
  x = 1;
run;
`;
      const diags = getLinterDiagnostics(code);
      expect(diags.some(d => d.code === "sas.semantic.naming-convention")).toBe(false);
    });

    it("flags an unbalanced PROC FCMP missing its run; (G15)", () => {
      const code = `proc fcmp outlib=work.funcs.trial;
  function f(x);
    return (x);
  endsub;
`;
      const diags = getLinterDiagnostics(code);
      expect(diags.some(d => d.code === "sas.semantic.unbalanced-proc-run")).toBe(true);
    });
  });

  describe("Per-proc option validation (Phase 3)", () => {
    it("flags an invalid COPY option", () => {
      const diags = getLinterDiagnostics("proc copy bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag a valid COPY option (in/out/memtype)", () => {
      const diags = getLinterDiagnostics("proc copy in=work out=staging memtype=data;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid CPORT option", () => {
      const diags = getLinterDiagnostics("proc cport bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid CPORT options (library/file/memtype)", () => {
      const diags = getLinterDiagnostics("proc cport library=work file=x memtype=data;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid CIMPORT option", () => {
      const diags = getLinterDiagnostics("proc cimport bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid CIMPORT options (library/file/memtype)", () => {
      const diags = getLinterDiagnostics("proc cimport library=work file=x.ptx memtype=data;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid CIMPORT abbreviation options (lib/cat/ds/mt)", () => {
      // lib/cat/ds/mt are CIMPORT-specific abbreviations of library/catalog/data/memtype.
      const diags = getLinterDiagnostics("proc cimport lib=work cat=catalog ds=data mt=data;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid SORT option", () => {
      const diags = getLinterDiagnostics("proc sort bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid SORT options (data/out/nodupkey/dupout)", () => {
      const diags = getLinterDiagnostics("proc sort data=mydata out=sorted dupout=dups nodupkey;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid DATASETS option", () => {
      const diags = getLinterDiagnostics("proc datasets bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid DATASETS options (lib/nolist/kill/memtype)", () => {
      const diags = getLinterDiagnostics("proc datasets lib=work nolist kill memtype=data;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid APPEND option", () => {
      const diags = getLinterDiagnostics("proc append bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid APPEND options (base/data/force/nowarn)", () => {
      const diags = getLinterDiagnostics("proc append base=master data=adds force nowarn;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid STANDARD option", () => {
      const diags = getLinterDiagnostics("proc standard bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid STANDARD options (data/mean/std/m/s/vardef)", () => {
      const diags = getLinterDiagnostics("proc standard data=x mean=100 std=15 m=50 s=10 vardef=DF;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid PRINTTO option", () => {
      const diags = getLinterDiagnostics("proc printto bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid PRINTTO options (file/log/print/name/label/unit/new)", () => {
      const diags = getLinterDiagnostics("proc printto file='o.lst' log='o.log' print='o.prn' name=foo label='r1' unit=2 new;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid TRANSPOSE option", () => {
      const diags = getLinterDiagnostics("proc transpose bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid TRANSPOSE options (data/out/prefix/suffix/name/label/delim/delimiter/let)", () => {
      const diags = getLinterDiagnostics("proc transpose data=work.in out=work.out prefix=col suffix=_v name=n label='r' delim=',' delimiter='|' let;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid CONTENTS option", () => {
      const diags = getLinterDiagnostics("proc contents bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid CONTENTS options (data/out/out2/memtype/mt/mtype/order/centiles/varnum/details/nodetails/nods/noprint/short)", () => {
      const diags = getLinterDiagnostics("proc contents data=work.in out=work.out out2=work.o2 memtype=data mt=view mtype=catalog order=varnum centiles=4 varnum details nodetails nods noprint short;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid COMPARE option", () => {
      const diags = getLinterDiagnostics("proc compare bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid COMPARE options (base/compare/data/out/b/c/m single-letter + noprint/allvars)", () => {
      const diags = getLinterDiagnostics("proc compare base=work.a compare=work.b data=work.c out=work.d b=work.e c=work.f m=exact maxprint=10 noprint allvars;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid FREQ option", () => {
      const diags = getLinterDiagnostics("proc freq bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid FREQ options (data/order/compress/nlevels/formchar + noprint/page)", () => {
      const diags = getLinterDiagnostics("proc freq data=work.a order=freq compress=yes nlevels=10 formchar='|' noprint page;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid OPTIONS option", () => {
      const diags = getLinterDiagnostics("proc options bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid OPTIONS options (option/group/define/value + long/short/expand flags)", () => {
      const diags = getLinterDiagnostics("proc options option=linesize group=MEMORY define=value long short expand;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid PRINT option", () => {
      const diags = getLinterDiagnostics("proc print bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid PRINT options (data=/n=/obs=/round=/width=/heading=/label + noobs/uniform/double flags + single-letter d/l/n/r/s)", () => {
      const diags = getLinterDiagnostics("proc print data=sashelp.class n=5 obs=10 round=0.01 width=full heading=both label noobs uniform double split='*' style rows=page d=foo l r s;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid MEANS option", () => {
      const diags = getLinterDiagnostics("proc means bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag valid MEANS options (data=/maxdec=/n/mean/std/p25/median/q1/q3/clm + noprint flag)", () => {
      const diags = getLinterDiagnostics("proc means data=work.in maxdec=2 n mean std p25 p50 p75 median q1 q3 clm noprint;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    // --- Phase D (Tasks 23-42): 19 STAT/GRAPH PROCs ---

    it("flags an invalid REG option", () => {
      const diags = getLinterDiagnostics("proc reg bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid REG options", () => {
      const diags = getLinterDiagnostics("proc reg all=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid GLM option", () => {
      const diags = getLinterDiagnostics("proc glm bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid GLM options", () => {
      const diags = getLinterDiagnostics("proc glm alpha=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid MIXED option", () => {
      const diags = getLinterDiagnostics("proc mixed bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid MIXED options", () => {
      const diags = getLinterDiagnostics("proc mixed absolute=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid ANOVA option", () => {
      const diags = getLinterDiagnostics("proc anova bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid ANOVA options", () => {
      const diags = getLinterDiagnostics("proc anova data=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid PHREG option", () => {
      const diags = getLinterDiagnostics("proc phreg bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid PHREG options", () => {
      const diags = getLinterDiagnostics("proc phreg alpha=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid GENMOD option", () => {
      const diags = getLinterDiagnostics("proc genmod bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid GENMOD options", () => {
      const diags = getLinterDiagnostics("proc genmod data=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid FACTOR option", () => {
      const diags = getLinterDiagnostics("proc factor bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid FACTOR options", () => {
      const diags = getLinterDiagnostics("proc factor all=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid PRINCOMP option", () => {
      const diags = getLinterDiagnostics("proc princomp bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid PRINCOMP options", () => {
      const diags = getLinterDiagnostics("proc princomp cov=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid LOGISTIC option", () => {
      const diags = getLinterDiagnostics("proc logistic bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid LOGISTIC options", () => {
      const diags = getLinterDiagnostics("proc logistic alpha=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid TTEST option", () => {
      const diags = getLinterDiagnostics("proc ttest bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid TTEST options", () => {
      const diags = getLinterDiagnostics("proc ttest alpha=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid LIFETEST option", () => {
      const diags = getLinterDiagnostics("proc lifetest bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid LIFETEST options", () => {
      const diags = getLinterDiagnostics("proc lifetest aalen=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid UNIVARIATE option", () => {
      const diags = getLinterDiagnostics("proc univariate bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid UNIVARIATE options", () => {
      const diags = getLinterDiagnostics("proc univariate all=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid SGPLOT option", () => {
      const diags = getLinterDiagnostics("proc sgplot bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid SGPLOT options", () => {
      const diags = getLinterDiagnostics("proc sgplot aspect=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid GPLOT option", () => {
      const diags = getLinterDiagnostics("proc gplot bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid GPLOT options", () => {
      const diags = getLinterDiagnostics("proc gplot anno=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid FORMAT option", () => {
      const diags = getLinterDiagnostics("proc format bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid FORMAT options", () => {
      const diags = getLinterDiagnostics("proc format casfmtlib=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid FCMP option", () => {
      const diags = getLinterDiagnostics("proc fcmp bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid FCMP options", () => {
      const diags = getLinterDiagnostics("proc fcmp data=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid SQL option", () => {
      const diags = getLinterDiagnostics("proc sql bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid SQL options", () => {
      const diags = getLinterDiagnostics("proc sql _method=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid REPORT option", () => {
      const diags = getLinterDiagnostics("proc report bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid REPORT options", () => {
      const diags = getLinterDiagnostics("proc report bypageno=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("flags an invalid TABULATE option", () => {
      const diags = getLinterDiagnostics("proc tabulate bogusopt=x;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });
    it("does not flag valid TABULATE options", () => {
      const diags = getLinterDiagnostics("proc tabulate alpha=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("validates PROC options inside %macro bodies", () => {
      const code = "%macro m;\nproc copy bogusopt=x;\nrun;\n%mend;\n";
      const diags = getLinterDiagnostics(code);
      expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("does not flag unknown proc (empty schema => no false positives)", () => {
      const diags = getLinterDiagnostics("proc totallyunknownproc foo=bar;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });

    it("never flags union-whitelisted options even if proc unknown", () => {
      // 'data' is in the union (valid in many procs).
      const diags = getLinterDiagnostics("proc totallyunknownproc data=x;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
    });
  });

  // Regression: an identifier that prefixes a control keyword (`dow` -> `do`)
  // lexes as `do` + `w` and collapses into an ERROR node. The linter must NOT
  // report this as an unmatched DO block (the variable is not a loop opener).
  describe("Keyword-prefix false-positive suppression (Issue: dow variable)", () => {
    it("does NOT flag `dow = ...;` as an unmatched DO block", () => {
      const diags = getLinterDiagnostics("data a;\n  dow = dayofweek;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.unmatched-do")).toBe(true);
    });
    it("does NOT flag `iff = 2;` (if-prefix variable)", () => {
      const diags = getLinterDiagnostics("data a;\n  iff = 2;\nrun;\n");
      expect(diags.every(d => d.code !== "sas.semantic.unmatched-do")).toBe(true);
    });
    it("STILL flags a genuine unmatched DO (no END)", () => {
      const diags = getLinterDiagnostics("data a;\n  do i = 1 to 5;\n    x = i;\nrun;\n");
      expect(diags.some(d => d.code === "sas.semantic.unmatched-do")).toBe(true);
    });
  });

  it("produces zero diagnostics for valid SAS code", () => {
    const code = `%let myvar = 42;
%macro test(param1);
  data a;
    x = &myvar;
    y = &param1;
    do i = 1 to 10;
      z = i;
    end;
  run;
%mend test;`;
    const diags = getLinterDiagnostics(code);
    expect(diags).toHaveLength(0);
  });

  describe("Phase 3 semantic precision & false-positive elimination", () => {
    it("produces zero semantic warnings across s-test files (except real AHRQ 'OR' naming-convention)", () => {
      const repoRoot = path.resolve(__dirname, "../..");
      const targets = fs
        .readdirSync(path.join(repoRoot, "s-test"))
        .filter(f => f.endsWith(".sas"))
        .sort()
        .map(f => path.join(repoRoot, "s-test", f));

      expect(targets.length).toBeGreaterThanOrEqual(26);
      for (const filePath of targets) {
        const base = path.basename(filePath);
        const src = fs.readFileSync(filePath, "utf8");
        const tree = parser.parse(src);
        const ws = lintSemantic(tree!.rootNode, src);
        if (base === "25_ahrq_meps_exercise3b.sas") {
          const unexpected = ws.filter(
            w => w.code !== "sas.semantic.naming-convention" || !w.message.includes("'OR'"),
          );
          expect(unexpected, `${base} had unexpected warnings: ${JSON.stringify(unexpected.map(w => w.message))}`).toEqual([]);
        } else if (base === "17_comprehensive_sales_analytics.sas") {
          // Real bug caught by v0.4.0 single-quoted-macro-ref rule:
          // `values ('&g_program', "&run_stamp", ...)` at line 1317.
          const unexpected = ws.filter(
            w => w.code !== "sas.semantic.single-quoted-macro-ref" || w.range.start.line !== 1317,
          );
          expect(unexpected, `${base} had unexpected warnings: ${JSON.stringify(unexpected.map(w => w.message))}`).toEqual([]);
          expect(ws.some(w => w.code === "sas.semantic.single-quoted-macro-ref")).toBe(true);
        } else {
          expect(ws, `${base} had unexpected warnings: ${JSON.stringify(ws.map(w => w.message))}`).toEqual([]);
        }
      }
    });

    it("eliminates false positives on clinical-program.sas (0 undeclared-variable, 0 invalid-proc-option)", () => {
      const test3Path = path.resolve(__dirname, "./fixtures/clinical-program.sas");
      const src = fs.readFileSync(test3Path, "utf8");
      const tree = parser.parse(src);
      const ws = lintSemantic(tree!.rootNode, src);
      expect(ws.filter(w => w.code === "sas.semantic.undeclared-variable")).toHaveLength(0);
      expect(ws.filter(w => w.code === "sas.semantic.invalid-proc-option")).toHaveLength(0);
      expect(ws.map(w => w.code)).toEqual([
        "sas.semantic.unused-param",
        "sas.semantic.unused-param",
        "sas.semantic.unused-param",
      ]);
    });

    it("isolates nested macro scopes while inheriting outer scope", () => {
      const validNested = `
%macro outer(a);
  %let outer_local = &a;
  %macro inner(b);
    %put &a &outer_local &b;
  %mend inner;
  %inner(2);
%mend outer;
`;
      expect(getLinterDiagnostics(validNested)).toEqual([]);

      // Inner local/param does NOT leak back out to outer macro
      const leakedInner = `
%macro outer(a);
  %let x = &a;
  %macro inner(inner_only);
    %local inner_local;
    %let inner_local = 1;
    %put &inner_only &inner_local;
  %mend inner;
  %put &inner_local;
%mend outer;
`;
      const diags = getLinterDiagnostics(leakedInner);
      expect(diags.some(d => d.code === "sas.semantic.undeclared-variable" && d.message.includes("inner_local"))).toBe(true);
    });

    it("handles %GLOBAL inside macro, SQL INTO :var, CALL SYMPUTX, %do loops, SYSPBUFF, &&, %nrstr, REPORT options, and dataset options", () => {
      const code = `
%macro set_g;
  %global gvar;
  %let gvar = 1;
%mend set_g;

%macro pbuf / parmbuff;
  %put &syspbuff &gvar;
%mend pbuf;

proc sql noprint;
  select count(*) into :nobs from sashelp.class;
quit;

data _null_;
  call symputx('dynvar', 1, 'G');
run;

%macro run_it(title_txt);
  title "&title_txt";
  %do i = 1 %to &nobs;
    %let msg = %nrstr(text && literal);
    %put &dynvar &&row_&i &msg;
  %end;
  proc report data=sashelp.class(keep=name age) nowd headline headskip;
    column name age;
  run;
%mend run_it;
`;
      expect(getLinterDiagnostics(code)).toEqual([]);
    });

    it("suggests quit; for interactive PROCs (e.g. GLM) without RUN;/QUIT;", () => {
      const diags = getLinterDiagnostics("proc glm data=sashelp.class;\n  class sex;\n  model weight = sex;\n");
      const unbalanced = diags.find(d => d.code === "sas.semantic.unbalanced-proc-run");
      expect(unbalanced).toBeDefined();
      expect((unbalanced!.data as { terminator?: string })?.terminator).toBe("quit;");
    });

    it("accepts PROC CONTENTS position, PROC REPORT style overrides, and ODS OUTPUT inside PROCs", () => {
      const code = `
proc contents data=sashelp.class position short nods;
run;

proc report data=sashelp.class nowd style(header)=[backgroundcolor=navy foreground=white fontweight=bold];
  column sex age;
run;

proc glimmix data=work.clin;
  class trt;
  model resp = trt / dist=binary;
  ods output LSMeans=work.lsm;
run;
`;
      expect(getLinterDiagnostics(code)).toEqual([]);
    });

    it("does NOT false-positive duplicate-macro on Windows URIs when %mend includes macro name", () => {
      const code = `%macro commented_demo;\n  %* macro comment;\n  %put NOTE: inside commented_demo;\n%mend commented_demo;\n%commented_demo;\n`;
      const rawUri = "file:///D:/Work/zed-sas-lsp/s-test/06_syntax_edge_cases.sas";
      const tree = parser.parse(code);
      const index = new SymbolIndex();
      index.updateFile(rawUri, tree!.rootNode, code);

      const diags = lintSemantic(tree!.rootNode, code, index, { uri: rawUri });
      expect(diags.filter(d => d.code === "sas.semantic.duplicate-macro")).toEqual([]);
      expect(diags.filter(d => d.code === "sas.semantic.missing-mend-label")).toEqual([]);
    });

    it("still flags genuine duplicate-macro across different Windows URIs or lines", () => {
      const code = `%macro dup_demo;\n  %put hi;\n%mend dup_demo;\n`;
      const uriA = "file:///D:/a.sas";
      const uriB = "file:///D:/b.sas";
      const treeA = parser.parse(code);
      const treeB = parser.parse(code);
      const index = new SymbolIndex();
      index.updateFile(uriA, treeA!.rootNode, code);
      index.updateFile(uriB, treeB!.rootNode, code);

      const crossFileDiags = lintSemantic(treeA!.rootNode, code, index, { uri: uriA });
      const crossDup = crossFileDiags.filter(d => d.code === "sas.semantic.duplicate-macro");
      expect(crossDup).toHaveLength(1);
      expect(crossDup[0].relatedInformation?.[0].location.uri).toBe("file:///d%3A/b.sas");

      const sameFileCode = `%macro dup_same;\n  %put 1;\n%mend dup_same;\n%macro dup_same;\n  %put 2;\n%mend dup_same;\n`;
      const sameTree = parser.parse(sameFileCode);
      const sameIndex = new SymbolIndex();
      sameIndex.updateFile(uriA, sameTree!.rootNode, sameFileCode);
      const sameFileDiags = lintSemantic(sameTree!.rootNode, sameFileCode, sameIndex, { uri: uriA });
      expect(sameFileDiags.filter(d => d.code === "sas.semantic.duplicate-macro").length).toBe(2);
    });

    it("does NOT emit undeclared-variable or implicit-global-let for dynamic %let ok&pi. and into :ok&pi.", () => {
      const code = `%macro dyn_let(n=3);
  %local pi;
  %do pi = 1 %to &n.;
    %let ok&pi. = 0;
  %end;
  proc sql noprint;
    %do pi = 1 %to &n.;
      select count(*) into :ok&pi. from inv_adsl;
    %end;
  quit;
%mend dyn_let;
`;
      const tree = parser.parse(code);
      const diags = lintSemantic(tree!.rootNode, code, undefined, {
        rulesConfig: { "implicit-global-let": "warning" },
      });
      expect(diags.filter(d => d.code === "sas.semantic.undeclared-variable")).toEqual([]);
      expect(diags.filter(d => d.code === "sas.semantic.implicit-global-let")).toEqual([]);
    });
  });
});
