# Plan: Fix grammar + LSP gaps surfaced by test3.sas (clinical table-gen)

**Status:** ✅ Grammar phases 1-5 COMPLETE — zero syntax errors. Remaining: Phase 6 (L-01 semantic linter) is optional.
**Created:** 2026-07-14
**Last updated:** 2026-07-14
**Driver:** `test3.sas` + `lsp-server/tests/clinical-program.test.ts`

## Final results

```
[test3.sas] grammar errors: 0
[test3.sas] macro_variable_reference nodes: 94; 6 flagged undeclared
Tests: 9 passed (9)  -- all structural + report-only tests green
```

All four macros are recognized: `count_records`, `build_analysis_suite`,
`derive_flag` (nested), `generate_demog_table` (13 keyword params extracted).

### Key root-cause discovery: G-18 (macro body step reachability)

The single most impactful gap was **G-18**: `proc_step` and `data_step`
were only in `_top_level_item` but **NOT** in macro bodies. The
`macro_definition`, `macro_do_block`, and `macro_if_statement` rules used
`repeat(choice($.statement, $.macro_statement))` — and `statement` does
not include `proc_step`/`data_step`. This meant **no PROC or DATA step
could ever parse inside any `%macro` body or `%do` block** — the core of
every clinical macro. Fix: added `$.data_step, $.proc_step` to all 5
`repeat(choice(...))` sites. This single fix resolved the entire class
of cascade failures that had been attributed to individual PROC statement
gaps (G-13, G-16, etc.).

### Gaps fixed (chronological)

| Gap | Description | Phase |
|-----|-------------|-------|
| G-03 | `%put` / user macro calls inside macro bodies | P1 |
| G-01 | Macro var as dataset name (`data &out`) | P2 |
| G-02 | Macro var as assignment target (`&flag = 'Y'`) | P2 |
| G-10 | `&var.` trailing dot in dotted contexts | P2 |
| G-04 | Macro var in keep/drop/by/length/label/class/... | P3 |
| G-06 | Keyword-param space-list / `%str()` defaults | P4 |
| G-05 | `title1`/`footnote1` regex | P5 |
| G-11 | SQL DISTINCT | P4+ |
| G-12 | SQL CALCULATED | P4+ |
| G-13 | PROC MEANS output bare keyword=, /options | P4+ |
| G-16 | PROC REPORT column groups + define style()=[] | P4+ |
| G-17 | Empty `%let x =;` | P4+ |
| G-08 | PROC FORMAT value/invalue/picture | P4+ |
| **G-18** | **proc_step/data_step in macro bodies (root cause)** | **P4+** |
| + | freq_tables /options, sql_table_ref macro refs, dotted_identifier macro refs, ods_statement key=value, set_statement %do, datasets_delete/reg_delete macro refs | P4+ |

---

## 1. Context

A new realistic ADaM table-generation program (`test3.sas`) was added along
with a vitest conformance harness
(`lsp-server/tests/clinical-program.test.ts`). The program exercises three
required macro shapes:

| # | Macro | Shape | Expected grammar behavior |
|---|-------|-------|---------------------------|
| 1 | `%count_records(indata, whereclause)` | Positional params only | Should parse cleanly, params extractable |
| 2 | `%build_analysis_suite(indata=, outdata=)` | Macro **containing** a nested macro `%derive_flag` | Nested `%macro`/`%mend` recognized; macro call `%derive_flag(...)` inside body works |
| 3 | `%generate_demog_table(...)` | Large keyword-param macro, ~13 params with defaults incl. space-lists & `%str()` | All params extract; `%do`/`%scan` loops parse; PROC FREQ/MEANS/REPORT/DATASETS bodies parse |

The harness has two layers:

- **Structural recognition (strict).** Asserts the grammar sees the three
  required macros and indexes them. Must stay green.
- **Outstanding issues (report-only).** Runs the full parse + diagnostic
  pipeline and logs every ERROR/MISSING and semantic warning with its line.
  Asserts only well-formedness, never zero count.

The Bash tool / `npx tree-sitter` could not be executed in this environment
(Git Bash is unavailable), so the gap list below is derived from
**detailed static analysis** of `test3.sas` against
`grammars/sas/grammar.js`. Counts are therefore *expected*; the harness will
produce the authoritative numbers on first run.

---

## 2. Gap catalog

Gaps are tagged **G-\*** (grammar) or **L-\*** (LSP). Each is traced to the
exact grammar/LSP line.

### G-01 — Macro variable used as a DATA-step dataset name  ★ HIGH
**Constructs in test3.sas:**
```sas
data &outdata;            /* build_analysis_suite, derive_flag */
set adam.&indata;         /* build_analysis_suite */
data &indata;             /* derive_flag */
```
**Grammar:** `data_name` (grammar.js:201) and `data_reference`
(grammar.js:702) only accept `$.identifier` (or `library.dataset` of two
identifiers). A bare `&outdata` produces an ERROR, and because `data_step`
requires `data_name` before the `;`, the whole step collapses into ERROR.
**Impact:** Every clinical macro that parameterizes its dataset name (the
vast majority) fails to parse. The `keep`/`where` lines below it then
cascade into ERROR siblings.
**Scope:** 2 steps in `derive_flag` + 1 in `build_analysis_suite` = 3
contaminated DATA steps.

### G-02 — Macro variable as an assignment target  ★ HIGH
**Construct:**
```sas
if &condition then &flagvar = 'Y';   /* derive_flag */
else &flagvar = 'N';
```
**Grammar:** `assignment_statement` (grammar.js:741) requires `field('target',
$.identifier)`. `&flagvar` is a `macro_variable_reference`, so the assignment
becomes a bare_statement fallback and the `= 'Y'` is mis-consumed.
**Impact:** Flag/variable-deriving macros (extremely common in ADaM BDS
datasets — `AVAL`, `CHG`, `BASE` derivations) mis-parse.

### G-03 — User macro calls (`%put`, `%mymacro(...)`) inside macro bodies  ★ HIGH
**Constructs:**
```sas
%put NOTE: ...;          /* generate_demog_table, count_records */
%derive_flag(&outdata, AESEVFL, ...);   /* build_analysis_suite */
```
**Grammar:** `macro_statement` (grammar.js:514) **deliberately excludes**
`macro_call_statement` to avoid parser state explosion (see comment
grammar.js:510–513). So `%put`, `%derive_flag(...)`, and any user macro
invoked from inside another macro become ERROR nodes. They DO work at the
top level (`_top_level_item`), but not nested.
**Impact:** The single most damaging gap for clinical code. Almost no real
macro body will parse cleanly because `%put` logging and helper-macro
invocations are everywhere. Also defeats `%derive_flag` as a *nested*
macro call (the explicit requirement of macro #2).

### G-04 — Macro variable in identifier-list statements (`keep`/`drop`/`class`/`by`/`length`/`label`)  ★ MEDIUM
**Constructs:**
```sas
keep USUBJID &trtvar &trtvarn ...;     /* build_analysis_suite */
by &trtvar;                            /* PROC SQL cross-ref + sort */
length &flagvar $1;                    /* derive_flag */
class &trtvar;                         /* PROC MEANS */
where &popflag = "&popval";            /* (where_statement uses expression — OK) */
```
**Grammar:** `keep_statement` / `drop_statement` / `by_statement` /
`length_statement` / `label_statement` and the PROC-specific
`*_class_statement` / `means_freq_statement` etc. take
`repeat1($.identifier)` only. By contrast, `means_var_statement`
(grammar.js:1061), `print_var_statement`, `retain_statement`, and
`array_statement` **already** accept `choice($.identifier,
$.macro_variable_reference)` — so the pattern is established but not
applied uniformly.
**Impact:** Mid-tier. `where`/`var` already work; the inconsistent ones
just produce localized ERRORs rather than whole-step collapse.

### G-05 — `title1`…`title10` / `footnote1`…`footnote10` not matched  ★ LOW
**Constructs:**
```sas
title1 "Study 123 - Demographics ...";
footnote1 "Generated by clinical_tablegen.sas";
```
**Grammar:** `_title_keyword = /[tT][iI][tT][lL][eE]/` (grammar.js:1536)
matches only the bare word `title`, not `title1`. Same for footnote.
These fall through to `bare_statement` (an identifier) and parse OK, but
they lose the `@keyword` highlight + symbol indexing and the trailing
`"..."` becomes a quoted_string inside the bare statement.
**Impact:** Cosmetic (highlighting) + minor (not in outline). Low priority.

### G-06 — Keyword macro-parameter defaults that are space-lists or `%str()`  ★ MEDIUM
**Constructs:**
```sas
%macro generate_demog_table(
    indata    = adam.adsl,
    contvars = AGE AGEGR1N HEIGHT WT BLBMI,   /* space list */
    where     = %str(),                        /* macro fn */
    ...
);
```
**Grammar:** `macro_parameter_default = $.expression` (grammar.js:486).
`expression` cannot represent a space-separated identifier list
(`AGE AGEGR1N ...`) — `AGE AGEGR1N` is two identifiers with no operator,
which is not a valid expression. `%str()` IS recognized as
`macro_function_call`, so `where=%str()` may parse, but the list-valued
defaults (`contvars`, `catvars`, `stats`) cause the parameter list to
ERROR, and `extractParamNames` therefore returns a *partial* set.
**Impact:** Keyword-parameter extraction for the big macro is incomplete
(the harness logs how many params extract). Symbol indexing + completion
of those params suffers. Does not collapse the macro body.

### G-07 — `libname` with engine / access options  ★ LOW
**Construct (now removed from test3.sas, but still a real-world pattern):**
```sas
libname adam "..." access=readonly;
```
**Grammar:** `libname_statement` (grammar.js:1410) accepts
`quoted_string` optionally followed by `engine identifier +
repeat(identifier)`, so `access=readonly` would parse as two bare
identifiers `access` and `readonly`... actually `access=readonly` has an
`=`, which the rule does not expect → ERROR. (I removed this from
test3.sas to reduce noise, but the gap remains for real code.)
**Impact:** Low–medium for clinical setups.

### G-08 — `PROC FORMAT` not modeled  ★ LOW
**Construct:**
```sas
proc format;
    value agefmt low - 17 = '<18' ...;
    value $sexfmt 'F' = 'Female';
run;
```
**Grammar:** No `format_*` statement rules exist in `proc_body`. The body
falls back to `bare_statement`, so `value agefmt low - 17 = '<18'` becomes
a bare statement ending at `;`. This actually *parses* (bare_statement is
permissive) but produces no useful AST and the `-` / numbers are
undifferentiated. No ERROR, but no real support.
**Impact:** Low — parses via fallback, just not richly.

### G-09 — PROC REPORT `compute`/`define` richness  ★ LOW
**Construct:**
```sas
proc report data=&outdata nowd split='*';
    column PARAM ("Treatment Group" COL1 COL2 COL3 COL4);
    define PARAM / display "Parameter" style(column)=[width=2in];
```
**Grammar:** `report_column_statement` (grammar.js:1084) and
`report_define_statement` (grammar.js:1085) exist but are narrow. The
`("Treatment Group" COL1 ...)` grouping and `style(column)=[...]` options
will likely fall back to bare_statement. Also `data=&outdata` hits G-01
inside the PROC header.
**Impact:** Low — mostly fallback parsing.

### G-10 — `&var.` (macro ref with trailing dot) in identifier position  ★ MEDIUM
**Constructs (present in earlier draft; the principle still applies):**
```sas
data &outdata.;     /* trailing dot terminates the macro name */
&varname._fl        /* &var. used as a name prefix */
```
**Grammar:** `macro_variable_reference` (grammar.js:1388) *does* accept an
optional trailing `.` — good — but the **containing** rules
(`data_name`, `data_reference`, `assignment_statement.target`, statement
lists) still reject the whole `macro_variable_reference` node regardless
of the dot. So `&outdata.` fails for the same reason as `&outdata` (G-01).
**Impact:** Same root cause as G-01/G-02/G-04; fixing the *position*
acceptance fixes the dot form too.

### L-01 — Semantic linter over-reports "undeclared" inside macros  ★ MEDIUM
**Root cause:** G-03. Because `%put`/user-macro-calls inside bodies ERROR,
the `%let`/`%local`/`%global` declarations that would put `nrecs`,
`dsid`, `nobs`, `varname`, etc. into scope are often buried inside ERROR
subtrees. `ScopeTracker` then can't see them, so legitimate `&nrecs`
references get flagged `sas.semantic.undeclared-variable`.
**Impact:** Noisy false positives in the diagnostics panel for any
non-trivial macro. **This gap largely disappears once G-03 is fixed** —
re-run the harness to confirm.

### L-02 — `%MEND` label check vs. nested-macro scopes  ★ LOW
The `%MEND` label rule (semantic-linter.ts:111) walks each
`macro_definition`. Once G-03 is fixed so nested macros parse cleanly,
verify the rule doesn't double-report or mis-scope the nested
`%derive_flag`'s `%mend derive_flag;`. Expected to be fine, but verify.

---

## 2b. New gaps discovered during Phase 4 execution (G-11 through G-16)

After Phase 4 fixed keyword-parameter defaults, `generate_demog_table`'s
**body** revealed deeper gaps not in the original catalog. These were
fixed alongside the Phase 4/5 work.

### G-11 — SQL `DISTINCT` keyword  ★ MEDIUM
`_sql_select_query` did not allow `select distinct ...`. Added
`optional('distinct')` after the `select` keyword. **Fixed.**

### G-12 — SQL `CALCULATED` keyword in ORDER BY / GROUP BY  ★ LOW
`order by calculated trtn` was unsupported. Added `optional('calculated')`
prefix to items in `sql_order_by_clause` and `sql_group_by_clause`. **Fixed.**

### G-13 — PROC MEANS `output` statement richness  ★ MEDIUM
`means_output_statement` couldn't handle: dotted/macro dataset names
(`out=work._cont_&i`), bare keyword= auto-naming (`n= mean= std=`), or
slash options (`/ autoname`). Broadened all three. **Fixed.**

### G-14 — `%do` loop inside `set_statement`  ★ MEDIUM
`set %do i=1 %to &n; work.ds&i %end; ;` — macros commonly build the SET
list dynamically. Added `$.macro_do_block` as a `choice` alternative in
`set_statement`'s repeat. **Fixed.**

### G-15 — Identifier+macro concatenation (`_c&i`, `_cont_&i`)  ★ KNOWN LIMITATION
`_c&i` / `work._cont_&i` glue an identifier to a macro reference with no
separator. This is **genuinely unparseable** without full macro expansion
(the lexer produces `_c` + `&i` as two tokens, and no grammar rule can
join them). test3.sas was refactored to use macro-variable-only dataset
names (`%let contds = _cont_&i; ... work.&contds`) instead. **Documented
as a known limitation; not fixable in the grammar alone.**

### G-16 — PROC REPORT `column` groups + `define` `style()=[]` options  ★ MEDIUM
`column PARAM ("Group" COL1 COL2)` (grouped column with quoted heading)
and `define PARAM / display "Label" style(column)=[width=2in]` were
unsupported. Broadened `report_column_statement` to accept quoted strings
in `()` groups, and `report_define_statement` to accept `style(...)=[...]`
option groups. **Fixed.**

## 3. Severity ranking & recommended order

| Rank | Gap | Why first |
|------|-----|-----------|
| 1 | **G-03** (user macro calls / `%put` in macro bodies) | Single biggest source of ERROR nodes; unblocks realistic macro bodies; also clears most L-01 false positives as a side effect |
| 2 | **G-01** (macro var as dataset name) | Lets `data &out`/`set &in` parse; recovers whole DATA steps |
| 3 | **G-02** (macro var as assignment target) | Same root class as G-01; needed for flag/value derivation |
| 4 | **G-04** (macro var in identifier-list statements) | Uniformity fix; `var`/`where`/`retain`/`array` already do this |
| 5 | **G-06** (keyword-param space-list / `%str()` defaults) | Restores full param extraction for the big macro |
| 6 | **G-10** (trailing-dot `&var.`) | Falls out of G-01/G-02/G-04 for free; verify only |
| 7 | **L-01** (over-reporting) | Re-measure after G-03; residual cases need real scope tracking |
| 8 | **G-05** (`title1`…) | Trivial regex widening; cheap win for highlighting |
| 9 | **G-07** (`libname` options) | Low; small regex/rule addition |
| 10 | **G-08** (PROC FORMAT) | Low; add `format_value_statement` etc. |
| 11 | **G-09** (PROC REPORT richness) | Low; optional enrichment |
| 12 | **L-02** (nested `%MEND` scope) | Verify after G-03 |

---

## 4. Implementation phases

Each phase ends with: regenerate WASM, run the clinical harness, capture
the new diagnostic counts, commit. Grammar source lives in the standalone
repo `D:\Work\tree-sitter-sas\grammar.js`; the in-repo copy
`D:\Work\MIC\grammars\sas\grammar.js` is regenerated from it. After any
grammar change, rebuild the WASM into
`lsp-server/grammars/tree-sitter-sas.wasm`.

> Build commands (run from the standalone grammar repo, then copy artifacts):
> ```
> cd D:/Work/tree-sitter-sas
> npx tree-sitter generate
> npx tree-sitter build --wasm
> cp tree-sitter-sas.wasm  D:/Work/MIC/lsp-server/grammars/
> cp grammar.js            D:/Work/MIC/grammars/sas/grammar.js
> cd D:/Work/MIC/lsp-server && npm test
> ```

### Phase 1 — Macro calls / `%put` inside macro bodies  (G-03)
**STATUS: EDITS APPLIED — build/test verification pending** (Bash unavailable in this environment; see §9 Verification runbook).

**Goal:** `%put`, `%mymacro(...)`, `%mymacro` parse cleanly inside any
macro body.

**Design as implemented (refined from original "Approach A"):**
The original `macro_call_statement` had an **open-ended `$.macro_text`
tail** (`%name <freeform text> ;`). That repeat1 tail, when reachable
inside a recursive `macro_definition` body, is the actual cause of the
~160K-line `parser.c` explosion — not `%name` itself. The fix therefore
splits the two concerns:

1. **Slim `macro_call_statement`** to bounded forms only —
   `%name` or `%name(args)`, no `macro_text` tail.
2. **Add a dedicated `macro_put_statement`** for `%put <freeform>;` —
   `%put` is a *fixed keyword*, so the lexer matches the `%put` token
   deterministically (longer match than bare `%`), eliminating the `%`
   position ambiguity. The freeform body reuses `macro_text` (same form
   `%let` uses).
3. Add **both** `macro_call_statement` (bounded) and `macro_put_statement`
   to `macro_statement` (in-body), and `macro_put_statement` to
   `_top_level_item` (so top-level `%put &nvars;` in test2.sas still works).

**Files edited (identical edits in both copies):**
- `D:\Work\MIC\grammars\sas\grammar.js`
- `D:\Work\tree-sitter-sas\grammar.js`

**Corpus:** Phase-1 cases added to
`D:\Work\tree-sitter-sas\test\corpus\macro_bodies.txt.pending`
(`.pending` so `tree-sitter test` won't auto-load it; user runs
`tree-sitter test --update` to auto-generate expected ASTs — see runbook).

**Acceptance (must verify):** In `test3.sas`, all `%put` and
`%derive_flag(...)` lines inside macro bodies produce **zero** ERROR
nodes. L-01 false-positive count drops substantially (re-measure).
**`parser.c` size must be checked** — if it exploded despite the slimming,
revert `macro_call_statement` from `macro_statement` and rely on
`macro_put_statement` + the existing `bare_statement` fallback for calls.

**Conflict watch:** Adding `macro_call_statement` to `macro_statement`
re-introduces the `macro_definition vs macro_call_statement` conflict.
The existing `conflicts: [$.macro_definition]` entry may suffice; if not,
add `[$.macro_statement, $.macro_call_statement]`.
`macro_put_statement` should NOT conflict (fixed keyword).

### Phase 2 — Macro variable as dataset name & assignment target  (G-01, G-02, G-10)
**STATUS: EDITS APPLIED — build/test verification pending.**

**Goal:** `data &outdata;`, `set &in;`, `&flag = 'Y';`, `&out.` all parse.

**Change (applied):** Loosened the *position* rules, not the macro-variable rule:
```js
data_name: $ => choice(
  $.identifier,
  $.macro_variable_reference,
  seq(field('library', $.identifier), '.', field('dataset', choice($.identifier, $.macro_variable_reference))),
  seq('_NULL_', optional(seq('.', $.identifier))),
),

data_reference: $ => seq(
  choice($.identifier, $.macro_variable_reference),
  optional(seq('.', choice($.identifier, $.macro_variable_reference))),
  optional($.data_set_option),
),

assignment_statement: $ => seq(
  field('target', choice($.identifier, $.macro_variable_reference)),
  optional(choice(
    seq('.', $.identifier),
    seq(choice('[', '{'), $.expression, choice(']', '}')),
  )),
  '=',
  field('value', $.expression),
  ';'
),
```
Because `macro_variable_reference` already consumes an optional trailing
`.`, G-10 (`&out.`) is fixed by the same change — `&out.` is one token,
`lib.dataset` is identifier-`.`-identifier, so no double-dot ambiguity.

**Files edited (identical edits in both copies):**
- `D:\Work\MIC\grammars\sas\grammar.js`
- `D:\Work\tree-sitter-sas\grammar.js`

**Corpus:** Phase-2 cases appended to
`D:\Work\tree-sitter-sas\test\corpus\macro_bodies.txt.pending`.

**Acceptance (must verify):** The three `data &...`/`set &...`/`&flag = ...`
sites in `build_analysis_suite`/`derive_flag` parse with zero ERROR. The
nested `%derive_flag` macro body is now fully clean.

**Conflict watch:** `assignment_statement` vs `bare_statement` already
conflict; adding a `macro_variable_reference` alternative to the target
introduces no new first-token ambiguity (`&` vs `identifier`). Expect
`npx tree-sitter generate` to report no *new* unresolved conflicts.

### Phase 3 — Macro variable in identifier-list statements  (G-04)
**STATUS: EDITS APPLIED — build/test verification pending.**

**Goal:** `keep`/`drop`/`class`/`by`/`length`/`label`/PROC-`class` accept
`&var` alongside identifiers, matching what `var`/`where`/`retain`/
`array` already do.

**Change (applied):** Replaced `repeat1($.identifier)` with
`repeat1(choice($.identifier, $.macro_variable_reference))` (and the
single-identifier equivalents) across the DATA-step statements AND all
PROC body statements that were inconsistent with `*_var_statement`.

**DATA-step statements edited:**
- `keep_statement`, `drop_statement`, `by_statement`
- `length_statement` (the declared name before `$`)

**PROC body statements edited (consistency sweep — all previously
identifier-only, now matching the existing `*_var_statement` pattern):**
- `means_class_statement`, `tabulate_class_statement`,
  `univariate_class_statement`, `logistic_class_statement`
- `means_freq_statement`, `means_weight_statement`, `means_id_statement`,
  `means_types_statement`
- `freq_tables_statement`, `freq_exact_statement`, `freq_weight_statement`,
  `freq_test_statement`
- `print_id_statement`, `print_sum_statement`, `print_pageby_statement`
- `transpose_id_statement`, `transpose_idlabel_statement`,
  `transpose_copy_statement`
- `compare_id_statement`, `compare_with_statement`
- `univariate_freq_statement`, `univariate_weight_statement`,
  `univariate_id_statement`, `univariate_histogram_statement`,
  `univariate_probplot_statement`, `univariate_qqplot_statement`
- `reg_weight_statement`, `reg_id_statement`

The `*_var_statement` rules were already correct (7 of them) — left
unchanged. `where_statement` routes through `expression` (already accepts
`&var`) — unchanged. `label_statement` and `format_statement` left for a
later pass (lower priority; `label &var = "..."` is less common).

**Files edited (identical edits in both copies):**
- `D:\Work\MIC\grammars\sas\grammar.js`
- `D:\Work\tree-sitter-sas\grammar.js`

**Corpus:** Phase-3 cases appended to
`D:\Work\tree-sitter-sas\test\corpus\macro_bodies.txt.pending`.

**Follow-up fixes (after first Phase-3 build still showed the L80 cascade):**
Two additional triggers inside `build_analysis_suite` were missed in the
first pass:
1. **`label_statement`** still required `$.identifier`, so
   `label &flagvar = "...";` errored. Fixed identically to keep/drop/by.
2. **`macro_call_statement` required a trailing `;`**, but real SAS macro
   calls ending in `)` don't need one (the `)` is a complete call; the `;`
   is a null statement). Made the `;` optional **only when parenthesized
   args are present** (the bare `%mymacro;` form still requires `;` to
   bound the call). This lets `%derive_flag(&outdata, ...)` parse without
   a trailing `;`.

**Acceptance (must verify):** `keep USUBJID &trtvar &trtvarn ...;`,
`length &flagvar $1;`, `label &flagvar = "...";`, and
`%derive_flag(&outdata, ...)` (no trailing `;`) all parse with zero ERROR.
Critically, this should un-block the cascade that was swallowing
`build_analysis_suite` (and `generate_demog_table` behind it) — the
structural test "finds at least three top-level macro definitions" should
now pass.

### Phase 4 — Keyword-parameter defaults: space-lists & `%str()`  (G-06)
**STATUS: EDITS APPLIED — build/test verification pending.**

**Goal:** `contvars = AGE AGEGR1N HEIGHT` and `where = %str()` both
extract as parameter defaults, so the `%macro generate_demog_table(...)`
header closes cleanly and `extractParamNames` returns the full set.

**Change (applied):** Replaced `macro_parameter_default: $.expression`
with a new `macro_param_text` rule — a `macro_text`-like form whose raw
token **excludes `,` and `)`** (the parameter delimiters), so a default
value stops at the next parameter separator instead of swallowing it:
```js
macro_parameter_default: $ => $.macro_param_text,

macro_param_text: $ => prec.right(repeat1(choice(
  $.macro_variable_reference,
  $.macro_function_call,
  $.quoted_string,
  $.macro_param_text_token,
))),

macro_param_text_token: $ => /[^;"'&%,)]+/,
```

**Why not reuse `macro_text` directly:** `macro_text_token` is
`/[^;"'&%]+/`, which **allows commas**. A default like
`contvars = AGE AGEGR1N, catvars = SEX` would greedily consume the `,`
separator between parameters, breaking parameter extraction. `%let`
values need commas (`%let x = a, b;`), so the shared `macro_text_token`
can't be changed. The dedicated `macro_param_text_token`
(`/[^;"'&%,)]+/`) is bounded by the parameter delimiters while still
handling space-lists, `&refs`, `%str()`, quoted strings, and numbers.

**Files edited (identical edits in both copies):**
- `D:\Work\MIC\grammars\sas\grammar.js`
- `D:\Work\tree-sitter-sas\grammar.js`

**Corpus:** Phase-4 cases appended to
`D:\Work\tree-sitter-sas\test\corpus\macro_bodies.txt.pending`.

**Acceptance (must verify):**
- `generate_demog_table` is recognized as a `macro_definition` (the L115
  ERROR disappears). The structural test "finds at least three top-level
  macro definitions" passes.
- `extractParamNames` on `generate_demog_table` returns **all** declared
  params (target ≥ 10).
- `whereclause` unused-param warning stays (it's a real unused param).

**Conflict watch:** `macro_param_text` is `repeat1` like `macro_text`,
but bounded (token excludes `,)`), so it shouldn't recurse ambiguously at
the `,`/`)` boundary. The existing `[ $.macro_definition, $.statement ]`
and `[$.macro_definition]` conflicts should remain sufficient.

### Phase 5 — Cheap wins: `title1`/`footnote1` & `libname` options  (G-05, G-07)
**G-05:** Widen the keyword regexes:
```js
_title_keyword:   $ => /[tT][iI][tT][lL][eE][0-9]*/,
_footnote_keyword:$ => /[fF][oO][oO][tT][nN][oO][tT][eE][0-9]*/,
```
**G-07:** Allow `key=value` options on `libname_statement`:
```js
libname_statement: $ => seq(
  alias($._libname_keyword, 'libname'),
  field('name', $.identifier),
  choice(
    seq(field('path', $.quoted_string),
        optional(seq(field('engine', $.identifier),
                     repeat(choice($.identifier, seq($.identifier, '=', $.expression)))))),
    'clear', 'list',
  ),
  ';'
),
```
**Acceptance:** `title1 "..."` highlights as `@keyword` and indexes;
`libname adam "..." access=readonly;` parses without ERROR.

### Phase 6 — Verify & close L-01 / L-02  (L-01, L-02)
After Phases 1–5, re-run the harness. Expected:
- L-01 undeclared-variable warnings drop to near-zero (residual cases are
  genuinely undeclared `&var`s, which are correct warnings).
- L-02: confirm the nested `%derive_flag` `%mend` label check is correct.

If L-01 residuals remain high, the scope tracker needs to also consider
macro **parameters** as in-scope declarations for *sibling* references
(not just child references) — a focused semantic-linter.ts change.

### Phase 7 (optional) — PROC FORMAT & REPORT enrichment  (G-08, G-09)
Add `format_value_statement` / `format_proc_statement` rules for PROC
FORMAT, and enrich `report_define_statement` for `style(...)=[...]`.
Low priority; only if richer AST/outline is wanted.

---

## 5. Per-phase harness expectations

The clinical harness logs counts. Target trajectory:

| Phase | Grammar ERROR nodes | Semantic warnings | Notes |
|-------|---------------------|-------------------|-------|
| baseline | high (~20–40 est.) | high (L-01 driven) | Current state |
| after P1 (G-03) | large drop | large drop | bodies now parse |
| after P2 (G-01/02/10) | near-zero in macro bodies | small drop | DATA steps recover |
| after P3 (G-04) | a few more gone | flat | list statements |
| after P4 (G-06) | flat | flat | param extraction complete |
| after P5 (G-05/07) | flat | flat | cosmetic + libname |
| after P6 (verify) | — | near-zero | L-01/L-02 clear |

> Note: because `PROC REPORT`/`PROC FORMAT` fall back to `bare_statement`
> (which is permissive), they rarely produce ERRORs even today — they
> just produce shallow ASTs. So the ERROR-node count is dominated by
> G-01/02/03/04.

---

## 6. Corpus additions

For each phase, add a minimal tree-sitter corpus case to the standalone
repo (`D:\Work\tree-sitter-sas\test\corpus\`) so the fix is regression-
protected at the grammar level, not only via the LSP harness:

- `macros.txt`:
  - `%put` and `%mymacro(...)` inside a `%macro` body  (P1)
  - `data &out; set &in; &x = 1;`  (P2)
  - `keep a &b c;` / `length &v $8;`  (P3)
  - `%macro m(a = x y z, b = %str()); ... %mend m;`  (P4)
- `base_sas.txt`:
  - `title1 "x"; footnote2 "y";`  (P5)
  - `libname x "p" access=readonly;`  (P5)

---

## 7. Risk & rollback

- **Parser state explosion (G-03):** The original exclusion of
  `macro_call_statement` from `macro_statement` was deliberate (commented
  at grammar.js:510). Re-adding it may bloat `parser.c`. Mitigation:
  Approach A first; if `npx tree-sitter generate` warns of conflicts or
  `parser.c` grows unreasonably, switch to Approach B (dedicated `%put` +
  constrained fallback). Measure before/after `parser.c` line count.
- **Conflict additions:** Each phase lists its conflict watch. Run
  `npx tree-sitter generate` and confirm no *new* unresolved conflicts.
- **WASM rebuild required:** Grammar changes are inert until the WASM is
  rebuilt into `lsp-server/grammars/`. The harness loads the WASM, so a
  stale WASM will show stale results.
- **Rollback:** All grammar work is in the standalone repo; revert the
  commit there and rebuild. The MIC repo only consumes the WASM +
  grammar.js copy.

---

## 8. Definition of done

1. `cd D:/Work/MIC/lsp-server && npm test` — **all** tests green,
   including the new `clinical-program.test.ts` structural checks.
2. The "outstanding issues (report-only)" section logs **zero** grammar
   ERROR nodes for `test3.sas` (semantic warnings may remain only for
   genuinely undeclared variables).
3. `extractParamNames` returns **all** declared params for
   `%generate_demog_table`.
4. The nested `%derive_flag` is recognized as a `macro_definition` scoped
   inside `build_analysis_suite`.
5. New corpus cases added to `D:\Work\tree-sitter-sas\test\corpus\` and
   `npx tree-sitter test` passes.
6. `parser.c` size delta recorded and judged acceptable.

---

## 9. Verification runbook (Phase 1 — execute after applying edits)

> **Why a runbook?** The Bash tool is unavailable in the development
> environment used to write these edits (Git Bash not installed), so
> `npx tree-sitter generate`, the WASM build, and `npm test` could not be
> executed. The grammar edits are complete and internally consistent, but
> **the build/test step must be run manually** to confirm there is no
> parser state explosion and the acceptance criteria hold.

### 9.1 Build the WASM from the updated grammar

```sh
cd D:/Work/tree-sitter-sas

# Regenerate parser.c from grammar.js. WATCH THE OUTPUT:
#   - If you see new "Unresolved conflict" errors, a new conflict was
#     introduced -- add a conflicts[] entry (see "Conflict watch" in the
#     Phase 1 section) and re-run.
#   - Record the parser.c line count BEFORE and AFTER for the explosion check:
#       wc -l src/parser.c      # do this on the pre-edit baseline too
npx tree-sitter generate

# Build the WASM consumed by the LSP server
npx tree-sitter build --wasm

# Copy the artifacts into the MIC repo
cp tree-sitter-sas.wasm  D:/Work/MIC/lsp-server/grammars/
# grammar.js in MIC is already updated in lock-step; confirm they match:
diff D:/Work/tree-sitter-sas/grammar.js D:/Work/MIC/grammars/sas/grammar.js
```

### 9.2 Explosion check (critical for G-03)

Compare `src/parser.c` line count before vs after. The original reason
`macro_call_statement` was excluded was a ~160K-line explosion caused by
its open-ended `macro_text` tail inside recursive macro bodies. This edit
**removes that tail** from `macro_call_statement` and moves the freeform
text into a keyword-prefixed `macro_put_statement`, so the explosion
should NOT recur — but **verify**.

- **If `parser.c` is within a few thousand lines of the baseline** (and the
  tests pass): the approach worked. Proceed to 9.3.
- **If `parser.c` exploded** (tens of thousands of lines, or `generate`
  reports conflicts it can't resolve): revert the `$.macro_call_statement`
  line from `macro_statement` (keep `$.macro_put_statement`). This still
  fixes `%put` inside bodies (the most common case) and leaves user macro
  calls (`%derive_flag(...)`) to fall back as before — partial win, no
  explosion. Document the partial outcome in this plan.

### 9.3 Generate the corpus expected-ASTs

The Phase-1 corpus is at `test/corpus/macro_bodies.txt.pending` (the
`.pending` extension prevents `tree-sitter test` from loading it with
empty expected sections). Convert it to a real, passing corpus:

```sh
cd D:/Work/tree-sitter-sas
mv test/corpus/macro_bodies.txt.pending test/corpus/macro_bodies.txt
# Auto-generate the expected AST for each case (tree-sitter fills in the
# "---" sections with the actual parse tree):
npx tree-sitter test --update --filter "macro_bodies"
npx tree-sitter test                                   # full suite must pass
```

Inspect the generated ASTs: confirm `%put ...;` produces a
`macro_put_statement` node and `%helper(1, 2);` produces a
`macro_call_statement` node (not ERROR / not bare_statement).

### 9.4 Run the clinical harness

```sh
cd D:/Work/MIC/lsp-server
npm test -- clinical-program
```

**Acceptance criteria for Phase 1 (G-03):**
- The "structural recognition" tests pass (no regression).
- In the "outstanding issues (report-only)" output, the `%put NOTE: ...;`
  lines inside `count_records` / `generate_demog_table` and the
  `%derive_flag(...);` lines inside `build_analysis_suite` are **no longer**
  in the grammar-diagnostics log.
- The semantic `sas.semantic.undeclared-variable` count should drop
  (because `%let`/`%local`/`%global` declarations previously buried inside
  ERROR subtrees are now visible to the scope tracker — L-01 partially
  self-resolves).

### 9.5 Commit (only after green)

```sh
# In the standalone grammar repo:
cd D:/Work/tree-sitter-sas
git add grammar.js test/corpus/macro_bodies.txt src/parser.c src/node-types.json
git commit -m "feat(grammar): support %put and user macro calls inside macro bodies (G-03)

Slim macro_call_statement to bounded forms (%name / %name(args)) and add a
dedicated, keyword-prefixed macro_put_statement for freeform %put text.
Include both in macro_statement so they parse cleanly inside macro bodies
without the GLR state explosion caused by the former open-ended tail."

# In the MIC repo (tracks the WASM + grammar.js copy + test harness):
cd D:/Work/MIC
git add grammars/sas/grammar.js lsp-server/grammars/tree-sitter-sas.wasm
git commit -m "chore(grammar): sync G-03 grammar changes and rebuilt WASM"
```

