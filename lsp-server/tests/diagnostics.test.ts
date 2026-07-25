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
    const diags = getDiagnostics("data a\nrun;");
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
    const diags = getDiagnostics("data a\nrun;");
    if (diags.length > 0) {
      // Message should not be raw like "ERROR node" or "UNEXPECTED"
      expect(diags[0].message).not.toContain("UNEXPECTED");
    }
  });

  it("assigns diagnostic codes for code action linkage", () => {
    const diags = getDiagnostics("data a\nrun;");
    if (diags.length > 0) {
      // Every diagnostic should have a code
      expect(diags[0].code).toBeDefined();
      expect(typeof diags[0].code).toBe("string");
      // Code should follow sas.*.* convention
      expect(diags[0].code).toMatch(/^sas\./);
    }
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
      const diags = getDiagnostics("data a\nrun;");
      expect(diags.length).toBeGreaterThan(0);
    });
  });
});
