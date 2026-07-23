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
const OUTLINE_SCM = fs.readFileSync(path.join(LANG_DIR, "outline.scm"), "utf8");
const NODE_TYPES_PATH = path.resolve(__dirname, "../../grammars/sas/src/node-types.json");

/**
 * The 15 converted PROCs (Phase B1-B3 + Phase C1-C3). Each has a per-proc
 * `proc_<name>_step` grammar node, a `<name>_option_key` node, and a
 * `<name>_option_flag` node. Phase D adding a new per-proc struct without
 * wiring it into highlights.scm + outline.scm is the exact regression this
 * guard exists to catch (the Phase C whole-branch review found all 12 Phase C
 * PROCs were unwired — they parsed and linted but did not highlight or appear
 * in the outline).
 */
const CONVERTED_PROCS = [
  "copy", "cport", "cimport",          // Phase 3 B1-B3
  "sort", "datasets", "append",        // Phase 3 C1
  "standard", "printto", "transpose",  // Phase 3 C2
  "contents", "compare", "options",    // Phase 3 C2
  "print", "means", "freq",            // Phase 3 C3
];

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

  /**
   * RECURRENCE GUARD (Phase C whole-branch review fix). The 12 Phase C PROCs
   * were converted at the grammar + linter level but never wired into the .scm
   * query files — they parsed and linted correctly but did not highlight or
   * appear in the outline in Zed. This test derives the expected set of
   * per-proc captures directly from the grammar's node types so Phase D cannot
   * regress it: every per-proc option_key/option_flag node type must have a
   * capture in highlights.scm, and every per-proc step node must have an
   * @item entry in outline.scm.
   */
  it("every per-proc option_key/option_flag node type is captured in highlights.scm", () => {
    const raw = JSON.parse(fs.readFileSync(NODE_TYPES_PATH, "utf8")) as Array<{ type: string; named: boolean }>;
    const namedNodeTypes = new Set(raw.filter(e => e.named).map(e => e.type));

    // Per-proc option node types look like "<proc>_option_key" / "<proc>_option_flag".
    // Exclude the shared proc_option_key / proc_option_flag (handled separately).
    const perProcOptionNodes = Array.from(namedNodeTypes).filter(t =>
      /_option_(key|flag)$/.test(t) && t !== "proc_option_key" && t !== "proc_option_flag"
    );

    const missing: string[] = [];
    for (const nodeType of perProcOptionNodes) {
      if (!HIGHLIGHTS_SCM.includes(`(${nodeType}) @keyword`)) {
        missing.push(nodeType);
      }
    }
    expect(
      missing,
      `These per-proc option node types exist in the grammar but have no capture in highlights.scm (the PROC converted but went unhighlighted — the Phase C regression):\n${
        missing.map(n => `  - (${n}) @keyword`).join("\n")
      }`
    ).toEqual([]);
  });

  it("every converted proc_<name>_step has an @item entry in outline.scm", () => {
    // Derive the expected set from the grammar: every proc_<name>_step node
    // EXCEPT proc_generic_step (which has a name: field and is captured via
    // (proc_generic_step name: (proc_name) @name) @item).
    const raw = JSON.parse(fs.readFileSync(NODE_TYPES_PATH, "utf8")) as Array<{ type: string; named: boolean }>;
    const namedNodeTypes = new Set(raw.filter(e => e.named).map(e => e.type));
    const perProcSteps = Array.from(namedNodeTypes).filter(t =>
      /^proc_[a-z]+_step$/.test(t) && t !== "proc_generic_step"
    );

    const missing: string[] = [];
    for (const nodeType of perProcSteps) {
      if (!OUTLINE_SCM.includes(`(${nodeType}) @item`)) {
        missing.push(nodeType);
      }
    }
    expect(
      missing,
      `These per-proc step node types exist in the grammar but have no @item entry in outline.scm (the PROC converted but does not appear in the outline — the Phase C regression):\n${
        missing.map(n => `  - (${n}) @item`).join("\n")
      }`
    ).toEqual([]);
  });

  it("every converted PROC has its name keyword captured as @keyword in highlights.scm", () => {
    // The per-proc step nodes emit the PROC name as a keyword alias token, so
    // the literal "<name>" @keyword capture is what makes the PROC header
    // highlight. This complements the option-node guard above.
    const missing: string[] = [];
    for (const proc of CONVERTED_PROCS) {
      if (!HIGHLIGHTS_SCM.includes(`"${proc}" @keyword`)) {
        missing.push(proc);
      }
    }
    expect(
      missing,
      `These converted PROCs have no "<name>" @keyword literal capture in highlights.scm (the PROC header would not highlight):\n${
        missing.map(p => `  - "${p}" @keyword`).join("\n")
      }`
    ).toEqual([]);
  });
});
