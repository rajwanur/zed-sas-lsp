---
phase: 01-grammar-foundation
reviewed: 2026-04-25T12:00:00Z
depth: standard
files_reviewed: 16
files_reviewed_list:
  - tree-sitter-sas/grammar.js
  - tree-sitter-sas/src/scanner.c
  - tree-sitter-sas/test/corpus/proc_sql.txt
  - tree-sitter-sas/test/corpus/proc_sort.txt
  - tree-sitter-sas/test/corpus/proc_means.txt
  - tree-sitter-sas/test/corpus/proc_freq.txt
  - tree-sitter-sas/test/corpus/proc_print.txt
  - tree-sitter-sas/test/corpus/proc_other.txt
  - tree-sitter-sas/test/corpus/base_sas.txt
  - tree-sitter-sas/test/corpus/expressions.txt
  - tree-sitter-sas/test/corpus/macro_language.txt
  - tree-sitter-sas/test/corpus/edge_cases.txt
  - tree-sitter-sas/test/corpus/error_recovery.txt
  - tree-sitter-sas/test/corpus/keywords.txt
  - tree-sitter-sas/test/corpus/comments.txt
  - tree-sitter-sas/test/corpus/strings.txt
findings:
  critical: 2
  warning: 5
  info: 4
  total: 11
status: issues_found
---

# Phase 1: Code Review Report

**Reviewed:** 2026-04-25T12:00:00Z
**Depth:** standard
**Files Reviewed:** 16
**Status:** issues_found

## Summary

Reviewed the tree-sitter SAS grammar definition (`grammar.js`), external scanner (`scanner.c`), and 14 test corpus files. The grammar is well-structured with comprehensive coverage of SAS statements, PROC-specific rules, and macro language support. The external scanner for CARDS/DATALINES blocks is clean and handles edge cases well.

Two critical issues were found: (1) `bare_statement` contains a duplicated `$.identifier` in its `choice()` that is unreachable, indicating the fallback may not capture identifiers after punctuation tokens correctly, and (2) `length_statement` uses `repeat1(/./)` which is an overly greedy regex that will consume the terminating semicolon and any following content, breaking the parse. Five warnings relate to grammar rules that may not match their intended SAS syntax due to overly narrow or ambiguous patterns.

## Critical Issues

### CR-01: `bare_statement` has unreachable duplicate `$.identifier` in choice

**File:** `tree-sitter-sas/grammar.js:774`
**Issue:** The `bare_statement` rule's `repeat(choice(...))` contains `$.identifier` twice in its alternatives:
```js
repeat(choice($.identifier, $.quoted_string, $.number, '(', ')', '=', ',', '.', '&', $.identifier))
```
The second `$.identifier` is unreachable because the first one already matches all identifiers. This was likely intended to include a different token type (e.g., `'*'` for multiplication in SAS bare statements, or another punctuation character). As a fallback statement rule, its inability to match certain tokens means some valid SAS statements may fail to parse and produce ERROR nodes instead of being captured by this fallback.
**Fix:**
```js
// Replace the duplicate $.identifier with the intended token, likely '*' for
// expressions containing multiplication, or verify this was a copy-paste error.
bare_statement: $ => seq(
  $.identifier,
  repeat(choice($.identifier, $.quoted_string, $.number, '(', ')', '=', ',', '.', '&', '*')),
  ';'
),
```

### CR-02: `length_statement` uses `repeat1(/./)` which consumes the terminating semicolon

**File:** `tree-sitter-sas/grammar.js:654`
**Issue:** The `length_statement` rule uses `repeat1(/./)` to match the length specifier:
```js
length_statement: $ => seq(
  alias($._length_keyword, 'length'),
  repeat1(seq($.identifier, '$', repeat1(/./))),
  ';'
),
```
The regex `/./` matches any character **including the semicolon `;`**. Tree-sitter's token-level regex matches are greedy, so `repeat1(/./)` will consume the terminating `;` and everything after it until EOF or an internal tree-sitter limit. This means valid SAS like `length name $20;` will not parse correctly because the `/./` token swallows the `20;` portion. The regex should be restricted to not match the semicolon.
**Fix:**
```js
length_statement: $ => seq(
  alias($._length_keyword, 'length'),
  repeat1(seq($.identifier, optional(seq('$', /[^\s;]+/)))),
  ';'
),
```
Note: The original rule also does not handle length declarations without `$` (e.g., `length x 8;`), which is valid SAS. Consider adding an alternative pattern for numeric lengths.

## Warnings

### WR-01: `sql_insert_into` has unbalanced semicolons in nested SELECT path

**File:** `tree-sitter-sas/grammar.js:890-900`
**Issue:** The `sql_insert_into` rule has two branches in its `choice()`. The first branch (`values ...`) ends with `;` from the outer `seq`. The second branch (`$._sql_select_query`) includes its own `;` via `sql_select_statement`, but `_sql_select_query` does NOT include a `;`. However, the second branch explicitly adds another `;`:
```js
choice(
  seq('values', repeat1(seq('(', repeat(seq($.expression, optional(','))), ')'))),
  seq($._sql_select_query, ';')  // semicolon here
),
';'  // AND semicolon here (outer seq)
```
This means the `INSERT INTO ... SELECT` path expects **two** consecutive semicolons (`;;`), which is not valid SAS. The `VALUES` path also has the same outer `;`, but that one is correct since `values` does not include one.
**Fix:** Remove the inner `;` from the SELECT branch, letting the outer `;` terminate the statement:
```js
sql_insert_into: $ => seq(
  'insert',
  'into',
  $.identifier,
  optional(seq('.', $.identifier)),
  choice(
    seq('values', repeat1(seq('(', repeat(seq($.expression, optional(','))), ')'))),
    $._sql_select_query
  ),
  ';'
),
```

### WR-02: `reg_model_statement` matches `;` inside `repeat(choice(...))` creating ambiguity

**File:** `tree-sitter-sas/grammar.js:1104-1107`
**Issue:** The rule includes `';'` as one of the choices inside a `repeat(choice(...))` that is followed by another `';'`:
```js
reg_model_statement: $ => seq('model', $.identifier, '=', repeat1($.identifier), repeat(choice(
  seq('/', repeat1($.identifier)),
  ';'
)), ';'),
```
The `repeat(choice(..., ';'))` will consume semicolons greedily. For input like `model y = x / clb;`, the `repeat` would first match `/ clb` via the slash alternative, then match `;` via the semicolon alternative. The outer `';'` then has no semicolon to match. This means the rule may only work for the degenerate case where the model has no options and the `repeat` matches nothing, leaving the `;` for the outer seq -- but `repeat` allows zero matches, so the rule might sometimes work and sometimes not depending on GLR exploration.
**Fix:**
```js
reg_model_statement: $ => seq(
  'model', $.identifier, '=', repeat1($.identifier),
  optional(seq('/', repeat1($.identifier))),
  ';'
),
```

### WR-03: `format_statement` and `informat_statement` have ambiguous `identifier identifier` sequences

**File:** `tree-sitter-sas/grammar.js:659-668`
**Issue:** Both rules use `repeat1(seq($.identifier, optional($.identifier)))`. The second `optional($.identifier)` is intended to capture the format/informat name (e.g., `format x dollar10.`), but since both are bare `$.identifier`, the parser cannot distinguish where one variable-format pair ends and the next begins. For input `format x y z;`, the parser could interpret it as `(x y) (z ...)` or `(x) (y) (z)`, leading to inconsistent parse trees.
**Fix:** Add a distinguishing pattern for format names. In SAS, format names typically end with a period and optional width/decimal specifiers (e.g., `dollar10.2`). Consider requiring a `.` suffix for the format identifier or using a dedicated `format_name` token.

### WR-04: `freq_tables_statement` uses `repeat(choice('*', '('))` without closing parenthesis

**File:** `tree-sitter-sas/grammar.js:943`
**Issue:** The rule for cross-tabulation tables includes `repeat(choice('*', '('))` but no matching `')'`:
```js
freq_tables_statement: $ => seq('tables', repeat1(seq($.identifier, repeat(choice('*', '(')), optional($.identifier))), ';'),
```
This means `tables a * b;` works (matches via `*`), but `tables a * (b c);` would open a parenthesis group that is never closed, producing an ERROR node. In SAS, the `tables` statement supports parenthesized groups for concatenation: `tables a*(b c);`.
**Fix:** Add a closing parenthesis option and handle the grouped case properly:
```js
freq_tables_statement: $ => seq('tables', repeat1(seq(
  $.identifier,
  repeat(choice(
    '*',
    seq('(', repeat1(seq($.identifier, optional('*'))), ')')
  )),
  optional($.identifier)
)), ';'),
```

### WR-05: `sql_expression` has a redundant alternative that subsumes another

**File:** `tree-sitter-sas/grammar.js:920-924`
**Issue:** The `sql_expression` rule has three alternatives:
```js
sql_expression: $ => choice(
  $.expression,
  '*',  // SELECT * wildcard
  seq($.expression, optional(seq(alias($._as_keyword, 'as'), $.identifier))),
),
```
The third alternative `seq($.expression, ...)` is a superset of the first alternative `$.expression` (when the optional `as identifier` suffix is absent). This creates an ambiguity where the GLR parser must explore both paths for every expression. Since `$.expression` alone is already handled by alternative 1, the third alternative should only match the `as identifier` case.
**Fix:**
```js
sql_expression: $ => choice(
  '*',
  seq($.expression, optional(seq(alias($._as_keyword, 'as'), $.identifier))),
),
```
The `$.expression` standalone case is already covered by the second alternative when the optional `as` clause is absent.

## Info

### IN-01: Unused punctuation rules `_semicolon` through `_rbracket` and operator rules

**File:** `tree-sitter-sas/grammar.js:1394-1416`
**Issue:** The rules `_semicolon`, `_dot`, `_comma`, `_colon`, `_lparen`, `_rparen`, `_lbracket`, `_rbracket`, `_eq`, `_ne`, `_lt`, `_gt`, `_le`, `_ge`, `_plus`, `_minus`, `_star`, `_slash`, `_ampersand`, `_pipe`, `_tilde`, and `_caret` are defined but never referenced anywhere in the grammar. All usage sites use string literals directly (e.g., `';'`, `'('`, `'='`).
**Fix:** These can be removed to reduce grammar size, or they could replace the inline string literals for consistency. Leaving them is harmless but adds clutter.

### IN-02: `_include_keyword`, `_symdel_keyword`, and `_macro_call_keyword` are defined but unused

**File:** `tree-sitter-sas/grammar.js:1353,1356,1367`
**Issue:** These keyword rules are defined but no grammar rule references them. `_include_keyword` (`%include`), `_symdel_keyword` (`%symdel`), and `_macro_call_keyword` (`%macrocall`) have no corresponding statement rules, meaning these SAS statements cannot be parsed.
**Fix:** Either add statement rules for `%INCLUDE`, `%SYMDEL`, and `%MACROCALL`, or remove the unused keyword definitions. If these are planned for a future phase, a brief comment noting that would be helpful.

### IN-03: `ScannerState` fields `in_cards` / `in_cards4` are never set

**File:** `tree-sitter-sas/src/scanner.c:27-30,61`
**Issue:** The `ScannerState` struct has `in_cards` and `in_cards4` boolean fields that are serialized/deserialized but never actually set to `true` during scanning. Line 61 explicitly casts `(void)state` to suppress the unused warning. These appear to be reserved for future incremental parsing support (as noted in the comment).
**Fix:** This is harmless as-is. If incremental parsing is not planned, the state struct could be simplified to reduce serialized state size. The current 2-byte serialization overhead is negligible.

### IN-04: Line comment pattern may consume the `*` multiplication operator in expression contexts

**File:** `tree-sitter-sas/grammar.js:1276`
**Issue:** The `line_comment` token `token(seq('*', /[^;]*/, ';'))` matches any `*` followed by content and a semicolon. The grammar comments on line 14-15 note this conflict and explain that line comments are handled as statement alternatives rather than extras. This is the correct approach, but it means `* This is a comment;` at the start of a line inside a DATA step is treated as a comment, not a multiplication. This is actually correct SAS behavior (a bare `*` at statement position is always a comment in SAS), so this is informational only.
**Fix:** No fix needed. The current approach is correct for SAS semantics.

---

_Reviewed: 2026-04-25T12:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
