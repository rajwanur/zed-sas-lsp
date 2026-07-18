---
phase: 1
plan: sas-extension-improvement (Data Layer)
completed_at: 2026-07-18
---

# Phase 1 Summary — Data Layer

## Goal (from the design spec)

Adopt the official VSCode SAS extension's rich syntax and documentation content
as MIC's authoritative source for hover and completion, while preserving MIC's
architecture (single source of truth: the tree-sitter CST).

## Results

- 5 tasks completed; all verifications passed.
- `catalog-provider.ts` loads and indexes all adopted JSON; `catalogs.ts`
  refactored to consume it; existing tests pass with **no regression**;
- Attribution in place (`NOTICE`, `src/data/LICENSE.apache`, `src/data/README.md`).
- Test suite: **163 passed | 4 skipped** (was 146 | 4) — +17 new
  catalog-provider tests, zero regressions, the 4 skips are unchanged Phase 0
  grammar-conformance residuals unrelated to the data layer.

## Tasks Completed

| Task | Description | Commit |
|------|-------------|--------|
| 1 | Adopt vscode-sas-extension v1.20.0 JSON assets + Apache-2.0 attribution | `feat(phase1): adopt vscode-sas-extension v1.20.0 data assets` |
| 2 | `catalog-provider.ts` — loader + typed indexes + merge layer | `feat(phase1): add catalog-provider with merged JSON indexes` |
| 3 | Refactor `catalogs.ts` to consume the provider (exports unchanged) | `refactor(phase1): catalogs.ts consumes catalog-provider` |
| 4 | 17 catalog-provider unit tests (loading, synthesis, merge, pinned entries) | `test(phase1): catalog-provider unit tests` |
| 5 | Full-suite + tsc verification, this summary | (this doc) |

## Deviations Applied

- **[Rule 2 — Missing critical]** The source repo ships no `NOTICE` file, so
  Apache-2.0 §4(d) attribution was added at the repo root (`NOTICE`) and in
  `src/data/README.md`. Licensing is a Phase 1 done-criterion.
- **[Rule 1 — Bug / data fidelity]** `SUBSTR` is absent from the adopted
  `pubsdata/Functions/en/base.json` (only `SCAN` and others are present there).
  Rather than drop the three test files that pin SUBSTR, the merge layer falls
  back to the flat `server/data/SASFunctions.json` help text for any function
  pubsdata lacks. MIC's hand-typed overlay still wins overall, so SUBSTR keeps
  its typed params. No test was weakened.

## Architecture (what changed)

```
lsp-server/src/
  data/                       NEW — adopted JSON assets (Apache-2.0)
    README.md                 provenance + re-sync instructions
    LICENSE.apache            Apache-2.0 full text
    server-data/              verbatim mirror of upstream server/data/
    pubsdata/                 verbatim mirror of upstream server/pubsdata/
  catalog-provider.ts         NEW — loads + indexes JSON, merges with overlay
  catalogs.ts                 REFACTORED — thin consumer; overlay data retained
```

**Merge model (three-way):**
1. The adopted JSON (`server-data/` + `pubsdata/`) is the authoritative breadth
   layer — hundreds of procedures, functions, statements, formats, informats,
   macro constructs, auto-variables.
2. MIC's previously hand-curated literals (now `MIC_*_OVERLAY` constants in
   `catalogs.ts`) are the high-fidelity layer — they carry typed `ParamInfo[]`
   detail and curated descriptions that the JSON lacks.
3. `buildCatalog(overlay)` merges them: **overlay wins on conflict**, JSON fills
   in every entry the overlay never covered. Synthesis maps pubsdata's recursive
   `arguments[]` onto MIC's flat `params` (`optional`→`required`,
   `dataTypes[0]`→`type`), with flat-catalog help text as a final fallback.

**Public API preserved verbatim** (contract requirement — consumers
`completion.ts` and `signature-help.ts` are unchanged):
`ParamInfo`, `FunctionEntry`, `ProcEntry`, `SAS_KEYWORDS` (`string[]`),
`PROC_CATALOG` (`Record<string,ProcEntry>` uppercased), `FUNCTION_CATALOG`
(`Record<string,FunctionEntry>` uppercased), `AUTO_MACRO_VARS`
(`Array<{name,description}>`).

## Verification Evidence

- `npm run check` (tsc --noEmit): clean.
- `npm run test`: 13 files, 163 passed | 4 skipped.
- Pinned entries asserted at both the provider level (`catalog-provider.test.ts`)
  and through the consumer handlers (`completion`/`signature-help`/`integration`):
  - `MEANS` PROC description contains "descriptive statistics".
  - `SUBSTR` function description contains "substring", 3 typed params preserved.
  - `SCAN` function has params derived from pubsdata.
  - `SYSDATE` auto-variable present.
- Merge breadth confirmed: keywords/PROCs/functions/auto-vars all exceed the
  original overlay sizes; synthesized `SQL` PROC and `ABS` function now present.

## Files Changed

- `NOTICE` (new) — Apache-2.0 attribution.
- `lsp-server/src/data/` (new) — 500 JSON files + README + LICENSE.apache.
- `lsp-server/src/catalog-provider.ts` (new) — loader, types, merge layer.
- `lsp-server/src/catalogs.ts` (refactored) — overlay retained, exports derived
  from `buildCatalog`.
- `lsp-server/tests/catalog-provider.test.ts` (new) — 17 unit tests.

## Done-criterion (spec line 154)

> `catalog-provider.ts` loads and indexes all adopted JSON; `catalogs.ts`
> refactored to consume it; existing completion tests pass with no regression;
> attribution in place.

**All four satisfied.** Phase 1 is complete; Phase 2 (features on the CST) can
consume the new data layer via `catalog-provider.ts`.
