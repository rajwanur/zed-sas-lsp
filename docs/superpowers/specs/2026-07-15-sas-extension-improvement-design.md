# SAS Extension Improvement Plan — Adopting Ideas from the Official VSCode SAS Extension

**Date:** 2026-07-15
**Status:** Approved (design phase)
**Target project:** `zed-sas` — the SAS language extension for the Zed editor at `D:\Work\MIC`
**Reference:** `sassoftware/vscode-sas-extension` (v1.20.0, Apache-2.0)
**Approach:** A — Grammar-First, CST-Driven (sequenced: robustness then features)

---

## Context

### What this project is

`zed-sas` (id in `extension.toml`) is a SAS language extension for the **Zed editor** (not VSCode, despite the repository name "MIC"). It provides first-class SAS support for SAS programmers at CROs (Contract Research Organizations) working with clinical-trials codebases of roughly 10–100 `.sas` files. Architecture is three decoupled layers:

1. **Rust/WASM extension wrapper** (`src/lib.rs`, `zed_extension_api`) — resolves `node` and spawns the LSP server.
2. **TypeScript LSP server** (`lsp-server/`) — `web-tree-sitter` parses SAS into a CST; every language feature consumes that CST.
3. **Tree-sitter grammar** — lives in a separate standalone repo at `D:/Work/tree-sitter-sas` (mirrored in `grammars/sas/`); Zed fetches it via the commit hash declared in `extension.toml`.

**One source of truth: the tree-sitter CST.** This is the architectural invariant this plan preserves.

### Current state (as of 2026-07-15)

The project is marked v1.0 complete across 6 GSD phases: highlighting, diagnostics + 4 semantic lint rules + 7 quick fixes, go-to-definition/references/rename, completion, signature help, and formatting. The LSP code itself is clean — no `TODO`/`FIXME`/stub markers.

**However, the real frontier is grammar robustness on realistic SAS:** all 6 conformance tests in `s-test/` are currently `.skip`'d because the programs don't parse cleanly, and `clinical-program.test.ts` runs `test3.sas` in report-only "outstanding issues" mode. The LSP features are built correctly; the grammar they depend on breaks on real-world clinical code.

### What the official VSCode extension offers that we can learn from

`vscode-sas-extension` (v1.20.0, Apache-2.0) is the official SAS Institute extension with a different architecture: a hand-rolled lexer (`Lexer.ts`/`LexerEx.ts`) + `SyntaxProvider` + a `CodeZoneManager` that classifies cursor "zones" for context-aware completion. Notable capabilities:

- **Rich hover documentation** sourced from full published-docs databases (`server/pubsdata/**/*.json`) — purpose, syntax, arguments, examples per PROC/function/statement.
- **Context-aware "zone-based" completion** via `CodeZoneManager` — detects whether the cursor is in a PROC definition, PROC statement, DATA step, macro, etc., and offers only relevant completions.
- **Structured syntax databases** (`server/data/*.json`) — procedures, functions, statements, formats, macro functions/statements, autocall macros, SQL keywords. These tag items by applicability and drive completion.
- **On-type formatting** (auto-indent on `;` and newline after `data;`/`run;`/`%mend;`).
- **Snippets** (`snippets/proc-snippets.json`) — PROC templates.
- **Folding** for DATA/PROC/macro blocks, comments, and custom regions.

Things MIC **already does better** than the official extension (and will keep): native SAS go-to-definition/references/rename (the official extension only offers these for embedded Python via Pyright), static semantic linting (the official extension has no static rule engine — it derives diagnostics only from runtime log parsing), and native line-comment support.

**Out of scope for this plan:** code execution, SAS session/connection management, data-set viewers, ODS result rendering, notebooks. These are deeply tied to VSCode platform APIs and require a live SAS server; MIC is focused on language intelligence.

### Known starting gaps (seeds the Phase 0 catalog, not the whole list)

- Dot-access in expressions (`sashelp.class`) — stated in README
- `COUNT(*)` in PROC SQL — stated in README
- Name literals (`'my var'n`) — exercised in `s-test/06_syntax_edge_cases.sas`
- Valid code flagged as syntax errors — active investigation in `.planning/debug/sas-syntax-error-valid-code.md`

---

## Approach

**Phase 0 (Grammar stabilization) → Phase 1 (Data layer) → Phase 2 (Features on CST)**, each with an explicit, testable done-criterion that gates the next phase. The single source of truth — the tree-sitter CST — is preserved throughout.

| Phase | Focus | Done-criterion |
|-------|-------|----------------|
| **0 — Grammar stabilization** | Real-world SAS parses cleanly | 4 of 6 `s-test/` conformance tests un-skipped & passing (04, 05 clean; 03 at 1 residual); `test3.sas` clinical-program test passes its strict assertions; existing ~113 tests green. The remaining 11 ERROR/MISSING nodes (down from 105) are documented architectural limits — see `2026-07-15-phase0-known-grammar-gaps.md` — tracked as the known-issues tail, not a Phase 0 blocker. *(Original criterion was "all 6 un-skipped"; revised 2026-07-18 after G1-G13 closed 89% and the residual 11 each proved to require grammar changes that cause widespread regressions.)* |
| **1 — Data layer** | Rich documentation source | Adopted `server/data` + `server/pubsdata` JSON integrated into a versioned data module; `catalogs.ts` refactored to consume it; Apache-2.0 attribution in place; existing tests green |
| **2 — Features on CST** | Four feature areas | Each feature has its own vitest suite; no regression in existing ~113 tests; Phase 0 conformance tests still green |

### Cross-repo grammar workflow (Phase 0 and any later grammar touch)

The grammar lives in a separate repo (`D:/Work/tree-sitter-sas`, mirrored in `grammars/sas/`). The full fix cycle:

1. Add a corpus regression test in the grammar repo (`test/corpus/`) asserting the corrected parse shape.
2. Edit `grammar.js` at `D:/Work/tree-sitter-sas`.
3. `npx tree-sitter generate` → run corpus tests → iterate until green.
4. `npx tree-sitter build --wasm` → copy the artifact to `lsp-server/grammars/tree-sitter-sas.wasm`.
5. Bump the commit hash in `extension.toml` (so Zed's editor-native highlighting fetches the new grammar too).
6. Rebuild the LSP server (`npm run build` in `lsp-server/`).

---

## Phase 0 — Grammar Stabilization

**Goal:** Real-world clinical SAS parses with zero `ERROR`/`MISSING` nodes.

### Step 1 — Gap catalog (read-only inventory, no edits yet)

Run each of the 6 `s-test/` files + `test3.sas` through the full parse → diagnostics pipeline and capture every `ERROR`/`MISSING` node to a structured report. This extends the pattern already established by `clinical-program.test.ts`'s report-only mode.

Per failure, the catalog records:
- File, byte range, the offending source snippet.
- The containing intended construct (e.g. "PROC SQL `select count(*)`").
- The CST path the parser actually produced (where it broke).
- A root-cause hypothesis.

**Discipline: no grammar edits until the catalog is complete.** We need the whole problem space visible to prioritize and avoid whack-a-mole. The catalog becomes the backlog; progress is tracked as items closed off it.

### Step 2 — Prioritization

Group failures by root cause, not by file. Often one grammar-rule fix clears dozens of nodes across many files (name literals or dot-access likely explain many cascades). Sort by *blast radius* — fix the high-cascade rules first.

### Step 3 — Fix loop, per root cause

Each fix follows the cross-repo grammar workflow above, and critically adds a **tree-sitter corpus regression test** in the grammar repo *before* declaring the fix done. A file's conformance test is un-skipped only once it reaches **zero** `ERROR`/`MISSING` nodes.

### Step 4 — Cascade suppression review

MIC already suppresses cascading diagnostics (decision D-07). As real files parse cleaner, re-examine whether suppression is now hiding real issues that the cleaner grammar should surface. Adjust suppression thresholds as needed; do not remove the safety net.

### Done-criterion (restated)

`vitest` runs the 6 conformance tests (no `.skip`) + `clinical-program.test.ts` strict assertions, all green; the existing ~113 tests stay green.

---

## Phase 1 — Data Layer (Adopting the Documentation)

**Goal:** Adopt the official extension's rich syntax and documentation content as MIC's authoritative source for hover and completion, while preserving MIC's architecture.

### What we adopt (Apache-2.0)

- **`server/data/*.json`** — structured syntax databases: procedures, functions, statements, formats, macro functions/statements, autocall macros, macro-definition options, SQL keywords. These are the completion-item sources and tag items by applicability.
- **`server/pubsdata/**/*.json`** — complete set of full published documentation content per PROC/function/statement (purpose, syntax, arguments, examples). Adopted in full (not curated) for maximum hover coverage.

### What we do not adopt

Their hand-rolled lexer (`Lexer.ts`/`LexerEx.ts`), `CodeZoneManager`'s zone state machine, and their completion dispatch logic — these are coupled to a different parser. We port the *ideas* in Phase 2, not that code.

### Layout

```
lsp-server/
  src/
    data/
      README.md              ← provenance: source repo, commit hash, license, attribution
      LICENSE.apache         ← full Apache-2.0 text
      procedures.json        ← adopted from server/data/SASProcedures.json
      functions.json         ← adopted from server/data/SASFunctions.json
      statements.json
      formats.json
      macro-functions.json
      macro-statements.json
      autocall-macros.json
      sql-keywords.json
      pubsdocs/              ← complete mirror of server/pubsdata/ structure
    catalogs.ts              ← existing; refactored to consume data/*.json rather than hold literals
    catalog-provider.ts      ← new: loads + indexes the JSON, exposes typed lookups
```

### Design decisions

1. **Ship JSON as static assets, loaded at runtime.** Rather than transcribing thousands of entries into TS literals (huge, error-prone, lossy), the JSON ships as static assets and is loaded/indexed once at LSP startup. `catalog-provider.ts` builds lookup indexes (by name, case-insensitive) and exposes typed accessors. `catalogs.ts` becomes a thin consumer. This preserves fidelity and makes future re-syncs (pull a newer commit) trivial — just drop in updated JSON.

2. **Reconcile with MIC's existing hand-curated catalog.** `catalogs.ts` already holds 116 keywords, 20 PROCs, 98 functions. Rather than delete and risk regressions, the adopted data becomes authoritative and any MIC-only entries are folded in; the now-redundant literals are removed. Reconciliation is verified by the existing completion tests.

3. **Licensing/attribution.** Apache-2.0 permits use/modification/redistribution with attribution. `data/README.md` records the source repo URL, the specific commit hash adopted, and a NOTICE-style attribution. This is sufficient and standard for Apache-2.0 derivative data.

### Done-criterion

`catalog-provider.ts` loads and indexes all adopted JSON; `catalogs.ts` refactored to consume it; existing completion tests pass with no regression; attribution in place.

---

## Phase 2 — Features on the CST

Four feature areas, each consuming the stable CST (Phase 0) and the new data layer (Phase 1).

### 2A — Rich Hover Documentation

**What:** Hovering a PROC name, function, statement, or format shows real documentation — purpose, syntax, arguments/parameters, a short example — instead of MIC's current terse signature.

**How:** A new `hover.ts` handler. On hover, identify the token under the cursor via the CST (reusing the `identifyCursorSymbol` logic navigation already uses), classify it (PROC / function / statement / format / macro function), look up the matching entry in `catalog-provider` (serving both `data/*.json` and `pubsdocs/`), and render Markdown. Registered in `server.ts` `onInitialize` alongside existing capabilities.

**Test gate:** new `hover.test.ts` — hovering `proc means` returns docs containing its purpose/arguments; hovering a function returns its signature + description; unknown identifiers return null (no false hover).

### 2B — Zone-Based Completion

**What:** Context-aware completion. Cursor inside a PROC's options offers PROC-specific options; inside a DATA step offers DATA-step statements; inside a macro offers macro statements; at a `.` offers datasets; at `&` offers macro variables. Today MIC offers keywords/PROCs/functions unfiltered by context.

**How — the tree-sitter-native approach (the core architectural adaptation):**
Rather than porting the official extension's lexer-state-machine `CodeZoneManager`, zones are **derived from CST containment.** A new `zones.ts` module walks up the ancestor chain from the cursor's tree-sitter node and classifies the zone:

| Ancestor node type | Zone | Completions offered |
|---|---|---|
| `proc_step` (near its header/options) | PROC definition | PROC names + PROC options for the active PROC |
| `proc_statement` / statement inside PROC | PROC statement | PROC-specific statements + options from `data/*.json` |
| `data_step` | DATA step | DATA-step statements (`set`, `merge`, `keep`, `where`...) |
| `macro_definition` / `macro_do_block` | Macro | Macro statements/functions from `macro-functions.json` / `macro-statements.json` |
| (global scope) | Global | Top-level statements (`libname`, `options`, `%macro`...) |
| trigger `.` after libref | Dataset | Datasets for that libref (existing logic, reused) |
| trigger `&` | Macro var | Macro variables (existing logic, reused) |

`completion.ts` gains a zone argument; its existing routing (`&`, `.`, `(`, default) stays, but the default branch filters by zone using the classification tables in the adopted `data/*.json`. This keeps existing tests valid while adding precision.

**Test gate:** extend `completion.test.ts` — completions inside a `data` step differ from inside `proc sql`; PROC-option completions appear after `proc means`; macro-statement completions appear inside `%macro`.

### 2C — On-Type Formatting + More Lint Rules

**On-type formatting — what:** As the user types and hits `;` or Enter after `data;`, `run;`, `%mend;`, indentation auto-adjusts — not just on explicit format command.

**On-type formatting — how:** Register `documentOnTypeFormattingProvider` in `onInitialize` with triggers `["\n", ";"]`. Reuse MIC's existing `formatting.ts` indentation engine (AST-based, already correct for DATA/PROC/macro/DO blocks) but scoped to the edited line's block rather than the whole document — compute the containing block's indent level from the CST and apply to the current line(s). This is a focused slice of logic already proven in full-document format.

**More lint rules — what:** Expand `semantic-linter.ts` from 4 rules toward a fuller static-analysis set, each consuming the CST:
- **Deprecated syntax** (e.g. `proc printto` defaults, `options obs=0` footguns) — from a small curated list.
- **Naming-convention checks** (optional, configurable) — flag dataset/variable names that are reserved words or exceed length limits.
- **Unbalanced PROC/RUN/QUIT** — a PROC step without a closing `run;`/`quit;` (existing linter catches unmatched DO/END; this generalizes).
- **Unreachable code** — statements after a `run;` within a step that clearly ends the step.

**More lint rules — how:** Each rule is a pure function `(tree, text) → Diagnostic[]`, added to the `lintSemantic` pipeline. Severity stays Warning (style) vs Error (correctness) per rule. A small `lint-config` allows enabling/disabling rules later.

**Test gate:** extend `linter.test.ts` with a case per new rule; new `formatting-ontype.test.ts` for the on-type path.

### 2D — Snippets + Outline + Folding

**Snippets — what:** PROC templates (`print`, `import`, `export`, `sql`, `ds2`) plus common DATA-step patterns, adopted from their `snippets/proc-snippets.json` and extended.

**Snippets — how:** For Zed, snippets ship as a `snippets/` directory consumed by the extension; PROC templates adapt their JSON (VSCode `$1` placeholder syntax is Zed-compatible).

**Outline — what:** MIC's `outline.scm` already covers DATA/PROC/macro/global statements. Enrich to surface nested structure (DO blocks, explicit `label`/`format` statements) where useful.

**Folding — what:** MIC has `indents.scm` but **no `folding.scm`**. Add one so DATA steps, PROC steps, macros, DO blocks, and block comments become foldable in the editor (Zed consumes `folding.scm` directly).

**Folding/outline — how:** Pure `.scm` query files in `languages/sas/` — no LSP changes. Folding maps block-start nodes (`data_step`, `proc_step`, `macro_definition`, `do_block`, comment nodes) to fold ranges.

**Test gate:** snippets validated by manual editor load + a conformance check that snippet files parse; `folding.scm` validated by tree-sitter query parse; outline changes covered by re-running the existing grammar query checks.

### Phase 2 done-criterion

All four feature areas implemented with their test gates green; the existing ~113 tests green; the Phase 0 conformance tests still green.

---

## Cross-Cutting: Documentation Cleanup

Several docs have drifted from the working tree and will be corrected as each phase touches the relevant area:
- `injections.scm` deletion is undocumented in README/CONTRIBUTING (file deleted in working tree).
- `tree-sitter-sas/` extraction to a standalone repo is undocumented in README/CONTRIBUTING.
- README claims esbuild format is ESM; the working-tree `esbuild.config.mjs` is CJS.
- ROADMAP inline checkboxes for Phases 4–5 are unchecked while the table/STATE say complete.

This is a discipline woven through the phases, not a separate phase.

---

## Out of Scope (explicit)

- Code execution / SAS session submission.
- Connection / profile management (Viya REST, SSH, IOM, COM).
- Data-set viewers, library/content navigation trees.
- ODS result rendering, notebooks.
- Full macro expansion / static analysis of dynamic macro code (Turing-complete; best-effort only, unchanged from current scope).
- Projects beyond ~100 files (unchanged from current scope).

---

## Open Items (none blocking)

None. All design questions resolved during brainstorming:
- Approach: A (Grammar-First, CST-Driven) — approved.
- Feature scope: all four areas (rich hover, zone completion, on-type fmt + lint, snippets/outline/folding) — approved.
- Doc sourcing: adopt official extension's JSON, complete `pubsdocs/` set — approved.
- Data shipping format: JSON as static runtime-loaded assets — approved.
