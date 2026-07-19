# Developer Guide — zed-sas

> **Audience:** developers working **on** the extension. For using it, see the [README](README.md).

This document is the developer-facing reference: architecture, the dual-grammar build, the test suite, the grammar rollout procedure, the current capability inventory (what's real vs. stubbed), known gaps and tech debt, and the full roadmap.

---

## Table of Contents

- [Architecture](#architecture)
- [Repository Layout](#repository-layout)
- [Build & Test](#build--test)
- [The Grammar Rollout Procedure](#the-grammar-rollout-procedure)
- [Capability Inventory (what's actually implemented)](#capability-inventory-whats-actually-implemented)
- [Known Gaps & Tech Debt](#known-gaps--tech-debt)
- [Roadmap](#roadmap)
- [Key Files](#key-files)
- [Conventions](#conventions)

---

## Architecture

Three decoupled layers, one source of truth: the tree-sitter concrete syntax tree (CST).

```
Zed Editor Process
 ├── Rust/WASM extension wrapper  (src/lib.rs, zed_extension_api 0.7.0)
 │     • registers the grammar via extension.toml [grammars.sas] commit pin
 │     • language_server_command() → spawns the Node.js LSP via worktree.which("node")
 │
 ├── Tree-sitter SAS grammar  (C, compiled by Zed from the pinned GitHub commit)
 │     • editor surface: drives highlights.scm, brackets.scm, outline.scm, indents.scm
 │
 └── Node.js/TypeScript LSP server  (lsp-server/, JSON-RPC over stdio, LSP 3.17)
      • web-tree-sitter@0.26.8 WASM at lsp-server/grammars/tree-sitter-sas.wasm
      • LSP surface: diagnostics, navigation, completion, formatting
```

### The dual-parse model

SAS is parsed **twice**:

1. **Editor surface** — Zed compiles the grammar to C from the commit pinned in `extension.toml` and uses it for highlighting, bracket matching, outline, and indentation.
2. **LSP surface** — the TypeScript LSP server loads the same grammar as WASM via `web-tree-sitter` and re-parses for diagnostics, navigation, completion, and formatting.

**Both surfaces must point at the same grammar commit** or behavior diverges. Keeping them in sync is what the [grammar rollout procedure](#the-grammar-rollout-procedure) is for.

### Architectural invariants

- **No LSP logic in the Rust sandbox** — `src/lib.rs` only spawns the server.
- **No regex parsing in the LSP** — operate on the CST. (One deliberate exception: macro call-site detection is regex-based because user macro calls parse as ERROR nodes — see [workarounds](#workarounds-and-why).)
- **Never attempt macro expansion** — the macro processor is Turing-complete; static expansion is undecidable. Macro bodies are treated as opaque. This is a hard design boundary.
- **Centralize node-type strings** in `src/analysis/node-types.ts` — don't scatter string literals across feature modules.

### Workarounds and why

- **Macro call-site detection is text-based.** User macro calls (`%foo(a,b)`) currently parse as ERROR nodes (the grammar can't distinguish them from macro-function calls without an identifier-resolution step). `navigation.ts` and `symbol-index.ts` fall back to a regex scan for `%name` patterns, and an exclusion list filters built-in macro keywords so they aren't mistaken for call sites.
- **`src/lib.rs` hard-codes an absolute path** (`D:/Work/MIC/lsp-server/dist/server.js`). `zed_extension_api` 0.7 exposes no way for an extension to discover its own install directory, so a relative path would resolve against the user's project root. This works only because the dev extension's install dir is a junction to the repo. Must be refactored to `language_server_installation` + `download_file` before publishing.
- **`SymbolIndex.scanWorkspace()` is a stub** — the actual scanning lives in the module-level `scanWorkspaceFiles` function in `server.ts`.

---

## Repository Layout

```
.
├── extension.toml              # Zed manifest: grammar pin + LSP registration
├── Cargo.toml / src/lib.rs     # Rust extension wrapper (LSP delegation only)
├── extension.wasm              # Compiled Rust crate (dev artifact)
│
├── languages/sas/              # Zed language config + tree-sitter queries
│   ├── config.toml             #   language descriptor (comments, brackets, tab_size)
│   ├── highlights.scm          #   token highlighting (base SAS, macro, PROC, SQL)
│   ├── brackets.scm            #   bracket matching (( ), [ ])
│   ├── indents.scm             #   auto-indent anchors
│   ├── outline.scm             #   editor outline entries
│   ├── injections.scm          #   placeholder (SQL handled via highlights @type, not injection)
│   └── textobjects.scm         #   vim text objects
│
├── lsp-server/                 # TypeScript LSP server (the real intelligence)
│   ├── package.json            #   deps: web-tree-sitter, vscode-languageserver, vitest, esbuild
│   ├── esbuild.config.mjs      #   bundles src/server.ts → dist/server.js (ESM)
│   ├── src/                    #   server + feature modules (see below)
│   ├── grammars/tree-sitter-sas.wasm  # committed runtime WASM (LSP surface)
│   └── tests/                  #   12 Vitest suites
│
├── grammars/
│   ├── sas.wasm                # Zed's build cache (gitignored — delete to force recompile)
│   └── sas/                    # read-only mirror of the grammar at the pinned commit
│
├── tree-sitter-sas/            # CANONICAL grammar repo (source of truth — edit grammar.js HERE)
│
├── s-test/                     # grammar conformance corpus (12 large SAS programs)
├── test.sas / test2.sas / test3.sas   # ad-hoc samples (test3.sas = realistic ADaM program)
│
├── docs/                       # runbook, model/token guides, superpowers/ specs
├── .planning/                  # GSD phase artifacts + STATE.md + debug/
├── .gsd/                       # GSD framework (SPEC, ROADMAP, templates)
└── PROJECT_RULES.md            # canonical process rules incl. the grammar rollout procedure
```

### Grammar source trees (critical distinction)

There are **two** grammar source trees. Editing the wrong one silently no-ops:

| Path | Role | Edit? |
|------|------|-------|
| `D:/Work/tree-sitter-sas/` | **Canonical git repo**, source of truth. Pushed to `github.com/rajwanur/tree-sitter-sas`. The `extension.toml` pin points here. | ✅ Edit `grammar.js` here |
| `D:/Work/MIC/grammars/sas/` | Read-only mirror at the pinned commit (so the source is browsable in-tree). Zed does **not** build from this. | ❌ Never edit — it's a throwaway clone |
| `D:/Work/MIC/lsp-server/grammars/tree-sitter-sas.wasm` | Compiled runtime WASM (LSP surface). | ❌ Rebuild, don't hand-edit |
| `D:/Work/MIC/grammars/sas.wasm` | Zed's build cache (editor surface). Gitignored. | ❌ Delete to force recompile |

> Local edits in `D:/Work/MIC/grammars/sas/` silently accumulate and only surface later as install failures (see [Troubleshooting](#troubleshooting-failed-to-compile-grammar-sas)).

### LSP server module map (`lsp-server/src/`)

| File | Responsibility |
|------|----------------|
| `server.ts` | Entry point, capability registration, workspace scan, handler wiring |
| `documents.ts` | `TextDocuments` manager + debounced (500 ms) diagnostic pipeline |
| `diagnostics.ts` | `collectErrors()` from ERROR/MISSING nodes, cascade suppression |
| `semantic-linter.ts` | 5 lint rules, `ScopeTracker` |
| `code-actions.ts` | 7 quick-fix mappings |
| `navigation.ts` | definition / references / rename / prepareRename |
| `completion.ts` | keyword/PROC/function/macro-var/dataset completion + resolve |
| `signature-help.ts` | function parameter hints |
| `formatting.ts` | AST indentation + `=` alignment |
| `symbol-index.ts` | `SymbolIndex` — case-insensitive workspace index |
| `catalogs.ts` | static catalogs (116 keywords, 20 PROCs, 98 functions, 31 auto-macro-vars) |
| `analysis/` | `ast-helpers.ts`, `node-types.ts` (diagnostic-code enum), `scope-tracker.ts` |
| `utils/` | `position.ts` (offset/position conversion), `debounce.ts` |

---

## Build & Test

### Prerequisites

- **Rust** (rustup) — for the Zed extension wrapper. `Cargo.toml`: edition 2024, `zed_extension_api = "0.7"`.
- **Node.js 20+** + npm — for the LSP server and grammar tooling.
- **Windows build tools** (see `PROJECT_RULES.md`): `cl.exe` (MSVC) is **not** available on the dev machine; native `tree-sitter parse`/`test` need `CC=gcc` (gcc at `/c/ProgramData/mingw64/mingw64/bin/gcc`). `npx tree-sitter build --wasm` needs no C compiler (uses wasi-sdk, auto-downloaded).

### Commands

```bash
# LSP server
cd lsp-server
npm install
npm run build          # esbuild → dist/server.js (ESM)
npm run check          # tsc --noEmit (type-check only)
npm test               # vitest run --reporter=verbose
npm run test:watch     # vitest in watch mode

# Zed extension wrapper
cargo build            # produces extension.wasm

# Grammar (canonical repo)
cd ../tree-sitter-sas
npx tree-sitter generate
CC=gcc npx tree-sitter test     # see "Corpus baseline" below
npx tree-sitter build --wasm    # no C compiler needed
```

### Test suite (`lsp-server/tests/`)

| File | Covers |
|------|--------|
| `grammar-loading.test.ts` | WASM init, parse-tree generation, ERROR/MISSING detection |
| `diagnostics.test.ts` | parse-error collection, cascade suppression, diagnostic codes |
| `linter.test.ts` | AST helpers, `ScopeTracker`, all 5 semantic rules |
| `code-actions.test.ts` | all 7 quick-fixes; non-SAS diagnostics ignored |
| `completion.test.ts` | keyword/PROC/function routing, `&`/`.`/`(` triggers, resolve |
| `signature-help.test.ts` | active-parameter tracking, nested parens, case-insensitivity |
| `navigation.test.ts` | definition, references, rename, prepareRename (`&SYS*` rejection) |
| `formatting.test.ts` | indentation, `tabSize` clamp, CARDS verbatim, `=` alignment, idempotency |
| `symbol-index.test.ts` | symbol extraction, case-insensitive lookup, incremental updates |
| `integration.test.ts` | full server lifecycle, diagnostic pipeline |
| `clinical-program.test.ts` | conformance on `test3.sas` (realistic ADaM) — report-only |
| `stress-conformance.test.ts` | conformance on `s-test/` — files 01/02/03/06 `.skip`'d (Phase 0 tail), 04/05/09 strict, 07/08/10/11/12 ceiling-based (Phase 3) |
| `highlights.test.ts` | Phase 3 highlight-COVERAGE gate — new node types must receive a `.scm` capture |

**Total: 233 tests pass, 4 skipped** (the skipped ones are the Phase 0 architectural tail: files 01/02/03/06). Phase 3 (2026-07-20) added files 07-12 as ceiling-based active assertions + a highlight-coverage test file.

### Corpus baseline

`CC=gcc npx tree-sitter test` in the canonical grammar repo (`grammars/sas/`) reports **188 parses, 187 successful** (162 test cases across 16 corpus files, including `proc_fcmp.txt`). The single known failure — `macro_language` → "Nested macro definition + call (G-03 Phase 1)" — is **pre-existing** (fails on every commit since `f62d302`, contains no recent-feature keywords). Don't re-investigate it unless *that specific* case regresses. A *different* failure count is the regression to chase.

---

## The Grammar Rollout Procedure

> **When:** after any change to the grammar (`D:/Work/tree-sitter-sas/grammar.js`) **or** the highlight queries (`languages/sas/*.scm`). Skipping steps causes silent failures — stale caches, un-recompiled grammars, or a single bad `.scm` reference that disables highlighting for the **entire** SAS language.

Full canonical procedure lives in `PROJECT_RULES.md` ("Extension Grammar Rollout Procedure"). Summary:

1. **Edit the canonical repo:** `D:/Work/tree-sitter-sas/grammar.js`
2. **Regenerate + test:** `npx tree-sitter generate && CC=gcc npx tree-sitter test && npx tree-sitter build --wasm`
3. **Copy WASM** to `D:/Work/MIC/lsp-server/grammars/tree-sitter-sas.wasm`
4. **Push** the grammar repo to GitHub; capture `NEW_HASH=$(git rev-parse HEAD)`
5. **Bump** `commit = "<NEW_HASH>"` under `[grammars.sas]` in `extension.toml`
6. **Clear** Zed's stale cache: `rm -f D:/Work/MIC/grammars/sas.wasm`
7. **Reset** the throwaway mirror: `git -C D:/Work/MIC/grammars/sas checkout -- . && git -C D:/Work/MIC/grammars/sas clean -fd && git -C D:/Work/MIC/grammars/sas checkout <NEW_HASH>`
8. **Reinstall** the dev extension in Zed (full reinstall, not reload)

### Highlight-query rules

- **Prefer keyword literals** (`"var" @keyword`) over node-type captures — GLR conflict resolution can route `var` to `tabulate_var_statement`, but the keyword token is always present.
- **Verify new node types exist** before referencing them: `grep '"type"' src/node-types.json | grep -i X` after `generate`.
- **Validate queries compile** before reinstall: either `npx tree-sitter highlight <sample.sas>` (copy the `.scm` into `tree-sitter-sas/queries/`) or a `web-tree-sitter` `Query` constructor pass, which **throws** on unknown node types (fastest signal).
- **Container vs. token precedence:** Zed resolves overlapping captures **last-wins**. Put token-level literal captures *after* container captures — e.g. `(macro_definition) @preproc` tints the block, then `"%do" @keyword` later overrides at the `%do` token's range.

### Troubleshooting: "failed to compile grammar 'sas'"

The Zed UI error is generic — read `Zed.log` (`%LocalAppData%/Zed/logs/Zed.log`) to find the real cause:

| `Zed.log` signature | Root cause | Fix |
|---------------------|-----------|-----|
| `failed to checkout revision ... Your local changes would be overwritten by checkout: grammar.js` | The throwaway mirror `D:/Work/MIC/grammars/sas/` has uncommitted local edits (grammar.js edited in the wrong tree). | Reset the mirror (rollout step 7). |
| `skipping compilation of sas parser because the existing compiled grammar is up to date` | Stale `grammars/sas.wasm` cache (step 6 missed). | `rm -f D:/Work/MIC/grammars/sas.wasm`, reinstall. |
| `Error loading highlights query` / `Invalid node type "X"` | A `.scm` references a node/token absent from the compiled grammar (pin mismatch or typo). | Confirm `extension.toml` pin is the commit introducing node `X`; validate query compiles. |
| C-compiler error during `compiling sas parser` | Genuine grammar source error. | Reproduce with `CC=gcc npx tree-sitter test`, fix, re-run the full rollout. |

---

## Capability Inventory (what's actually implemented)

This is the authoritative list of what the LSP server **registers and handles**, verified against `server.ts` and the test suite. Use it to avoid re-discovery and to spot drift.

### Registered LSP capabilities (`onInitialize`)

| Capability | Handler | Status |
|------------|---------|--------|
| `textDocument/publishDiagnostics` (push) | `documents.ts` pipeline | ✅ Working |
| `textDocument/completion` | `handleCompletion` | ✅ Working |
| `completionItem/resolve` | `handleResolve` | ✅ Working |
| `textDocument/signatureHelp` | `handleSignatureHelp` | ✅ Functions only |
| `textDocument/definition` | `handleDefinition` | ✅ Working |
| `textDocument/references` | `handleReferences` | ✅ Working |
| `textDocument/rename` + `prepareRename` | `handleRename` / `handlePrepareRename` | ✅ Working |
| `textDocument/codeAction` | `handleCodeAction` | ✅ Working |
| `textDocument/formatting` | `handleFormat` | ✅ Full-document only |

### NOT registered (despite earlier doc claims — do not document as features)

- **`textDocument/hover`** — no provider. *(On the roadmap — Phase 2A.)*
- **`textDocument/documentSymbol`** — no provider. The `outline.scm` query exists for the editor gutter, but there's no LSP outline.
- **`workspace/symbol`** — no provider. *(Roadmap — v2, ADV-04.)*
- **`textDocument/rangeFormatting`** — formatting is whole-document only.
- **`textDocument/onTypeFormatting`** — not registered. *(Roadmap — Phase 2C.)*
- **No `didChangeConfiguration`** — no settings support.

### Diagnostic codes (authoritative)

Defined in `src/analysis/node-types.ts`:

```
sas.syntax.error                   sas.semantic.undeclared-variable
sas.syntax.missing-semicolon       sas.semantic.missing-mend-label
sas.syntax.missing-run             sas.semantic.unused-param
sas.syntax.missing-quit            sas.semantic.unmatched-do
sas.syntax.missing-end             sas.semantic.unmatched-end
sas.syntax.missing-mend
sas.syntax.unclosed-construct
```

**Code-action coverage gaps (tech debt):** `sas.semantic.undeclared-variable`, `sas.semantic.unused-param`, `sas.semantic.unmatched-do`, and `sas.semantic.unmatched-end` have **no associated quick fixes**. The `sas.syntax.missing-mend` action exists but the linter never emits that exact code (it emits `sas.syntax.error` or `sas.semantic.missing-mend-label`). See [tech debt](#known-gaps--tech-debt).

### Catalog sizes (verified)

- `SAS_KEYWORDS`: **116** entries (note: `SELECT` and `DROP` appear twice)
- `PROC_CATALOG`: **20** entries (`MEANS, PRINT, SORT, TRANSPOSE, FREQ, TABULATE, REG, GLM, MIXED, SQL, DATASETS, CONTENTS, EXPORT, IMPORT, REPORT, GPLOT, GCHART, UNIVARIATE, CORR, LOGISTIC`)
- `FUNCTION_CATALOG`: **98** entries
- `AUTO_MACRO_VARS`: **31** entries
- `PROC_CATALOG[*].statements`: **dead data** — never read by any code path (only `description` is consumed by completion resolve).

### Symbol index (what's extracted)

From each `.sas` file on workspace scan / open / change:

| Kind | Source | Scope |
|------|--------|-------|
| `macro` | `%MACRO` name field | `global` |
| `parameter` | `macro_parameter` name | parent macro name |
| `variable` | **top-level** `%LET` only ( `%LET` inside a macro body is skipped) | — |
| `dataset` | `DATA` step names; `libref.name` → library scope; simple → `work`; `_NULL_` skipped | library or `work` |
| `library` | `LIBNAME` name | `global` |

> **`SET`/`MERGE` targets are NOT indexed** — dataset completion/references see only `DATA`-step-created datasets, not read sources.

---

## Known Gaps & Tech Debt

### Grammar gaps (the residual tail — produce ERROR/MISSING nodes)

Ranked roughly by clinical frequency. Full detail in `docs/superpowers/specs/2026-07-15-phase0-known-grammar-gaps.md` with per-file residual counts.

1. **PROC REPORT / TABULATE DSLs** — `define`/`compute`/`style`/table-expression shallow
2. **Hash objects** — `declare hash`, `.add_key()`, `.find()`, `.next()`
3. **Array init & bounds** — `array x{5} (1 2 3 4 5)`, `_temporary_`, `{2,3}`
4. **SQL `into :macrovar` / `separated by`**
5. **Macro quoting functions** with special chars (`%bquote`, `%str`)
6. **INPUT pointer/column controls** (`@n`, `+n`)
7. **`put` `=` shorthand** (`var=`)
8. **Macro params with empty defaults** (`key=,`)
9. **GTL** (`proc template` / `define statgraph` / `layout`/`endlayout`) — niche
10. **`filename pipe` / `run cancel`** — niche

**Fundamentally unfixable (require macro expansion):**
- **Identifier + macro concatenation** (`_c&i`, `work._cont_&i`) — G-15. The lexer can't glue `_c` + `&i` back together. Workaround: assign to a macro var first.
- **Macro expansion generally** — by design (Turing-complete preprocessor).

### Language-intelligence gaps

- No hover (roadmap Phase 2A)
- No document/workspace symbols (roadmap Phase 2D / v2 ADV-04)
- Completion not context-aware (roadmap Phase 2B — zone-based completion)
- Signature help = functions only, not PROCs/user-macros
- Dataset navigation sees only created datasets, not read targets
- No file-system watcher (new files outside the editor require LSP restart)
- Range formatting not supported
- UTF-16 column conversion unimplemented for non-ASCII
- `undeclared-variable` lint has false positives in nested macros

### Code-action / lint inconsistencies (tech debt)

- 4 semantic codes have no quick fixes.
- `sas.syntax.missing-mend` action is unreachable (the linter emits adjacent codes instead).
- `PROC_CATALOG[*].statements` arrays are dead data.

### Operational / publishing debt

- **Dev-install only** — not on the Zed marketplace.
- `src/lib.rs` hard-codes a machine-specific absolute path → must refactor before publish.
- **No CI** — `ARCHITECTURE.md` sketches a `.github/workflows/ci.yml` but none exists.
- `.planning/STATE.md` is stale (last updated 2026-04-26; predates all Phase 0 work; progress block reads `7/6 = 117%`).

### Documentation drift (to reconcile)

- README claimed `folds.scm` exists — **it doesn't** (only 6 query files). *(Corrected in the new README.)*
- README claimed "signature help for procedures" — **false** (functions only). *(Corrected.)*
- `injections.scm` status unclear across docs (it's a placeholder).
- README/CONTRIBUTING describe the grammar as an in-repo subtree; it's a standalone repo now.
- `STACK.md` says "TypeScript 5.x, NOT 6.0"; `package.json` pins `typescript: 6.0.3`.
- `ROADMAP.md` inline checkboxes mark Phases 4–5 unchecked despite being complete; same in `REQUIREMENTS.md` traceability.

### Open debug investigations (`.planning/debug/`)

- `extension-silent-install.md` — recurrent silent install failure (no evidence gathered).
- `sas-macro-syntax-errors.md` — macro-call parsing breaking subsequent code (likely mostly resolved by post-v1.0 grammar work, but never formally closed).

---

## Roadmap

The project has **two overlapping roadmap layers**. The GSD v1.0 milestone shipped the original feature set; the "superpowers" plan is the **currently active** roadmap layered on top.

### Layer 1 — GSD v1.0 (shipped, 2026-04-26)

All six phases complete. Each has a `SUMMARY.md` under `.planning/phases/`. (Test counts in the table are the **LSP Vitest counts at each phase's completion** — historical, not current. The grammar corpus is separate; today's totals are [here](#build--test).)

| Phase | Name | Delivered |
|-------|------|-----------|
| 01 | grammar-foundation | tree-sitter-sas from scratch (DATA/PROC/macro/SQL/CARDS); ~160 corpus test cases |
| 02 | editor-integration | Rust wrapper + all query files + config |
| 03 | lsp-core-diagnostics | LSP scaffold + diagnostics + 7 code actions (45 tests) |
| 04 | navigation-intelligence | `SymbolIndex` + definition/references/rename (82 tests) |
| 05 | completion-assistance | catalogs + completion + macro vars + signature help (113 tests) |
| 06 | formatting-polish | AST indentation + `=` alignment (135 tests total) |

### Layer 2 — Superpowers improvement plan (active)

From `docs/superpowers/specs/2026-07-15-sas-extension-improvement-design.md`. Phase 0 is in progress; Phases 1–2 are planned.

#### Phase 0 — Grammar stabilization (in progress)

**Goal:** real-world clinical SAS parses cleanly.
**Done-criterion:** all 6 `s-test/` conformance tests un-skipped & passing; `test3.sas` clinical test passes strict assertions; existing tests green.
**Status:** *substantially complete* for core clinical SAS. `test3.sas` parses with **0 errors**; all 4 macros (incl. nested) index correctly. The formal gate (6 `s-test` tests) remains `.skip`'d against the residual grammar gaps above. The gaps catalog declares Phase 0 "substantially complete" and work proceeds to Phase 1.

**Remaining Phase 0 tasks:** close the residual grammar gaps (or formally accept deferral), remove the temp `gap-catalog.test.ts`, run the cascade-suppression review.

#### Phase 1 — Data layer (planned)

Adopt the official `sassoftware/vscode-sas-extension`'s `server/data/*.json` + `server/pubsdata/**/*.json` (Apache-2.0) as runtime-loaded static assets; build `catalog-provider.ts`; refactor `catalogs.ts` to consume it; add Apache-2.0 attribution.

#### Phase 2 — Features on the CST (planned, 4 sub-phases)

- **2A Rich hover** — new `hover.ts`; `identifyCursorSymbol` → classify → `catalog-provider.getDoc` → Markdown. *(Closes the "no hover" gap.)*
- **2B Zone-based completion** — new `zones.ts` deriving zones from a CST ancestor walk (replacing the official extension's lexer state-machine). *(Closes the "completion not context-aware" gap.)*
- **2C On-type formatting + more lint** — `documentOnTypeFormattingProvider` (triggers `\n`, `;`); new lint rules (deprecated syntax, naming conventions, unbalanced PROC/RUN/QUIT, unreachable code).
- **2D Snippets + outline + folding** — adopt `proc-snippets.json`; enrich `outline.scm`; **add `folding.scm`** (currently absent). *(Closes the "no document symbols" gap partially.)*

#### Cross-cutting (woven through 0–2)

- Reconcile `injections.scm` docs vs. reality
- Update README/CONTRIBUTING for the standalone-repo grammar
- Resolve esbuild ESM/CJS contradictions
- Reconcile `ROADMAP.md`/`REQUIREMENTS.md` checkbox drift
- Fix the TypeScript 5.x-vs-6.0.3 contradiction
- Refresh `.planning/STATE.md`
- Close the two `investigating` debug files

### Layer 3 — v2 / future (deferred, from `REQUIREMENTS.md`)

- **ADV-01:** PROC-specific argument completion for 200+ PROCs
- **ADV-02:** Advanced configurable formatting (keyword casing, comment normalization)
- **ADV-03:** Advanced data-flow analysis (variable types through `SET`/`MERGE`/`UPDATE`)
- **ADV-04:** Workspace-wide symbol search (`workspace/symbol`)

### Explicitly out of scope (ever)

- SAS code execution / run submission (needs proprietary SAS infrastructure)
- Full macro expansion / static evaluation (Turing-complete → undecidable)
- SAS connection profiles / server integration / SAS Content browsing
- SAS Notebook (`.sasnb`) support
- ODBC / external data source integration
- Projects beyond ~100 files (v1 is CRO-sized)

---

## Key Files

| What | Where |
|------|-------|
| Project goal/scope | `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md` |
| GSD roadmap | `.planning/ROADMAP.md` |
| Active roadmap (superpowers) | `docs/superpowers/specs/2026-07-15-sas-extension-improvement-design.md`, `docs/superpowers/plans/2026-07-15-sas-extension-improvement-phase0.md` |
| Phase artifacts | `.planning/phases/01-grammar-foundation/` … `06-formatting-polish/` |
| Known grammar gaps catalog | `docs/superpowers/specs/2026-07-15-phase0-known-grammar-gaps.md` |
| Architecture deep-dive | `.planning/research/ARCHITECTURE.md`, `.planning/research/STACK.md`, `.planning/research/PITFALLS.md` |
| Process rules + grammar rollout | `PROJECT_RULES.md` |
| Runtime config | `extension.toml`, `languages/sas/config.toml`, `lsp-server/package.json` |
| LSP entry + capabilities | `lsp-server/src/server.ts` |
| Conformance corpus | `s-test/01…06*.sas`, `test3.sas`, `lsp-server/tests/stress-conformance.test.ts`, `lsp-server/tests/clinical-program.test.ts` |
| Debug log | `.planning/debug/*.md` |

---

## Conventions

- **GSD methodology:** SPEC → PLAN → EXECUTE → VERIFY → COMMIT. No implementation until SPEC is FINALIZED. One task = one commit (`type(scope): description`, scope = phase for phase work). See `PROJECT_RULES.md`.
- **Commit types:** `feat`, `fix`, `docs`, `refactor`, `test`, `chore`.
- **TypeScript:** strict, ES modules, 2-space indent, semicolons, trailing commas, camelCase/PascalCase. Must pass `tsc --noEmit`.
- **Rust:** edition 2024, `cargo fmt` + `cargo clippy`.
- **Grammar:** edit `grammar.js` only; `src/` is generated. Every new rule needs corpus test cases. Always run the full [rollout procedure](#the-grammar-rollout-procedure) after a grammar change.
- **Search-first:** grep before reading whole files (see `PROJECT_RULES.md`).
