---
slug: sas-syntax-error-valid-code
status: resolved
trigger: "Syntax error: unexpected construct" on valid SAS code starting at line 11 of test.sas, continuing to end of file. The code includes data steps, proc steps, line comments, if/then/do blocks, and macro calls.
created: 2026-04-30
updated: 2026-04-30
---

## Symptoms

- **Expected**: Zero syntax errors on valid SAS programs
- **Actual**: "Syntax error: unexpected construct" starting at line 11 (`data work.adlb;`) and continuing to end of file
- **Error messages**: `Syntax error: unexpected construct (sas sas.syntax.error)`
- **Timeline**: First observed after installing the extension -- macros/parsing have never worked correctly
- **Reproduction**: Open test.sas in the editor with the SAS extension

## Root Causes Found (6 issues)

1. **Expression lacks dotted identifiers**: `first.USUBJID`, `last.varname` etc. could not parse as expressions. The `expression` rule had no `dotted_identifier` alternative.

2. **proc_body consumed `run;` as bare_statement**: For `proc contents data=sdtm_lb; run;`, the `proc_body` (which was `repeat1(choice(...))`) consumed `run;` as a `bare_statement` instead of letting it terminate the `proc_step`. Fixed by making `proc_body` optional in `proc_step`.

3. **Standalone `run;` not handled at top level**: Lines 38, 58 had bare `run;` not inside any step, but `_top_level_item` had no rule for it. Added `run_statement` and `quit_statement` rules.

4. **Missing `%to` keyword in macro_do_block**: The iterative `%do i = 1 %to 3;` used `_to_keyword` (matching `to`) instead of `_macro_to_keyword` (matching `%to`). SAS macro language requires `%to`.

5. **SAS missing value `.` not supported in expressions**: `if var2 = . then ...` failed because bare `.` (numeric missing value) was not a valid expression. Added `missing_value` rule.

6. **Missing PROC LOGISTIC statement rules**: `class var1(param=ref ref='new category');` and `model response_var(event='1') = var1 var2;` had no matching PROC-specific rules. Added `logistic_class_statement` and `logistic_model_statement`.

## Resolution

- **root_cause**: Six grammar deficiencies: missing dotted identifiers in expressions, proc_body consuming step terminators, no standalone run; rule, wrong keyword for %to, missing missing-value token, and missing PROC LOGISTIC rules.
- **fix**: Applied all six fixes to grammars/sas/grammar.js. Parse test confirms zero errors on test.sas. Regenerated parser files need to be copied from /tmp/sas-gen/src/ once file locks are released.

## Fix Details

1. Added `$.dotted_identifier` rule and included it in `expression` choices
2. Changed `proc_step` to use `optional(field('body', $.proc_body))` instead of `field('body', $.proc_body)`
3. Added `$.run_statement` and `$.quit_statement` to `_top_level_item`
4. Added `$.line_comment` and `$.macro_comment` to `proc_body` choices
5. Added `$.separator_comment` token to `extras` for `#` separator lines
6. Fixed `macro_do_block` iterative variant to use `_macro_to_keyword` (`%to`) instead of `_to_keyword` (`to`)
7. Added `$.missing_value` token (`.` or `.letter`) to `expression` choices
8. Added `$.logistic_class_statement` and `$.logistic_model_statement` rules and conflict declarations
9. Added `[$.proc_step]` conflict for optional proc_body ambiguity
