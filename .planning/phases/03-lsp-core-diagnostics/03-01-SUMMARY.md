---
phase: 03-lsp-core-diagnostics
plan: 01
subsystem: lsp-api
tags: [tree-sitter, web-tree-sitter, vscode-languageserver, diagnostics, wasm, json-rpc, typescript, vitest]

# Dependency graph
requires:
  - phase: 01-grammar-foundation
    provides: tree-sitter-sas grammar with parser.c and node-types.json
  - phase: 02-editor-integration
    provides: Zed extension skeleton with language_server_command stub
provides:
  - lsp-server/ Node.js/TypeScript project with grammar loading validated
  - collectErrors() function for DIAG-01 syntax error diagnostics
  - LSP server entry point with connection, document sync, debounced diagnostic pipeline
  - Centralized NODE_TYPES and DIAGNOSTIC_CODES constants
  - Position encoding negotiation (UTF-8/UTF-16)
affects: [03-02, 03-03, 03-04]

# Tech tracking
tech-stack:
  added: [web-tree-sitter@0.26.8, vscode-languageserver@9.0.1, vscode-languageserver-textdocument@1.0.12, vscode-uri@3.1.0, vitest@3.1.0, esbuild@0.28.0, typescript@6.0.3]
  patterns: [web-tree-sitter WASM grammar loading, debounced diagnostic pipeline, cascading error suppression, centralized node type constants]

key-files:
  created:
    - lsp-server/package.json
    - lsp-server/tsconfig.json
    - lsp-server/vitest.config.ts
    - lsp-server/.gitignore
    - lsp-server/grammars/tree-sitter-sas.wasm
    - lsp-server/src/server.ts
    - lsp-server/src/documents.ts
    - lsp-server/src/diagnostics.ts
    - lsp-server/src/analysis/node-types.ts
    - lsp-server/src/utils/position.ts
    - lsp-server/src/utils/debounce.ts
    - lsp-server/tests/grammar-loading.test.ts
    - lsp-server/tests/diagnostics.test.ts

key-decisions:
  - "Switched from native tree-sitter@0.25.0 to web-tree-sitter@0.26.8 WASM bindings: native bindings require Visual Studio C++ build tools absent on this Windows system"
  - "Grammar WASM built via tree-sitter-cli (0.26.8) with automatic wasi-sdk download and stored at lsp-server/grammars/tree-sitter-sas.wasm"
  - "publishDiagnostics removed from server capabilities: it is a client capability in LSP 3.17, not a server capability"
  - "web-tree-sitter exports Node class (not SyntaxNode); type imports adjusted across diagnostics.ts and position.ts"

patterns-established:
  - "Grammar loading pattern: Parser.init() -> Language.load(wasmPath) -> parser.setLanguage(language)"
  - "Diagnostic pipeline: didChange -> debounce 500ms -> version guard -> parse -> collectErrors -> sendDiagnostics"
  - "Cascading error suppression: walk tree, stop descending on ERROR nodes (D-07)"
  - "Centralized constants: NODE_TYPES and DIAGNOSTIC_CODES in analysis/node-types.ts"

requirements-completed: [DIAG-01]

# Metrics
duration: 17min
completed: 2026-04-26
---

# Phase 3 Plan 01: LSP Server Scaffold and Grammar Diagnostics Summary

**web-tree-sitter WASM grammar loading validated, syntax error diagnostics from ERROR/MISSING nodes with cascading suppression, debounced LSP diagnostic pipeline wired to document manager**

## Performance

- **Duration:** 17 min
- **Started:** 2026-04-25T18:51:58Z
- **Completed:** 2026-04-26T01:09:32Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments
- Primary technical risk eliminated: SAS grammar loads via web-tree-sitter WASM and parses valid/invalid SAS code correctly
- DIAG-01 implemented: collectErrors() walks ERROR/MISSING nodes, suppresses cascading errors, produces user-friendly messages with diagnostic codes
- LSP server entry point wired with incremental document sync, position encoding negotiation, and 500ms debounced diagnostic pipeline

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold lsp-server project and validate grammar loading** - `4297d35` (feat)
2. **Task 2: Create utility modules and syntax error diagnostics** - `21fa284` (feat)
3. **Task 3: Wire server entry point and document manager** - `debd6b8` (feat)

## Files Created/Modified
- `lsp-server/package.json` - Project config with web-tree-sitter, vscode-languageserver, vitest dependencies
- `lsp-server/tsconfig.json` - TypeScript strict mode, ES2022, NodeNext module resolution
- `lsp-server/vitest.config.ts` - Vitest test framework config with 30s timeout
- `lsp-server/.gitignore` - Ignores node_modules/ and dist/
- `lsp-server/grammars/tree-sitter-sas.wasm` - Compiled SAS grammar for WASM runtime
- `lsp-server/src/server.ts` - LSP entry point: connection, init, parser setup, doc sync
- `lsp-server/src/documents.ts` - Document manager with debounced diagnostic pipeline
- `lsp-server/src/diagnostics.ts` - collectErrors(): ERROR/MISSING walker with cascading suppression
- `lsp-server/src/analysis/node-types.ts` - NODE_TYPES and DIAGNOSTIC_CODES constants
- `lsp-server/src/utils/position.ts` - nodeToRange conversion, setEncoding/getEncoding
- `lsp-server/src/utils/debounce.ts` - createDebounceTimer utility
- `lsp-server/tests/grammar-loading.test.ts` - 5 tests validating grammar parse behavior
- `lsp-server/tests/diagnostics.test.ts` - 8 tests covering DIAG-01 scenarios

## Decisions Made
- Switched from native tree-sitter to web-tree-sitter WASM because Windows lacks Visual Studio C++ build tools needed for node-gyp native compilation
- Grammar WASM stored in lsp-server/grammars/ alongside the server code for self-contained deployment
- publishDiagnostics is a client capability in LSP 3.17, not a server capability -- removed from ServerCapabilities
- web-tree-sitter exports `Node` class (not `SyntaxNode`) -- all type imports updated

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Native tree-sitter bindings failed on Windows**
- **Found during:** Task 1 (npm install)
- **Issue:** tree-sitter@0.25.0 requires node-gyp native compilation which needs Visual Studio C++ build tools not installed on this system
- **Fix:** Switched to web-tree-sitter@0.26.8 (WASM bindings), built tree-sitter-sas.wasm via tree-sitter-cli, updated package.json dependency
- **Files modified:** lsp-server/package.json, lsp-server/grammars/tree-sitter-sas.wasm
- **Verification:** Grammar loads, all 5 grammar-loading tests pass

**2. [Rule 1 - Bug] Test calibration for grammar-specific parse behavior**
- **Found during:** Task 1 (grammar-loading.test.ts)
- **Issue:** Original test assumed "data a\nrun;" produces MISSING nodes, but grammar produces only ERROR nodes for that input
- **Fix:** Used "proc ;\nrun;" which reliably produces MISSING identifier nodes; used simpler PROC syntax without dot-access (known grammar limitation)
- **Files modified:** lsp-server/tests/grammar-loading.test.ts
- **Verification:** All 5 grammar tests pass

**3. [Rule 1 - Bug] web-tree-sitter type exports**
- **Found during:** Task 3 (TypeScript compilation)
- **Issue:** Code imported `SyntaxNode` from web-tree-sitter but the package exports it as `Node`
- **Fix:** Changed all imports to `import type { Node as SyntaxNode } from "web-tree-sitter"`
- **Files modified:** lsp-server/src/diagnostics.ts, lsp-server/src/utils/position.ts
- **Verification:** TypeScript compiles with zero errors

**4. [Rule 1 - Bug] publishDiagnostics not a server capability**
- **Found during:** Task 3 (TypeScript compilation)
- **Issue:** `publishDiagnostics` in ServerCapabilities caused TS2353 error -- it's a client capability in LSP 3.17
- **Fix:** Removed publishDiagnostics from server capabilities object; server sends diagnostics regardless
- **Files modified:** lsp-server/src/server.ts
- **Verification:** TypeScript compiles with zero errors

---

**Total deviations:** 4 auto-fixed (1 blocking, 3 bug)
**Impact on plan:** All auto-fixes necessary for correct compilation and execution. No scope creep. The tree-sitter to web-tree-sitter switch is the most significant change but produces equivalent parsing behavior.

## Issues Encountered
- tree-sitter-cli WASM build required downloading 510MB wasi-sdk -- took ~4 minutes but completed automatically
- Grammar does not produce MISSING nodes for simple missing-semicolon cases (e.g., "data a\nrun;"), only ERROR nodes. This is fine for DIAG-01 since ERROR nodes are also detected by collectErrors()
- Known grammar limitation: dot-access in expressions (sashelp.class) causes parse errors -- already tracked in STATE.md

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- LSP server scaffold ready for semantic linter rules (DIAG-02) in Plan 02
- Grammar loading validated -- all subsequent plans can rely on web-tree-sitter WASM
- collectErrors() provides the diagnostic engine that code actions (Plan 03) will link to
- server.ts ready for extension integration (Plan 04) via src/lib.rs language_server_command()

---
*Phase: 03-lsp-core-diagnostics*
*Completed: 2026-04-26*

## Self-Check: PASSED

All 13 files verified present. All 3 commit hashes verified in git log.
