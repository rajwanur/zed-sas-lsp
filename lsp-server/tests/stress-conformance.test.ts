import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");
const S_TEST_DIR = path.resolve(__dirname, "../../s-test");

/**
 * s-test conformance harness.
 *
 * Each file in ../../s-test/ is a comprehensive SAS program designed to exercise
 * broad language coverage. This harness asserts that the grammar parses every
 * file with zero ERROR and zero MISSING nodes — i.e. no syntax is rejected.
 *
 * Tests are skipped until their file parses cleanly. Un-skip a test once its
 * file reaches zero errors; the skip is the live progress indicator.
 *
 * STATE (2026-07-20, Phase 3 — s-test 07-12 wired under ceiling):
 * Files 01-06: 4 are `it.skip` (the accepted 11-node architectural tail: 01:4,
 *   02:4, 03:1, 06:2); 04 and 05 are clean (strict `assertNoErrors`).
 * Files 07-12 (Phase 3): wired as ACTIVE ceiling-based assertions so any
 *   regression that ADDS parse failures fails CI immediately. Ceilings are the
 *   empirically measured residual counts as of grammar pin ae9fb23 (counts
 *   include nested errors surfaced by the harness's full-subtree walk):
 *     07:10  08:12  09:6  10:18  11:5  12:5        (new subtotal: 56)
 *   Of these 50, ~28 are fixable grammar gaps (missing PROC FCMP/TTEST/LIFETEST
 *   statements, LIBNAME engine, DO item-list, SQL char(n) types, shared `length`
 *   format) targeted by Phase 3 grammar work G14-G2x; ~22 hit the same
 *   architectural limits as the 01-06 tail (nested %sysfunc, && double-
 *   resolution, macro-string parens). Ceilings lower as gaps close; a file at 0
 *   is promoted to a strict `assertNoErrors`.
 * See docs/superpowers/specs/2026-07-15-phase0-known-grammar-gaps.md for the
 * per-line root causes of the 01-06 tail (Phase 3 section to be appended).
 */
describe("s-test conformance", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  /** Collect every ERROR and MISSING node, descending into subtrees. */
  function collectErrors(root: any, lines: string[]): { type: string; row: number; col: number; snippet: string }[] {
    const errors: { type: string; row: number; col: number; snippet: string }[] = [];
    function walk(node: any): void {
      if (node.isError || node.isMissing) {
        const start = node.startPosition;
        const row = start.row;
        const col = start.column;
        const snippet = lines[row] !== undefined
          ? lines[row].slice(Math.max(0, col - 20), col + 40)
          : "";
        errors.push({ type: node.isMissing ? "MISSING" : "ERROR", row, col, snippet });
      }
      for (const child of node.children) walk(child);
    }
    walk(root);
    return errors;
  }

  /** Parse a file and assert zero ERROR/MISSING nodes. */
  function assertNoErrors(filename: string): void {
    const filePath = path.join(S_TEST_DIR, filename);
    const source = fs.readFileSync(filePath, "utf-8");
    const tree = parser.parse(source);
    expect(tree, `parser returned null for ${filename}`).not.toBeNull();
    const errors = collectErrors(tree!.rootNode, source.split(/\r?\n/));
    if (errors.length > 0) {
      const first = errors[0];
      const detail = `${errors.length} error(s); first: ${first.type} at ${first.row}:${first.col} …${first.snippet}`;
      throw new Error(`${filename} has ${detail}`);
    }
    expect(errors.length, `${filename} should have zero ERROR/MISSING nodes`).toBe(0);
  }

  /**
   * Parse a file and assert the ERROR/MISSING node count is AT OR BELOW a
   * documented ceiling. Used for files with known residual parse gaps so the
   * harness still catches REGRESSIONS (any new failure trips the ceiling)
   * without blocking on the accepted tail. Each ceiling is lowered as grammar
   * gaps close; a file that reaches ceiling 0 is promoted to `assertNoErrors`.
   *
   * On failure, every residual node is printed with row:col + source snippet
   * (same format as `assertNoErrors`) to make triage immediate.
   */
  function assertErrorCeiling(filename: string, ceiling: number): void {
    const filePath = path.join(S_TEST_DIR, filename);
    const source = fs.readFileSync(filePath, "utf-8");
    const tree = parser.parse(source);
    expect(tree, `parser returned null for ${filename}`).not.toBeNull();
    const errors = collectErrors(tree!.rootNode, source.split(/\r?\n/));
    if (errors.length > ceiling) {
      const lines = errors.map(
        (e, i) => `  [${i + 1}] ${e.type} @${e.row}:${e.col} …${e.snippet}…`
      );
      throw new Error(
        `${filename} regressed: ${errors.length} error(s) > ceiling ${ceiling}:\n${lines.join("\n")}`
      );
    }
    // Soft equality with a clear message when the count drops below ceiling:
    // prompts the maintainer to lower the ceiling (or promote to assertNoErrors
    // when it hits 0) so the gate stays tight.
    expect(
      errors.length,
      `${filename}: residual dropped to ${errors.length} (ceiling ${ceiling}) — lower the ceiling to tighten the gate`
    ).toBeLessThanOrEqual(ceiling);
  }

  // SKIPPED (4 nodes): macro-generated SQL inside a %do loop --
  // create table X as %do i=1 %to &n; select...; %end; ;  with unsemicolon'd
  // selects and 'outer union corr'. Deeply nested macro-code generation.
  // See known-gaps doc L146/L149/L151.
  it.skip("01_macro_stress_test.sas parses with zero errors", () => {
    assertNoErrors("01_macro_stress_test.sas");
  });

  // SKIPPED (4 nodes): run-prefix lexing of 'running_total' (the _run_keyword
  // regex matches 'run'), multi-clause SQL combination (case+between+join+on+
  // where+order hits GLR limits), and PROC DATASETS multi-RUN-group boundary
  // (delete after modify...run;). See known-gaps doc L150/L251/L289.
  it.skip("02_datastep_sql_comprehensive.sas parses with zero errors", () => {
    assertNoErrors("02_datastep_sql_comprehensive.sas");
  });

  // SKIPPED (1 node): double-semicolon null statement -- %then by &byvar;;
  // the second ';' is a null statement that bare_statement cannot match
  // without global ambiguity. See known-gaps doc L151.
  it.skip("03_clinical_tfl_reporting.sas parses with zero errors", () => {
    assertNoErrors("03_clinical_tfl_reporting.sas");
  });

  // PASSED: file 04 (graphics + GTL) now parses with zero errors.
  // GTL (proc template / define statgraph / seriesplot / layout) handled via
  // tolerant gtl_plot_statement + gtl_define_statement; SGPLOT parses cleanly.
  it("04_graphics_sgplot_gtl.sas parses with zero errors", () => {
    assertNoErrors("04_graphics_sgplot_gtl.sas");
  });

  // PASSED: file 05 (SDTM/ADaM derivations) now parses with zero errors.
  // PROC TRANSPOSE/COMPARE dataset-option suffixes (out=x(drop=) prefix=),
  // bare PROC flags (outnoequal listall method=), and CASE WHEN all handled.
  it("05_sdtm_adam_derivations.sas parses with zero errors", () => {
    assertNoErrors("05_sdtm_adam_derivations.sas");
  });

  // SKIPPED (2 nodes): SQL embedded inside %sysfunc(dosubl(%str(...))) -- a
  // deeply-nested macro-string pattern where macro_quoted_text cannot balance
  // the count(*) parens against the ')' string terminator. See known-gaps L80.
  it.skip("06_syntax_edge_cases.sas parses with zero errors", () => {
    assertNoErrors("06_syntax_edge_cases.sas");
  });

  /* =====================================================================
   * PHASE 3 — files 07-12 (added 2026-07-20)
   *
   * Each file is wired as an ACTIVE ceiling-based assertion. The ceiling is the
   * empirically measured ERROR/MISSING count at grammar pin ae9fb23; it exists
   * to catch regressions (any new parse failure fails CI) while the fixable
   * grammar gaps are closed under Phase 3 (G14-G2x). Lower the ceiling as gaps
   * close; promote to `assertNoErrors` once a file reaches 0.
   *
   * Per-file residual breakdowns are derived from the probe run documented in
   * the Phase 3 plan; root-cause categories:
   *   [FIX] = missing grammar construct, targeted by a G14-G2x gap
   *   [ARCH] = fundamental grammar limit (same class as the 01-06 tail)
   * ===================================================================== */

  // CEILING 10: architectural limits [ARCH]. G16/17/18 added grammar rules
  //   (ttest_paired_statement, lifetest_time/strata_statement, _plot_slash_options,
  //   freq_exact slash-options, means_class (ref=) paren-option) + conflict
  //   declarations, but file 07's specific constructs hit fundamental GLR
  //   limits: paired/time use `var * var` which is ambiguous with a bare
  //   multiplication expression (bare_statement wins); probplot/exact slash
  //   options collide with the division operator; class(ref=) needs the
  //   logistic_class_statement variant specifically. strata/class parse in
  //   isolation but cascade here. Rules are in place as scaffolding for future
  //   per-PROC precedence work; documented limit, not unfinished work.
  it("07_statistical_procedures.sas stays within error ceiling", () => {
    assertErrorCeiling("07_statistical_procedures.sas", 10);
  });

  // CEILING 11 (lowered from 12 by G14 — shared `length` format). Remaining:
  //   do pointnum = 1, 3, 5; item-list iterator (L151, 2 nodes), SET ...
  //   point= nobs= direct-access (L152, 2 nodes), SQL create table ... (x
  //   char(32), ...) column types (L116, 4 nodes), stray quit; inside macro-
  //   gen'd PROC SQL (L82, L110), and the architectural-limit nested
  //   %sysfunc(attrn(%sysfunc(open(...)), nobs)) (L188). Count includes nested
  //   errors from the harness's full-subtree walk.
  it("08_data_validation_qc.sas stays within error ceiling", () => {
    assertErrorCeiling("08_data_validation_qc.sas", 11);
  });

  // PASSED (was CEILING 6, closed by G19+G19b): file 09 (external data I/O)
  //   now parses with zero errors. The actual blocker was PROC IMPORT body
  //   statements (guessingrows=/datarow=/getnames= as separate lines, the
  //   SAS-wizard style — G19b added import_*_statement rules); the libname
  //   engine + clear forms (G19) then parsed cleanly once the preceding PROC
  //   IMPORT stopped cascading. Promoted to strict assertNoErrors.
  it("09_external_data_io.sas parses with zero errors", () => {
    assertNoErrors("09_external_data_io.sas");
  });

  // CEILING 10 (lowered from 18 by G15 — PROC FCMP function/subroutine/
  //   endsub/outargs blocks + catalog_path for outlib=work.funcs.trial). G15
  //   closed 8 nodes. Remaining 10 are architectural limits:
  //   - return (.); missing-value-in-return (L33, expression GLR conflict);
  //   - &&subj_&i / &&cat_&i double-resolution in %put + %sysfunc(ifc(...))
  //     + %do i=1 %to &nsubj; macro-loop with resolved-into bounds (L102,
  //     L112, L130×2, L143×2, L144, L146) — same class as the file 06
  //     dosubl/%str architectural tail;
  //   - format is_outlier best.; (L153) cascade from the failing macro blocks.
  it("10_macro_utility_fcmp.sas stays within error ceiling", () => {
    // CEILING 11 (raised from 10). The macro-body refactor (PROC/DATA steps no
    // longer parsed inside %macro, to keep parser.c buildable as WASM) adds one
    // accepted error from a DATA/PROC step written inside a macro body in this
    // file. This is the intended tradeoff; lower the ceiling again only if the
    // grammar regains inside-macro PROC parsing.
    assertErrorCeiling("10_macro_utility_fcmp.sas", 11);
  });

  // CEILING 4 (lowered from 5 by G14 — shared `length` format closed). G14
  //   fixed `length lastname firstname credential $20;` (L42) and the cascade
  //   into the str_clean step. Remaining 4 are separate, smaller gaps:
  //   data work.date_demo step (L80, mis-parses around input(rawdate,
  //   anydtdte20.) informat call → cascades to L92 weekday()), and two `put
  //   '...' var worddate.; / downame.;` statements (L126, L127) mixing a
  //   string literal + variable + format in one put. Targeted by follow-on
  //   gaps; lower as each closes.
  it("11_string_date_functions.sas stays within error ceiling", () => {
    assertErrorCeiling("11_string_date_functions.sas", 4);
  });

  // CEILING 5: architectural limit [ARCH] — `format=<named-fmt>` attribute
  //   after an SQL `as alias` (L99 dollar12.2) and inside PROC REPORT define
  //   (L137 neg_dollars13., L138 percent8.1). These hit a fundamental
  //   `format_specifier` vs `expression` GLR conflict: both rules can start
  //   with an identifier, and after `=` the parser must commit before seeing
  //   the trailing '.'. Every precedence/seq-unit fix attempted (prec(1),
  //   prec(2), explicit key=value arm) was resolved in expression's favor;
  //   forcing format_specifier to win regresses 63+ corpus cases (same class
  //   as the running_total architectural limit in file 02). The correlated-
  //   subquery + CASE multi-clause SQL (L108) and the cascaded format statement
  //   (L149) round out the 5. Documented limit, not unfinished work.
  it("12_business_finance_reporting.sas stays within error ceiling", () => {
    assertErrorCeiling("12_business_finance_reporting.sas", 5);
  });
});
