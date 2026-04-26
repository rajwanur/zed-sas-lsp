---
phase: 06-formatting-polish
plan: 01
subsystem: formatting
tags: [formatting, indentation, alignment, FMT-01]
dependency_graph:
  requires: [web-tree-sitter, node-types, ast-helpers]
  provides: [handleFormat, computeIndentEdits, computeAlignmentEdits, collectVerbatimRanges]
  affects: [server.ts]
tech_stack:
  added: []
  patterns: [AST-based indentation, contiguous-group alignment, verbatim-range protection]
key_files:
  created:
    - lsp-server/src/formatting.ts
    - lsp-server/tests/formatting.test.ts
  modified:
    - lsp-server/src/analysis/node-types.ts
decisions:
  - Use node.id for parent grouping since web-tree-sitter returns different JS objects for same underlying node
  - Use startIndex comparison instead of childIndex since childIndex is undefined in web-tree-sitter
  - Clamp tabSize inside computeIndentEdits for direct-call testability
  - Use Proxy for mock connection in handleFormat test to handle all required methods
metrics:
  duration: 10min
  completed: "2026-04-26"
  tasks: 1
  files: 3
  tests_added: 19
  tests_total: 132
---

# Phase 06 Plan 01: Core Formatting Engine Summary

AST-based formatting engine with DO/END indentation and equals-sign alignment for SAS documents.

## What Was Done

Implemented `lsp-server/src/formatting.ts` with four exported functions:
- `handleFormat`: LSP handler that takes DocumentFormattingParams, documents, and parser; returns TextEdit[] or null
- `computeIndentEdits`: Walks AST to compute per-line indentation depth for data_step, proc_step, macro_definition, do_block, and macro_do_block nodes
- `computeAlignmentEdits`: Finds contiguous assignment_statement groups and aligns equals signs, merged with indentation edits
- `collectVerbatimRanges`: Detects CARDS/DATALINES blocks and returns their line ranges for protection

Added `cards_statement` and `cards4_statement` constants to NODE_TYPES.

Created comprehensive test suite with 19 tests covering all specified behaviors.

## Test Results

- 19 formatting tests pass (all new)
- 132 total tests pass (zero regressions)
- TypeScript compiles cleanly (`tsc --noEmit` exits 0)

## Commits

| Commit | Message |
|--------|---------|
| db1ecd3 | test(06-01): add failing tests for formatting engine (RED) |
| 8525dad | feat(06-01): implement formatting engine with AST indentation and alignment (GREEN) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] web-tree-sitter parent node reference equality**
- **Found during:** GREEN phase -- alignment grouping produced empty groups
- **Issue:** web-tree-sitter returns different JavaScript objects for the same underlying AST node, causing Map reference equality to fail when grouping assignments by parent
- **Fix:** Changed `groupContiguousAssignments` to use `node.parent.id` (numeric) as Map key instead of the parent node object reference
- **Files modified:** lsp-server/src/formatting.ts
- **Commit:** 8525dad

**2. [Rule 1 - Bug] childIndex property undefined in web-tree-sitter**
- **Found during:** TypeScript compilation check
- **Issue:** `childIndex` property does not exist on web-tree-sitter Node type; both TypeScript and runtime fail
- **Fix:** Replaced `childIndex`-based comparisons with `startIndex`-based comparisons in `hasNonAssignmentSiblingBetween`
- **Files modified:** lsp-server/src/formatting.ts
- **Commit:** 8525dad

**3. [Rule 2 - Security] tabSize clamping needed in computeIndentEdits**
- **Found during:** Test execution -- tabSize clamping tests failed because tests call computeIndentEdits directly, bypassing handleFormat's clamping
- **Issue:** T-06-01 DoS mitigation (tabSize clamping) was only in handleFormat, not in computeIndentEdits
- **Fix:** Added `tabSize = clampTabSize(tabSize)` at the start of computeIndentEdits
- **Files modified:** lsp-server/src/formatting.ts
- **Commit:** 8525dad

**4. [Rule 3 - Blocking] Mock connection for handleFormat test**
- **Found during:** Test execution -- TextDocuments.listen requires many connection methods
- **Issue:** Hard-coded mock object missing required methods (onWillSaveTextDocument, etc.)
- **Fix:** Used JavaScript Proxy to auto-handle any method call on the mock connection
- **Files modified:** lsp-server/tests/formatting.test.ts
- **Commit:** 8525dad

## TDD Gate Compliance

- test(06-01) commit exists (RED gate): db1ecd3
- feat(06-01) commit exists after it (GREEN gate): 8525dad
- All tests pass after GREEN phase
- No REFACTOR commit needed (code is clean)

## Self-Check: PASSED

- FOUND: lsp-server/src/formatting.ts
- FOUND: lsp-server/tests/formatting.test.ts
- FOUND: lsp-server/src/analysis/node-types.ts
- FOUND: db1ecd3 (RED commit)
- FOUND: 8525dad (GREEN commit)
- handleFormat/computeIndentEdits/computeAlignmentEdits/collectVerbatimRanges: 7 references found (>= 4 required)
- cards_statement present in NODE_TYPES
