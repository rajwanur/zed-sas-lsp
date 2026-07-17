# SAS Extension Improvement — Phase 0 Completion: Closing the Deferred Grammar Gaps

Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Drive all 6 `s-test/` conformance files to **zero ERROR/MISSING nodes** so the 6 `.skip`'d conformance tests can be un-skipped — meeting the Phase 0 done-criterion in `docs/superpowers/specs/2026-07-15-sas-extension-improvement-design.md`.

**Context:** A prior decision (commit `ddc8153`, 2026-07-15) deferred 105 remaining grammar errors as "advanced/exotic" and left the 6 conformance tests `.skip`'d. The user (2026-07-17) chose to close the gap fully. This plan picks up where the original Phase 0 plan (`2026-07-15-sas-extension-improvement-phase0.md`, Tasks 1-9) left off.

**Architecture:** Tree-sitter grammar fixes in the standalone grammar repo (`D:/Work/tree-sitter-sas`, mirrored read-only at `D:/Work/MIC/grammars/sas/`), each verified by a tree-sitter corpus regression test, then rebuilt to WASM and consumed by the LSP. The LSP source code does NOT change in this plan — only the grammar.

**Verified build environment (2026-07-17):** tree-sitter CLI 0.26.8 via `npx`; `cl.exe` absent, `gcc` present (run native steps with `CC=gcc`); WASM build needs no C compiler. Corpus baseline: **172/173 passing** (1 pre-existing known failure in `macro_language` — "Nested macro definition + call (G-03 Phase 1)" — do NOT re-investigate it unless a *different* nested-`%macro` parse regresses).

---

## Empirical Foundation (ground truth, 2026-07-17)

Re-derived by parsing each `s-test/` file with the current WASM (`a315107`). **105 error/missing nodes total** across 6 files:

| File | Errors | Dominant root causes |
|------|--------|----------------------|
| `01_macro_stress_test.sas` | 20 | macro quoting funcs, `%abort`/`%sysmacexist`/`%symget`, `%put` freeform text, SQL-in-macro, `end=` in set |
| `02_datastep_sql_comprehensive.sas` | 35 | array init/bounds/multidim, hash objects, input pointers, SQL into:/case/subqueries, put `=` shorthand, sum stmt, PROC TRANSPOSE opts |
| `03_clinical_tfl_reporting.sas` | 21 | PROC REPORT/TABULATE DSL, empty macro params, title opts, UNIVARIATE class opts |
| `04_graphics_sgplot_gtl.sas` | 3 | GTL (`proc template`) sub-language only |
| `05_sdtm_adam_derivations.sas` | 7 | PROC TRANSPOSE/COMPARE dataset-option suffixes (`out=x(drop=)`) |
| `06_syntax_edge_cases.sas` | 19 | name_literal in proc/set options, empty macro cond, array bounds+init, hash, SQL into:, filename pipe, run cancel |

The full per-error dump (node type, parent, source line) is reproducible via the harness at the bottom of this plan.

---

## Task Ordering (by blast radius — high-cascade rules first)

Many micro-failures share one grammar root cause. Tasks are ordered so the broadest rules land first, clearing the most nodes per fix and shrinking the error surface for later tasks.

| # | Task | Clears ~nodes | Files | Risk |
|---|------|--------------|-------|------|
| G1 | `data_set_option` suffix on PROC option values + `name_literal` in `data_reference` | ~12 | 02, 05, 06 | Low |
| G2 | Array: multi-dim `{2,3}`, bounds `{-2:2}`, init lists with commas, var ranges, `_temporary_` | ~8 | 02, 06 | Med |
| G3 | SQL: `into :macrovar separated by`, `count(*)`, `case when`, scalar subqueries, column attrs (`format=`/`length=`) | ~12 | 01, 02, 06 | Med |
| G4 | Hash objects: `declare hash h(...)`, `.find()`/`.add_key()` method calls | ~8 | 02, 06 | Low |
| G5 | `input` pointer/column controls (`@n`, `+n`); `put` `=` shorthand loop; sum statement | ~12 | 02, 06 | Low |
| G6 | Macro quoting funcs as freeform text inside `%str`/`%bquote`/`%nrstr` parens | ~12 | 01, 06 | Med |
| G7 | Macro control: `%abort <arg>`, add `%symget`/`%sysmacexist` to `macro_function_call`, empty-value `%if` condition, empty macro param defaults | ~13 | 01, 03, 06 | Med |
| G8 | `%put` freeform text tolerance; `%sysfunc`/`%scan` nesting through quoting | ~6 | 01 | Low |
| G9 | PROC REPORT DSL: `style(...)=`/`style=[...]`/`{...}`, `/`-options on define/compute/rbreak, `line $format.` | ~7 | 03 | Med |
| G10 | PROC TABULATE `table` expression DSL (crossed `*`, label `=`, paren groups) | ~3 | 03 | High |
| G11 | Slash-options on `*_class_statement` (UNIVARIATE/MEANS/etc.) and `datasets_delete`; `title`/`footnote` options | ~3 | 02, 03 | Low |
| G12 | Misc: `filename ... pipe`, `run cancel`, `var x1-x5` range, `name_literal` as proc option | ~4 | 02, 06 | Low |
| G13 | GTL (`proc template` / `define statgraph` / `layout` / plot statements) | ~3 | 04 | Med |
| G14 | Un-skip all 6 conformance tests; bump pin; final verification | — | all | Low |

**Total: ~14 tasks.** Each is independent enough to commit separately. Estimated 105 → 0 nodes.

---

## Global Constraints

- **Grammar lives in `D:/Work/tree-sitter-sas/`.** Edit `grammar.js` there only. The in-MIC mirror (`D:/Work/MIC/grammars/sas/`) is read-only and re-syncs on pin bump — NEVER edit it directly.
- **Cross-repo cycle per grammar change:** edit `grammar.js` → `npx tree-sitter generate` → `CC=gcc npx tree-sitter test` (corpus) → verify against the real `s-test` file(s) → `npx tree-sitter build --wasm` → copy `tree-sitter-sas.wasm` to `D:/Work/MIC/lsp-server/grammars/` → bump `extension.toml` pin → `cd D:/Work/MIC/lsp-server && npm run build`.
- **Each fix needs a tree-sitter corpus regression test** (`D:/Work/tree-sitter-sas/test/corpus/<file>.txt`) added BEFORE the fix is done. Corpus tests assert the exact CST shape.
- **No LSP source edits.** If a fix would require an LSP change, STOP and surface it.
- **Don't widen rules speculatively.** Minimal, targeted fixes. Wider rules re-introduce ambiguity (the grammar already declares ~25 `conflicts:` entries — each new ambiguity adds parser size).
- **Watch the parser size.** After each `generate`, note if `src/parser.c` balloons (sign of GLR explosion). The Task-1-era `macro_text` tail caused a 160K-line explosion; avoid open-ended `repeat1` tails in recursive contexts.
- **CRLF/LF warnings are normal** (autocrlf). Ignore them.
- **Commit cadence:** one commit per task in the grammar repo, plus a paired WASM+pin commit in MIC. Keep them atomic so any single fix is bisectable.

---

## Task G1: `data_set_option` suffix on PROC option values + `name_literal` in `data_reference`

**Files:** `grammar.js` (`proc_option`, `data_reference`, `data_set_option`); corpus `base_sas.txt`, `proc_other.txt`.

**Verified problem:** `proc transpose data=work.labs out=work.labs_wide(drop=_name_) prefix=Score_;` — the `proc_option` value is a single `$.expression`, but `work.labs_wide(drop=_name_)` carries a trailing dataset-option group that `expression` can't express. Same defect hits `proc compare base=...(keep=...) compare=...(keep=...) out=...` (file 05) and `proc transpose ... out=...(drop=_name_)` (file 02). Separately, `set work.'weird names'n end=eof;` fails because (a) `data_reference` rejects `$.name_literal` and (b) there's no `end=eof` SET-option arm.

**Fix shape:**
- [ ] G1.1 Corpus test: `out=work.x(drop=_name_) prefix=Mean_` in `proc_other.txt`; `set work.'weird names'n end=eof;` in `base_sas.txt`.
- [ ] G1.2 In `proc_option`, allow the value to be `choice($.expression, seq($.expression, $.data_set_option))` — i.e. a dataset-option group may trail the value. (Reuse the existing `data_set_option` rule.) Add any needed `conflicts:` entry.
- [ ] G1.3 In `data_reference`: (a) add `$.name_literal` to the leading `choice(...)` and to the dotted-member `choice(...)`; (b) add an optional SET-statement options arm — `repeat(seq($.identifier, '=', choice($.identifier, $.macro_variable_reference)))` AFTER the dataset reference, modeling `end=eof`, `nobs=`, `point=`. Keep it bounded (no open-ended repeat that recurses).
- [ ] G1.4 `generate` + corpus + verify `s-test/02` (L280), `s-test/05` (L162,182-184), `s-test/06` (L86,159) — error counts drop. Note: file 06 also needs the name_literal-in-proc-option fix (G12) for L43.
- [ ] G1.5 WASM rebuild + MIC pin bump + LSP build. Commit grammar + MIC.

---

## Task G2: Array multi-dim, bounds, init-list-with-commas, var ranges, `_temporary_`

**Files:** `grammar.js` (`array_statement`); corpus `base_sas.txt`.

**Verified problem:** `array visit_scores{5} score1-score5 (85, 90, 78, ., 95);` fails because (a) the element list rejects `score1-score5` ranges, (b) the initializer `(85, 90, ...)` rejects commas. `array grid{2,3}` rejects comma dims. `array offsets{-2:2}` rejects `-` and `:`. `_temporary_` works as an identifier already.

**Fix shape:**
- [ ] G2.1 Corpus tests: `array x{5} a1-a5 (1 2 3 4 5);`, `array grid{2,3};`, `array off{-2:2} _temporary_ (10 20 30 40 50);`.
- [ ] G2.2 Rework `array_statement`:
  - Dimensions arm: `optional(seq(choice('[','{'), optional($.number), repeat(seq(choice(',',':'), choice($.number, '*'))), optional(seq(':', $.number)), choice(']','}')))` — handles `{5}`, `{2,3}`, `{-2:2}`, `{*}`.
  - Element list: add `seq($.identifier, '-', $.identifier)` (var range) to the choice; `_temporary_` already matches identifier.
  - Initializer: change inner repeat to `repeat(choice($.number, $.missing_value, $.identifier, '*', $.quoted_string))` separated by optional `,` — i.e. `seq('(', repeat(seq(choice($.number,$.missing_value,$.identifier,'*',$.quoted_string), optional(','))), ')')`. Allows `(85, 90, .)` and `(1 2 3)`.
- [ ] G2.3 `generate` + corpus + verify `s-test/02` (L112-114), `s-test/06` (L111, L113). Verify no new conflicts (array dimension commas could clash with initializer — keep dimensions in `[]`/`{}` and initializer in `()`).
- [ ] G2.4 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G3: SQL `into :macrovar`, `count(*)`, `case when`, scalar subqueries, column attrs

**Files:** `grammar.js` (`_sql_select_query`, `sql_select_list`, `sql_expression`, `sql_where_clause`, `sql_having_clause`, new `sql_into_clause`, `sql_case_expression`); corpus `proc_sql.txt`.

**Verified problems:**
- `select ... into :country_list separated by ','` — no `into` clause exists.
- `count(*)` / `having count(*) >= 1` — `function_call` args use `$.expression` which has no bare-`*` arm.
- `case when ... then ... else ... end` — no CASE expression exists.
- `where x > (select avg(y) from ...)` — scalar subquery in expression not handled.
- `mean(age) as mean_age format=8.1` — column attributes after alias not handled.
- `when a.age < 40 then 'Young'` (file 02 L244) — CASE in select list.

**Fix shape:**
- [ ] G3.1 Corpus tests in `proc_sql.txt`: `into :mac separated by ','`, `having count(*) >= 1`, `case when x>1 then 'A' else 'B' end as cat`, `where x > (select avg(y) from t)`, `count(*) as n`, `mean(age) as m format=8.1`.
- [ ] G3.2 Add `sql_into_clause: $ => seq('into', repeat1(seq(choice($.macro_variable_reference, seq(':', $.macro_variable_reference)), optional(seq('separated', 'by', $.quoted_string)), optional(','))))` and append `optional($.sql_into_clause)` to `_sql_select_query`.
- [ ] G3.3 Add `sql_case_expression: $ => seq('case', repeat1(seq('when', $.sql_expression, 'then', $.sql_expression)), optional(seq('else', $.sql_expression)), 'end')` and add it to `sql_expression`'s `choice`.
- [ ] G3.4 Make `*` acceptable as a function-call arg in SQL context: add `$.sql_qualified_star` to `function_call`'s arg choice, OR add a dedicated `sql_function_call` arm. Prefer the minimal path: allow `'*'` as an arg in `function_call` when inside SQL (investigate whether `function_call` is shared with base SAS — if so, a bare `*` arg is harmless since base-SAS `f(*)` is not valid anyway).
- [ ] G3.5 Allow scalar subqueries in `sql_expression`: add `seq('(', $._sql_select_query, ')')` to `sql_expression` (already partially exists in `sql_table_ref` but not in the expression position). Watch for conflicts with `parenthesized_expression`.
- [ ] G3.6 Column attributes after alias: extend `sql_select_list` item to `optional(repeat(seq(choice('format','length','label','informat'), '=', $.expression)))` after the `as alias`.
- [ ] G3.7 `generate` + corpus + verify `s-test/01` (L146,149,152), `s-test/02` (L244,251,252,255,256,259,263,266), `s-test/06` (L80). Re-run existing `proc_sql.txt` corpus (no regression).
- [ ] G3.8 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G4: Hash objects — `declare hash` + method calls

**Files:** `grammar.js` (new `hash_declaration_statement`, `method_call_statement`/`method_call`; `statement` supertype); corpus `base_sas.txt`.

**Verified problem:** No `declare`/`hash` rules exist. `declare hash h(dataset: '...', multidata: 'no');` fails (the `:` argument-tag syntax). `h.find()`, `h2.add_key()` fail as statements (fall to `bare_statement`, which tolerates them but produces ERRORs on the `:`).

**Fix shape:**
- [ ] G4.1 Corpus tests: `declare hash h(dataset: 'work.x', multidata: 'no');`, `if h.find() ne 0 then x = 1;`, `h2.add_key('a');`.
- [ ] G4.2 Add `hash_declaration_statement: $ => seq('declare', 'hash', field('name', $.identifier), '(', repeat(seq($.identifier, ':', $.expression, optional(','))), ')', ';')`. Add to `statement` supertype.
- [ ] G4.3 Add method-call support: either a `method_call` expression `seq(field('object', $.identifier), '.', field('method', $.identifier), '(', repeat(seq($.expression, optional(','))), ')')` added to `expression`, OR a `method_call_statement` for the statement form. Prefer the expression form so `h.find()` works in `if` conditions too. Add `conflicts:` if it clashes with `dotted_identifier`/`function_call`.
- [ ] G4.4 `generate` + corpus + verify `s-test/02` (L184,193,199), `s-test/06` (L117,135). Watch parser size (method-call vs dotted_identifier vs function_call is a 3-way ambiguity — declare the conflict explicitly).
- [ ] G4.5 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G5: Input pointer controls + `put` `=` shorthand + sum statement

**Files:** `grammar.js` (`input_statement`, `put_statement`, new `sum_statement`); corpus `base_sas.txt`.

**Verified problems:**
- `input @1 subjid $3.` / `+1 status $8.` / `@13 score 5.1;` — no `@n`/`+n` pointer arms.
- `put 'x' country= running_total=;` — `put_statement` takes one expression, no `var=` loop.
- `running_total + age;` — currently mismodeled as `expression_statement` (works without ERROR but wrong node); give it a proper `sum_statement`.

**Fix shape:**
- [ ] G5.1 Corpus tests: `input @1 subjid $3. +1 status $8. @13 score 5.1;`, `put 'x' country= running_total=;`, `running_total + age;`.
- [ ] G5.2 In `input_statement`'s repeat, add arms: `seq('@', $.number)` (column pointer), `seq('+', $.number)` (relative pointer), `seq('@', '@')` / `seq('#', $.number)` if cheap. Keep them as optional prefixes interleaved with the existing variable specs.
- [ ] G5.3 Rework `put_statement` to loop: `seq('put', repeat1(choice($.expression, seq($.identifier, '='), $.quoted_string)), ';')` — but carefully: `expression` already can include `identifier '='`? No — `=` is not an expression operator. So an explicit `seq($.identifier, '=')` arm for the shorthand. Add `conflicts:` if needed.
- [ ] G5.4 Add `sum_statement: $ => seq(field('target', $.identifier), '+', field('value', $.expression), ';')` and add to `statement` BEFORE `expression_statement` (or with higher precedence) so it wins over the generic expression parse. Add `[sum_statement, expression_statement]` conflict, or use `prec`.
- [ ] G5.5 `generate` + corpus + verify `s-test/02` (L97-100,131,150,155,156,207), `s-test/06` (L113,143,155). Verify the sum statement now produces a `sum_statement` node (improves LSP semantics).
- [ ] G5.6 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G6: Macro quoting functions as freeform text (`%str`/`%bquote`/`%nrstr`)

**Files:** `grammar.js` (`macro_function_call` or a new quoting-function arm); corpus `macro_language.txt`.

**Verified problem:** `%bquote(50% > 25%)`, `%str(,)`, `%nrstr(This has a %macro-looking token and && ampersands)` fail because `macro_function_call` parses its args as `macro_expression` (strict), but quoting functions exist precisely to wrap arbitrary text including `%`, `>`, `,`, unbalanced operators. The args need freeform-text parsing (like `macro_text`) but with a wider token that allows `%` and `&` literally (since quoting is meant to neutralize them).

**Fix shape:**
- [ ] G6.1 Corpus tests: `%let x = %bquote(50% > 25%);`, `%let y = %str(a, b, c);`, `%let z = %nrstr(text with %macro token and &&);`.
- [ ] G6.2 Add a dedicated quoting-function rule: `macro_quoting_function: $ => seq(field('name', choice(alias($._macro_str_keyword,'%str'), alias($._macro_nrstr_keyword,'%nrstr'), alias($._macro_bquote_keyword,'%bquote'), alias($._macro_nrbquote_keyword,'%nrbquote'), alias($._macro_unquote_keyword,'%unquote'))), '(', repeat(choice($.macro_variable_reference, $.quoted_string, $.macro_text_token, $.macro_quoted_token)), ')')` where `macro_quoted_token` is `/[^()]+/` or similar (allows `%`, `&`, `>`, `,` literally — everything but the balancing paren). This bypasses `macro_expression` for quoting contexts.
- [ ] G6.3 Replace the `%str`/`%bquote`/`%nrstr`/`%nrbquote`/`%unquote` entries in `macro_function_call`'s name choice with a reference to `macro_quoting_function`, OR keep them in `macro_function_call` but special-case their arg parsing. Prefer the dedicated rule (cleaner, avoids `macro_expression`'s strictness).
- [ ] G6.4 `generate` + corpus + verify `s-test/01` (L109,111,121,123,135,139,148), `s-test/06` (L79,80 quoting-related). Watch for conflicts between `macro_quoting_function` and `macro_function_call` (both start `%str(`) — use `prec` or declare the conflict.
- [ ] G6.5 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G7: Macro control — `%abort`, `%symget`/`%sysmacexist`, empty-value `%if`, empty param defaults

**Files:** `grammar.js` (`macro_call_statement` or new `macro_abort_statement`; `macro_function_call` name list; `macro_binary_expression`/`macro_if_statement`; `macro_parameter`); corpus `macro_language.txt`, `edge_cases.txt`.

**Verified problems:**
- `%abort cancel;` / `%abort return;` — no `%abort` with bareword args.
- `%symget(...)`, `%sysmacexist(...)` — not in `macro_function_call` name list (fall to generic anonymous node).
- `%if &val = %then %do;` — empty RHS of `=` (empty-value condition).
- `%macro tfl_shell(outname=, tflno=, title=, ...);` — keyword param with empty default (7 ERROR nodes on L144 alone).

**Fix shape:**
- [ ] G7.1 Corpus tests: `%abort cancel;`, `%sysmacexist(util_trim)`, `%symget(cats('row_', &i))`, `%if &val = %then %do; %end;`, `%macro m(a=, b=, c=);`.
- [ ] G7.2 Add `macro_abort_statement: $ => seq('%abort', repeat(choice($.identifier, $.number, $.quoted_string)), ';')` (handles `cancel`, `return`, `cancel updvar=...`). Add to `macro_statement` and/or `_top_level_item`.
- [ ] G7.3 Add `%symget` and `%sysmacexist` (and `%superq`, `%quote`) to the `macro_function_call` name choice with corresponding `_macro_*_keyword` tokens. Or, simpler: broaden the generic `%name(args)` arm of `macro_expression` to surface as `macro_function_call` for known macro-function names. Prefer the explicit keyword list for clean node typing.
- [ ] G7.4 Empty-value condition: allow the RHS of a comparison in `macro_binary_expression` to be empty. Options: (a) make `field('right', optional($.macro_expression))` — risky (loosens all comparisons); (b) add a special `macro_empty_comparison: $ => seq($.macro_expression, choice('=','eq'), alias(empty, ...))` — tree-sitter can't match empty easily. **Best approach:** change `macro_if_statement`'s condition to use `macro_text` (permissive) instead of `macro_expression`, OR add `seq($.macro_variable_reference, '=')` as a recognized condition form. Investigate which keeps existing `%if &x > 5` tests green — the condition-as-`macro_text` path is most permissive but may conflict with the strict-expression tests in `macro_language.txt`. Test carefully.
- [ ] G7.5 Empty param default: change `macro_parameter`'s `optional(seq('=', field('default', $.macro_parameter_default)))` to `optional(seq('=', optional(field('default', $.macro_parameter_default))))` — making the default itself optional. The existing comment (L562-564) warns of a GLR reduce/shift conflict; resolve via `prec` or `conflicts:`. Verify the conflict is bounded.
- [ ] G7.6 `generate` + corpus + verify `s-test/01` (L95,140,181,187), `s-test/03` (L144 ×7, L151), `s-test/06` (L67,69). Re-run ALL macro corpus (high regression risk).
- [ ] G7.7 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G8: `%put` freeform text + nested `%sysfunc`/`%scan`

**Files:** `grammar.js` (`macro_put_statement`, `macro_text`); corpus `macro_language.txt`.

**Verified problem:** `%put NOTE: 5! = %factorial(5);` and `%put NOTE: row &i -> %symget(cats('row_', &i));` fail — the `macro_text` token `/[^;"'&%]+/` excludes `%`, so `%factorial(5)` and `%symget(...)` inside `%put` text break. But `macro_text` DOES list `$.macro_function_call` as a choice (L688) — so `%sysfunc` should work. The issue is likely that `%factorial` and `%symget` are NOT recognized `macro_function_call` names, so they fall to `macro_text_token` which rejects `%`. After G7 adds `%symget`, re-check; `%factorial` is a user macro call — it needs the `macro_call_statement`/`macro_expression` generic `%name(args)` arm to be reachable inside `macro_text`.

**Fix shape:**
- [ ] G8.1 Corpus tests: `%put NOTE: 5! = %factorial(5);`, `%put val=%mymacro(a,b);`.
- [ ] G8.2 Add the generic macro-call arm `seq('%', $.identifier, optional(seq('(', repeat(seq($.macro_expression, optional(','))), ')')))` to `macro_text`'s choice (it currently only has `$.macro_function_call`, which is the named-builtin subset). This lets user-defined `%macroname(args)` appear in `%put`/`%let` text. Watch parser size — this is the exact pattern that caused the 160K-line explosion historically; keep it bounded by NOT making `macro_text` itself recursive in a problematic way. If explosion occurs, restrict to `%identifier(args)` with no further nesting in the args (args are `macro_expression`, already bounded).
- [ ] G8.3 `generate` + corpus + verify `s-test/01` (L52,171,187). **Critically check `src/parser.c` size** before/after — if it balloons, revert and use a narrower token.
- [ ] G8.4 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G9: PROC REPORT DSL — `style(...)`, `style=[...]`, `{...}`, `/`-options, `line $format.`

**Files:** `grammar.js` (`report_define_statement`, `report_compute_statement`, `report_rbreak_statement`, `report_line_statement`, new `_report_style_attr`); corpus `proc_report.txt`.

**Verified problems:**
- `define aeser_flag / computed 'Serious?' style(column)={just=center};` — `style(column)={...}` and `{...}` not modeled.
- `compute aeser_flag / character length=10;` — no `/` options on compute header.
- `rbreak after / summarize style=[fontweight=bold];` — `style=[...]` and `=` not modeled.
- `line 'Generated: ' "&sysdate9" $9.;` — `$9.` format not in `report_line_statement`.

**Fix shape:**
- [ ] G9.1 Corpus tests for each of the 4 failing forms.
- [ ] G9.2 Add a reusable `_report_style_attr: $ => choice(seq('style', optional(seq('(', repeat(choice($.identifier, '=')), ')')), choice('=', ''), choice(seq('{', repeat(choice($.identifier, '=', $.quoted_string, $.number, ',')), '}'), seq('[', repeat(choice($.identifier, '=', $.quoted_string, $.number, ',')), ']'))))` (modeling `style(column)={...}` and `style=[...]`). Add it to the `/`-options repeat of `report_define_statement` and `report_rbreak_statement`.
- [ ] G9.3 Add `/` slash-options to `report_compute_statement`: `seq('compute', $.identifier, optional(choice('before','after')), optional(seq('/', repeat1(choice($.identifier, seq($.identifier, '=', $.expression)))))), ';', ...)`.
- [ ] G9.4 In `report_line_statement`, add `seq('$', $.number, $.missing_value)` ($format) and `$.format_specifier` to the choice.
- [ ] G9.5 `generate` + corpus + verify `s-test/03` (L90,92,101,103). Re-run existing `proc_report.txt` corpus (no regression).
- [ ] G9.6 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G10: PROC TABULATE `table` expression DSL

**Files:** `grammar.js` (`tabulate_table_statement`); corpus `proc_freq.txt` or a new `proc_tabulate.txt`.

**Verified problem:** `table (trt01p all='Total'), (aesev all='Any AE')*n=' '*f=3.0 age*(mean='Mean Age' std='SD')*f=8.1 / ...;` — the table expression is a cross/product DSL with `*` operator, `name='label'` assignments inside and outside parens, and `/`-options. The current rule accepts only flat identifier lists and `ident*ident`.

**Fix shape (this is the highest-risk task — TABULATE's DSL is genuinely complex):**
- [ ] G10.1 Corpus tests: minimal crossed expressions building up to the s-test forms. Start simple (`table a, b;`, `table a*b, c;`) then add labels (`table a='La'*b;`) then paren groups (`table (a b)*c;`).
- [ ] G10.2 Redesign `tabulate_table_statement` around a recursive `tabulate_operand` / `tabulate_expression` grammar:
  - `tabulate_expression: $ => prec.left(seq($.tabulate_operand, repeat(seq('*', $.tabulate_operand))))`
  - `tabulate_operand: $ => choice(seq($.identifier, optional(seq('=', $.quoted_string))), seq('(', repeat1($.tabulate_expression), ')'), $.quoted_string, $.number, $.macro_variable_reference, seq($.identifier, '=', $.quoted_string))` — but modeling `*f=3.0` (format application) and `n=' '` (statistic-with-label) needs care.
  - This is genuinely ambiguous with `expression`/`function_call` — expect to expand the existing `[$.tabulate_table_statement, $.expression]` conflict declarations. **Watch parser size closely.**
- [ ] G10.3 If the full DSL proves too ambiguous (parser explosion), fall back to a **tolerant fallback**: make `tabulate_table_statement`'s body a `bare`-style repeat that accepts the token set TABULATE uses (`*`, `=`, `(`, `)`, `,`, `/`, identifiers, quoted strings, numbers) without full structure. This sacrifices CST precision for TABULATE but achieves zero-error parsing. Document the tradeoff in the commit.
- [ ] G10.4 `generate` + corpus + verify `s-test/03` (L112,113,114). Verify existing `tabulate` corpus still passes.
- [ ] G10.5 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G11: Slash-options on `*_class_statement` + `datasets_delete`; `title`/`footnote` options

**Files:** `grammar.js` (`univariate_class_statement`, `means_class_statement`, `tabulate_class_statement`, `datasets_delete_statement`, `title_statement`, `footnote_statement`); corpus `proc_means.txt`, `base_sas.txt`.

**Verified problems:**
- `class trt01p aesev / order=data;` (UNIVARIATE) — no `/` options.
- `delete dump cntlin_fmt / memtype=data;` (DATASETS) — no `/` options.
- `title1 justify=left "Protocol XYZ-123";` — single expression, no `key=value` options.

**Fix shape:**
- [ ] G11.1 Corpus tests: `class a b / order=data;`, `delete x y / memtype=data;`, `title1 justify=left "Text";`.
- [ ] G11.2 Add `optional(seq('/', repeat1(choice($.identifier, seq($.identifier, '=', $.expression)))))` to each `*_class_statement` and `datasets_delete_statement`. (Factor into a shared `_class_options` helper if clean.)
- [ ] G11.3 Rework `title_statement` (and `footnote_statement`, `sgplot_title_statement`, `gplot_title_statement`) to: `seq(keyword, optional($.expression), repeat(seq($.identifier, '=', $.expression)), ';')` — allowing `justify=left` before the text. Or simpler: `repeat(choice($.quoted_string, $.identifier, seq($.identifier, '=', $.identifier)))`. Check the existing title corpus to avoid regression.
- [ ] G11.4 `generate` + corpus + verify `s-test/03` (L76,110), `s-test/02` (L289). Re-run means/tabulate/title corpus.
- [ ] G11.5 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G12: `filename pipe`, `run cancel`, `var x1-x5` range, `name_literal` in proc options

**Files:** `grammar.js` (`filename_statement`, `data_step`/`proc_step` terminators, `*_var_statement`, `proc_option_key`); corpus `edge_cases.txt`, `proc_other.txt`.

**Verified problems:**
- `filename syspipe pipe 'echo hello-from-pipe';` — no bare-identifier arm in filename repeat (only `key=value`).
- `run cancel;` — terminator hardcoded `run ;`.
- `var visit_scores1-visit_scores5;` — var range list not modeled.
- `proc print data=work.'weird names'n label;` — name_literal not in proc_option value.

**Fix shape:**
- [ ] G12.1 Corpus tests for each.
- [ ] G12.2 `filename_statement`: add a bare `$.identifier` arm to the options repeat (before the `key=value` arm), so `pipe 'echo ...'` parses. Handle device-type keywords (`pipe`, `disk`, `terminal`, etc.) as bare identifiers.
- [ ] G12.3 `data_step`/`proc_step` terminators: change `seq('run', ';')` to `seq('run', optional($.identifier), ';')` (allows `run cancel;`, `run quit;`). Same for `quit`. Update standalone `run_statement`/`quit_statement` too.
- [ ] G12.4 `*_var_statement`: add `seq($.identifier, '-', $.identifier)` (var range) to the choice, like G2's array element range.
- [ ] G12.5 `proc_option` value: ensure `$.name_literal` is accepted where an expression is (it already is in `expression`, L1732 — verify `out=...'name'n` works; if not, add explicitly).
- [ ] G12.6 `generate` + corpus + verify `s-test/06` (L43,151,164), `s-test/02` (L282). Verify `run cancel` doesn't break normal `run;`.
- [ ] G12.7 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G13: GTL — `proc template` / `define statgraph` / `layout` / plot statements

**Files:** `grammar.js` (new `template_*` rules, or a tolerant `proc_template` body); corpus `proc_other.txt` (or new `gtl.txt`).

**Verified problem:** No GTL rules exist. `proc template; define statgraph x; begingraph; layout overlay; seriesplot x=... y=...; endlayout; endgraph; end; run;` — entirely unmodeled. GTL is a distinct sub-language (300+ statements) — full modeling is out of scope, but the s-test only uses `define statgraph`, `layout overlay`/`endlayout`, `begingraph`/`endgraph`, `seriesplot`, `scatterplot`.

**Fix shape (tolerant — do NOT attempt full GTL modeling):**
- [ ] G13.1 Corpus test: the exact GTL block from `s-test/04` (L101-115).
- [ ] G13.2 Add a `proc_template` body path OR, more pragmatically, ensure the existing `proc_body`/`bare_statement` fallback tolerates GTL tokens: `define`, `statgraph`, `layout`, `overlay`, `endlayout`, `seriesplot`, `scatterplot`, `begingraph`, `endgraph`. The cleanest minimal fix: add `proc template` recognition (it already parses as a `proc_step` with `name=template`) and make the body statements fall through to a tolerant path. Check why `bare_statement` currently ERRORs on GTL (likely the `{` in style attrs or unknown operators) and add those tokens.
- [ ] G13.3 If a tolerant fallback is insufficient, add lightweight dedicated rules: `template_define_statement`, `template_layout_statement` (with `endlayout`), `template_plot_statement` (seriesplot/scatterplot with `x=`/`y=`/`/ group=`). Keep them minimal — only what the s-test exercises.
- [ ] G13.4 `generate` + corpus + verify `s-test/04` (L101,109,111) reaches 0 errors. This is the only file with GTL; once clean, file 04 is done (3 → 0).
- [ ] G13.5 WASM rebuild + MIC pin bump + LSP build. Commit.

---

## Task G14: Un-skip the 6 conformance tests + final verification (Phase 0 gate)

**Files:** `D:/Work/MIC/lsp-server/tests/stress-conformance.test.ts` (remove `.skip`), `extension.toml` (final pin), `docs/superpowers/specs/2026-07-15-phase0-known-grammar-gaps.md` (update/remove), `docs/superpowers/specs/2026-07-15-sas-extension-improvement-design.md` (mark Phase 0 fully done).

**Gate:** Do NOT start this task until all 6 s-test files report 0 error/missing nodes via the harness below.

- [ ] G14.1 Run the error-count harness (below) on all 6 files — confirm each is 0.
- [ ] G14.2 In `stress-conformance.test.ts`, change all 6 `it.skip(` to `it(`. Remove the per-test skip-reason comments and the STATE block's "skipped" framing; update it to "all conformance tests passing."
- [ ] G14.3 `cd D:/Work/MIC/lsp-server && npm test` — ALL tests pass (6 conformance + clinical-program + ~144 feature tests).
- [ ] G14.4 Bump `extension.toml` pin to the grammar repo's final HEAD. Rebuild WASM one final time from that commit. Rebuild LSP. Final `npm test`.
- [ ] G14.5 Update `2026-07-15-phase0-known-grammar-gaps.md`: replace its "deferred" framing with "resolved — all gaps closed." Or delete it and note resolution in the design spec.
- [ ] G14.6 Commit the un-skip + pin bump + doc update. **Phase 0 is now fully complete per the design spec's done-criterion.**

---

## Phase 0 Completion Definition of Done

- [ ] All 6 `s-test/` conformance tests pass (no `.skip`).
- [ ] `clinical-program.test.ts` passes (strict + report-only).
- [ ] Full LSP suite passes (~150 tests).
- [ ] Grammar corpus baseline stays at ≥172/173 (the 1 pre-existing failure unchanged; no NEW failures).
- [ ] `extension.toml` pin points at the final stabilized grammar commit.
- [ ] Grammar repo has corpus regression tests for every fix (G1-G13).
- [ ] `2026-07-15-phase0-known-grammar-gaps.md` updated to reflect full closure.

**Gate:** Phase 1 (data layer) does not begin until every checkbox above is green.

---

## Error-Count Harness (for verification between tasks)

Save and run from `D:/Work/MIC/lsp-server/` after each WASM rebuild:

```bash
# Quick per-file error count (run after copying a fresh WASM):
cd D:/Work/MIC/lsp-server && cat > _gapcount.mjs << 'EOF'
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path"; import fs from "node:fs";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
await Parser.init(); const p = new Parser();
p.setLanguage(await Language.load(path.resolve(__dirname,"grammars/tree-sitter-sas.wasm")));
const DIR = path.resolve(__dirname,"../s-test");
let g=0; for (const f of fs.readdirSync(DIR).filter(x=>x.endsWith(".sas")).sort()) {
  const src=fs.readFileSync(path.join(DIR,f),"utf-8"); const t=p.parse(src); const e=[];
  (function w(n){if(n.isError||n.isMissing)e.push(1);for(const c of n.children)w(c);})(t.rootNode);
  g+=e.length; console.log(`${f}: ${e.length}`);
}
console.log(`TOTAL: ${g}`); process.exit(g>0?1:0);
EOF
node _gapcount.mjs; rm -f _gapcount.mjs
```

Target: every file prints `0` and exit code `0`.

---

## Risk Notes

- **Highest-risk tasks:** G6 (macro quoting — `%`-in-text historically caused parser explosion), G7 (empty param default — documented GLR conflict), G10 (TABULATE DSL — genuine ambiguity). Each has a documented fallback (tolerant parsing) if the precise CST proves too costly.
- **Parser size:** check `wc -c src/parser.c` before/after each generate. The current size is the baseline; a >20% jump signals trouble worth investigating before committing.
- **Conflict declarations:** every new ambiguity must be declared in `conflicts:` or `generate` fails. Undeclared conflicts surface as `Unresolved conflict` errors at generate time — address them as they appear, don't suppress.
- **If a task proves intractable** (parser explosion that no fallback resolves), STOP and surface it to the user rather than leaving the grammar in a broken state. The tolerant-fallback option exists for exactly this case and still achieves zero-error parsing.
