---
phase: 04-navigation-intelligence
plan: 03
subsystem: lsp-navigation
tags: [lsp-server, symbol-index, go-to-definition, find-references, rename, workspace-scan]

# Dependency graph
requires:
  - phase: 04-navigation-intelligence
    plan: 01
    provides: "SymbolIndex class with updateFile/removeFile/lookup/findReferences"
  - phase: 04-navigation-intelligence
    plan: 02
    provides: "handleDefinition, handleReferences, handleRename, handlePrepareRename navigation handlers"
provides:
  - "LSP server with navigation capabilities declared (definitionProvider, referencesProvider, renameProvider with prepareProvider)"
  - "SymbolIndex wired into document lifecycle (open/change/close) for incremental updates"
  - "onInitialized workspace scanning that recursively indexes .sas files"
  - "All four navigation handlers registered via connection.onXxx()"
affects: []

# Tech tracking
tech-stack:
  added: ["vscode-uri (URI parsing for workspace root path)"]
patterns:
  - "Module-level parser and symbolIndex shared between server.ts and document handlers"
  - "Recursive async directory scanning with fs.readdir for workspace indexing"
  - "Document lifecycle hooks (onDidOpen/onDidChangeContent/onDidClose) drive symbol index updates"

key-files:
  created: []
  modified:
    - "lsp-server/src/server.ts"
    - "lsp-server/src/documents.ts"

key-decisions:
  - "Parser extracted to module scope in server.ts so navigation handlers can access it"
  - "rootUri stored at module scope for onInitialized workspace scanning"
  - "scanWorkspaceFiles uses URI.parse(rootUri).fsPath for cross-platform path handling"
  - "Symbol index updates in debounce callback (onDidChangeContent) rather than immediate"

patterns-established:
  - "Server wiring pattern: capabilities declaration, handler registration, lifecycle hooks"
  - "setupDocuments dependency injection: connection + symbolIndex parameters"

requirements-completed: [NAV-01, NAV-02, NAV-03]

# Metrics
duration: 4min
completed: 2026-04-26
---

# Phase 4 Plan 03: Server Wiring Summary

**LSP server wired with navigation capabilities (definition, references, rename with prepare), SymbolIndex integrated into document lifecycle, and workspace scanning for initial symbol index on startup**

## Performance

- **Duration:** 4 min
- **Started:** 2026-04-26T05:21:58Z
- **Completed:** 2026-04-26T05:25:53Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Server declares definitionProvider, referencesProvider, and renameProvider with prepareProvider capabilities
- SymbolIndex instance created at module scope and shared with documents and all four navigation handlers
- onInitialized callback scans workspace .sas files recursively to build initial symbol index
- Document lifecycle hooks drive incremental symbol index updates (onDidOpen indexes, onDidChangeContent re-indexes, onDidClose removes)
- scanWorkspaceFiles helper recursively reads .sas files and indexes parsed ASTs
- 82 tests pass with zero regressions, esbuild bundle builds cleanly (438.3kb)

## Task Commits

Each task was committed atomically:

1. **Task 1+2: Wire symbol index and navigation into server + documents** - `845c1eb` (feat)

_Note: Tasks 1 and 2 committed together because server.ts calls setupDocuments(connection, symbolIndex) which requires documents.ts to accept the second parameter -- they form a single atomic wiring change_

## Files Created/Modified
- `lsp-server/src/server.ts` - Added navigation capability declarations, SymbolIndex import/instance, onInitialized workspace scanning, navigation handler registration, scanWorkspaceFiles helper, module-level parser/rootUri variables
- `lsp-server/src/documents.ts` - Added SymbolIndex import, setupDocuments accepts index parameter, onDidOpen handler for indexing, symbol index update in debounce callback, symbol removal in onDidClose

## Decisions Made
- Parser extracted from onInitialize local scope to module-level variable so all navigation handlers can access it
- rootUri stored at module scope to bridge between onInitialize (receives params) and onInitialized (uses it for scanning)
- scanWorkspaceFiles uses `file:///` URI scheme with forward-slash path conversion for cross-platform compatibility
- Symbol index update placed inside debounce callback (after diagnostics) to avoid redundant parsing

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 04 (Navigation Intelligence) is now complete -- all 3 plans executed
- Navigation system fully wired: SymbolIndex + handlers + server integration
- 82 tests pass across all modules, zero regressions
- Ready for Phase 05 transition or milestone review

## Self-Check: PASSED

All modified files verified present (server.ts, documents.ts). Summary file verified. Commit 845c1eb verified in git log.

---
*Phase: 04-navigation-intelligence*
*Completed: 2026-04-26*
