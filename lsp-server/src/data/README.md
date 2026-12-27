# SAS Catalog Data — Provenance & Attribution

This directory ships SAS language data adopted from the official SAS Institute VS
Code extension. The data is consumed at runtime by `catalog-provider.ts` to drive
completion and signature help (and, later, hover documentation).

## Source

| Field | Value |
|---|---|
| **Upstream repo** | https://github.com/sassoftware/vscode-sas-extension |
| **Tag adopted** | `v1.20.0` base (`4d1928a`), selective `pubsdata` merge from `v1.22.0` (`fbb748e`) |
| **Commit hash** | `4d1928a88e9d7cacde87545d028738fd69ef9f6c` / `fbb748e` |
| **Upstream commit date** | 2026-06-29 (selective merge 2026-12-27) |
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
- `pubsdata/` — adopted from upstream `server/pubsdata/` at `v1.20.0`, with a
  selective merge from `v1.22.0` (`fbb748e`) that adds `HYPERTUNE.json`,
  `QRUN.json`, `R.json`, `Functions/en/base.json` (`SUBSTR`), and net-new
  statements/options across 24 existing procedure JSONs while preserving all
  existing statements and `supportSiteInformation` Help Center links.
  Contains `procedures.json` (426 procedure names) plus `Procedures/en/` (426
  files), `Functions/en/` (`base.json` 703 entries, `macro.json` 42 entries),
  and `Statements/en/` (`datastep.json`, `global.json`, `macro.json`,
  `standalone.json`).
- `procedures-overlay.json` — Stage 10 supplemental definitions for procedures
  absent from upstream `pubsdata` (SAS/GRAPH `GPRINT`, `GKEYMAP`, `GTESTIT`,
  `GAREABAR`, `GIMPORT`, `SGDESIGN`, `GDEVICE` interactive statements; Base and
  utility `PLOT`, `CHART`, `TIMEPLOT`, `CALENDAR`, `FORMS`, `EXPLODE`,
  `CONVERT`, `DBF`, `DBLOAD`, `METADATA`, `OLAP`, `SOAP`, `STP`, `PMENU`,
  `FSBROWSE`, `FSEDIT`, `FSVIEW`, `PRODUCT_STATUS`, `PRESENV`; ETS/OR/QC/STAT
  and Viya `FORECAST`, `NLP`, `NETFLOW`, `LP`, `INTPOINT`, `ISHIKAWA`,
  `TCALIS`, `HPLSO`, `HPNLIN`, `HPTMINE`, `HPTMSCORE`).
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
