import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Phase 3 (G15-G19) highlight-coverage gate.
 *
 * The existing query-files.test.ts validates that every node-type token
 * referenced in the .scm files is a real grammar node (catches typos). It does
 * NOT assert that new grammar node types added by Phase B actually receive a
 * highlight capture — a new node can parse correctly yet go entirely
 * unhighlighted if no .scm rule targets it.
 *
 * This test closes that gap for the Phase 3 grammar additions: for each new
 * named node type introduced by G14-G21, assert that either (a) the node type
 * is captured by name in highlights.scm, or (b) the statement's leading
 * keyword is captured as a literal (the robust pattern documented in
 * highlights.scm for PROC statements whose GLR routing varies).
 *
 * This catches the silent-unhighlight regression: adding a PROC FCMP rule
 * without a `function`/`subroutine`/`endsub` keyword capture would leave real
 * SAS code unhighlighted with no test failure.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANG_DIR = path.resolve(__dirname, "../../languages/sas");
const HIGHLIGHTS_SCM = fs.readFileSync(path.join(LANG_DIR, "highlights.scm"), "utf8");

/**
 * The new grammar node types introduced by Phase 3 (G14-G21), each paired with
 * the leading keyword(s) that highlights.scm should capture as @keyword. The
 * keyword form is the robust one per the highlights.scm comment (GLR routing
 * varies, but the keyword token is always present).
 */
const PHASE3_CONSTRUCTS: Array<{ nodeType: string; keywords: string[] }> = [
  // G15 — PROC FCMP DSL
  { nodeType: "fcmp_function_block", keywords: ["function", "endsub"] },
  { nodeType: "fcmp_subroutine_block", keywords: ["subroutine", "endsub"] },
  { nodeType: "fcmp_return_statement", keywords: ["return"] },
  { nodeType: "fcmp_outargs_statement", keywords: ["outargs"] },
  // G15 — catalog_path (3-part lib.dataset.member). NOTE: outlib is a
  // proc_option_key, NOT a standalone anonymous token, so it cannot be
  // captured as "outlib" @keyword — doing so makes Zed reject the query.
  { nodeType: "catalog_path", keywords: [] },
  // G19 — PROC IMPORT wizard body statements (named nodes replace bare_statement)
  { nodeType: "import_getnames_statement", keywords: ["getnames"] },
  { nodeType: "import_datarow_statement", keywords: ["datarow"] },
  { nodeType: "import_guessingrows_statement", keywords: ["guessingrows"] },
];

describe("Phase 3 highlight coverage (G14-G21)", () => {
  it("highlights.scm captures the keyword for every new Phase 3 node type", () => {
    const missing: Array<{ nodeType: string; missingKeywords: string[] }> = [];
    for (const { nodeType, keywords } of PHASE3_CONSTRUCTS) {
      const missingKeywords = keywords.filter(
        kw => !HIGHLIGHTS_SCM.includes(`"${kw}" @keyword`) &&
              !HIGHLIGHTS_SCM.includes(`"${kw}" @function`)
      );
      if (missingKeywords.length > 0) {
        missing.push({ nodeType, missingKeywords });
      }
    }
    expect(
      missing,
      `These Phase 3 node types have no keyword capture in highlights.scm (a new grammar node parsing correctly but going unhighlighted):\n${
        missing.map(m => `  - ${m.nodeType}: missing ${m.missingKeywords.map(k => `"${k}"`).join(", ")}`).join("\n")
      }`
    ).toEqual([]);
  });

  it("the FCMP keyword block is present and captures valid anonymous tokens (G15)", () => {
    // The Phase 3 keyword block documents which PROCs it covers. Asserting the
    // block exists catches accidental removal during future .scm edits.
    expect(HIGHLIGHTS_SCM).toContain("PROC FCMP / TTEST / LIFETEST");
    // Only keywords that are registered anonymous token types in the grammar
    // can be captured. paired/time/strata are NOT (GLR routing registers no
    // anonymous token), so they must NOT appear here — see the regression test
    // below (literal captures must be valid node types).
    for (const kw of ["function", "subroutine", "endsub", "outargs"]) {
      expect(HIGHLIGHTS_SCM, `keyword "${kw}" should be captured`).toContain(`"${kw}" @keyword`);
    }
  });

  /**
   * CRITICAL REGRESSION GUARD. Zed's query loader treats a bare `"word"` in an
   * .scm file as a reference to an anonymous node type. If `word` is not a
   * registered anonymous token in the grammar, Zed rejects the ENTIRE highlights
   * query with "Invalid node type" — which disables ALL SAS highlighting and
   * prevents the language (and its LSP) from loading at all.
   *
   * This was the root cause of the post-merge "extension installed but not
   * highlighting" bug: Phase C added "paired"/"time"/"strata"/"outlib"/"cmplib"
   * literal captures whose grammar rules don't register anonymous tokens.
   */
  it("every literal \"word\" capture references a valid grammar node type", () => {
    const NODE_TYPES_PATH = path.resolve(__dirname, "../../grammars/sas/src/node-types.json");
    const raw = JSON.parse(fs.readFileSync(NODE_TYPES_PATH, "utf8")) as Array<{ type: string; named: boolean }>;
    const anon = new Set(raw.filter(e => !e.named).map(e => e.type));
    const named = new Set(raw.filter(e => e.named).map(e => e.type));

    // Extract every `"token"` literal that appears as a query pattern start
    // (a line whose non-comment content is a quoted string + capture).
    const codeOnly = HIGHLIGHTS_SCM.replace(/;.*$/gm, ""); // strip scm comments
    const literalCaptures = Array.from(codeOnly.matchAll(/^[\s]*"([^"]+)"\s*@\w+/gm))
      .map(m => m[1]);

    const invalid: string[] = [];
    for (const lit of literalCaptures) {
      if (!anon.has(lit) && !named.has(lit)) {
        invalid.push(lit);
      }
    }
    expect(
      invalid,
      `These literal captures in highlights.scm are not valid grammar node types and will make Zed reject the entire highlights query (disabling all SAS highlighting):\n${
        invalid.map(l => `  - "${l}"`).join("\n")
      }`
    ).toEqual([]);
  });

  it("does not regress the existing @comment / @string / @keyword capture categories", () => {
    // Smoke check: the core capture names that downstream Zed rendering relies
    // on are still present after the Phase 3 additions.
    for (const capture of ["@comment", "@string", "@number", "@keyword", "@function", "@variable"]) {
      expect(HIGHLIGHTS_SCM, `${capture} capture must remain`).toContain(capture);
    }
  });
});
