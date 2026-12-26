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
 * broad language coverage (including real-world Veramed macro code). This harness
 * asserts that the grammar parses every single file with zero ERROR and zero
 * MISSING nodes — i.e., no valid SAS syntax is rejected anywhere across 01–13.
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

  it("01_macro_stress_test.sas parses with zero errors", () => {
    assertNoErrors("01_macro_stress_test.sas");
  });

  it("02_datastep_sql_comprehensive.sas parses with zero errors", () => {
    assertNoErrors("02_datastep_sql_comprehensive.sas");
  });

  it("03_clinical_tfl_reporting.sas parses with zero errors", () => {
    assertNoErrors("03_clinical_tfl_reporting.sas");
  });

  it("04_graphics_sgplot_gtl.sas parses with zero errors", () => {
    assertNoErrors("04_graphics_sgplot_gtl.sas");
  });

  it("05_sdtm_adam_derivations.sas parses with zero errors", () => {
    assertNoErrors("05_sdtm_adam_derivations.sas");
  });

  it("06_syntax_edge_cases.sas parses with zero errors", () => {
    assertNoErrors("06_syntax_edge_cases.sas");
  });

  it("07_statistical_procedures.sas parses with zero errors", () => {
    assertNoErrors("07_statistical_procedures.sas");
  });

  it("08_data_validation_qc.sas parses with zero errors", () => {
    assertNoErrors("08_data_validation_qc.sas");
  });

  it("09_external_data_io.sas parses with zero errors", () => {
    assertNoErrors("09_external_data_io.sas");
  });

  it("10_macro_utility_fcmp.sas parses with zero errors", () => {
    assertNoErrors("10_macro_utility_fcmp.sas");
  });

  it("11_string_date_functions.sas parses with zero errors", () => {
    assertNoErrors("11_string_date_functions.sas");
  });

  it("12_business_finance_reporting.sas parses with zero errors", () => {
    assertNoErrors("12_business_finance_reporting.sas");
  });

  it("13_dominolab_macro1.sas parses with zero errors", () => {
    assertNoErrors("13_dominolab_macro1.sas");
  });

  it("14_ods_styles_templates.sas parses with zero errors", () => {
    assertNoErrors("14_ods_styles_templates.sas");
  });

  it("15_sas_graph_and_gtl.sas parses with zero errors", () => {
    assertNoErrors("15_sas_graph_and_gtl.sas");
  });

  it("16_advanced_procs_cas_connect_ds2.sas parses with zero errors", () => {
    assertNoErrors("16_advanced_procs_cas_connect_ds2.sas");
  });
});
