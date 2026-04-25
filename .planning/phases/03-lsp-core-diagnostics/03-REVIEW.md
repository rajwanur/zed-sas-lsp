---
phase: 03-lsp-core-diagnostics
reviewed: 2026-04-26T12:00:00Z
depth: standard
files_reviewed: 21
files_reviewed_list:
  - lsp-server/.gitignore
  - lsp-server/esbuild.config.mjs
  - lsp-server/grammars/tree-sitter-sas.wasm
  - lsp-server/package.json
  - lsp-server/src/analysis/ast-helpers.ts
  - lsp-server/src/analysis/node-types.ts
  - lsp-server/src/analysis/scope-tracker.ts
  - lsp-server/src/code-actions.ts
  - lsp-server/src/diagnostics.ts
  - lsp-server/src/documents.ts
  - lsp-server/src/semantic-linter.ts
  - lsp-server/src/server.ts
  - lsp-server/src/utils/debounce.ts
  - lsp-server/src/utils/position.ts
  - lsp-server/tests/code-actions.test.ts
  - lsp-server/tests/diagnostics.test.ts
  - lsp-server/tests/grammar-loading.test.ts
  - lsp-server/tests/integration.test.ts
  - lsp-server/tests/linter.test.ts
  - lsp-server/tsconfig.json
  - lsp-server/vitest.config.ts
  - src/lib.rs
findings:
  critical: 0
  warning: 5
  info: 4
  total: 9
status: issues_found
---

# Phase 3: Code Review Report

**Reviewed:** 2026-04-26
**Depth:** standard
**Files Reviewed:** 21 (excluding .wasm binary)
**Status:** issues_found

## Summary

Reviewed the LSP server implementation for SAS language diagnostics, including the core server entrypoint, diagnostic collectors, semantic linter, code actions, document management, AST helpers, scope tracker, position utilities, debounce utility, and Zed extension binding in Rust. Also reviewed all five test suites.

The codebase is well-structured, follows clear design decisions (D-xx numbered requirements), and demonstrates good separation of concerns. No security vulnerabilities, no hardcoded secrets, no dangerous function usage, and no empty catch blocks were found.

Five warnings were identified: a non-null assertion crash risk in the diagnostic pipeline, a mismatched diagnostic code for `%mend` nodes with an incorrect code action fix text, hardcoded node type strings violating project convention, a UTF-16 position encoding conversion gap, and a misleading unused parameter in the scope tracker. Four informational items cover minor code quality improvements.

## Critical Issues

No critical issues found.

## Warnings

### WR-01: Non-null assertion on parser.parse result without null guard

**File:** `lsp-server/src/documents.ts:46-50`
**Issue:** `parser.parse(doc.getText())` can return `null` if the parser has no language set (e.g., if `setParser` was called with a parser whose `setLanguage` failed silently). The code uses `tree!.rootNode` with a non-null assertion on line 49. While line 45 guards `if (!parser) return`, it does not guard against `parser.parse()` returning `null`. If `tree` is null, this will throw a runtime TypeError, crashing the diagnostic pipeline for that document.
**Fix:**
```typescript
if (!parser) return;
const tree = parser.parse(doc.getText());
if (!tree) return;

const syntaxDiags = collectErrors(tree.rootNode);
const semanticDiags = lintSemantic(tree.rootNode);
```

### WR-02: Missing `%mend` in deriveDiagnosticCode -- wrong code action triggered

**File:** `lsp-server/src/diagnostics.ts:32-41` and `lsp-server/src/code-actions.ts:94-108`
**Issue:** The `deriveErrorMessage` function (line 19) handles `%mend` missing nodes with `"Missing %MEND"`, but `deriveDiagnosticCode` does not map `%mend` to `DIAGNOSTIC_CODES.MISSING_MACRO_END`. When tree-sitter produces a MISSING `%mend` node, the error message says "Missing %MEND" but the diagnostic code falls through to `DIAGNOSTIC_CODES.UNCLOSED_CONSTRUCT` instead of `MISSING_MACRO_END`. This means the code action for missing macro end will not be offered. Additionally, the code action for `MISSING_MACRO_END` (line 94-108) inserts `\n%end;` -- but `%END` closes `%DO`, while `%MEND` closes `%MACRO`. The code action would insert the wrong SAS keyword.
**Fix:**
```typescript
// In diagnostics.ts, add the %mend case to deriveDiagnosticCode:
function deriveDiagnosticCode(node: SyntaxNode): string {
  if (node.isMissing) {
    if (node.type === ";") return DIAGNOSTIC_CODES.MISSING_SEMICOLON;
    if (node.type === "end") return DIAGNOSTIC_CODES.MISSING_END;
    if (node.type === "run") return DIAGNOSTIC_CODES.MISSING_RUN;
    if (node.type === "quit") return DIAGNOSTIC_CODES.MISSING_QUIT;
    if (node.type === "%mend") return DIAGNOSTIC_CODES.MISSING_MACRO_END;
    if (node.type === "%end") return DIAGNOSTIC_CODES.MISSING_MACRO_END;
    return DIAGNOSTIC_CODES.UNCLOSED_CONSTRUCT;
  }
  return DIAGNOSTIC_CODES.SYNTAX_ERROR;
}

// In code-actions.ts, fix the MISSING_MACRO_END action to insert %mend:
if (code === DIAGNOSTIC_CODES.MISSING_MACRO_END) {
  actions.push({
    title: "Add missing %MEND;",
    kind: CodeActionKind.QuickFix,
    diagnostics: [diag],
    edit: {
      changes: {
        [uri]: [{
          range: { start: diag.range.end, end: diag.range.end },
          newText: "\n%mend;",
        }],
      },
    },
  });
}
```

### WR-03: Hardcoded node type strings bypass NODE_TYPES constant

**File:** `lsp-server/src/semantic-linter.ts:236,267`
**Issue:** Line 236 uses `findNodesByType(rootNode, "bare_statement")` and line 267 uses `findNodesByType(rootNode, "ERROR")` with hardcoded string literals. The project convention (per node-types.ts header comment: "ALL grammar node type strings must be referenced from here, never hardcoded as string literals elsewhere") requires all grammar node type strings to be defined in `NODE_TYPES`. Neither `"bare_statement"` nor `"ERROR"` is defined there. If the grammar renames these nodes, the linter will silently stop detecting unmatched blocks.
**Fix:** Add entries to `NODE_TYPES` in `node-types.ts` and reference them:
```typescript
// In node-types.ts, add to the NODE_TYPES object:
bare_statement: "bare_statement",
error: "ERROR",

// In semantic-linter.ts, update:
const bareStatements = findNodesByType(rootNode, NODE_TYPES.bare_statement);
// ...
const errorNodes = findNodesByType(rootNode, NODE_TYPES.error);
```

### WR-04: UTF-16 position encoding not converted in nodeToRange

**File:** `lsp-server/src/utils/position.ts:24-36`
**Issue:** The `nodeToRange` function converts tree-sitter positions directly to LSP positions without accounting for encoding differences. Tree-sitter uses UTF-8 byte offsets for columns. When the negotiated encoding is UTF-16 (the default fallback at line 6), the character position reported to the LSP client will be incorrect for any line containing non-ASCII characters (multi-byte UTF-8 sequences). The function has a comment acknowledging this (lines 21-23) but does not implement conversion. For a SAS language server this is low risk since SAS identifiers are typically ASCII, but it is technically incorrect per the LSP spec.
**Fix:** Either implement UTF-8 to UTF-16 column conversion when `getEncoding()` returns `"utf-16"`, or always negotiate UTF-8 (the server already prefers it on line 23 of server.ts). If UTF-8 negotiation always succeeds, add an assertion or log warning when falling back to UTF-16.

### WR-05: Unused `_scope` parameter creates misleading API

**File:** `lsp-server/src/analysis/scope-tracker.ts:13`
**Issue:** The `declareVar` method accepts a `_scope` parameter with default `"global"` but never uses it. The scope tracker uses a single flat `Set<string>` with no scope differentiation. The unused parameter creates a misleading API contract -- callers pass scope information that is silently discarded. This is documented as "best-effort" (D-11), but the signature implies scoped behavior that does not exist.
**Fix:** Remove the unused parameter:
```typescript
declareVar(name: string): void {
  this.declaredVars.add(name.toLowerCase());
}
```
Update the one call site in `semantic-linter.ts:38` that passes a second argument (`scope.declareVar(nameNode.text)`) -- it already omits the second arg, so no change needed there.

## Info

### IN-01: `as any` cast for diagnostic data could be narrower

**File:** `lsp-server/src/code-actions.ts:111`
**Issue:** `(diag.data as any)?.correctLabel` uses a broad type assertion. The LSP `Diagnostic.data` is typed as `unknown | undefined`, so some cast is necessary. A narrower cast would improve type safety.
**Fix:**
```typescript
const correctLabel = (diag.data as { correctLabel?: string })?.correctLabel;
```

### IN-02: Magic number for Error severity in diagnostics.ts

**File:** `lsp-server/src/diagnostics.ts:58,69`
**Issue:** Severity is hardcoded as `1 as DiagnosticSeverity`. While `semantic-linter.ts` correctly defines `const WARNING = 2 as DiagnosticSeverity`, the diagnostics module uses a raw `1`. Inconsistent with the pattern established in the semantic linter.
**Fix:**
```typescript
const ERROR = 1 as DiagnosticSeverity;
// Then use ERROR in both locations
```

### IN-03: Grammar WASM binary committed to repository

**File:** `lsp-server/grammars/tree-sitter-sas.wasm`
**Issue:** A 1.4MB WASM binary is committed directly to the repository. This is necessary for the Zed extension to load it at runtime (esbuild excludes `web-tree-sitter` from bundling and the server resolves the WASM path relative to `__dirname`). However, it will bloat git history if the grammar changes frequently.
**Fix:** No immediate code change needed. Consider git LFS or a build step for the WASM file if grammar updates become frequent.

### IN-04: Conditional test assertions in diagnostics.test.ts

**File:** `lsp-server/tests/diagnostics.test.ts:44-48,52-56,60-67`
**Issue:** Several tests use `if (diags.length > 0)` guards before asserting on diagnostic properties. If the grammar silently accepts the malformed input (producing zero diagnostics), these tests pass without verifying anything -- creating a false sense of coverage.
**Fix:** Replace conditional guards with unconditional assertions:
```typescript
it("reports ERROR severity for syntax errors", () => {
  const diags = getDiagnostics("data a;\n  %;\nrun;\n");
  expect(diags.length).toBeGreaterThan(0);
  expect(diags[0].severity).toBe(1);
  expect(diags[0].source).toBe("sas");
});
```

---

_Reviewed: 2026-04-26T12:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
