// scripts/extract-proc-option-keywords.mjs
// Reads all 423 pubsdata procedure JSON files and extracts the per-proc option
// keyword lists + the union set. Output is the single source of truth for the
// grammar alias arms, the highlight literal captures, and the linter lookup.
//
// Run:  node scripts/extract-proc-option-keywords.mjs
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROC_DIR = join(__dirname, "..", "lsp-server", "src", "data", "pubsdata", "Procedures", "en");
const OVERLAY_FILE = join(__dirname, "..", "lsp-server", "src", "data", "procedures-overlay.json");
const OUT = join(__dirname, "..", "lsp-server", "src", "data", "proc-options.generated.json");

/**
 * Normalize a pubsdata argument name to a bare keyword:
 * "OUT=" -> "out", "NODUPKEY" -> "nodupkey", "<libref.>member-name" -> null.
 * Drops parenthesized / placeholder / non-identifier forms.
 */
function normalizeArgName(raw) {
  if (!raw) return null;
  let s = raw.trim().toLowerCase();
  // Skip placeholder/template forms (contain <, >, spaces, or dots that aren't a plain key).
  if (/[<>\s]/.test(s)) return null;
  // Strip a trailing '=' (value-type options) -> the keyword is what precedes.
  s = s.replace(/=$/, "");
  // Must be a SAS identifier (letters, digits, underscore, starting with letter/_).
  if (!/^[a-z_][a-z0-9_]*$/.test(s)) return null;
  return s;
}

const perProc = {};
const unionSet = new Set();

function ingestProcDoc(doc) {
  const procName = (doc.name || "").toUpperCase();
  if (!procName) return;
  const stmt = (doc.statements || []).find(s => /PROC/.test((s.name || "").toUpperCase()));
  const args = (stmt && stmt.arguments) || [];
  const keys = new Set(perProc[procName] || []);
  for (const arg of args) {
    // Primary name
    const primary = normalizeArgName(arg.name);
    if (primary) { keys.add(primary); unionSet.add(primary); }
    // Aliases (e.g. OUT= has aliases OUTLIB=, OUTDD=)
    for (const alias of arg.aliases || []) {
      const a = normalizeArgName(alias);
      if (a) { keys.add(a); unionSet.add(a); }
    }
  }
  perProc[procName] = Array.from(keys).sort();
}

for (const entry of readdirSync(PROC_DIR)) {
  if (!entry.endsWith(".json")) continue;
  ingestProcDoc(JSON.parse(readFileSync(join(PROC_DIR, entry), "utf8")));
}

for (const doc of JSON.parse(readFileSync(OVERLAY_FILE, "utf8"))) {
  ingestProcDoc(doc);
}

const union = Array.from(unionSet).sort();
const output = { generatedFrom: "pubsdata/Procedures/en + procedures-overlay.json", union, perProc };
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(output, null, 2) + "\n");
console.error(`Wrote ${OUT}: ${Object.keys(perProc).length} PROCs, ${union.length} union keywords.`);
