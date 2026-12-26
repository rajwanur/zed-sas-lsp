# SAS Catalog Data — Provenance & Attribution

This directory ships SAS language data adopted from the official SAS Institute VS
Code extension. The data is consumed at runtime by `catalog-provider.ts` to drive
completion and signature help (and, later, hover documentation).

## Source

| Field | Value |
|---|---|
| **Upstream repo** | https://github.com/sassoftware/vscode-sas-extension |
| **Tag adopted** | `v1.20.0` (verified catalog parity with `v1.22.0` in extension `v0.2.0`) |
| **Commit hash** | `4d1928a88e9d7cacde87545d028738fd69ef9f6c` |
| **Upstream commit date** | 2026-06-29 |
| **Date adopted into MIC** | 2026-07-18 |
| **License** | Apache License 2.0 (see `LICENSE.apache` in this directory) |

## Layout

- `server-data/` — verbatim mirror of the upstream `server/data/` directory.
  Contains `SASProcedures.json`, `SASFunctions.json`, `SASFormats.json`,
  `SASInformats.json`, `SASGlobalStatements.json`, `SASDataStepStatements.json`,
  `SASDataStepOptions.json`, `SASDataSetOptions.json`, `SASMacroFunctions.json`,
  `SASMacroStatements.json`, `SASAutocallMacros.json`, `SASAutoVariables.json`,
  `SASCallRoutines.json`, `SQLKeywords.json`, `MacroDefinitionOptions.json`,
  `SASGlobalProcedureStatements.json`, plus the additional catalog files present
  upstream (`DS2*`, `SASContextPrompt`, `Style*`, `WHERE`, `ODS_Tagsets`, …), the
  `Statements/` subdirectory (per-option expansions of individual statements), and
  the `Procedures/` subdirectory (deeply detailed definitions for DATA, MACRO, ODS,
  DEFINE_EVENT, DEFINE_TAGSET, STATGRAPH).
- `pubsdata/` — verbatim mirror of the upstream `server/pubsdata/` directory.
  Contains `procedures.json` (an index of procedure names) plus the full published
  documentation set: `Procedures/en/` (423 files), `Functions/en/`
  (`base.json`, `macro.json`), and `Statements/en/` (`datastep.json`,
  `global.json`, `macro.json`, `standalone.json`).
- `LICENSE.apache` — full text of the Apache License 2.0, copied verbatim from
  the upstream `LICENSE` file.

The files in `server-data/` and `pubsdata/` are **byte-for-byte copies** of the
upstream files at the commit above. No transformations were applied at adoption
time; all schema handling (`#cdata` unwrapping, `Keywords.Keyword` list-vs-object
normalization, case-insensitive indexing, and merging with MIC's hand-typed
overlay) happens at runtime in `catalog-provider.ts`.

## Re-syncing

To pull a newer version of the official extension's data:

1. `git clone https://github.com/sassoftware/vscode-sas-extension` (or update an
   existing clone).
2. Check out the desired tag (e.g. `v1.21.0`).
3. Record the new commit hash, tag, and adoption date in the table above.
4. Replace `server-data/` and `pubsdata/` with fresh copies.
5. Re-run the catalog-provider tests (`vitest run catalog-provider`) and the
   full suite (`npm run test`) to catch any schema drift.

## Attribution (Apache-2.0 §4(d))

This product includes software and data developed by SAS Institute Inc. and
contributed to the `sassoftware/vscode-sas-extension` project
(https://github.com/sassoftware/vscode-sas-extension), licensed under the Apache
License, Version 2.0. The original copyright notices and license terms are
preserved in `LICENSE.apache`.
