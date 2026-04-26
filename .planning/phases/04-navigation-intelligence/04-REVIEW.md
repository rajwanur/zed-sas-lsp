---
phase: 04-navigation-intelligence
reviewed: 2026-04-26T00:00:00Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - lsp-server/src/symbol-index.ts
  - lsp-server/tests/symbol-index.test.ts
  - lsp-server/src/analysis/node-types.ts
  - lsp-server/src/analysis/ast-helpers.ts
  - lsp-server/src/navigation.ts
  - lsp-server/tests/navigation.test.ts
  - lsp-server/src/server.ts
  - lsp-server/src/documents.ts
findings:
  critical: 0
  warning: 4
  info: 4
  total: 8
status: issues_found
---

# Phase 4: Code Review Report

**Reviewed:** 2026-04-26T00:00:00Z
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

Reviewed 8 files comprising the navigation intelligence subsystem for an SAS LSP server: symbol indexing, AST-based navigation (go-to-definition, find-references, rename), server wiring, and document management. The code is well-structured with clear separation of concerns and consistent use of tree-sitter for AST analysis. No security vulnerabilities or crash-inducing bugs were found. The issues identified are logic-level concerns around edge-case correctness: duplicate location entries in reference results, a potential non-null assertion crash in server handlers, a parameter scope naming inconsistency, and a timer cleanup gap on document close.

## Warnings

### WR-01: Duplicate definition site locations in findReferences output

**File:** `lsp-server/src/symbol-index.ts:76-79` and `lsp-server/src/symbol-index.ts:88-100`
**Issue:** The `findReferences` method adds definition locations (lines 76-79) and then iterates all indexed URIs to find references. For macro symbols, the text-based regex scan (`findMacroCallSites`) will match `%mymacro` in the definition line itself (e.g., `%macro mymacro;`), producing a duplicate location for the definition site. For variable/parameter symbols, the AST-based scan at line 93-99 scans all indexed files including the one containing the definition. If the definition file contains a `macro_variable_reference` node that happens to overlap with the definition node, a duplicate can occur. This means `findReferences` and the rename handler (which calls `findReferences`) may produce duplicate `Location` entries, leading to duplicate text edits in rename operations.
**Fix:** Deduplicate locations before returning, or skip the definition file URI during the reference scan loop (since definitions are already included). For example, collect definition URIs in a `Set` and skip them in the scan loop, or deduplicate at the end:

```typescript
// Deduplicate by URI + range before returning
const seen = new Set<string>();
return locations.filter(loc => {
  const key = `${loc.uri}:${loc.range.start.line}:${loc.range.start.character}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
```

### WR-02: Non-null assertion on `parser!` in navigation handler registration

**File:** `lsp-server/src/server.ts:93-104`
**Issue:** The navigation handlers (`onDefinition`, `onReferences`, `onRenameRequest`, `onPrepareRename`) all receive `parser!` (non-null assertion). However, `parser` is declared as `let parser: Parser | null = null` and is only assigned inside `onInitialize`. If a navigation request arrives before `onInitialize` completes (e.g., during startup race conditions), `parser` will still be `null`, and the non-null assertion will cause a runtime crash rather than returning a graceful `null` response to the client.
**Fix:** Guard against null parser at the call site, or check inside each handler:

```typescript
connection.onDefinition((params) =>
  parser ? handleDefinition(params, symbolIndex, documents, parser) : null
);
```

### WR-03: Parameter scope uses macro name instead of "macro:<name>" convention

**File:** `lsp-server/src/symbol-index.ts:148`
**Issue:** The `SymbolEntry` interface documents scope as `"global" | "macro:<name>"` (line 12), but the `extractSymbols` function sets parameter scope to just the macro name text (e.g., `"mymacro"` instead of `"macro:mymacro"`). This is a contract violation between the interface documentation and the actual data. Downstream code checking for the `"macro:"` prefix would fail to match parameters. The test at `symbol-index.test.ts:120` asserts `scope` is `"mymacro"`, matching the implementation but not the documented interface contract.
**Fix:** Either update the scope value to match the documented convention:

```typescript
scope: nameNode ? `macro:${nameNode.text}` : "global",
```

Or update the `SymbolEntry` interface documentation to match the actual convention used.

### WR-04: Debounce timer not cancelled for documents that are open during server shutdown

**File:** `lsp-server/src/documents.ts:80-97`
**Issue:** When a document is closed, the debounce timer is properly cancelled and cleaned up (lines 82-86). However, if the server shuts down while documents are still open, the `timers` map is never cleaned up, and any pending `setTimeout` callbacks will fire after the connection is closed. While not a data-corruption bug, this can produce unhandled errors (sending diagnostics on a closed connection) and is a resource leak.
**Fix:** Add a cleanup method or listen for connection shutdown:

```typescript
connection.onShutdown(() => {
  for (const [, timer] of timers) {
    timer.cancel();
  }
  timers.clear();
});
```

## Info

### IN-01: Unused parameter `_rootPath` in scanWorkspaceFiles

**File:** `lsp-server/src/server.ts:113`
**Issue:** The `scanWorkspaceFiles` function takes a `_rootPath` parameter (prefixed with underscore to indicate intentionally unused). The parameter is passed the same `rootPath` value as `dirPath` but is never referenced. This suggests the function was designed with a future intent (perhaps limiting recursion depth relative to root) that was not implemented.
**Fix:** If the parameter is truly not needed, remove it from the signature and update the call site at line 77. If it is planned for future use, add a comment explaining the intent.

### IN-02: Placeholder scanWorkspace method on SymbolIndex class

**File:** `lsp-server/src/symbol-index.ts:111-113`
**Issue:** The `scanWorkspace` method on `SymbolIndex` is a placeholder that does nothing. The actual workspace scanning is implemented as a standalone function (`scanWorkspaceFiles`) in `server.ts` that directly manipulates the index. This dead code adds confusion about which mechanism performs workspace scanning.
**Fix:** Remove the placeholder method from `SymbolIndex` since the server wiring handles scanning directly, or refactor `scanWorkspaceFiles` into the class.

### IN-03: Unchecked `tree!` non-null assertions in documents.ts debounce callback

**File:** `lsp-server/src/documents.ts:53`
**Issue:** The debounce callback uses `tree!.rootNode` after `parser.parse()`. While `parser.parse()` generally returns a non-null tree for valid input, the non-null assertion bypasses TypeScript's null safety. This is a minor code quality concern rather than a likely runtime issue.
**Fix:** Add a null check for consistency with the defensive pattern used elsewhere:

```typescript
const tree = parser.parse(doc.getText());
if (!tree) return;
```

### IN-04: NODE_TYPES contains entries not yet used in the reviewed files

**File:** `lsp-server/src/analysis/node-types.ts:30-63`
**Issue:** Many node type constants (e.g., `do_block`, `set_statement`, `merge_statement`, `proc_body`, `libname_statement`, etc.) are defined but not referenced in any of the reviewed files. While this is normal for a centralized constants file designed for future use, it increases the maintenance surface. No action required; noted for awareness.

---

_Reviewed: 2026-04-26T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
