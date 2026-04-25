---
phase: 03-lsp-core-diagnostics
plan: 04
subsystem: extension-integration
tags: [rust-extension, esbuild, integration-tests, bundling, pipeline-validation, vitest]

# Dependency graph
requires:
  - phase: 03-lsp-core-diagnostics
    plan: 01
    provides: lsp-server scaffold with collectErrors(), debounced diagnostic pipeline
  - phase: 03-lsp-core-diagnostics
    plan: 02
    provides: lintSemantic() with 4 semantic rules, ScopeTracker, AST helpers
  - phase: 03-lsp-core-diagnostics
    plan: 03
    provides: handleCodeAction() with 7 quick fix mappings
provides:
  - src/lib.rs updated to launch Node.js LSP server via worktree.which("node")
  - lsp-server/esbuild.config.mjs for bundling server.ts into dist/server.js
  - lsp-server/tests/integration.test.ts with 6 end-to-end pipeline tests
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns: [esbuild ESM bundling for Node.js LSP server, Rust extension-to-LSP process spawning via worktree.which]

key-files:
  created:
    - lsp-server/esbuild.config.mjs
    - lsp-server/tests/integration.test.ts
  modified:
    - src/lib.rs

key-decisions:
  - "esbuild output format set to ESM (not default CJS) because server.ts uses import.meta.url for __dirname resolution"
  - "web-tree-sitter listed in esbuild external array since WASM module cannot be bundled by esbuild"
  - "dist/ directory excluded from git via .gitignore since server.js is a build artifact"

patterns-established:
  - "Extension-to-LSP wiring: Rust extension uses worktree.which('node') to locate Node.js, then passes 'lsp-server/dist/server.js --stdio' as args"
  - "esbuild bundling pattern: ESM format, node20 target, web-tree-sitter external, sourcemaps enabled, no minification for debuggability"

requirements-completed: [DIAG-01, DIAG-02, DIAG-03]

# Metrics
duration: 2min
completed: 2026-04-26
---

# Phase 3 Plan 04: Extension Integration and Pipeline Validation Summary

**Rust extension wired to launch Node.js LSP server, esbuild bundles server.ts into dist/server.js with ESM format, 6 integration tests validate full parse-diagnose-fix pipeline across all 45 tests passing**

## Performance

- **Duration:** 2 min
- **Started:** 2026-04-25T19:29:35Z
- **Completed:** 2026-04-25T19:31:43Z
- **Tasks:** 1
- **Files modified:** 3

## Accomplishments
- Rust extension (src/lib.rs) now returns a Node.js LSP server command instead of an error
- esbuild bundles server.ts into a single 407KB dist/server.js file with ESM format and sourcemaps
- 6 integration tests validate the full diagnostic pipeline: parse -> syntax errors + semantic warnings -> code actions
- All 45 tests pass across 5 test suites (grammar-loading, diagnostics, linter, code-actions, integration)
- Phase 3 is now complete: DIAG-01, DIAG-02, DIAG-03 all delivered

## Task Commits

Each task was committed atomically:

1. **Task 1: Update Rust extension, configure esbuild, create integration tests** - `cc6ff3f` (feat)

## Files Created/Modified
- `src/lib.rs` - Updated language_server_command to resolve Node.js from PATH and launch bundled LSP server with --stdio
- `lsp-server/esbuild.config.mjs` - esbuild configuration: ESM format, node20 target, web-tree-sitter external, sourcemaps enabled
- `lsp-server/tests/integration.test.ts` - 6 integration tests: valid code zero diagnostics, syntax+semantic combined, code actions for fixable diagnostics, version consistency, pipeline completeness, non-SAS filtering

## Decisions Made
- esbuild output format set to ESM because server.ts uses `import.meta.url` for `__dirname` resolution via `fileURLToPath`
- web-tree-sitter listed as external in esbuild config since the WASM module cannot be bundled
- dist/ directory excluded from version control (build artifact)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Added format: "esm" to esbuild config to fix import.meta warning**
- **Found during:** Task 1 (esbuild bundling)
- **Issue:** Default esbuild CJS output format produced warning about `import.meta` being empty -- server.ts uses `import.meta.url` for path resolution
- **Fix:** Added `format: "esm"` to esbuild configuration
- **Files modified:** lsp-server/esbuild.config.mjs
- **Commit:** cc6ff3f

---

**Total deviations:** 1 auto-fixed (bug)
**Impact on plan:** Minimal fix, no scope creep.

## Next Phase Readiness
- Phase 3 complete -- all diagnostics requirements (DIAG-01, DIAG-02, DIAG-03) delivered
- LSP server is a bundled artifact ready for Zed to launch
- Ready for Phase 4 (Navigation Intelligence): symbol index, go-to-definition, find references, rename
- The parser, diagnostics, linter, and code action infrastructure provides the foundation for navigation features

---
*Phase: 03-lsp-core-diagnostics*
*Completed: 2026-04-26*

## Self-Check: PASSED

All 3 files verified present. Commit hash cc6ff3f verified in git log.
