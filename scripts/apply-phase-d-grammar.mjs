// apply-phase-d-grammar.mjs
// Surgically inserts the 4 code-gen sections into the canonical grammar.js.
// Idempotent: checks for a sentinel comment before inserting, so re-running is safe.
// Backs up the original to grammar.js.bak first. Handles CRLF line endings.
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";

const GRAMMAR = "D:/Work/tree-sitter-sas/grammar.js";
const GEN_FILE = "D:/Work/MIC/scripts/_phase-d-gen-output.txt";
const SENTINEL = "// --- PROC REG per-proc struct (Phase 3 D) ---"; // first struct marker

function extractSection(text, startMarker, endMarker) {
  const start = text.indexOf(startMarker);
  const end = text.indexOf(endMarker);
  if (start === -1 || end === -1) throw new Error(`marker not found: ${startMarker} or ${endMarker}`);
  const headerEnd = text.indexOf("\n", start);
  return text.slice(headerEnd + 1, end).replace(/\n*$/, "\n");
}

const gen = readFileSync(GEN_FILE, "utf8");
const structs = extractSection(gen, "=== STRUCTS ===", "=== KEYWORDS ===");
const keywords = extractSection(gen, "=== KEYWORDS ===", "=== DISPATCHER ===");
const dispatcher = extractSection(gen, "=== DISPATCHER ===", "=== CONFLICTS ===");
const conflicts = extractSection(gen, "=== CONFLICTS ===", "=== SUMMARY ===");

let src = readFileSync(GRAMMAR, "utf8");
const EOL = src.includes("\r\n") ? "\r\n" : "\n";

// Idempotency guard.
if (src.includes(SENTINEL)) {
  console.error("ABORT: Phase D structs already present in grammar.js. Nothing to do.");
  process.exit(0);
}

// Backup.
if (!existsSync(GRAMMAR + ".bak")) copyFileSync(GRAMMAR, GRAMMAR + ".bak");
console.error("Backed up to grammar.js.bak");

// Helper: find an anchor that may use either LF or CRLF, return the index of the
// char AFTER the anchor (LF or CRLF included). Anchors are specified with \n; we
// also try \r\n. Throws if neither matches.
function findAnchorAfter(source, anchorLF) {
  const atLF = source.indexOf(anchorLF);
  if (atLF !== -1) return atLF + anchorLF.length;
  const atCRLF = source.indexOf(anchorLF.replace(/\n/g, "\r\n"));
  if (atCRLF !== -1) return atCRLF + anchorLF.length + 1; // +1 for the extra \r chars... actually length differs
  throw new Error("anchor not found: " + anchorLF.slice(0, 50));
}
// Cleaner: normalize the EOL-sensitive anchors to the file's EOL up front.
function eol(s) { return s.replace(/\r?\n/g, EOL); }

// 1. STRUCTS: insert before "    proc_generic_step: $ => seq("
const structAnchor = "    proc_generic_step: $ => seq(";
let idx = src.indexOf(structAnchor);
if (idx === -1) throw new Error("anchor not found: proc_generic_step definition");
src = src.slice(0, idx) + eol(structs) + EOL + src.slice(idx);

// 2. KEYWORDS: insert after the _proc_means_keyword line.
const kwAnchor = "    _proc_means_keyword: $ => /[mM][eE][aA][nN][sS]/," + EOL;
idx = src.indexOf(kwAnchor);
if (idx === -1) throw new Error("anchor not found: _proc_means_keyword");
const kwInsertAt = idx + kwAnchor.length;
src = src.slice(0, kwInsertAt) + EOL + eol(keywords) + src.slice(kwInsertAt);

// 3. DISPATCHER: insert before "      $.proc_generic_step," (fallback arm, 6-space indent).
const dispAnchor = "      $.proc_generic_step," + EOL;
idx = src.indexOf(dispAnchor);
if (idx === -1) throw new Error("anchor not found: $.proc_generic_step, dispatcher arm");
src = src.slice(0, idx) + eol(dispatcher) + EOL + src.slice(idx);

// 4. CONFLICTS: insert before the closing "  ]," of the conflicts array.
//    Anchor: the last conflict entry line + the closing bracket line.
const confLastEntry = "    [$.macro_do_block, $.macro_expression, $.assignment_statement, $.bare_statement],";
const confClose = "  ]," + EOL;
const confAnchor = confLastEntry + EOL + confClose;
idx = src.indexOf(eol(confAnchor));
if (idx === -1) throw new Error("anchor not found: conflicts array close");
const afterLastEntry = idx + eol(confLastEntry + EOL).length;
src = src.slice(0, afterLastEntry) + eol(conflicts) + src.slice(afterLastEntry);

writeFileSync(GRAMMAR, src, "utf8");
console.error("Applied 4 sections (EOL=" + JSON.stringify(EOL) + "): structs, keywords, dispatcher arms, conflicts.");
console.error("Next: run `npx tree-sitter generate` and inspect for new conflicts.");
