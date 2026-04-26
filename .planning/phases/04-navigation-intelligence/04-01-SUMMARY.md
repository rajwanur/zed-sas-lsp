---
phase: 04-navigation-intelligence
plan: 01
subsystem: lsp-navigation
tags: [tree-sitter, symbol-index, go-to-definition, find-references, case-insensitive]

# Dependency graph
requires:
  - phase: 03-lsp-core-diagnostics
    provides: "AST helpers (findNodesByType, extractParamNames), node-types, scope-tracker pattern, position utils"
provides:
  - "SymbolIndex class with updateFile, removeFile, lookup, findReferences"
  - "SymbolEntry interface with name, kind, uri, range, scope"
  - "SYMBOL_KINDS constant (MACRO, VARIABLE, PARAMETER) and SymbolKind type"
  - "findNodeAtPosition helper for cursor resolution"
  - "findMacroCallSites text-based regex scanner for macro call references"
affects: [04-02, 04-03]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Case-insensitive Map<string, SymbolEntry[]> for symbol storage"
    - "Text-based regex scanning for macro calls (ERROR node workaround)"
    - "Built-in keyword exclusion set for macro call detection"
    - "Dual tracking: symbols Map + uriSymbols Map for O(1) URI-based removal"

key-files:
  created:
    - "lsp-server/src/symbol-index.ts"
    - "lsp-server/tests/symbol-index.test.ts"
  modified:
    - "lsp-server/src/analysis/node-types.ts"
    - "lsp-server/src/analysis/ast-helpers.ts"

key-decisions:
  - "Text-based regex for macro call sites because user macro calls parse as ERROR nodes"
  - "Built-in SAS keyword exclusion prevents false positives in macro call detection"
  - "SymbolEntry scope field uses macro name directly (not 'macro:<name>') for parameter scoping"

patterns-established:
  - "Symbol extraction mirrors semantic-linter.ts pattern for %LET/macro/parameter walking"
  - "escapeRegex() applied to all user-provided names before RegExp construction (T-04-01)"
  - "findReferences includes definition site per D-13"

requirements-completed: [NAV-01, NAV-02, NAV-03]

# Metrics
duration: 5min
completed: 2026-04-26
---

# Phase 4 Plan 01: Symbol Index Summary

**SymbolIndex class extracting macros, variables, and parameters with case-insensitive lookup and cross-file reference finding via AST + text-based regex scanning**

## Performance

- **Duration:** 5 min
- **Started:** 2026-04-26T05:03:21Z
- **Completed:** 2026-04-26T05:07:56Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- SymbolIndex class with updateFile/removeFile/lookup/findReferences for all navigation features
- SYMBOL_KINDS constant and findNodeAtPosition helper added to shared analysis modules
- Case-insensitive symbol lookup matching SAS semantics
- Text-based macro call detection with built-in keyword exclusion and regex escaping
- 20 comprehensive tests covering extraction, lookup, incremental updates, and reference finding

## Task Commits

Each task was committed atomically:

1. **Task 1+2 RED: Failing tests** - `1ccaf65` (test)
2. **Task 1+2 GREEN: Implementation** - `11c0b9c` (feat)

_Note: Tasks 1 and 2 were combined as a single TDD cycle since the tests and implementation are tightly coupled_

## Files Created/Modified
- `lsp-server/src/symbol-index.ts` - SymbolIndex class, SymbolEntry interface, extractSymbols helper, findMacroCallSites regex scanner
- `lsp-server/tests/symbol-index.test.ts` - 20 tests for extraction, lookup, updates, and references
- `lsp-server/src/analysis/node-types.ts` - Added SYMBOL_KINDS constant and SymbolKind type
- `lsp-server/src/analysis/ast-helpers.ts` - Added findNodeAtPosition helper

## Decisions Made
- Text-based regex scanning for macro call sites (user calls parse as ERROR nodes in tree-sitter)
- Built-in SAS keyword exclusion set prevents %let, %do, %end etc. from false-positive matching
- escapeRegex() sanitizes all user-provided macro names before RegExp construction (mitigates T-04-01 DoS)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- SymbolIndex ready for consumption by Plan 02 (go-to-definition and find-references handlers)
- scanWorkspace method is placeholder -- Plan 03 will wire it with server.ts file reading
- All 65 tests pass (20 new + 45 existing), zero regressions

---
*Phase: 04-navigation-intelligence*
*Completed: 2026-04-26*
