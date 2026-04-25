---
phase: 01-grammar-foundation
plan: 04
subsystem: grammar
tags: [tree-sitter, sas, parser, proc-sql, proc-means, proc-sort, proc-body-rules, test-corpus]

# Dependency graph
requires:
  - phase: 01-grammar-foundation/01
    provides: "Grammar skeleton with case-insensitive keywords, scanner stub, 29 passing tests"
  - phase: 01-grammar-foundation/02
    provides: "Base SAS grammar with DATA/PROC steps, 27 statement types, expressions, 63 passing tests"
  - phase: 01-grammar-foundation/03
    provides: "External scanner for CARDS/DATALINES, macro language grammar, 91 passing tests"
provides:
  - "Redesigned PROC SQL grammar: SELECT/FROM/WHERE/JOIN/GROUP BY/HAVING/ORDER BY as single statement"
  - "20 dedicated PROC body rules using unique named statement types in flat proc_body dispatch"
  - "SELECT * wildcard support in sql_expression"
  - "Tabulate TABLE statement with comma-separated dimensions"
  - "44 new test corpus tests covering all 20 PROCs (135 total, 100% pass rate)"
  - "Real-world CRO test directory ready for clinical trials code samples (D-03)"
affects: [02-editor-integration, 03-lsp-server]

# Tech tracking
tech-stack:
  added: []
patterns: [flat-proc-body-dispatch, sql-sub-clause-nesting, wildcard-expression]

key-files:
  created:
    - tree-sitter-sas/test/corpus/proc_sql.txt
    - tree-sitter-sas/test/corpus/proc_sort.txt
    - tree-sitter-sas/test/corpus/proc_means.txt
    - tree-sitter-sas/test/corpus/proc_freq.txt
    - tree-sitter-sas/test/corpus/proc_print.txt
    - tree-sitter-sas/test/corpus/proc_other.txt
    - tree-sitter-sas/test/corpus/real_world/README
  modified:
    - tree-sitter-sas/grammar.js
    - tree-sitter-sas/src/grammar.json
    - tree-sitter-sas/src/node-types.json
    - tree-sitter-sas/src/parser.c
    - tree-sitter-sas/test/corpus/base_sas.txt
    - tree-sitter-sas/test/corpus/keywords.txt

key-decisions:
  - "Redesigned SQL SELECT as single statement with FROM/WHERE/JOIN/GROUP BY/HAVING/ORDER BY as sub-clauses (not separate statements) because PROC SQL treats them as one semicolon-terminated statement"
  - "Created _sql_select_query helper rule for reuse in CREATE TABLE/VIEW/INSERT/VALIDATE to avoid double-semicolon issue"
  - "Added '*' wildcard to sql_expression for SELECT * support"
  - "PROC SUMMARY shares MEANS statement rules (same SAS functionality)"
  - "proc_body uses flat dispatch with unique prefixed statement names (e.g., means_var_statement, freq_tables_statement) rather than wrapper body types to avoid GLR explosion"
  - "PROC body requires at least one statement (repeat1); PROCs with options-only bodies use bare_statement for run/quit"

patterns-established:
  - "SQL sub-clause nesting: _sql_select_query helper rule reused by CREATE TABLE/VIEW without trailing semicolon"
  - "Flat PROC body dispatch: unique prefixed statement types in single choice() avoid alias() ambiguity"
  - "Wildcard expression: '*' as sql_expression choice for SELECT * FROM patterns"

requirements-completed: [PARSE-01, PARSE-03, PARSE-06, PARSE-07, PARSE-08, DIAG-01]

# Metrics
duration: 30min
completed: 2026-04-25
---

# Phase 1 Plan 04: Dedicated PROC Body Rules and Test Corpus Summary

**Redesigned PROC SQL grammar with complete SELECT/FROM/WHERE/JOIN/GROUP BY/HAVING/ORDER BY as single statement, 20 dedicated PROC body rules using flat dispatch with unique named types, and 135 cumulative passing tests covering all PROCs**

## Performance

- **Duration:** 30 min
- **Started:** 2026-04-25T03:52:47Z
- **Completed:** 2026-04-25T04:22:00Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments
- Redesigned PROC SQL grammar so SELECT/FROM/WHERE/JOIN/GROUP BY/HAVING/ORDER BY are sub-clauses within a single semicolon-terminated statement (matching actual SAS SQL syntax)
- All 20 dedicated PROC body rules present as unique named statement types in flat proc_body dispatch
- 44 new test corpus tests: 15 SQL, 4 SORT, 5 MEANS, 3 FREQ, 3 PRINT, 14 OTHER (TRANSPOSE, REPORT, TABULATE, CONTENTS, IMPORT, EXPORT, COMPARE, DATASETS, OPTIONS, APPEND, UNIVARIATE, REG, GPLOT, SGPLOT)
- All 135 tests pass at 100% success rate (cumulative from Plans 01-04)
- Real-world CRO test directory created for clinical trials code validation (D-03)

## Task Commits

Each task was committed atomically:

1. **Task 1: Redesign SQL grammar and fix test expectations** - `c1bbd83` (feat)
2. **Task 2: Verify remaining 15 PROC body rules** - No code changes needed (grammar already complete from Plan 03)
3. **Task 3: Create PROC test corpus and fix TABULATE** - `83a5d1e` (test)

## Files Created/Modified
- `tree-sitter-sas/grammar.js` - SQL grammar redesign (_sql_select_query helper, sub-clause nesting), SELECT * wildcard, tabulate_table_statement comma fix
- `tree-sitter-sas/src/grammar.json` - Generated grammar metadata
- `tree-sitter-sas/src/node-types.json` - Generated node type definitions
- `tree-sitter-sas/src/parser.c` - Generated parser
- `tree-sitter-sas/test/corpus/proc_sql.txt` - 15 PROC SQL tests
- `tree-sitter-sas/test/corpus/proc_sort.txt` - 4 PROC SORT tests
- `tree-sitter-sas/test/corpus/proc_means.txt` - 5 PROC MEANS tests
- `tree-sitter-sas/test/corpus/proc_freq.txt` - 3 PROC FREQ tests
- `tree-sitter-sas/test/corpus/proc_print.txt` - 3 PROC PRINT tests
- `tree-sitter-sas/test/corpus/proc_other.txt` - 14 tests for remaining PROCs
- `tree-sitter-sas/test/corpus/real_world/README` - Instructions for CRO code samples
- `tree-sitter-sas/test/corpus/base_sas.txt` - Fixed extra closing paren in Multiple steps test
- `tree-sitter-sas/test/corpus/keywords.txt` - Fixed proc_generic_body to bare_statement in proc tests

## Decisions Made
- **SQL as single statement:** Original grammar had SELECT, FROM, WHERE etc. as separate proc_body entries each requiring their own semicolon. Redesigned so sql_select_statement is a complete query with FROM/WHERE/JOIN/GROUP BY/HAVING/ORDER BY as optional sub-clauses, matching actual PROC SQL syntax where the entire query is one semicolon-terminated statement.
- **_sql_select_query helper:** Created internal helper rule without trailing semicolon for reuse in CREATE TABLE AS SELECT, CREATE VIEW AS SELECT, INSERT INTO SELECT, and VALIDATE SELECT. Avoids the double-semicolon issue where sql_select_statement's trailing `;` would conflict with the enclosing statement's `;`.
- **Flat dispatch maintained:** The plan originally suggested wrapper body types (proc_sql_body, proc_sort_body) but the grammar already uses a flat dispatch pattern where each PROC's statements have unique prefixed names (e.g., means_var_statement). This avoids the GLR explosion that 20 wrapper body types would cause since they'd all match the same content.
- **SELECT * wildcard:** Added `'*'` as a valid sql_expression choice for `SELECT * FROM table` patterns. The `*` operator is also the multiplication operator in expressions but in sql_expression context it's a wildcard.
- **PROC SUMMARY = PROC MEANS:** Both share the same means_* statement rules since they are functionally identical in SAS.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed 3 pre-existing test failures caused by proc_generic_body removal**
- **Found during:** Task 1 (initial test verification)
- **Issue:** Plan 03's grammar removed the `proc_generic_body` wrapper but 3 tests (base_sas.txt "Multiple steps", keywords.txt proc/PROC) still expected it. Additionally, "Multiple steps" had an extra closing paren.
- **Fix:** Updated keywords.txt to remove `proc_generic_body` wrapper and fixed extra paren in base_sas.txt
- **Files modified:** tree-sitter-sas/test/corpus/keywords.txt, tree-sitter-sas/test/corpus/base_sas.txt
- **Verification:** All 91 tests pass
- **Committed in:** c1bbd83 (Task 1 commit)

**2. [Rule 1 - Bug] Redesigned SQL SELECT statement with sub-clauses**
- **Found during:** Task 1 (PROC SQL parse testing)
- **Issue:** Original grammar had FROM/WHERE/JOIN/GROUP BY/HAVING/ORDER BY as separate proc_body entries each requiring their own `;`. But in real PROC SQL, `SELECT name FROM students WHERE age > 12;` is ONE statement with one `;`. The separate rules caused `sql_select_list` to consume `from students` as additional identifiers, producing ERROR nodes.
- **Fix:** Redesigned sql_select_statement to include FROM/WHERE/JOIN/GROUP BY/HAVING/ORDER BY as optional sub-clauses. Created `_sql_select_query` helper for reuse. Updated CREATE TABLE/VIEW/INSERT/VALIDATE to use the helper.
- **Files modified:** tree-sitter-sas/grammar.js
- **Verification:** SELECT FROM, SELECT WHERE, SELECT JOIN, GROUP BY HAVING, ORDER BY, CREATE TABLE AS SELECT, CREATE VIEW, INSERT INTO, subqueries, multiple JOINs all parse with zero ERROR nodes
- **Committed in:** c1bbd83 (Task 1 commit)

**3. [Rule 2 - Missing Critical] Added SELECT * wildcard support**
- **Found during:** Task 1 (SQL parse testing)
- **Issue:** `select * from input;` failed because `*` has no rule in sql_expression. The `*` is the multiplication operator in base expressions but needs to be a wildcard in SQL context.
- **Fix:** Added `'*'` as a choice in sql_expression
- **Files modified:** tree-sitter-sas/grammar.js
- **Verification:** `select * from input;` and `create table output as select * from input;` both parse with zero ERROR nodes
- **Committed in:** c1bbd83 (Task 1 commit)

**4. [Rule 1 - Bug] Fixed tabulate_table_statement to accept comma-separated dimensions**
- **Found during:** Task 3 (PROC TABULATE test generation)
- **Issue:** `table region, sales;` failed because the rule used `repeat1(choice(...))` without comma separators. In PROC TABULATE, commas separate page/row/column dimensions.
- **Fix:** Changed to `repeat1(seq(choice(...), optional(',')))` to handle comma-separated items
- **Files modified:** tree-sitter-sas/grammar.js
- **Verification:** PROC TABULATE with `table region, sales;` parses with zero ERROR nodes
- **Committed in:** 83a5d1e (Task 3 commit)

**5. [Rule 3 - Blocking] Removed unnecessary sql_expression/where_statement conflict**
- **Found during:** Task 1 (grammar generation after SQL redesign)
- **Issue:** After removing sql_where_clause from proc_body dispatch (now a sub-clause), the conflict declaration `[$.sql_expression, $.where_statement]` became unnecessary
- **Fix:** Removed the conflict declaration
- **Files modified:** tree-sitter-sas/grammar.js
- **Verification:** tree-sitter generate produces no warnings
- **Committed in:** c1bbd83 (Task 1 commit)

---

**Total deviations:** 5 auto-fixed (3 bugs, 1 missing critical, 1 blocking)
**Impact on plan:** All auto-fixes necessary for correct SQL parsing and PROC body grammar. The SQL redesign was essential -- the original grammar's separate-statement approach fundamentally couldn't parse real SQL queries. No scope creep.

## Issues Encountered
- The grammar already contained all 20 PROC body rules from Plan 03's state. Tasks 1 and 2 were verification rather than implementation.
- `proc_body` cannot be made optional (tree-sitter rejects empty-string matching rules). PROCs with options-only bodies (like `proc contents data=a; run;`) parse `run` as a bare_statement in the body. This is the GLR resolution chosen by tree-sitter's conflict handling.
- `count(*)` inside PROC SQL fails because `*` is not a valid argument in `function_call`'s expression rules. This is a pre-existing limitation (dot-access in expressions also not supported).
- Expression dot-access (`sashelp.class`) is not supported in proc_options. PROC options use `$.expression` which doesn't handle `identifier.identifier`. This is a pre-existing limitation from Plan 02.

## Known Stubs

| File | Line | Description | Reason |
|------|------|-------------|--------|
| test/corpus/real_world/README | N/A | Directory has no .sas samples yet | Awaiting real CRO code samples per D-03 |

## Next Phase Readiness
- Grammar compiles cleanly with zero warnings and 135 tests pass at 100%
- PROC SQL enables SQL injection highlighting via sql_select_statement/sql_from_clause/etc. node types for Phase 2 injections.scm
- All 20 PROCs have unique named statement types that Phase 2 query files (highlights.scm, outline.scm, indents.scm) can target
- Ready for Phase 2 (Editor Integration: highlights.scm, injections.scm, outline.scm, indents.scm, folds.scm)
- Known limitations: dot-access in expressions, count(*) in SQL -- deferred to future enhancements

---
*Phase: 01-grammar-foundation*
*Completed: 2026-04-25*

## Self-Check: PASSED

All files verified present:
- tree-sitter-sas/grammar.js
- tree-sitter-sas/src/grammar.json
- tree-sitter-sas/src/node-types.json
- tree-sitter-sas/src/parser.c
- tree-sitter-sas/test/corpus/proc_sql.txt (15 tests)
- tree-sitter-sas/test/corpus/proc_sort.txt (4 tests)
- tree-sitter-sas/test/corpus/proc_means.txt (5 tests)
- tree-sitter-sas/test/corpus/proc_freq.txt (3 tests)
- tree-sitter-sas/test/corpus/proc_print.txt (3 tests)
- tree-sitter-sas/test/corpus/proc_other.txt (14 tests)
- tree-sitter-sas/test/corpus/real_world/README
- .planning/phases/01-grammar-foundation/01-04-SUMMARY.md

All commits verified:
- 48c46f0 (Task 1 initial: fix test expectations)
- c1bbd83 (Task 1 final: SQL grammar redesign)
- 83a5d1e (Task 3: test corpus and TABULATE fix)
