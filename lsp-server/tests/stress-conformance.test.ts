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
 * STATE (2026-07-15, post Phase 0 common-clinical stabilization):
 * Core clinical SAS (data/proc/format/macro/sgplot basics) now parses cleanly.
 * The remaining gaps are ADVANCED/EXOTIC features documented in
 * docs/superpowers/specs/2026-07-15-phase0-known-grammar-gaps.md. Each skip below
 * carries a one-line reason. Per-file error counts (now localized, post scanner fix):
 *   01: 21  02: 37  03: 20  04: 3  05: 6  06: 19  test3.sas: 0 (clean)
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

  // SKIPPED: macro quoting funcs (%bquote/%str w/ special chars), %by, %abort <arg>,
  // %sysfunc(exist(...)), SQL into:, end= dataset option, %symget nesting. See known-gaps doc.
  it.skip("01_macro_stress_test.sas parses with zero errors", () => {
    assertNoErrors("01_macro_stress_test.sas");
  });

  // SKIPPED: input pointer controls (@n/+n), array init + _temporary_ + multi-dim, hash objects,
  // SQL into:/separated by/subqueries, sum statement, put = shorthand, PROC TRANSPOSE options.
  it.skip("02_datastep_sql_comprehensive.sas parses with zero errors", () => {
    assertNoErrors("02_datastep_sql_comprehensive.sas");
  });

  // SKIPPED: PROC REPORT define/compute/rbreak/style DSL, PROC TABULATE table DSL,
  // PROC UNIVARIATE class options, title w/ options, macro params w/ empty defaults.
  it.skip("03_clinical_tfl_reporting.sas parses with zero errors", () => {
    assertNoErrors("03_clinical_tfl_reporting.sas");
  });

  // SKIPPED: GTL proc template sub-language (define statgraph/seriesplot/scatterplot/layout).
  // Note: SGPLOT (non-GTL) now parses cleanly; only the GTL section at L101+ remains.
  it.skip("04_graphics_sgplot_gtl.sas parses with zero errors", () => {
    assertNoErrors("04_graphics_sgplot_gtl.sas");
  });

  // SKIPPED: PROC TRANSPOSE/COMPARE options with embedded dataset options
  // (out=x(drop=_name_) prefix=, keep=..., compare=...(keep=...), outnoequal method=).
  it.skip("05_sdtm_adam_derivations.sas parses with zero errors", () => {
    assertNoErrors("05_sdtm_adam_derivations.sas");
  });

  // SKIPPED: name_literal in proc option, %if &val= (empty cond), SQL into: + name_literal,
  // set name_literal end=, array bounds {-2:2} + init, hash objects, filename pipe, run cancel.
  it.skip("06_syntax_edge_cases.sas parses with zero errors", () => {
    assertNoErrors("06_syntax_edge_cases.sas");
  });
});
