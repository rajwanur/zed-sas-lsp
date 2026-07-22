# Per-PROC Option Structures & Highlighting — Design

**Date:** 2026-07-22
**Status:** Approved (pending implementation plan)
**Author:** Brainstorming session (brainstorming skill)

## Problem

The SAS extension highlights the `proc` keyword and proc *names*, but not any
of the *options* that follow them. For example:

```sas
proc copy in=work out=staging;        /* in, out NOT highlighted today */
  select sales sales_imported;
run;

proc cport library=work file=xptfile memtype=data;   /* library, file, memtype NOT highlighted */
  select sales;
run;
```

The grammar *parses* arbitrary `key=value` options (via a generic `$.identifier`
fallback) and already allows `proc_step` inside `%macro` bodies, so the syntax
is structurally accepted. The gap is purely that option *keys* are not
recognized as keyword tokens and therefore not highlighted — and there is no
per-proc semantic validation of which options are valid for which PROC.

## Decisions (from brainstorming)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Scope | Full grammar structs per PROC | User explicitly wants per-proc CST precision, not just highlighting |
| PROC set | All Base/STAT/GRAPH PROCs | Comprehensive coverage, not a subset |
| Highlight strategy | Node capture (baseline) + aliased literals (sharp) | Belt-and-suspenders: never risk the "one bad literal disables all highlighting" failure |
| Macro behavior | Transparent — works inside `%macro` identically | Stated user requirement |
| Schema source | Reuse existing 423 pubsdata JSON files + curated overlay | Data already exists in-repo and is already loaded; hand-curating would duplicate official SAS data and drift |
| Linter depth | Per-proc semantic validation | Flag options that don't belong to the PROC they're used on |
| Rollout | Phased, one PROC at a time, each gated on green tests | Grammar is the most regression-prone area; incremental validation is mandatory |

### Critical context that shaped the design

**The authoritative option data already exists.** There are 423 procedure JSON
files at `lsp-server/src/data/pubsdata/Procedures/en/*.json` (the SAS official
pubsdata). Each file's `statements[0].arguments[]` lists every option for that
PROC with `name`, `aliases`, `type`, `description`. Sampled live:

| PROC | # options | Sample |
|------|-----------|--------|
| COPY | 15 | `OUT=, IN=, MEMTYPE=, ACCEL, FORCE, INDEX=, MOVE, ...` |
| CPORT | 23 | `LIBRARY=, FILE=, DATA=, CATALOG=, MEMTYPE=, ...` |
| MEANS | 68 | `ALPHA=, DATA=, MAXDEC=, ...` |
| SQL | 45 | `_METHOD, DOUBLE, DQUOTE=, ERRORSTOP, ...` |

This data is **already loaded** by `catalog-provider.ts:221-230`, but
`synthesizeProcEntry()` (catalog-provider.ts:337-366) currently **discards** the
`arguments[]` array, keeping only statement names. The linter never sees the
option data.

**The grammar has no proc-name dispatch today.** `proc_body` is a flat
`repeat1(choice(...))` (grammar.js:448) — there is no mechanism to say "if this
is PROC COPY, use COPY option rules." Achieving true per-proc structs requires
*adding* that dispatch. This is the high-risk part of the design.

**The highlight failure mode is real and documented.** highlights.scm:105-112
warns that capturing a literal keyword that isn't a registered anonymous token
makes Zed reject the *entire* highlights query ("Invalid node type"), disabling
ALL SAS highlighting. The regression guard at highlights.test.ts:96-120
exists to prevent this.

## Goal & Success Criteria

Make PROC options highlight and parse as typed nodes for all Base/STAT/GRAPH
PROCs, working transparently inside `%macro` bodies.

**Concrete success cases** (all must pass at end of implementation):

```sas
/* 1. User's first example */
proc copy in=work out=staging;
  select sales sales_imported;
run;
/* Assert: 'copy' @constructor; 'in', 'out' @keyword; CST has copy_option_key nodes */

/* 2. User's second example */
proc cport library=work file=xptfile memtype=data;
  select sales;
run;
/* Assert: 'library', 'file', 'memtype' @keyword */

/* 3. Transparent inside macro */
%macro load(path);
  proc copy in=work out=staging;
    select &ds;
  run;
%mend;
/* Assert: identical highlighting + CST to top-level version */

/* 4. Linter validation */
proc copy bogusopt=x;
run;
/* Assert: warning diagnostic, code sas.semantic.invalid-proc-option */
```

## Architecture

### Data layer (source of truth)

- **Primary source:** `lsp-server/src/data/pubsdata/Procedures/en/<NAME>.json` →
  `statements[0].arguments[].name` + `.aliases` + `.type`. 423 files, already
  present and authoritative.
- **Curated overlay:** new file `lsp-server/src/data/proc-options-overlay.json`
  for corrections/additions pubsdata gets wrong or omits (e.g. PROC DATASETS
  uses `lib=` not `library=` on its body statement). Merged on top of pubsdata
  at load time. Small, hand-edited.
- **Grammar keyword extraction (build-time):** new script
  `scripts/extract-proc-option-keywords.mjs` reads all 423 JSON files, dedupes
  option keywords across all PROCs, and emits a sorted union list. This list
  drives: (a) generation of `_X_keyword` regexes + alias arms in the grammar,
  (b) generation of the `"X" @keyword` highlight lines, (c) the linter's
  per-proc option lookup. Generated, not hand-typed — this is the
  "comprehensive list" deliverable.

### Grammar changes (per-proc struct core)

> All grammar edits happen in the **canonical** grammar at
> `D:/Work/tree-sitter-sas/grammar.js` (NOT the in-tree mirror), then mirrored
> in via the 8-step rollout procedure (DEVELOPER.md:192-205).

The current `proc_step` (grammar.js:345-357) is a single seq with shared
`proc_options`. We add a **dispatcher** so each PROC gets its own typed step +
options rule:

```js
proc_step: $ => choice(
  $.proc_copy_step,
  $.proc_cport_step,
  $.proc_cimport_step,
  // ... one per PROC, added in phases ...
  $.proc_generic_step,   // fallback: current behavior, shared proc_options
),

// Example: PROC COPY gets its own step + typed options
proc_copy_step: $ => seq(
  alias($._proc_keyword, 'proc'),
  alias($._proc_copy_keyword, 'copy'),
  optional(field('options', $.copy_options)),
  ';',
  optional(field('body', $.proc_body)),     // body stays shared
  optional(choice(/* run/quit terminators */)),
),

copy_options: $ => repeat1(choice(
  $.copy_option, $.copy_option_flag, $.identifier,
)),
copy_option: $ => seq(
  $.copy_option_key,            // COPY's valid keys only: in, out, memtype, ...
  optional($.proc_option_args), // shared parenthesized sub-options
  optional(seq('=', choice($.catalog_path, $.expression),
               optional($.data_set_option))),
),
copy_option_key: $ => choice(
  alias($._in_keyword, 'in'),
  alias($._out_keyword, 'out'),
  alias($._memtype_keyword, 'memtype'),
  // ... COPY-specific keys only ...
  $.identifier,
),
```

**Why this is feasible despite GLR risk:** each PROC's option keys live in
their *own* rule, so there's no cross-PROC conflict — `copy_option_key` and
`cport_option_key` never both match in the same parse context. The dispatch at
`proc_step` happens on the **proc-name token** (`copy` vs `cport`), which is
unambiguous lexical lookahead. The shared `proc_option_args` and
`data_set_option` helpers are reused to avoid duplication.

**Shared keywords stay shared:** `data=`, `out=` appear in many PROCs — their
`_data_keyword` / `_out_keyword` regex rules are defined once and aliased into
each per-proc `*_option_key`. The **alias target** is the same literal
(`'data'`, `'out'`), so `node-types.json` registers one anonymous token reused
everywhere → highlighting is uniform.

**Macro transparency is automatic:** `macro_definition` and `macro_do_block`
reference `$.proc_step` (grammar.js:638, 761) — the dispatcher. So `%macro`
bodies get the same per-proc structs with zero extra work.

**Fallback guarantee:** `proc_generic_step` preserves today's exact behavior
for any PROC not yet converted. This means we can phase the rollout and never
break unconverted PROCs.

**New keyword regexes** (added to the keyword block at grammar.js:2448-2576,
following the existing `[dD][aA]...` case-insensitive pattern):
`_in_keyword`, `_library_keyword`, `_file_keyword`, `_memtype_keyword`, plus
the union of all per-proc option keys emitted by the extraction script.

### Highlights changes (belt-and-suspenders)

Two layers:

1. **Safe baseline (node-type capture):** add to `languages/sas/highlights.scm`:
   ```scm
   (proc_option_key) @keyword      ; shared rule (generic fallback)
   (copy_option_key) @keyword
   (cport_option_key) @keyword
   ; ... one per per-proc rule ...
   ```
   Node-type captures never trigger "invalid node type" — they always load.
   Guarantees every recognized option key gets a keyword color even before
   literal captures are validated.

2. **Aliased literals (sharp highlighting):** add generated `"in" @keyword`,
   `"out" @keyword`, `"library" @keyword`, `"file" @keyword`,
   `"memtype" @keyword`, ... lines — but ONLY for keywords validated as
   registered anonymous tokens in `node-types.json` (the set is produced by
   Phase A's extraction script and regenerated whenever the grammar changes).
   The existing regression guard test (highlights.test.ts:96-120) is
   **strengthened** to fail the build if any literal capture isn't registered.
   This prevents the documented "one bad literal disables all SAS highlighting"
   failure. The literal layer is additive on top of layer 1: if a keyword
   isn't yet a registered token, layer 1's node capture still highlights it,
   so highlighting never regresses while the literal set catches up.

### Linter changes (per-proc semantic validation)

New linter rule `invalidProcOptionRule` appended to `RULES`
(semantic-linter.ts:498-507):

- Walk every `proc_step` and per-proc `*_step` node via `findNodesByType`.
- Read the proc name; load that PROC's valid options from
  `pubsdata/Procedures/en/<NAME>.json` (+ overlay), following the
  `loadCatalogData` memoized pattern (catalog-provider.ts:193-267).
- For each option key node, check membership (case-insensitive, against
  `name` + `aliases`).
- Emit a **Warning** (severity 2, per design note D-12) with new diagnostic
  code `sas.semantic.invalid-proc-option` (add to `DIAGNOSTIC_CODES` at
  node-types.ts:73-94).
- Works identically inside `%macro` (proc_step nodes are the same wherever
  they appear).

To reach option nodes, add constants (`proc_option`, `proc_option_key`, plus
the per-proc `*_option_key` / `*_option` names) to `NODE_TYPES`
(node-types.ts:44-47).

**Two-layer validation (per-proc + union whitelist):** the primary check is
per-proc — an option must appear in that PROC's pubsdata option list (or
aliases). A secondary *union whitelist* suppresses false positives: if an
option is valid in *any* of the 423 PROCs (e.g. a common system option), it is
never flagged even when the current PROC's schema omits it. This avoids noise
when pubsdata is incomplete for an exotic PROC, at the cost of missing some
true invalid-option cases for whitelist members — an acceptable tradeoff for a
Warning-severity rule.

## Testing Strategy

- **Corpus tests:** add `grammars/sas/test/corpus/proc_copy.txt`,
  `proc_cport.txt`, `proc_cimport.txt` (none exist today), asserting the typed
  option nodes appear in the CST. Add a `macro_proc_options.txt` corpus file
  asserting the same nodes appear inside `%macro`.
- **Linter tests:** extend `lsp-server/tests/linter.test.ts` with the new rule
  — valid options (no warning) + invalid `bogusopt=` (warning), both at top
  level and inside `%macro`.
- **Highlights regression guard:** strengthen `highlights.test.ts:96-120` to
  cover the new literal captures (already fails the build on unregistered
  literals).
- **Query-files test:** `query-files.test.ts` validates every node-type token
  referenced in `.scm` files is a real grammar node — new captures are covered.
- **No-regression gate:** the full existing corpus + current passing test suite
  (233 tests per DEVELOPER.md:166-184) must stay green after each PROC addition.

## Phasing & Risk Mitigation

Because per-proc structs touch the most regression-prone part of the grammar,
the rollout is **strictly incremental, one PROC at a time, each gated on green
tests** (empirical-validation principle).

### Phase A — Foundation (gets ~90% of visible value)

- Extraction script `scripts/extract-proc-option-keywords.mjs`.
- Curated overlay file `proc-options-overlay.json`.
- Shared `_X_keyword` regexes for new common keys (`in`, `library`, `file`,
  `memtype`, + union build).
- `proc_generic_step` fallback wired into the dispatcher.
- Linter rule `invalidProcOptionRule` + diagnostic code + NODE_TYPES constants.
- Strengthen highlights regression guard.

**No PROC-specific structs yet** — but `in`/`out`/`library`/`file`/`memtype`
already start highlighting via the shared rule. **This alone satisfies the
user's two examples' highlighting.**

**Exit gate:** full test suite green, extraction script produces a stable
union list, `proc_generic_step` is behavior-identical to today.

### Phase B — User's example PROCs

- `proc_copy_step` + `copy_options` / `copy_option_key`.
- `proc_cport_step` + `cport_options` / `cport_option_key`.
- `proc_cimport_step` + `cimport_options` / `cimport_option_key`.

**Exit gate:** both user examples highlight correctly inside and outside
`%macro`; corpus + linter tests green; no new GLR conflicts reported by
`tree-sitter generate`.

### Phase C — Common PROCs

`sort`, `datasets`, `append`, `standard`, `printto`, `transpose` (header opts),
`contents`, `compare`, `options`, `print`, `means`, `freq`.

Each PROC: one commit, gated on corpus + tests + no new conflicts.

### Phase D — STAT / GRAPH PROCs

`reg`, `glm`, `mixed`, `anova`, `phreg`, `genmod`, `factor`, `princomp`,
`logistic`, `ttest`, `lifetest`, `univariate`, `sgplot`/`gplot`/`template`
(already partly structured), `format`, `fcmp`, `sql`, `report`, `tabulate`.

Each PROC: one commit, gated identically.

### Phase E — Documentation

Update all repository documentation to reflect the new per-proc option
capability and the current state of the repository after Phases A–D. Specific
updates:

- **`README.md`** — add PROC option highlighting to the features list (e.g.
  the "Syntax highlighting" / capabilities section), with the COPY/CPORT
  examples. Update any "supported PROCs" table to reflect per-proc coverage.
- **`DEVELOPER.md`** —
  - Update the capability inventory (the "233 tests" count, §166-184).
  - Document the new extraction script workflow in the build/test section.
  - Add the per-proc dispatch pattern to the grammar architecture notes
    (alongside the existing "Grammar source trees (critical distinction)"
    section at lines 104-115).
- **`CONTRIBUTING.md`** — note the new data file (`proc-options-overlay.json`)
  and extraction script in the repo-layout table.
- **`PROJECT_RULES.md`** — update the "Extension Grammar Rollout Procedure"
  if any step changed (likely: the extraction script runs before `generate`).
- **`docs/superpowers/specs/`** — add a summary spec
  `2026-07-22-per-proc-option-highlighting-summary.md` reconciling the final
  implemented state (which PROCs got per-proc structs, total option keywords
  covered, test counts) — following the precedent of the Phase 0/1/2 summary
  specs.
- **In-grammar comments** — update the `proc_option_key` / dispatcher comments
  to describe the new per-proc dispatch model.
- **Known-gaps spec** (`2026-07-15-phase0-known-grammar-gaps.md`) — mark the
  PROC DATASETS multi-RUN-group / `memtype=` gap (lines 16, 55-56) as resolved
  or updated.

**Exit gate:** docs reviewed; every "supported PROCs" / feature-count claim
matches the actual implemented state; no stale references to the old
shared-only `proc_options` as the sole mechanism.

## Rollout Procedure (per PROC, all phases)

Following the 8-step Extension Grammar Rollout Procedure
(DEVELOPER.md:192-205):

1. Edit canonical `D:/Work/tree-sitter-sas/grammar.js`.
2. Run extraction script → regenerate keyword list.
3. `npx tree-sitter generate && CC=gcc npx tree-sitter test && npx tree-sitter
   build --wasm`.
4. Copy wasm to `D:/Work/MIC/lsp-server/grammars/tree-sitter-sas.wasm`.
5. Push grammar repo; capture `NEW_HASH=$(git rev-parse HEAD)`.
6. Bump `extension.toml:23` commit pin.
7. `rm -f D:/Work/MIC/grammars/sas.wasm` (clear editor cache).
8. Reset throwaway mirror: `git -C D:/Work/MIC/grammars/sas checkout <NEW_HASH>`.
9. Reinstall dev extension in Zed (full reinstall).
10. (LSP side) update `node-types.ts` constants, `highlights.scm`, linter rule;
    run `npm test`.

## Open Questions

None at design time. The phasing is intentionally structured so that each
phase delivers standalone value and can ship independently.

## Honest Note

**Phase A alone delivers ~90% of the visible value** (all option keywords
highlight, including inside macros, across all 423 PROCs) at ~10% of the risk.
Phases B–D add CST precision and per-proc linter accuracy. If at any point a
phase's grammar work destabilizes, we can stop at a phase boundary and still
have shipped the highlighting the user asked for.
