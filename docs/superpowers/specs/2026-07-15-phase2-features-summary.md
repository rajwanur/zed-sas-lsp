---
phase: 2
plan: sas-extension-improvement (Features on the CST)
completed_at: 2026-07-18
---

# Phase 2 Summary — Features on the CST

## Goal (from the design spec)

Implement four feature areas on the stable CST (Phase 0) and the new data
layer (Phase 1): rich hover documentation (2A), zone-based completion (2B),
on-type formatting + more lint rules (2C), and snippets + outline + folding
(2D). Each consumes the tree-sitter CST as the single source of truth.

## Results

- 9 implementation tasks completed across two waves; all test gates green.
- **214 tests passed | 4 skipped** at completion (was 163 | 4 at Phase 2 start
  — **+51 new tests**, zero regressions). The 4 skips are the unchanged Phase 0
  grammar-conformance residuals.
- `tsc --noEmit` clean; `dist/server.js` rebuilt and verified end-to-end
  (hover, zone completion, and the new lint diagnostics confirmed live in the
  bundle).
- Two user-reported Wave-1 issues investigated and fixed mid-flight: hover
  silently failing on SAS keywords (anonymous-node classification), and
  snippets not triggerable (Zed limitation on space-containing prefixes).

## Tasks Completed

### Wave 1 — 2A Hover + 2D Folding/Outline/Snippets (self-contained, low-risk)

| Task | Description | Commit |
|------|-------------|--------|
| 1 | Extract cursor-symbol + doc-renderer shared modules; add `getAncestorsAtPosition` + `classifyZone` | `refactor(phase2): extract cursor-symbol + doc-renderer modules` |
| 2 | 2A Rich hover (PROC/function/statement) via `identifyCursorSymbol` + pubsdata | `feat(phase2-2a): rich hover documentation` |
| 3 | 2D `folding.scm` for DATA/PROC/macro/DO/comment blocks | `feat(phase2-2d): folding, outline enrichment, and PROC/DATA snippets` |
| 4 | 2D `outline.scm` enrichment (DO blocks + label/format/informat) | (same commit as 3) |
| 5 | 2D `snippets/sas.json` (11 templates) + `extension.toml` wiring | (same commit as 3) |
| — | **Fix:** hover on keywords (anonymous tokens like proc/data/run/set) | `fix(phase2-2a): hover now works on SAS keywords/statements` |
| — | **Fix:** snippet prefixes must be space-free for Zed trigger | `fix(phase2-2d): snippet prefixes must be space-free` |

### Wave 2 — 2B Zone completion + 2C On-type fmt + Lint (touches shared code)

| Task | Description | Commit |
|------|-------------|--------|
| 6 | 2B Zone-based completion (CST-ancestor classification filters the set) | `feat(phase2-2b): zone-based completion` |
| 7 | 2C Linter refactor: monolithic `lintSemantic` → `LintRule[]` registry (behavior-preserving) | `refactor(phase2-2c): linter rule registry` |
| 8 | 2C Four new lint rules (unbalanced-PROC, deprecated, naming, unreachable) | `feat(phase2-2c): four new semantic lint rules` |
| 9 | 2C On-type formatting (reuses `computeIndentEdits`, scoped to cursor line) | `feat(phase2-2c): on-type formatting` |

## Architecture (what changed)

### Wave 1 — shared foundation + editor-side assets

```
lsp-server/src/
  analysis/cursor-symbol.ts   NEW — identifyCursorSymbol (extracted from
    navigation.ts), identifyNavigationSymbol (filters to navigable kinds),
    classifyZone + Zone type (2B), getAncestorsAtPosition in ast-helpers.
  doc-renderer.ts             NEW — formatFunctionDoc (extracted) + rich
    renderFunctionHover / renderProcHover / renderStatementHover (pubsdata).
  hover.ts                    NEW — handleHover; registered hoverProvider.
languages/sas/
  folding.scm                 NEW — @fold on structural blocks (Zed auto-discovers)
  outline.scm                 ENRICHED — DO blocks + label/format/informat
snippets/sas.json             NEW — 11 PROC/DATA/macro templates (space-free prefixes)
extension.toml                + snippets = ["snippets/sas.json"]
```

### Wave 2 — completion routing + linter + formatting

```
lsp-server/src/
  completion.ts               handleCompletion computes zone; getDefaultCompletions(zone)
    filters by zone (data/proc/macro/global); appendZoneStatements pulls from
    the adopted JSON (SASDataStepStatements, SASMacroStatements, SQLKeywords).
  semantic-linter.ts          lintSemantic(tree, text) = RULES.flatMap(r => r.run).
    LintRule interface; 5 original rules + 4 new as named constants.
  formatting-ontype.ts        NEW — handleOnTypeFormat reuses computeIndentEdits,
    filtered to params.position.line.
  server.ts                   + hoverProvider, documentOnTypeFormattingProvider,
    connection.onHover, connection.onDocumentOnTypeFormatting.
```

### Key design decisions (preserved throughout)

- **Single source of truth = the tree-sitter CST.** Zones are derived from CST
  containment (`classifyZone` walks the ancestor chain), not a ported lexer
  state machine. Hover identifies tokens via the CST. Lint rules consume the
  tree. On-type formatting reuses the AST-based indent engine.
- **Public catalog API preserved.** No exported symbol name/type changed; the
  merged catalog from Phase 1 feeds hover, completion, and the new lint rules.
- **Navigation semantics preserved.** `identifyNavigationSymbol` filters the
  extended `identifyCursorSymbol` to navigable kinds (macro/variable/parameter)
  so go-to-definition/references/rename keep their exact pre-Phase-2 behavior.
- **Refactor before extend.** The linter was refactored into a rule registry
  *before* adding new rules; the existing tests proved behavior preservation
  (all 34 linter/diagnostics/code-actions tests passed unchanged).

## Feature behaviors

### 2A — Rich Hover
- PROC names → purpose + syntax + statements list (pubsdata).
- Functions → syntax + argument table (pubsdata) or typed params (overlay).
- Statements/keywords (SET, MERGE, RUN, ...) → docs from pubsdata statements.
- Macro functions, statements. Unknown identifiers → null (no false hover).

### 2B — Zone-Based Completion
- **global**: keywords + PROCs + functions (full set; the fallback).
- **data**: keywords + functions + DATA-step statements; PROCs omitted.
- **proc**: keywords + functions + SQL keywords; PROCs omitted mid-step.
- **macro**: functions + PROCs (macros wrap PROCs) + macro statements/functions.

### 2C — On-Type Formatting + Lint Rules
- On-type: newline trigger corrects mis-indented content on the cursor's line
  (reuses `computeIndentEdits`, scoped to one line). `;` is a deliberate no-op.
- Lint rules added: `unbalanced-proc-run`, `deprecated-syntax` (options obs=0),
  `naming-convention` (reserved words + 32-char limit), `unreachable-after-run`.

### 2D — Snippets + Outline + Folding
- Folding: DATA/PROC/macro/DO/comment blocks foldable.
- Outline: + DO blocks, label/format/informat statements.
- Snippets: 11 templates (`procsql`, `datastep`, `macro`, ...). Type the prefix,
  Tab/Enter to expand (or Ctrl-Space to open the completion menu).

## Verification Evidence

- `npm run check` (tsc --noEmit): clean.
- `npm run test`: 17 files, **214 passed | 4 skipped**.
- Bundle rebuilt; verified end-to-end:
  - Hover on PROC MEANS returns full syntax + statements list.
  - Zone completion inside a DATA step omits PROCs and adds DATA-step statements.
  - An unterminated PROC emits `sas.semantic.unbalanced-proc-run`.
- Pinned regression tests for the two Wave-1 fixes (keyword hover, space-free
  snippet prefixes).

## Deviations Applied

- **[Rule 1 — Bug]** Hover silently failed on SAS keywords (anonymous nodes).
  Fixed by classifying anonymous keyword tokens directly from their text before
  the walk-up. Pinned with 3 regression tests.
- **[Rule 2 — Missing critical]** Zed struggles to trigger snippets with
  space-containing prefixes. Fixed by making all prefixes space-free; added a
  test asserting no prefix contains whitespace.
- **[Rule 1 — Bug]** The unreachable-after-run rule's original premise (find
  statements inside a step after `run;`) was wrong for this grammar — the
  grammar kicks post-run code out as ERROR nodes. Refined the rule to detect
  ERROR nodes following terminated steps; verified against actual grammar
  behavior.

## Done-criterion (spec line 223)

> All four feature areas implemented with their test gates green; the existing
> ~163 tests green; the Phase 0 conformance tests still green.

**All satisfied.** 2A/2B/2C/2D implemented with dedicated test suites; existing
tests green (zero regressions across both waves); Phase 0 conformance (4 skips)
unchanged.
