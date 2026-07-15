# Phase 0 Known Grammar Gaps (post common-clinical stabilization)

**Date:** 2026-07-15
**Status:** Catalogued — out of Phase 0 scope (advanced/exotic SAS features)
**Context:** See `docs/superpowers/specs/2026-07-15-sas-extension-improvement-design.md` and `docs/superpowers/plans/2026-07-15-sas-extension-improvement-phase0.md`.

## Summary

Phase 0 stabilized the grammar for **core clinical SAS** — the statements that dominate CRO/clinical codebases. Nine common-clinical grammar root causes were fixed (Tasks 1, 2, 3, 5, 6, 3b, 4ab, 4, 2b), and a cross-cutting scanner defect (Task 7) was corrected so that errors localize instead of swallowing entire files.

The s-test conformance files still produce ERROR/MISSING nodes. These are **advanced and exotic SAS features** that the grammar does not yet model — documented here as the known-issues tail for future work. They are not regressions; they were previously hidden inside whole-file ERROR blobs that the Task 7 scanner fix exposed.

The 6 conformance tests in `stress-conformance.test.ts` remain `.skip`'d, each with a documented reason below.

## What now parses (core clinical SAS — fixed in Phase 0)

- DATA steps with `length`, `format`, `informat`, `input`, `set ... (rename=())`, `assignment`, `keep`/`drop`/`retain`/`by`
- PROC SQL: `select *`, `select a.*` (qualified star), `create table ... as`, basic joins, `where`, `group by`, `order by`
- PROC FORMAT: `value`/`invalue` with numbers, ranges (`1-5`, `18-<40`), comma-lists (`'MOD','MODERATE'`), `other=`, `$`-prefixed character formats, `multilabel`/`prefix=` options
- PROC SGPLOT: `band`, `series`, `scatter`, `refline`, `xaxis`/`yaxis`, `inset` with parenthesized option values (`lineattrs=(thickness=2)`)
- Macro language: `%macro`/`%mend`, `%if`/`%then`/`%else` (including value consequents `%then 1;`), `%do`, `%let`, `%put` (simple), `%local`/`%global`, positional/keyword parameters
- Name literals (VALIDVARNAME=ANY): `'my var'n` in data names, assignment targets, keep/drop/retain/by/length
- `libname`/`filename` with `key=value` options (`access=readonly`)
- CARDS/DATALINES/CARDS4 freeform data blocks (and these no longer swallow the file on unrelated errors)

## Known gaps by file (the residual tail)

These are the constructs that still produce ERROR/MISSING. Grouped by feature family; line numbers reference the s-test files.

### s-test/01 (macro stress test) — 21 nodes, macro-language edges
- `%put` with freeform text containing `!`, `%macro_call`, `>`, `%` — `macro_put_statement`/`macro_text` tokenization too narrow (L52, L111, L171, L187)
- `%do i = 1 %to 10 %by 3` — `%by` in iterative `%do` (L59)
- `%abort cancel;` / `%abort return;` — `%abort` with arguments (L95, L69)
- `%bquote(50% > 25%)`, `%str(,)` inside function calls — quoting functions with special chars (L109, L111, L121, L123, L135, L139, L148)
- `%sysfunc(exist(work.&ds))` — nested data-set references in macro functions (L140, L181)
- SQL inside macros: `create table`, `select ... into` (L146, L149, L152)
- `set work.combined end=eof` — `end=` dataset option in set (L162)
- `%symget(cats('row_', &i))` — nested macro functions (L171)
- `%sysmacexist(util_trim)` — macro-existence function (L181)

### s-test/02 (datastep/SQL comprehensive) — 37 nodes, broad surface
- **Input pointer controls:** `@1 subjid $3.`, `+1 status $8.`, `@13 score 5.1` (L97-100) — column-style input
- **Array initialization:** `array scores{5} score1-score5 (85, 90, ...)`; `_temporary_`; multi-dim `array grid{2,3}` (L112-114, L131)
- **Hash objects:** `declare hash h(dataset: '...', multidata: 'no')`, `h.find()`, `h2.add_key()` (L184, L193, L199, L207)
- **Sum statement:** `running_total + age` (L150)
- **Put with `=` shorthand:** `country= running_total=` (L155-156, L207)
- **SQL advanced:** `into :country_list separated by ','`, subqueries `(select avg(...) from ...)`, `having count(*) >= 1`, `mean(age) as mean_age format=8.1` (L255-263)
- **PROC TRANSPOSE options:** `out=...(drop=_name_) prefix=Score_` (L280, L282)
- **PROC DATASETS:** `delete dump cntlin_fmt / memtype=data` (L289)

### s-test/03 (clinical TFL reporting) — 20 nodes, PROC DSLs
- `title1 justify=left "..."` — title with options (L76)
- **PROC REPORT DSL:** `define`, `compute`, `rbreak`, `style(column)={...}`, `style=[...]` (L90-101)
- **PROC TABULATE DSL:** `table (trt01p all='Total'),`, `(aesev all='Any AE')*n=' '*f=3.0` (L112-114)
- **PROC UNIVARIATE:** `class ... / order=data` (L110)
- **Macro params with empty defaults:** `outname=, tflno=, title=` (L144) — keyword param with no value
- `%if &byvar ne %then` — empty-value condition test (L151)
- Macro call with `key=value` args spanning multiple lines (L161)

### s-test/04 (graphics) — 3 nodes, GTL only
- **GTL (proc template):** `define statgraph`, `seriesplot`, `scatterplot`, `layout`, `endlayout` (L101-111) — the entire GTL template sub-language is unsupported. SGPLOT (the non-GTL path) now parses cleanly.

### s-test/05 (SDTM/ADaM) — 6 nodes, proc dataset options
- PROC TRANSPOSE/COMPARE options with embedded dataset options: `out=work.x(drop=_name_) prefix=Mean_`, `keep=usubjid aedecod`, `compare=...(keep=...)`, `outnoequal listall method=absolute` (L162-184)

### s-test/06 (syntax edge cases) — 19 nodes, exotic
- `proc print data=work.'weird names'n label` — name_literal in proc option (L43)
- `%if &val = %then %do` — empty-value macro condition; `%abort return` (L67, L69)
- `select count(*) into :nobs from work.'weird names'n` — SQL into + name_literal (L79-80)
- `set work.'weird names'n end=eof` — name_literal + `end=` in set (L86, L159)
- **Array with bounds + initialization:** `array offsets{-2:2} _temporary_ (10 20 30 40 50)` (L111)
- **Put `=` shorthand:** `offsets{i}=` (L113, L143)
- **Hash objects:** `declare hash hh(dataset: '...')` (L117, L135)
- **`filename pipe`:** `filename syspipe pipe 'echo ...'` (L151)
- `put 'Piped line: ' line` (L155)
- `run cancel` — cancelled data step (L164)

## Feature families needing future grammar work

Ranked by clinical frequency (subjective):

1. **PROC REPORT / PROC TABULATE DSLs** — very common in TFL (table/figure/listing) generation. Large surface (define/compute/style/table-expression syntax).
2. **Hash objects** (`declare hash`, `.add_key()`, `.find()`, `.next()`) — common in advanced derivations.
3. **Array initialization & bounds** (`array x{5} (1 2 3 4 5)`, `_temporary_`, `{2,3}`) — common.
4. **SQL `into :macrovar` / `separated by`** — common in dynamic code generation.
5. **Macro quoting functions** (`%bquote`, `%str` with special chars) — common in robust macros.
6. **Input pointer/column controls** (`@n`, `+n`) — common in legacy data reads.
7. **`put` `=` shorthand** (`var=` prints the variable's value) — common in debugging/logging.
8. **Macro params with empty defaults** (`key=,`) — common in flexible macro APIs.
9. **GTL (proc template)** — niche; only for complex graphics.
10. **`filename pipe` / `run cancel`** — niche.

## Decision

Per the user's decision (2026-07-15), these gaps are documented as known-issues and deferred. Phase 0 is "substantially complete" for core clinical SAS. The conformance tests remain skipped with reasons. Work proceeds to Phase 1 (data layer) and Phase 2 (features).
