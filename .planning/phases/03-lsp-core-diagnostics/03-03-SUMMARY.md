---
phase: 03-lsp-core-diagnostics
plan: 03
subsystem: lsp-code-actions
tags: [code-actions, quick-fix, workspace-edit, diagnostic-linkage, typescript, vitest, tdd]

# Dependency graph
requires:
  - phase: 03-lsp-core-diagnostics
    plan: 01
    provides: lsp-server scaffold with DIAGNOSTIC_CODES constants, server.ts entry point
  - phase: 03-lsp-core-diagnostics
    plan: 02
    provides: semantic-linter.ts with MISSING_MEND_LABEL diagnostic code
provides:
  - lsp-server/src/code-actions.ts with handleCodeAction() implementing 7 quick fix mappings
  - server.ts updated with codeActionProvider capability and onCodeAction handler
affects: [03-04]

# Tech tracking
tech-stack:
  added: []
  patterns: [diagnostic-code-to-CodeAction mapping, CodeActionKind.QuickFix with linked diagnostics, WorkspaceEdit with changes map]

key-files:
  created:
    - lsp-server/src/code-actions.ts
    - lsp-server/tests/code-actions.test.ts
  modified:
    - lsp-server/src/server.ts

key-decisions:
  - "handleCodeAction is a pure function that takes CodeActionParams and returns CodeAction[] -- no side effects, easily testable"
  - "Non-SAS diagnostics (source !== 'sas') are filtered out to avoid providing fixes for diagnostics from other sources"
  - "UNCLOSED_CONSTRUCT code uses RUN; as best guess since the generic code cannot determine the specific construct type"
  - "%MEND label fix reads correctLabel from diagnostic.data -- set by the semantic linter when it detects the mismatch"

patterns-established:
  - "Code action pattern: switch on diag.code string from DIAGNOSTIC_CODES, create CodeAction with QuickFix kind, link triggering diagnostic, produce WorkspaceEdit"
  - "Pure function handler: handleCodeAction(params) returns actions without touching global state"

requirements-completed: [DIAG-03]

# Metrics
duration: 2min
completed: 2026-04-26
---

# Phase 3 Plan 03: Code Actions Summary

**LSP Code Actions (DIAG-03) with 7 quick fix mappings: add missing semicolon, close unclosed constructs (END/RUN/QUIT/%END), fix %MEND label, and generic unclosed construct -- all using CodeActionKind.QuickFix with diagnostic linkage and WorkspaceEdit**

## Performance

- **Duration:** 2 min
- **Started:** 2026-04-25T19:24:03Z
- **Completed:** 2026-04-25T19:26:25Z
- **Tasks:** 1
- **Files modified:** 3

## Accomplishments
- DIAG-03 fully implemented: 7 code action mappings for SAS diagnostic codes
- handleCodeAction() pure function maps DIAGNOSTIC_CODES to CodeAction objects with QuickFix kind
- Each code action links to its triggering diagnostic via the diagnostics field (per D-14)
- Each code action produces a WorkspaceEdit with the fix (per D-14)
- server.ts updated with codeActionProvider capability and onCodeAction handler
- All 39 tests pass (33 existing + 6 new code action tests)
- TypeScript compiles cleanly with zero errors

## Task Commits

Each task was committed atomically following TDD RED/GREEN cycle:

1. **Task 1: Implement code actions for DIAG-03** - RED: `49938f2` (test), GREEN: `590abbf` (feat)

## Files Created/Modified
- `lsp-server/src/code-actions.ts` - handleCodeAction() with 7 quick fix mappings: MISSING_SEMICOLON, MISSING_END, MISSING_RUN, MISSING_QUIT, MISSING_MACRO_END, MISSING_MEND_LABEL, UNCLOSED_CONSTRUCT
- `lsp-server/tests/code-actions.test.ts` - 6 tests covering all 3 code action types plus edge cases
- `lsp-server/src/server.ts` - Added codeActionProvider: true capability, onCodeAction handler, imported handleCodeAction

## Decisions Made
- handleCodeAction is a pure function taking CodeActionParams and returning CodeAction[] -- no side effects, easily testable in isolation
- Non-SAS diagnostics (source !== "sas") are filtered out to avoid providing fixes for diagnostics from other sources
- UNCLOSED_CONSTRUCT code uses RUN; as best guess since the generic diagnostic code cannot determine the specific construct type
- %MEND label fix reads correctLabel from diagnostic.data field, which is set by the semantic linter when it detects the mismatch

## Deviations from Plan

None - plan executed exactly as written.

## Next Phase Readiness
- Code actions ready for extension integration (Plan 04) via server.ts onCodeAction handler
- Diagnostic-to-fix feedback loop complete: syntax errors + semantic warnings produce diagnostics, which produce quick fixes
- All 7 DIAGNOSTIC_CODES from node-types.ts now have corresponding code actions

## TDD Gate Compliance

- Task 1: RED commit (49938f2: tests fail with missing module) -> GREEN commit (590abbf: all 6 tests pass)
- Proper RED/GREEN cycle followed.

---
*Phase: 03-lsp-core-diagnostics*
*Completed: 2026-04-26*

## Self-Check: PASSED

All 3 files verified present. Both commit hashes verified in git log.
