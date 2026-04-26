---
phase: 06-formatting-polish
plan: 02
subsystem: formatting
tags: [formatting, lsp-server, integration-tests, FMT-01]
dependency_graph:
  requires: [handleFormat (06-01)]
  provides: [documentFormattingProvider capability, onDocumentFormatting handler, formatting integration tests]
  affects: [server.ts, integration.test.ts]
tech_stack:
  added: []
  patterns: [LSP capability declaration, handler wiring, integration test with applyEdits helper]
key_files:
  created: []
  modified:
    - lsp-server/src/server.ts
    - lsp-server/tests/integration.test.ts
decisions:
  - Formatting handler follows same wiring pattern as completion and signature help handlers
  - Integration tests use applyEdits helper to apply TextEdits in reverse order for position stability
  - Mock documents follow existing integration test pattern with Map-based file storage
metrics:
  duration: 3min
  completed: "2026-04-26"
  tasks: 1
  files: 2
  tests_added: 3
  tests_total: 135
---

# Phase 06 Plan 02: Server Wiring and Integration Tests Summary

Wire formatting handler into LSP server with documentFormattingProvider capability and integration tests verifying end-to-end formatting pipeline.

## What Was Done

Updated `lsp-server/src/server.ts` with three changes:
- Imported `handleFormat` from `./formatting.js`
- Added `documentFormattingProvider: true` to server capabilities (per D-12)
- Registered `connection.onDocumentFormatting` handler calling `handleFormat(params, documents, parser!)`

Added `describe("Formatting Integration")` block to `lsp-server/tests/integration.test.ts` with 3 tests:
- **"formats simple DATA step with indentation"** -- verifies unindented DATA step body gets 2-space indent
- **"formats nested DO block"** -- verifies multi-level nesting produces correct cumulative indentation (0/2/4/2/0)
- **"respects tabSize from FormattingOptions"** -- verifies tabSize=4 produces 4-space indent per level

## Test Results

- 3 new formatting integration tests pass
- 135 total tests pass (zero regressions)
- TypeScript compiles cleanly (`tsc --noEmit` exits 0)

## Commits

| Commit | Message |
|--------|---------|
| f100431 | feat(06-02): wire formatting handler into LSP server with integration tests |

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED

- FOUND: lsp-server/src/server.ts (documentFormattingProvider: true, onDocumentFormatting, handleFormat import)
- FOUND: lsp-server/tests/integration.test.ts (Formatting Integration describe block)
- FOUND: f100431 (commit)
- grep "documentFormattingProvider: true" lsp-server/src/server.ts -- matches
- grep "onDocumentFormatting" lsp-server/src/server.ts -- matches
- grep "handleFormat" lsp-server/src/server.ts -- matches (import + handler)
- grep "Formatting Integration" lsp-server/tests/integration.test.ts -- matches
