---
phase: 04-navigation-intelligence
plan: 02
subsystem: lsp-navigation
tags: [go-to-definition, find-references, rename, prepare-rename, lsp-handlers]

# Dependency graph
requires:
  - phase: 04-navigation-intelligence
    plan: 01
    provides: "SymbolIndex class with updateFile/removeFile/lookup/findReferences, SymbolEntry interface, SYMBOL_KINDS, findNodeAtPosition"
provides:
  - "handleDefinition: resolves &varname/%macroname/&param to definition locations"
  - "handleReferences: finds all references across workspace including definition site"
  - "handleRename: WorkspaceEdit grouped by URI for macro and variable renaming"
  - "handlePrepareRename: validates cursor on user-defined symbol, rejects &SYS*"
  - "identifyCursorSymbol helper with AST-first then text-based fallback"
affects: [04-03]

# Tech tracking
tech-stack:
  added: []
patterns:
  - "Handler pattern: (params, symbolIndex, documents, parser) -> result | null"
  - "AST-first cursor identification with text-based regex fallback for ERROR nodes"
  - "Anonymous node walk-up: unnamed leaf nodes (&) resolved to named parent (macro_variable_reference)"

key-files:
  created:
    - "lsp-server/src/navigation.ts"
    - "lsp-server/tests/navigation.test.ts"

key-decisions:
  - "Anonymous node walk-up added: findNodeAtPosition returns & leaf, identifyCursorSymbol walks to parent macro_variable_reference"
  - "Text-based %macroname detection for cursor on ERROR nodes (user macro calls parse as ERROR)"
  - "prepareRename rejects &SYS* automatics by checking if symbol index has no user-defined entries for that name"

patterns-established:
  - "Navigation handlers follow code-actions.ts pattern: pure functions with dependency injection"
  - "identifyCursorSymbol shared across all four handlers for consistent cursor resolution"
  - "Range-aware mock TextDocument.getText() for navigation test coverage"

requirements-completed: [NAV-01, NAV-02, NAV-03]

# Metrics
duration: 7min
completed: 2026-04-26
---

# Phase 4 Plan 02: Navigation Handlers Summary

**Four LSP navigation handlers (handleDefinition, handleReferences, handleRename, handlePrepareRename) with AST-plus-text cursor identification, cross-file reference finding, and workspace-edit rename refactoring**

## Performance

- **Duration:** 7 min
- **Started:** 2026-04-26T05:11:25Z
- **Completed:** 2026-04-26T05:18:10Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- handleDefinition resolves macros, variables, and parameters to their declaration locations across files
- handleReferences finds all references workspace-wide, including the definition site (D-13)
- handleRename produces WorkspaceEdit with URI-grouped edits, including %MEND label renaming for macros
- handlePrepareRename validates cursor position and rejects automatic &SYS* variables
- identifyCursorSymbol helper handles both well-formed AST nodes and ERROR-node macro calls via text regex
- 17 comprehensive tests covering all four handlers with single-file and multi-file scenarios

## Task Commits

Each task was committed atomically (TDD cycle):

1. **Tasks 1+2 RED: Failing tests** - `4025766` (test)
2. **Tasks 1+2 GREEN: Implementation** - `f3077fc` (feat)

_Note: Tasks 1 and 2 were combined as a single TDD cycle since tests and implementation are tightly coupled_

## Files Created/Modified
- `lsp-server/src/navigation.ts` - Four LSP handler functions (handleDefinition, handleReferences, handleRename, handlePrepareRename) with identifyCursorSymbol helper
- `lsp-server/tests/navigation.test.ts` - 17 tests across 4 describe blocks (NAV-01, NAV-02, NAV-03 rename, NAV-03 prepare-rename)

## Decisions Made
- Anonymous node walk-up: findNodeAtPosition returns the `&` leaf node at cursor position; identifyCursorSymbol walks to parent `macro_variable_reference` for correct symbol resolution
- Text-based `%macroname` pattern detection handles ERROR nodes where user macro calls land
- prepareRename only rejects `&SYS*` when the symbol index has no user-defined entries (allows user variables starting with "sys")

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed mock TextDocument.getText() to handle range parameter**
- **Found during:** Task 1 (GREEN phase - test execution)
- **Issue:** Initial mock getText() ignored the range parameter, returning full document text. identifyCursorSymbol calls getText with a range to extract line text for regex matching, getting incorrect positions.
- **Fix:** Rewrote mock getText() to properly extract text by line/character range
- **Files modified:** tests/navigation.test.ts
- **Committed in:** f3077fc (part of GREEN commit)

**2. [Rule 1 - Bug] Added anonymous node walk-up in identifyCursorSymbol**
- **Found during:** Task 1 (GREEN phase - debugging failing cursor positions)
- **Issue:** findNodeAtPosition returns the `&` anonymous leaf node at the start of macro_variable_reference. identifyCursorSymbol checked node.type against "macro_variable_reference" but got `&` instead.
- **Fix:** Added `if (!node.isNamed && node.parent) { node = node.parent; }` to walk up to the first named ancestor
- **Files modified:** src/navigation.ts
- **Committed in:** f3077fc (part of GREEN commit)

---

**Total deviations:** 2 auto-fixed (2 bugs)
**Impact on plan:** Both fixes necessary for correct cursor identification. No scope creep.

## Issues Encountered
None beyond the auto-fixed deviations above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All four navigation handlers ready for wiring into server.ts (Plan 03)
- Handler signatures accept (params, symbolIndex, documents, parser) matching dependency injection pattern
- 82 total tests pass (17 new + 65 existing), zero regressions

## Self-Check: PASSED

All created files verified present. Both task commits (4025766, f3077fc) verified in git log.

---
*Phase: 04-navigation-intelligence*
*Completed: 2026-04-26*
