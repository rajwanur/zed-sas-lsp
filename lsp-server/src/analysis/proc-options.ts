// Merges the generated per-proc option list (from pubsdata, build-time) with a
// small curated overlay, exposing memoized case-insensitive lookup.
import generated from "../data/proc-options.generated.json" with { type: "json" };
import overlay from "../data/proc-options-overlay.json" with { type: "json" };

type Generated = { union: string[]; perProc: Record<string, string[]> };
const gen = generated as Generated;

/** The union of all option keywords valid in ANY proc — the whitelist that
 *  suppresses false positives when a proc's schema is incomplete. */
export const UNION_OPTIONS: Set<string> = new Set(gen.union);

// Overlay shape: { "<PROC>": string[], ... } plus an optional "COMMENT" key.
type Overlay = Record<string, string[] | { remove?: boolean } | string>;
const ov = overlay as Overlay;

/** Build the merged per-proc map once. */
const MERGED: Map<string, Set<string>> = (() => {
  const m = new Map<string, Set<string>>();
  for (const [proc, keys] of Object.entries(gen.perProc)) {
    const set = new Set(keys.map(k => k.toLowerCase()));
    m.set(proc.toUpperCase(), set);
  }
  for (const [key, val] of Object.entries(ov)) {
    if (key === "COMMENT" || typeof val === "string") continue;
    const proc = key.toUpperCase();
    const existing = m.get(proc) ?? new Set<string>();
    if (Array.isArray(val)) {
      for (const k of val) existing.add(k.toLowerCase());
    } else if (val && val.remove) {
      // val is { remove: true } — not used yet, reserved.
    }
    m.set(proc, existing);
  }
  return m;
})();

/** Case-insensitive per-proc option lookup. Returns the set of valid lowercase
 *  option keywords for the proc, or an empty set if unknown (callers treat
 *  empty as "don't lint — avoid false positives"). */
export function getValidOptionsForProc(procName: string): Set<string> {
  return MERGED.get(procName.toUpperCase()) ?? new Set<string>();
}

/** Test-only reset hook (none needed — data is static, no cache to clear). */
