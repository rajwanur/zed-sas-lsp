// gen-phase-d-mic-wiring.mjs
// Generates the MIC-side additions for Phase D: node-types constants, highlights.scm
// entries, outline.scm entries, and linter test stubs. All derived from the same
// PROC list as the grammar generator, ensuring consistency.
//
// Usage: node scripts/gen-phase-d-mic-wiring.mjs
// Output: 4 sections to stdout (sentinel-separated).
import { readFileSync } from "node:fs";

const GEN = JSON.parse(readFileSync("D:/Work/MIC/lsp-server/src/data/proc-options.generated.json", "utf8"));
const NODE_TYPES = readFileSync("D:/Work/MIC/lsp-server/src/analysis/node-types.ts", "utf8");
const HIGHLIGHTS = readFileSync("D:/Work/MIC/languages/sas/highlights.scm", "utf8");

// Same PROC list as the grammar generator (TEMPLATE excluded — 0 options).
const PROCS = [
  "reg", "glm", "mixed", "anova", "phreg", "genmod", "factor", "princomp",
  "logistic", "ttest", "lifetest", "univariate", "sgplot", "gplot",
  "format", "fcmp", "sql", "report", "tabulate",
];

// Only include PROCs that have keywords in the generated catalog.
const active = PROCS.filter(n => GEN.perProc[n.toUpperCase()]?.length > 0);

// Idempotency: skip PROCs already wired (so re-running after partial apply is safe).
const doneNodeTypes = new Set(
  [...NODE_TYPES.matchAll(/proc_(\w+)_step:\s*"proc_\1_step"/g)].map(m => m[1])
);
const doneHighlights = new Set(
  [...HIGHLIGHTS.matchAll(/\((\w+)_option_key\) @keyword/g)].map(m => m[1].replace(/_option_key$/, ""))
);

const todo = active.filter(n => !doneNodeTypes.has(n));
if (todo.length === 0) {
  console.error("All Phase D PROCs already wired in node-types.ts. Nothing to do.");
}

// --- 1. node-types.ts constants ---
const nodeTypesLines = todo.map(n =>
  `  // PROC ${n.toUpperCase()} per-proc struct (Phase 3 D).\n  proc_${n}_step: "proc_${n}_step",\n  ${n}_option: "${n}_option",\n  ${n}_option_key: "${n}_option_key",`
).join("\n");

// --- 2. highlights.scm: proc-name literals + option_key node captures ---
// Phase D structs have NO option_flag rule (single option_key choice), so we only
// add option_key captures, not option_flag. This differs from Phase B/C.
const highlightLiterals = todo.map(n => `"${n}" @keyword`).join("\n");
const highlightCaptures = todo.map(n => `(${n}_option_key) @keyword`).join("\n");

// --- 3. outline.scm: @item entries ---
const outlineLines = todo.map(n => `(proc_${n}_step) @item`).join("\n");

// --- 4. linter test stubs (one invalid + one valid per PROC) ---
const linterTests = todo.map(n => {
  const valid = GEN.perProc[n.toUpperCase()][0]; // first valid option
  return `  it("flags an invalid ${n.toUpperCase()} option", () => {
    const diags = getLinterDiagnostics("proc ${n} bogusopt=x;\\nrun;\\n");
    expect(diags.some(d => d.code === "sas.semantic.invalid-proc-option")).toBe(true);
  });
  it("does not flag valid ${n.toUpperCase()} options", () => {
    const diags = getLinterDiagnostics("proc ${n} ${valid}=x;\\nrun;\\n");
    expect(diags.every(d => d.code !== "sas.semantic.invalid-proc-option")).toBe(true);
  });`;
}).join("\n\n");

const out = [
  `=== NODE_TYPES === (append after means_option_key line in node-types.ts)`,
  nodeTypesLines,
  ``,
  `=== HIGHLIGHTS_LITERALS === (proc-name literals; append after "freq" @keyword in highlights.scm)`,
  highlightLiterals,
  ``,
  `=== HIGHLIGHTS_CAPTURES === (option_key node captures; append after (freq_option_key) @keyword)`,
  highlightCaptures,
  ``,
  `=== OUTLINE === (@item entries; append after (proc_freq_step) @item in outline.scm)`,
  outlineLines,
  ``,
  `=== LINTER_TESTS === (append in the "Per-proc option validation" describe block)`,
  linterTests,
];
console.log(out.join("\n"));
console.error(`\nGenerated MIC wiring for ${todo.length} PROCs (${active.length} active, ${active.length - todo.length} already done).`);
