// gen-phase-d-proc-structs.mjs
// Code-generates the Phase D per-proc grammar.js additions for 17 STAT/GRAPH PROCs
// from proc-options.generated.json. Eliminates the per-PROC transcription errors that
// plagued Phase C (5 subagents cancelled mid-task). Every alias arm is derived from the
// keyword data; every reused shared token is detected against the existing grammar; only
// genuinely-new tokens are emitted as regex declarations.
//
// Design choice (vs Phase B/C): Phase D does NOT split flags vs keys into separate
// <name>_option_flag + <name>_option_key rules. Rationale: the option rule already makes
// '= value' optional, so a bare keyword parses as an option_key with no value (valid SAS).
// Splitting gained nothing and caused dual-use-key conflicts ([cimport_option_flag,
// cimport_option_key]) in Phase B. Phase D emits ONLY <name>_option + <name>_option_key
// (+ the shared $.identifier fallback in <name>_options for unknown bare tokens).
//
// Output (stdout, sentinel-separated):
//   === STRUCTS ===      proc_<name>_step + <name>_options/option/option_key blocks
//   === KEYWORDS ===     _proc_<name>_keyword tokens + new _<kw>_keyword regexes
//   === DISPATCHER ===   prec(1, $.proc_<name>_step) arms
//   === CONFLICTS ===    [$.<name>_options, $.<name>_option_key] + [$.proc_<name>_step]
//
// Usage: node scripts/gen-phase-d-proc-structs.mjs
import { readFileSync } from "node:fs";

const GRAMMAR_PATH = "D:/Work/tree-sitter-sas/grammar.js";
const GEN = JSON.parse(readFileSync("D:/Work/MIC/lsp-server/src/data/proc-options.generated.json", "utf8"));

// Existing shared _xxx_keyword token names already in the grammar (reused, not re-declared).
// Parse the grammar source directly rather than shelling out to grep (cmd.exe on Windows
// doesn't understand the `command grep` workaround that bash uses).
// CRITICAL: match only token DECLARATIONS at the START of a grammar property — i.e. the
// token name must be preceded by whitespace/line-start, not by other identifier chars.
// A naive /_[a-z0-9]+_keyword/ would extract `_standard_keyword` from inside
// `_proc_standard_keyword:` (the substring `standard_keyword:` matches), falsely concluding
// it's declared. That caused the generator to skip declaring `_standard_keyword`, then emit
// `alias($._standard_keyword, ...)` referencing a non-existent token (tree-sitter generate
// error: "Undefined symbol '_standard_keyword'").
const grammarSrc = readFileSync(GRAMMAR_PATH, "utf8");
const EXISTING_KEYWORDS = new Set(
  [...grammarSrc.matchAll(/^\s*(_[a-z0-9]+_keyword)\s*:\s*\$/gm)].map(m => m[1])
);

// Single-letter + leading-underscore keywords are omitted from alias arms and fall back
// to $.identifier (proven safe in COMPARE/STANDARD/PRINT/MEANS for single-letters via
// longest-match lexer; required for SQL _method/_tree which can't be SAS identifiers).
const SINGLE_LETTER = new Set("abcdefghijklmnopqrstuvwxyz".split(""));
const PROCS = [
  "reg", "glm", "mixed", "anova", "phreg", "genmod", "factor", "princomp",
  "logistic", "ttest", "lifetest", "univariate", "sgplot", "gplot",
  "format", "fcmp", "sql", "report", "tabulate",
];

/** Case-insensitive char-class regex: "alpha" -> /[aA][lL][pP][hH][aA]/ */
function ciRegex(word) {
  return "/" + [...word].map(ch => {
    const lo = ch.toLowerCase(), up = ch.toUpperCase();
    return lo === up ? ch : `[${up}${lo}]`;
  }).join("") + "/";
}

/** "skip" (single-letter/underscore/non-id), "reuse" (existing token), "new" (needs regex) */
function classify(kw) {
  if (SINGLE_LETTER.has(kw)) return "skip";
  if (kw.startsWith("_")) return "skip";
  if (!/^[a-z][a-z0-9_]*$/.test(kw)) return "skip";
  return EXISTING_KEYWORDS.has(`_${kw}_keyword`) ? "reuse" : "new";
}

const structs = [];
const newKeywords = [];
const newKeywordsSeen = new Set();
const dispatcherArms = [];
const conflicts = [];
const newTokenNames = [];
const procSummary = [];

for (const name of PROCS) {
  const upper = name.toUpperCase();
  const keywords = GEN.perProc[upper];
  if (!keywords || keywords.length === 0) {
    procSummary.push(`${name}: SKIP (0 keywords)`);
    continue;
  }

  const arms = [];
  let reused = 0, newCount = 0, skipped = 0;
  for (const kw of keywords) {
    const cls = classify(kw);
    if (cls === "skip") { skipped++; continue; }
    arms.push(`      alias($._${kw}_keyword, '${kw}'),`);
    if (cls === "reuse") { reused++; }
    else {
      newCount++;
      const token = `_${kw}_keyword`;
      if (!newKeywordsSeen.has(token)) {
        newKeywordsSeen.add(token);
        newKeywords.push(`    ${token}: $ => ${ciRegex(kw)},`);
      }
    }
  }

  // _proc_<name>_keyword: distinct from any shared token (esp. 'format' which must not
  // collide with the data-step _format_keyword).
  const procToken = `_proc_${name}_keyword`;
  newTokenNames.push(`    ${procToken}: $ => ${ciRegex(name)},`);

  structs.push(`    // --- PROC ${upper} per-proc struct (Phase 3 D) ---
    proc_${name}_step: $ => seq(
      alias($._proc_keyword, 'proc'),
      alias($.${procToken}, '${name}'),
      optional(field('options', $.${name}_options)),
      ';',
      optional(field('body', $.proc_body)),
      optional(choice(
        seq(alias($._run_keyword, 'run'), optional(choice('cancel', 'CANCEL')), ';'),
        seq(alias($._quit_keyword, 'quit'), optional(choice('cancel', 'CANCEL')), ';'),
      )),
    ),

    ${name}_options: $ => repeat1(choice(
      $.${name}_option,
      $.identifier,
    )),

    ${name}_option: $ => seq(
      $.${name}_option_key,
      optional($.proc_option_args),
      optional(seq('=',
        choice($.catalog_path, $.expression),
        optional($.data_set_option),
      )),
    ),

    ${name}_option_key: $ => choice(
${arms.join("\n")}
      $.identifier,
    ),
`);

  dispatcherArms.push(`      prec(1, $.proc_${name}_step), // Phase 3 D`);
  conflicts.push(`    [$.${name}_options, $.${name}_option_key],`);
  conflicts.push(`    [$.proc_${name}_step],`);
  procSummary.push(`${name}: ${keywords.length} kw -> ${arms.length} arms (${reused} reused, ${newCount} new regex, ${skipped} skipped→identifier)`);
}

const out = [
  "=== STRUCTS === (insert after proc_means block ~line 1753, before proc_generic_step ~line 1763)",
  structs.join("\n"),
  "",
  "=== KEYWORDS === (_proc_<name>_keyword tokens + new shared regexes; append after _proc_means_keyword ~line 3920)",
  newTokenNames.join("\n"),
  "    // --- Phase D new shared option keywords (first-use declarations) ---",
  newKeywords.join("\n"),
  "",
  "=== DISPATCHER === (insert before $.proc_generic_step arm ~line 481, in proc_step choice)",
  dispatcherArms.join("\n"),
  "",
  "=== CONFLICTS === (append before the closing '],', of the conflicts array ~line 347)",
  conflicts.join("\n"),
  "",
  "=== SUMMARY ===",
  procSummary.join("\n"),
];
console.log(out.join("\n"));
console.error(`\nGenerated structs for ${procSummary.filter(s => !s.includes("SKIP")).length} PROCs, ${newKeywordsSeen.size} new shared keywords.`);
