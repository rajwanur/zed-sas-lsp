---
phase: 03-lsp-core-diagnostics
verified: 2026-04-26T01:50:00Z
status: passed
score: 3/3 must-haves verified
overrides_applied: 0
re_verification: false
human_verification:
  - test: "Open a SAS file in Zed with this extension installed and type invalid syntax (e.g., 'data a' without semicolon)"
    expected: "Red squiggly underline appears on the error, and a lightbulb/quick-fix option appears to add the missing semicolon"
    why_human: "Requires running Zed editor with the extension loaded; cannot simulate LSP client connection from CLI"
  - test: "Write SAS code with undeclared macro variable (&undeclared_var) and observe warning"
    expected: "Yellow squiggly underline (Warning severity) appears on the &variable reference"
    why_human: "Visual severity distinction (red vs yellow underline) is a client rendering concern"
---

# Phase 3: LSP Core & Diagnostics Verification Report

**Phase Goal:** Users see real-time diagnostics (syntax errors and semantic warnings) and can apply quick fixes for common mistakes
**Verified:** 2026-04-26T01:50:00Z
**Status:** passed
**Re-verification:** No -- initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User sees red squiggly underlines for syntax errors (missing semicolons, unclosed constructs) derived from Tree-sitter error nodes (DIAG-01) | VERIFIED | `collectErrors()` in diagnostics.ts walks ERROR/MISSING nodes, produces LSP Diagnostics with severity=1 (Error), user-friendly messages, and `sas.syntax.*` codes. Cascading suppression implemented (stops descending on ERROR nodes). Wired into documents.ts diagnostic pipeline. 8 tests pass including valid-code-zero-diagnostics, cascading suppression, and error severity. |
| 2 | User sees semantic warnings for undeclared variables, macro parameter issues, and missing %MEND labels via rule-based linter (DIAG-02) | VERIFIED | `lintSemantic()` in semantic-linter.ts implements 4 rules: (1) undeclared variable detection with scope tracking via ScopeTracker, (2) missing %MEND label validation, (3) unused macro parameter detection, (4) unmatched DO/END detection. All use Warning severity (severity=2). Wired into documents.ts alongside collectErrors. 20 tests pass covering all rules, case-insensitive scope, and severity enforcement. |
| 3 | User can apply quick fixes for common syntax errors via LSP Code Actions (DIAG-03) | VERIFIED | `handleCodeAction()` in code-actions.ts implements 7 quick fix mappings: missing semicolon, missing END/RUN/QUIT/%END, unclosed construct, and %MEND label fix. Each uses CodeActionKind.QuickFix, links triggering diagnostic, and produces WorkspaceEdit. server.ts registers `codeActionProvider: true` and `onCodeAction` handler. 6 unit tests + integration test pass. |

**Score:** 3/3 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `lsp-server/package.json` | Project dependencies with tree-sitter, vscode-languageserver, vitest | VERIFIED | Contains web-tree-sitter@0.26.8, vscode-languageserver@9.0.1, vitest@3.1.0, typescript@6.0.3, esbuild@0.28.0 |
| `lsp-server/src/server.ts` | LSP server entry point with connection, document sync, code actions | VERIFIED | 53 lines. Creates connection, initializes parser with WASM grammar, negotiates position encoding, declares capabilities (incremental sync, codeActionProvider: true), wires documents and onCodeAction handler |
| `lsp-server/src/documents.ts` | Document manager with debounced diagnostic pipeline | VERIFIED | 77 lines. Exports setupDocuments and setParser. Implements 500ms debounce via createDebounceTimer, version guard (D-17), combines collectErrors + lintSemantic into single sendDiagnostics call |
| `lsp-server/src/diagnostics.ts` | Syntax error detection from ERROR/MISSING nodes (DIAG-01) | VERIFIED | 84 lines. Exports collectErrors. Walks tree for ERROR/MISSING nodes, suppresses cascading (D-07), derives user-friendly messages (D-08), assigns diagnostic codes |
| `lsp-server/src/semantic-linter.ts` | Rule-based semantic linter with 4 rules (DIAG-02) | VERIFIED | 292 lines. Exports lintSemantic. Implements undeclared variable, missing %MEND label, unused param, unmatched DO/END detection. All Warning severity. Uses ScopeTracker for scope resolution |
| `lsp-server/src/code-actions.ts` | Quick fix code actions for common syntax errors (DIAG-03) | VERIFIED | 148 lines. Exports handleCodeAction. Maps 7 diagnostic codes to CodeAction objects with QuickFix kind, diagnostic linkage, and WorkspaceEdit |
| `lsp-server/src/analysis/node-types.ts` | Centralized NODE_TYPES and DIAGNOSTIC_CODES constants | VERIFIED | 89 lines. 36 node type constants + 12 diagnostic code constants |
| `lsp-server/src/analysis/ast-helpers.ts` | Tree-sitter AST traversal utilities | VERIFIED | 52 lines. Exports findNodesByType, extractParamNames, findReferencedVars |
| `lsp-server/src/analysis/scope-tracker.ts` | Scope tracking for macro variable resolution | VERIFIED | 40 lines. Exports ScopeTracker with case-insensitive lookup |
| `lsp-server/src/utils/position.ts` | Position conversion between tree-sitter and LSP | VERIFIED | 36 lines. Exports nodeToRange, setEncoding, getEncoding |
| `lsp-server/src/utils/debounce.ts` | Debounce utility for diagnostic pipeline | VERIFIED | 21 lines. Exports createDebounceTimer |
| `lsp-server/esbuild.config.mjs` | esbuild configuration for bundling LSP server | VERIFIED | 16 lines. ESM format, node20 target, web-tree-sitter external, entryPoints: src/server.ts, outfile: dist/server.js |
| `src/lib.rs` | Rust extension launching Node.js LSP server | VERIFIED | 26 lines. language_server_command resolves node from PATH, returns command with lsp-server/dist/server.js --stdio |
| `lsp-server/dist/server.js` | Bundled LSP server artifact | VERIFIED | 416,671 bytes. Produced by esbuild in 53ms |
| `lsp-server/grammars/tree-sitter-sas.wasm` | Compiled SAS grammar for WASM runtime | VERIFIED | File exists. Loaded by integration tests and grammar-loading tests successfully |
| `lsp-server/tests/grammar-loading.test.ts` | Grammar validation tests | VERIFIED | 5 tests. All pass |
| `lsp-server/tests/diagnostics.test.ts` | DIAG-01 tests | VERIFIED | 8 tests. All pass |
| `lsp-server/tests/linter.test.ts` | DIAG-02 tests | VERIFIED | 20 tests (7 helpers + 13 linter rules). All pass |
| `lsp-server/tests/code-actions.test.ts` | DIAG-03 tests | VERIFIED | 6 tests. All pass |
| `lsp-server/tests/integration.test.ts` | Full pipeline integration tests | VERIFIED | 6 tests. All pass |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| server.ts | diagnostics.ts | import collectErrors (via documents.ts) | WIRED | documents.ts imports collectErrors at line 5, calls at line 49 |
| server.ts | semantic-linter.ts | import lintSemantic (via documents.ts) | WIRED | documents.ts imports lintSemantic at line 6, calls at line 50 |
| server.ts | code-actions.ts | import handleCodeAction + onCodeAction | WIRED | server.ts imports at line 13, registers handler at line 51 |
| server.ts | documents.ts | import setupDocuments, setParser | WIRED | server.ts imports at line 12, calls setupDocuments at line 47, setParser at line 31 |
| server.ts | utils/debounce.ts | import createDebounceTimer (via documents.ts) | WIRED | documents.ts imports at line 7, calls createDebounceTimer at line 40 |
| diagnostics.ts | analysis/node-types.ts | import DIAGNOSTIC_CODES | WIRED | diagnostics.ts imports at line 4, uses in deriveDiagnosticCode() |
| semantic-linter.ts | analysis/node-types.ts | import NODE_TYPES, DIAGNOSTIC_CODES | WIRED | semantic-linter.ts imports at line 4, uses throughout |
| semantic-linter.ts | analysis/ast-helpers.ts | import findNodesByType, extractParamNames, findReferencedVars | WIRED | semantic-linter.ts imports at line 5, all 3 functions called in lintSemantic() |
| semantic-linter.ts | analysis/scope-tracker.ts | import ScopeTracker | WIRED | semantic-linter.ts imports at line 6, instantiates at lines 26, 88 |
| code-actions.ts | analysis/node-types.ts | import DIAGNOSTIC_CODES | WIRED | code-actions.ts imports at line 6, matches against 7 code constants |
| src/lib.rs | lsp-server/dist/server.js | hardcoded path in language_server_command | WIRED | src/lib.rs line 17: `let server_path = "lsp-server/dist/server.js"` |
| esbuild.config.mjs | src/server.ts | entryPoints configuration | WIRED | esbuild.config.mjs line 4: `entryPoints: ["src/server.ts"]` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| server.ts | parser (Parser) | web-tree-sitter WASM grammar at grammars/tree-sitter-sas.wasm | Yes -- Parser.init() + Language.load() + parser.setLanguage() | FLOWING |
| documents.ts | tree (parse result) | parser.parse(doc.getText()) | Yes -- parses real document text on every change | FLOWING |
| documents.ts | syntaxDiags | collectErrors(tree.rootNode) | Yes -- walks real ERROR/MISSING nodes from parse tree | FLOWING |
| documents.ts | semanticDiags | lintSemantic(tree.rootNode) | Yes -- applies 4 rules to real AST | FLOWING |
| documents.ts | diagnostics (combined) | [...syntaxDiags, ...semanticDiags] | Yes -- merged and sent via connection.sendDiagnostics() | FLOWING |
| code-actions.ts | actions (CodeAction[]) | params.context.diagnostics filtered by diag.code | Yes -- matches real diagnostic codes to produce WorkspaceEdit fixes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| All tests pass | `cd D:/Work/MIC/lsp-server && npx vitest run` | 5 test suites, 45 tests passed, 0 failed | PASS |
| TypeScript compiles cleanly | `cd D:/Work/MIC/lsp-server && npx tsc --noEmit` | Exit code 0, no output (no errors) | PASS |
| Rust extension compiles | `cd D:/Work/MIC && cargo check` | Finished dev profile successfully | PASS |
| esbuild bundles successfully | `cd D:/Work/MIC/lsp-server && node esbuild.config.mjs` | dist/server.js 406.9kb, done in 53ms | PASS |
| Grammar WASM loads in tests | vitest grammar-loading test suite | 5/5 tests pass, parser produces valid ASTs | PASS |
| Integration pipeline works | vitest integration test suite | 6/6 tests pass, parse-diagnose-fix pipeline validated | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| DIAG-01 | 03-01-PLAN, 03-04-PLAN | User sees red squiggly underlines for syntax errors from Tree-sitter error nodes | SATISFIED | collectErrors() in diagnostics.ts produces Error-severity diagnostics from ERROR/MISSING nodes. 8 unit tests + integration tests pass. |
| DIAG-02 | 03-02-PLAN, 03-04-PLAN | User sees semantic warnings for undeclared variables, macro parameter issues, and missing %MEND labels | SATISFIED | lintSemantic() in semantic-linter.ts implements 4 rules with Warning severity. ScopeTracker handles case-insensitive scope resolution. 20 unit tests + integration tests pass. |
| DIAG-03 | 03-03-PLAN, 03-04-PLAN | User can apply quick fixes for common syntax errors via LSP Code Actions | SATISFIED | handleCodeAction() in code-actions.ts implements 7 quick fix mappings with CodeActionKind.QuickFix and WorkspaceEdit. server.ts registers codeActionProvider and onCodeAction handler. 6 unit tests + integration tests pass. |

No orphaned requirements found. All 3 requirements mapped to Phase 3 in REQUIREMENTS.md are claimed by plans and verified in the codebase.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | - | - | - | No anti-patterns detected |

Scan covered: TODO/FIXME/PLACEHOLDER comments, empty implementations (return null/return {}), console.log-only handlers, hardcoded empty data. The only match was `return []` in ast-helpers.ts:26 which is a legitimate guard clause (returns empty array when paramsNode is null), not a stub -- data flows correctly when params exist.

### Human Verification Required

### 1. Visual Diagnostic Rendering in Zed

**Test:** Open a SAS file in Zed with this extension installed and type invalid syntax (e.g., `data a` without semicolon)
**Expected:** Red squiggly underline appears on the error location, and a lightbulb/quick-fix option appears to add the missing semicolon
**Why human:** Requires running Zed editor with the extension loaded; cannot simulate LSP client connection from CLI

### 2. Warning vs Error Visual Distinction

**Test:** Write SAS code with undeclared macro variable (`&undeclared_var`) and observe the diagnostic appearance
**Expected:** Yellow/warning squiggly underline appears (distinct from red error underlines for syntax errors)
**Why human:** Visual severity distinction is a client rendering concern; automated tests verify the severity values but not the visual rendering

### 3. Code Action Application

**Test:** Trigger a diagnostic with a missing semicolon, invoke the code action via lightbulb or keyboard shortcut
**Expected:** The semicolon is inserted at the correct position in the document
**Why human:** Requires interactive editor session to apply WorkspaceEdit and observe document mutation

### Gaps Summary

No gaps found. All 3 ROADMAP success criteria are verified through substantive, wired artifacts with flowing data pipelines:

1. **DIAG-01 (Syntax Errors):** The `collectErrors()` function walks tree-sitter ERROR/MISSING nodes, produces Error-severity LSP diagnostics with user-friendly messages and diagnostic codes. Cascading error suppression is implemented. The function is called in the debounced (500ms) diagnostic pipeline in `documents.ts`.

2. **DIAG-02 (Semantic Warnings):** The `lintSemantic()` function implements 4 rules (undeclared variables, missing %MEND labels, unused parameters, unmatched DO/END) all at Warning severity. ScopeTracker handles %LET, macro parameters, %GLOBAL, %LOCAL with case-insensitive lookup. Combined with syntax diagnostics in `documents.ts`.

3. **DIAG-03 (Code Actions):** The `handleCodeAction()` function maps 7 diagnostic codes to quick fix actions with CodeActionKind.QuickFix, diagnostic linkage, and WorkspaceEdit. Registered via `codeActionProvider: true` capability and `onCodeAction` handler in server.ts.

All 45 tests pass across 5 test suites. TypeScript compiles cleanly. Rust extension compiles. esbuild bundles successfully (407KB). Grammar WASM loads and parses SAS code correctly.

---

_Verified: 2026-04-26T01:50:00Z_
_Verifier: Claude (gsd-verifier)_
