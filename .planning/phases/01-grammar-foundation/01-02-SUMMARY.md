---
phase: 01-grammar-foundation
plan: 02
subsystem: grammar
tags: [tree-sitter, sas, parser, data-step, proc-step, statements, expressions, error-recovery]

# Dependency graph
requires:
  - phase: 01-grammar-foundation/01
    provides: "Grammar skeleton with case-insensitive keywords, comments, strings, scanner stub, and 29 passing tests"
provides:
  - "Real DATA step rule with field('name'), library.dataset naming, options, body statements, RUN terminator"
  - "Real PROC step rule with field('name'), options, proc_body dispatch, RUN/QUIT terminator"
  - "Statement supertype with 27 statement types (SET, MERGE, WHERE, IF/THEN/ELSE, DO/END, assignment, etc.)"
  - "Expression supertype with binary/unary/function_call/parenthesized/macro_variable_reference and operator precedence"
  - "Global statement rules: LIBNAME, FILENAME, OPTIONS, TITLE, FOOTNOTE, X command"
  - "63 passing test corpus tests (20 base_sas + 7 comments + 4 error_recovery + 13 expressions + 10 keywords + 9 strings)"
  - "Error recovery: localized ERROR nodes, MISSING nodes for unclosed constructs"
affects: [03-grammar-foundation, 04-grammar-foundation]

# Tech tracking
tech-stack:
  added: []
  patterns: [proc-generic-body-dispatch, operator-precedence-via-prec-left, statement-supertype-choice, bare-statement-fallback]

key-files:
  created:
    - tree-sitter-sas/test/corpus/base_sas.txt
    - tree-sitter-sas/test/corpus/expressions.txt
    - tree-sitter-sas/test/corpus/error_recovery.txt
  modified:
    - tree-sitter-sas/grammar.js
    - tree-sitter-sas/src/parser.c
    - tree-sitter-sas/src/grammar.json
    - tree-sitter-sas/src/node-types.json
    - tree-sitter-sas/test/corpus/comments.txt

key-decisions:
  - "delete_statement allows optional identifiers after keyword to support PROC DATASETS context (not just DATA step delete)"
  - "Removed unnecessary data_step conflict declaration (tree-sitter confirmed it was not needed)"
  - "Line comments and macro comments in statement supertype (not in extras) to avoid * operator conflict"

patterns-established:
  - "Statement dispatch via supertype choice: $.statement lists all statement types in priority order, bare_statement last"
  - "Expression precedence hierarchy: comparison(1), concatenation(2), addition(3), multiplication(4), exponentiation(5), unary(6)"
  - "Error recovery via extras (whitespace + block_comment) enabling parser to resync at any statement boundary"
  - "PROC step body dispatch: proc_body choice between dedicated bodies and proc_generic_body fallback"

requirements-completed: [PARSE-01, PARSE-02, PARSE-03, PARSE-05, PARSE-06, PARSE-08, DIAG-01]

# Metrics
duration: 4min
completed: 2026-04-24
---

# Phase 1 Plan 02: Base SAS Grammar Summary

**Complete base SAS grammar with DATA/PROC step rules, 27 statement types, expression operator precedence, global statements, error recovery, and 63 passing test corpus tests**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-24T19:09:14Z
- **Completed:** 2026-04-24T19:13:32Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Replaced placeholder rules with real grammar: data_step, proc_step, statement (27 types), expression (7 subtypes), global_statement (6 types)
- DATA steps parse with correct structure: keyword, name (with library.dataset support), body statements, RUN terminator
- PROC steps parse with name, options, generic body dispatch, and RUN/QUIT termination
- Expressions with binary operators have correct precedence (multiplication before addition, exponentiation highest)
- IF/THEN/ELSE handles dangling-else via GLR conflict without cascading errors
- Error recovery produces localized ERROR nodes -- missing semicolons and unclosed blocks do not cascade through entire file
- 63 test corpus tests pass at 100% success rate

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement base SAS grammar rules** - `97339d5` (feat)
2. **Task 2: Write comprehensive test corpus and fix failures** - `3664711` (test)

## Files Created/Modified
- `tree-sitter-sas/grammar.js` - Complete base SAS grammar with DATA/PROC steps, 27 statements, expressions, global statements (643 lines)
- `tree-sitter-sas/src/parser.c` - Generated parser from tree-sitter generate (41,000+ lines, do not edit)
- `tree-sitter-sas/src/grammar.json` - Generated grammar metadata
- `tree-sitter-sas/src/node-types.json` - Generated node type definitions
- `tree-sitter-sas/test/corpus/base_sas.txt` - 20 tests: DATA, PROC, global statements, DO/WHILE/UNTIL, SELECT, CALL, MERGE/BY
- `tree-sitter-sas/test/corpus/expressions.txt` - 13 tests: arithmetic, comparison, logical, concatenation, function calls, macro refs, precedence
- `tree-sitter-sas/test/corpus/error_recovery.txt` - 4 tests: missing semicolons, unclosed DO, unmatched parens
- `tree-sitter-sas/test/corpus/comments.txt` - Updated expected parse trees for line/macro comments inside data steps
- `tree-sitter-sas/test/corpus/keywords.txt` - Updated expected parse trees for case-insensitive keyword tests
- `tree-sitter-sas/test/corpus/strings.txt` - Updated expected parse trees for string tests

## Decisions Made
- **delete_statement with optional identifiers:** SAS DELETE in DATA step takes no arguments, but in PROC DATASETS it takes dataset names. Made `repeat($.identifier)` optional to handle both contexts without ERROR nodes.
- **Removed data_step conflict:** tree-sitter generate reported it as unnecessary. The grammar correctly handles empty DATA step bodies via `repeat(choice(...))`.
- **bare_statement as lowest-priority fallback:** Listed last in statement choice to avoid consuming keywords that should match specific statement rules.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed delete_statement to accept optional identifiers**
- **Found during:** Task 2 (test corpus verification)
- **Issue:** "delete old;" in PROC DATASETS produced delete_statement with ERROR node because the rule only accepted `;` after the keyword
- **Fix:** Changed `delete_statement` from `seq(alias($._delete_keyword, 'delete'), ';')` to `seq(alias($._delete_keyword, 'delete'), repeat($.identifier), ';')`
- **Files modified:** tree-sitter-sas/grammar.js
- **Verification:** PROC step with QUIT test passes, "delete old;" parses as delete_statement(identifier) without ERROR
- **Committed in:** 3664711 (Task 2 commit)

**2. [Rule 1 - Bug] Fixed expected parse trees for comments inside data steps**
- **Found during:** Task 2 (test corpus verification)
- **Issue:** Expected parse trees in comments.txt had an extra closing paren (5 instead of 4) for line_comment and macro_comment tests inside data steps
- **Fix:** Removed the extra closing paren from both expected parse trees
- **Files modified:** tree-sitter-sas/test/corpus/comments.txt
- **Verification:** Both comment-inside-data-step tests pass
- **Committed in:** 3664711 (Task 2 commit)

**3. [Rule 1 - Bug] Fixed unmatched paren test expectation to include MISSING node**
- **Found during:** Task 2 (test corpus verification)
- **Issue:** Expected parse tree for unmatched parenthesis did not include `(MISSING ")")` node that tree-sitter produces for unclosed delimiters
- **Fix:** Added `(MISSING ")")` to the expected parenthesized_expression output
- **Files modified:** tree-sitter-sas/test/corpus/error_recovery.txt
- **Verification:** Unmatched parenthesis test passes
- **Committed in:** 3664711 (Task 2 commit)

**4. [Rule 3 - Blocking] Removed unnecessary data_step conflict declaration**
- **Found during:** Task 1 (grammar generation)
- **Issue:** tree-sitter generate warned "unnecessary conflicts: data_step" -- the conflict was not needed
- **Fix:** Removed `[$.data_step]` from conflicts array
- **Files modified:** tree-sitter-sas/grammar.js
- **Verification:** tree-sitter generate produces no warnings
- **Committed in:** 3664711 (Task 2 commit)

---

**Total deviations:** 4 auto-fixed (3 bugs, 1 blocking)
**Impact on plan:** All auto-fixes were test expectation corrections and minor grammar refinements. No scope creep.

## Issues Encountered
- tree-sitter-cli 0.26.8 was not installed in the current environment (npm global bin existed but package was missing); reinstalled via `npm install -g tree-sitter-cli@0.26.8`
- CC environment variable must be set to gcc on Windows for tree-sitter generate to compile C code

## Next Phase Readiness
- Grammar compiles cleanly with zero warnings and 63 tests pass
- Ready for Plan 03 (macro language: %MACRO/%MEND, %DO/%IF/%THEN/%ELSE, &variable references)
- macro_definition placeholder currently uses `seq('%', $.identifier)` -- needs replacement with full macro rules
- External scanner stub still needs full CARDS/DATALINES implementation
- 6 conflict declarations remain for genuine ambiguities (dangling else, assignment vs bare, function_call vs expression, array, proc_generic_body)

---
*Phase: 01-grammar-foundation*
*Completed: 2026-04-24*

## Self-Check: PASSED

All files verified present:
- tree-sitter-sas/grammar.js
- tree-sitter-sas/test/corpus/base_sas.txt
- tree-sitter-sas/test/corpus/expressions.txt
- tree-sitter-sas/test/corpus/error_recovery.txt
- tree-sitter-sas/test/corpus/comments.txt
- tree-sitter-sas/test/corpus/keywords.txt
- tree-sitter-sas/test/corpus/strings.txt

All commits verified:
- 97339d5 (Task 1: grammar implementation)
- 3664711 (Task 2: test corpus and fixes)
