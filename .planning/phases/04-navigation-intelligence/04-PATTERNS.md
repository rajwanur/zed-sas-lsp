# Phase 4: Navigation Intelligence - Pattern Map

**Mapped:** 2026-04-26
**Files analyzed:** 8 (6 new, 2 modified)
**Analogs found:** 8 / 8

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `lsp-server/src/symbol-index.ts` | service | CRUD | `lsp-server/src/analysis/scope-tracker.ts` | exact (in-memory index + case-insensitive lookup) |
| `lsp-server/src/navigation.ts` | controller | request-response | `lsp-server/src/code-actions.ts` | exact (LSP handler module) |
| `lsp-server/src/server.ts` | config | request-response | (self - modification) | exact |
| `lsp-server/src/documents.ts` | service | event-driven | (self - modification) | exact |
| `lsp-server/src/analysis/node-types.ts` | config | -- | (self - modification) | exact |
| `lsp-server/src/analysis/ast-helpers.ts` | utility | transform | (self - modification) | exact |
| `lsp-server/tests/navigation.test.ts` | test | -- | `lsp-server/tests/linter.test.ts` | exact (AST-based test pattern) |
| `lsp-server/tests/symbol-index.test.ts` | test | -- | `lsp-server/tests/linter.test.ts` | exact (AST-based test pattern) |

## Pattern Assignments

### `lsp-server/src/symbol-index.ts` (service, CRUD)

**Analog:** `lsp-server/src/analysis/scope-tracker.ts` (class pattern + case-insensitive Map) and `lsp-server/src/semantic-linter.ts` (symbol extraction logic)

**Imports pattern** -- follow `semantic-linter.ts` lines 1-6:
```typescript
import type { Node as SyntaxNode } from "web-tree-sitter";
import { nodeToRange } from "./utils/position.js";
import { NODE_TYPES } from "./analysis/node-types.js";
import { findNodesByType, extractParamNames } from "./analysis/ast-helpers.js";
```

**Class + case-insensitive Map pattern** -- follow `scope-tracker.ts` lines 10-39:
```typescript
export class ScopeTracker {
  private declaredVars: Set<string> = new Set(); // all lowercase for case-insensitive lookup

  declareVar(name: string, _scope: string = "global"): void {
    this.declaredVars.add(name.toLowerCase());
  }

  isDeclared(name: string): boolean {
    return this.declaredVars.has(name.toLowerCase());
  }
}
```

**Symbol extraction pattern** -- follow `semantic-linter.ts` lines 26-40 (top-level %LET extraction), lines 85-94 (macro definition + parameter extraction):
```typescript
// Build scope tracker from top-level %LET declarations
const letStmts = findNodesByType(rootNode, NODE_TYPES.macro_let_statement);
for (const stmt of letStmts) {
  let parent = stmt.parent;
  let insideMacro = false;
  while (parent) {
    if (parent.type === NODE_TYPES.macro_definition) { insideMacro = true; break; }
    parent = parent.parent;
  }
  if (!insideMacro) {
    const nameNode = stmt.childForFieldName("name");
    if (nameNode) scope.declareVar(nameNode.text);
  }
}

// Extract macro definitions + parameters
const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
for (const macro of macros) {
  const macroNameNode = macro.childForFieldName("name");
  const paramsNode = macro.childForFieldName("params");
  const paramNames = extractParamNames(paramsNode);
  for (const p of paramNames) macroScope.declareParam(p);
}
```

**Range extraction** -- follow `semantic-linter.ts` lines 163-175 (parameter node range lookup):
```typescript
if (paramsNode) {
  for (const child of paramsNode.children) {
    if (child.type === NODE_TYPES.macro_parameter) {
      const nameNode = child.childForFieldName("name");
      if (nameNode && nameNode.text.toLowerCase() === param.toLowerCase()) {
        paramRange = nodeToRange(nameNode);
        break;
      }
    }
  }
}
```

---

### `lsp-server/src/navigation.ts` (controller, request-response)

**Analog:** `lsp-server/src/code-actions.ts` (module-per-feature LSP handler)

**Imports pattern** -- follow `code-actions.ts` lines 1-6:
```typescript
import {
  CodeAction,
  CodeActionKind,
  CodeActionParams,
} from "vscode-languageserver/node.js";
import { DIAGNOSTIC_CODES } from "./analysis/node-types.js";
```
Adapt for navigation:
```typescript
import {
  DefinitionParams,
  ReferenceParams,
  RenameParams,
  PrepareRenameParams,
  Location,
  WorkspaceEdit,
  Range,
  TextEdit,
} from "vscode-languageserver/node.js";
```

**Handler signature + WorkspaceEdit pattern** -- follow `code-actions.ts` lines 20-44:
```typescript
export function handleCodeAction(params: CodeActionParams): CodeAction[] {
  const actions: CodeAction[] = [];
  const uri = params.textDocument.uri;

  for (const diag of params.context.diagnostics) {
    if (diag.source !== "sas") continue;
    const code = diag.code as string;

    if (code === DIAGNOSTIC_CODES.MISSING_SEMICOLON) {
      actions.push({
        title: "Add missing semicolon",
        kind: CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: ";",
            }],
          },
        },
      });
    }
  }
  return actions;
}
```

The navigation handlers should follow the same structure: export named functions, accept LSP params + dependencies (symbolIndex, documents, parser) as arguments, return typed responses.

**WorkspaceEdit structure** -- follow `code-actions.ts` lines 36-42:
```typescript
edit: {
  changes: {
    [uri]: [{
      range: { start: diag.range.end, end: diag.range.end },
      newText: ";",
    }],
  },
},
```
For rename, use the same `changes` structure but grouped by URI across multiple files.

---

### `lsp-server/src/server.ts` (config, request-response) -- MODIFICATION

**Analog:** Self -- existing `server.ts`

**Current state** -- `server.ts` lines 1-53 (full file):
```typescript
import {
  createConnection,
  ProposedFeatures,
  InitializeParams,
  InitializeResult,
  TextDocumentSyncKind,
} from "vscode-languageserver/node.js";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { setEncoding } from "./utils/position.js";
import { setupDocuments, setParser } from "./documents.js";
import { handleCodeAction } from "./code-actions.js";

const connection = createConnection(ProposedFeatures.all);

connection.onInitialize(async (params: InitializeParams) => {
  // ... parser init ...
  const result: InitializeResult = {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      codeActionProvider: true,
    },
  };
  return result;
});

const documents = setupDocuments(connection);
documents.listen(connection);
connection.onCodeAction((params) => handleCodeAction(params));
connection.listen();
```

**Capabilities extension** -- add to `capabilities` object at line 38-41:
```typescript
const result: InitializeResult = {
  capabilities: {
    textDocumentSync: TextDocumentSyncKind.Incremental,
    codeActionProvider: true,
    // Phase 4 additions:
    definitionProvider: true,
    referencesProvider: true,
    renameProvider: {
      prepareProvider: true,
    },
  },
};
```

**Handler registration** -- follow line 51 pattern:
```typescript
connection.onCodeAction((params) => handleCodeAction(params));
```
Add after it:
```typescript
connection.onDefinition((params) => handleDefinition(params, symbolIndex, documents, parser));
connection.onReferences((params) => handleReferences(params, symbolIndex, documents, parser));
connection.onRenameRequest((params) => handleRename(params, symbolIndex, documents, parser));
connection.onPrepareRename((params) => handlePrepareRename(params, symbolIndex, documents, parser));
```

**onInitialized hook** -- add after `onInitialize` (before document setup):
```typescript
connection.onInitialized(async () => {
  // D-05: Scan workspace files to build initial symbol index
  await symbolIndex.scanWorkspace(params.rootUri);
});
```
Note: Need to capture `params` from `onInitialize` scope, or store rootUri in a module-level variable.

---

### `lsp-server/src/documents.ts` (service, event-driven) -- MODIFICATION

**Analog:** Self -- existing `documents.ts`

**Current lifecycle hooks** -- `documents.ts` lines 31-74:
```typescript
documents.onDidChangeContent((change) => {
  const uri = change.document.uri;
  const version = change.document.version;
  // ... debounce timer logic ...
  const timer = createDebounceTimer(() => {
    const doc = documents.get(uri);
    if (!doc || doc.version !== version) return;
    if (!parser) return;
    const tree = parser.parse(doc.getText());
    // Push diagnostics
    const syntaxDiags = collectErrors(tree!.rootNode);
    const semanticDiags = lintSemantic(tree!.rootNode);
    connection.sendDiagnostics({ uri, version, diagnostics: [...syntaxDiags, ...semanticDiags] });
  }, 500);
  timers.set(uri, timer);
  timer.trigger();
});

documents.onDidClose((event) => {
  const timer = timers.get(event.document.uri);
  if (timer) { timer.cancel(); timers.delete(event.document.uri); }
  connection.sendDiagnostics({ uri: event.document.uri, diagnostics: [] });
});
```

**Integration points for symbol index** -- add symbol index update calls:
- In `onDidChangeContent` debounce callback (after parse, alongside diagnostics): `symbolIndex.updateFile(uri, tree!.rootNode)`
- In `onDidClose`: `symbolIndex.removeFile(event.document.uri)`
- New `onDidOpen` handler: `symbolIndex.updateFile(uri, tree.rootNode)` after parsing

**Function signature change** -- `setupDocuments` needs to accept `symbolIndex`:
```typescript
export function setupDocuments(
  connection: Connection,
  symbolIndex: SymbolIndex  // NEW parameter
): TextDocuments<TextDocument> {
```

---

### `lsp-server/src/analysis/node-types.ts` (config) -- MODIFICATION

**Analog:** Self -- existing `node-types.ts`

**Current constants** -- `node-types.ts` lines 7-63 (NODE_TYPES) and lines 71-89 (DIAGNOSTIC_CODES).

**Extension** -- add symbol kind constants alongside existing constants:
```typescript
// In NODE_TYPES -- no new node types needed (all grammar node types already defined)

// Add new constant block after DIAGNOSTIC_CODES:
export const SYMBOL_KINDS = {
  MACRO: "macro",
  VARIABLE: "variable",
  PARAMETER: "parameter",
} as const;

export type SymbolKind = (typeof SYMBOL_KINDS)[keyof typeof SYMBOL_KINDS];
```

---

### `lsp-server/src/analysis/ast-helpers.ts` (utility, transform) -- MODIFICATION

**Analog:** Self -- existing `ast-helpers.ts`

**Current helpers** -- `ast-helpers.ts` lines 1-52 (full file): `findNodesByType`, `extractParamNames`, `findReferencedVars`.

**Extension** -- add helper for finding node at position (needed for definition/references cursor resolution):
```typescript
/**
 * Find the deepest node at a given position (row, column).
 */
export function findNodeAtPosition(rootNode: SyntaxNode, row: number, column: number): SyntaxNode | null {
  // Walk down the tree to find the leaf node containing the position
}
```

And potentially a helper for finding macro call sites via text scanning (since they parse as ERROR nodes).

---

### `lsp-server/tests/navigation.test.ts` (test) -- NEW

**Analog:** `lsp-server/tests/linter.test.ts` (AST-based test pattern with web-tree-sitter WASM loading)

**Test setup pattern** -- follow `linter.test.ts` lines 1-21:
```typescript
import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { SymbolIndex } from "../src/symbol-index.js";
import { handleDefinition, handleReferences, handleRename, handlePrepareRename } from "../src/navigation.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Navigation: Go-to-Definition (NAV-01)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  // ... test cases ...
});
```

**Helper pattern** -- follow `linter.test.ts` line 96:
```typescript
function getLinterDiagnostics(code: string) {
  const tree = parser.parse(code);
  return lintSemantic(tree!.rootNode);
}
```
Adapt for navigation:
```typescript
function parseAndGetIndex(code: string, uri: string = "file:///test.sas") {
  const tree = parser.parse(code);
  const index = new SymbolIndex();
  index.updateFile(uri, tree!.rootNode);
  return { tree, index };
}
```

---

### `lsp-server/tests/symbol-index.test.ts` (test) -- NEW

**Analog:** `lsp-server/tests/linter.test.ts` (same AST-based test pattern)

Same setup as navigation.test.ts. Tests for: symbol extraction (macro, variable, parameter), case-insensitive lookup, incremental updates (updateFile/removeFile), multi-file workspace, %LET inside vs outside macros.

---

## Shared Patterns

### Module-per-Feature Pattern
**Source:** `lsp-server/src/code-actions.ts` (lines 1-148)
**Apply to:** `navigation.ts`, `symbol-index.ts`
Each feature is a self-contained module with a single exported handler function. The handler is pure-ish -- it receives params and dependencies, returns a typed response. No global state within the module.

### Import Convention
**Source:** All existing files
**Apply to:** All new and modified files
```typescript
// 1. vscode-languageserver imports (from "vscode-languageserver/node.js")
// 2. web-tree-sitter imports (from "web-tree-sitter")
// 3. Node built-ins (from "node:...")
// 4. Local modules (from "./..." or "../...")
//    - analysis modules use .js extension in import paths
```

### Case-Insensitive Map Lookup
**Source:** `lsp-server/src/analysis/scope-tracker.ts` (lines 11-35)
**Apply to:** `symbol-index.ts`, all lookup operations in `navigation.ts`
```typescript
// All Map keys stored as lowercase
private declaredVars: Set<string> = new Set();

// All lookups normalize to lowercase
isDeclared(name: string): boolean {
  return this.declaredVars.has(name.toLowerCase());
}
```

### AST Traversal for Symbol Extraction
**Source:** `lsp-server/src/semantic-linter.ts` (lines 26-40, 85-94)
**Apply to:** `symbol-index.ts` -- `updateFile()` method
Use `findNodesByType(rootNode, NODE_TYPES.macro_definition)` to find macros, `childForFieldName("name")` to get names, `nodeToRange(nameNode)` for LSP ranges. Walk parent chain to check if a %LET is inside a macro body.

### LSP Response Formatting
**Source:** `lsp-server/src/utils/position.ts` (lines 24-36)
**Apply to:** All navigation handlers returning Location/Range
```typescript
export function nodeToRange(node: SyntaxNode): LspRange {
  return {
    start: tsPointToLsp(node.startPosition),
    end: tsPointToLsp(node.endPosition),
  };
}
```

### Error Handling
**Source:** `lsp-server/src/diagnostics.ts` (lines 52-84)
**Apply to:** All handlers
Return `null` when no result (cursor not on a symbol, symbol not found). Never throw. LSP protocol handles null returns gracefully by showing "No definition found" or similar to the user.

### Test Infrastructure
**Source:** `lsp-server/tests/linter.test.ts` (lines 1-21, 85-98)
**Apply to:** `navigation.test.ts`, `symbol-index.test.ts`
```typescript
import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";

let parser: Parser;
beforeAll(async () => {
  await Parser.init();
  parser = new Parser();
  const language = await Language.load(WASM_PATH);
  parser.setLanguage(language);
});
```
WASM path resolution: `path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm")`. All tests use `parser.parse(code)` to get AST, then test against extracted results.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| (none) | -- | -- | All files have direct analogs in the existing codebase |

All new files follow patterns established in Phase 3. The symbol-index is a new class but follows the ScopeTracker pattern exactly. Navigation handlers follow the code-actions handler pattern. Tests follow the linter test pattern.

## Metadata

**Analog search scope:** `lsp-server/src/`, `lsp-server/tests/`
**Files scanned:** 11 source files + 5 test files
**Pattern extraction date:** 2026-04-26
