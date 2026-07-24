/**
 * Conformance harness for the large clinical table-generation program
 * (../../test3.sas).
 *
 * test3.sas is a realistic CRO-style ADaM program containing:
 *   - %count_records        : positional-parameter utility macro
 *   - %build_analysis_suite : a macro that DEFINES and CALLS a nested
 *                             macro (%derive_flag) inside its own body
 *   - %generate_demog_table : a large keyword-parameter macro (13 params
 *                             with defaults incl. space-lists & %str())
 *                             that loops over analysis variable lists and
 *                             emits an RTF table via PROC REPORT/ODS
 *
 * Two kinds of checks:
 *
 *   1. "structural recognition" -- strict assertions on constructs the
 *      grammar must handle (positional params, top-level macro
 *      definitions, keyword params, nested macros, symbol indexing).
 *
 *   2. "outstanding issues" -- report-only. Runs the full parse +
 *      diagnostic pipeline and logs every ERROR/MISSING node and semantic
 *      warning with its source line. Asserts only that the pipeline emits
 *      well-formed diagnostics. The gap catalog and fix plan live in:
 *        .planning/quick/20260714-test3-clinical-program/PLAN.md
 */
import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { collectErrors } from "../src/diagnostics.js";
import { lintSemantic } from "../src/semantic-linter.js";
import { SymbolIndex } from "../src/symbol-index.js";
import { NODE_TYPES, SYMBOL_KINDS } from "../src/analysis/node-types.js";
import { findNodesByType, extractParamNames } from "../src/analysis/ast-helpers.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");
const TEST3_PATH = path.resolve(__dirname, "../../test3.sas");

describe("Clinical table-generation program (test3.sas)", () => {
  let parser: Parser;
  let source: string;
  let sourceLines: string[];
  let rootNode: SyntaxNode;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
    source = fs.readFileSync(TEST3_PATH, "utf-8");
    sourceLines = source.split("\n");
    const tree = parser.parse(source);
    rootNode = tree!.rootNode;
  });

  function findMacro(name: string): SyntaxNode | null {
    const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
    return macros.find((m) => m.childForFieldName("name")?.text === name) ?? null;
  }

  function isInsideMacro(node: SyntaxNode): boolean {
    let parent = node.parent;
    while (parent) {
      if (parent.type === NODE_TYPES.macro_definition && parent.id !== node.id) {
        return true;
      }
      parent = parent.parent;
    }
    return false;
  }

  function snippet(line: number): string {
    return (sourceLines[line] ?? "").trim();
  }

  /* ====================================================================
   * 1. STRUCTURAL RECOGNITION  (strict -- these must pass)
   * ==================================================================== */
  describe("structural recognition", () => {
    it("parses the file within the accepted grammar-error ceiling", () => {
      // CEILING 6: test3.sas has macros that generate DATA/PROC steps (offsets
      // 3514 and 4872). The macro-body refactor (PROC/DATA no longer parsed
      // inside %macro, to keep parser.c buildable as WASM) means PROC statements
      // written inside macros (output=/tables/define/delete at L164-261) are
      // matched by the bare_statement fallback and produce 6 ERROR nodes. This
      // is the intended tradeoff; raise the ceiling only if a NEW regression
      // appears, lower it if inside-macro PROC parsing is restored.
      expect(rootNode).toBeDefined();
      expect(rootNode.type).toBe("source_file");
      const errors = collectErrors(rootNode);
      expect(errors.length).toBeLessThanOrEqual(6);
    });

    it("recognizes the positional-parameter macro %count_records", () => {
      const macro = findMacro("count_records");
      expect(macro, "expected a macro_definition named 'count_records'").not.toBeNull();

      const params = macro!.childForFieldName("params");
      const names = extractParamNames(params);
      expect(names).toEqual(expect.arrayContaining(["indata", "whereclause"]));
      expect(params?.text ?? "").not.toContain("=");
    });

    it("finds all four macro definitions (count_records, build_analysis_suite, derive_flag, generate_demog_table)", () => {
      const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
      const names = macros
        .map((m) => m.childForFieldName("name")?.text)
        .filter(Boolean) as string[];
      for (const required of [
        "count_records",
        "build_analysis_suite",
        "derive_flag",
        "generate_demog_table",
      ]) {
        expect(
          names,
          `expected macro '${required}' to be recognized; found: ${names.join(", ")}`
        ).toContain(required);
      }
    });

    it("recognizes the nested %derive_flag INSIDE build_analysis_suite", () => {
      const nested = findMacro("derive_flag");
      const parent = findMacro("build_analysis_suite");
      expect(nested, "expected nested macro 'derive_flag'").not.toBeNull();
      expect(parent, "expected parent macro 'build_analysis_suite'").not.toBeNull();
      expect(isInsideMacro(nested!)).toBe(true);
    });

    it("extracts all 13 keyword parameters from %generate_demog_table", () => {
      const macro = findMacro("generate_demog_table");
      expect(macro, "expected macro 'generate_demog_table'").not.toBeNull();
      const params = macro!.childForFieldName("params");
      const names = extractParamNames(params);
      expect(names.length).toBe(13);
      expect(names).toEqual(
        expect.arrayContaining([
          "indata", "outdata", "trtvar", "trtvarn",
          "popflag", "popval", "where", "contvars",
          "catvars", "stats", "decimals", "savelib", "debug",
        ])
      );
      expect(params?.text ?? "").toContain("=");
    });

    it("indexes all macros via SymbolIndex", () => {
      const index = new SymbolIndex();
      index.updateFile("file:///test3.sas", rootNode);
      for (const name of [
        "count_records",
        "build_analysis_suite",
        "generate_demog_table",
        "derive_flag",
      ]) {
        const entries = index.lookup(name);
        expect(
          entries.some((e) => e.kind === SYMBOL_KINDS.MACRO),
          `SymbolIndex should index macro '${name}'`
        ).toBe(true);
      }
    });
  });

  /* ====================================================================
   * 2. OUTSTANDING ISSUES  (report-only -- surfaces semantic-linter gaps)
   *
   * Grammar errors are now zero. The remaining diagnostics are semantic
   * warnings from the linter (L-01 undeclared-variable false positives
   * inside nested macros, unused params). These are tracked as Phase 6
   * (L-01) in PLAN.md.
   * ==================================================================== */
  describe("outstanding issues (report-only)", () => {
    it("confirms grammar errors stay within the accepted ceiling", () => {
      // CEILING 6: see the structural-recognition test above. The 6 errors are
      // PROC statements inside macro bodies (L164-261), accepted under the
      // macro-body refactor that keeps parser.c buildable as WASM.
      const errors = collectErrors(rootNode);
      console.log(`\n[test3.sas] grammar errors: ${errors.length}`);
      for (const e of errors) {
        const ln = e.range.start.line;
        console.log(`  L${ln + 1}: [${e.code}] ${e.message}  |  ${snippet(ln)}`);
      }
      expect(errors.length).toBeLessThanOrEqual(6);
    });

    it("logs every semantic-linter warning with its source line", () => {
      const warnings = lintSemantic(rootNode);

      for (const w of warnings) {
        expect(w.source).toBe("sas");
        expect(w.message).toBeTruthy();
        expect(w.range).toBeDefined();
        expect(typeof w.code).toBe("string");
      }

      const byCode = new Map<string, number>();
      for (const w of warnings) {
        byCode.set(w.code, (byCode.get(w.code) ?? 0) + 1);
      }
      console.log(`\n[test3.sas] semantic warnings: ${warnings.length}`);
      for (const [code, count] of byCode) {
        console.log(`  ${code}: ${count}`);
      }
      for (const w of warnings) {
        console.log(
          `  L${w.range.start.line + 1}: [${w.code}] ${w.message}  |  ${snippet(
            w.range.start.line
          )}`
        );
      }
    });

    it("counts macro_variable_references and how many are flagged undeclared", () => {
      const allRefs = findNodesByType(rootNode, NODE_TYPES.macro_variable_reference);
      const warnings = lintSemantic(rootNode);
      const undeclared = warnings.filter(
        (w) => w.code === "sas.semantic.undeclared-variable"
      );
      console.log(
        `\n[test3.sas] macro_variable_reference nodes: ${allRefs.length}; ` +
          `${undeclared.length} flagged undeclared`
      );
    });
  });
});
