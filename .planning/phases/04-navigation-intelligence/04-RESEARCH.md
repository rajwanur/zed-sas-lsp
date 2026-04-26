# Phase 4: Navigation Intelligence - Research

**Researched:** 2026-04-26
**Domain:** LSP navigation (definition, references, rename) for SAS macro symbols
**Confidence:** HIGH

## Summary

Phase 4 adds three core LSP navigation capabilities to the SAS language server: go-to-definition, find-all-references, and workspace-wide rename. The implementation builds on the existing tree-sitter AST infrastructure from Phase 3, introducing a symbol index that maps macro names and global variable names to their definition locations across the workspace.

The primary technical challenge is that user-defined macro **calls** (`%mymacro;`) parse as ERROR nodes because the grammar only models macro **definitions** (`%MACRO ... %MEND`), not invocations. This means AST-based reference detection for macro calls requires a hybrid approach: well-formed nodes for definitions and variable references, plus text-based scanning for macro call sites within ERROR nodes.

The existing codebase provides strong building blocks: `ast-helpers.ts` (findNodesByType, findReferencedVars), `scope-tracker.ts` (case-insensitive lookup pattern), and `documents.ts` (document lifecycle hooks). The LSP handlers follow the established `connection.onXxx()` pattern from `server.ts`.

**Primary recommendation:** Build a `SymbolIndex` class that uses tree-sitter AST for definition extraction and variable references, with regex-based scanning for macro call sites (to handle ERROR nodes). Register three LSP handlers following the existing module-per-feature pattern.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Index %MACRO definitions, %LET global variable declarations, and macro parameters (name + parent macro + location)
- **D-02:** DATA step names, PROC step names, dataset references NOT indexed in v1
- **D-03:** In-memory Map keyed by symbol name (lowercase for case-insensitive). Each entry: name, kind, URI, range, enclosing scope. No disk persistence
- **D-04:** Case-insensitive symbol resolution
- **D-05:** On initialization, scan all .sas files in workspace root
- **D-06:** Incrementally update on didOpen/didChange/didClose
- **D-07:** No file system watcher for v1
- **D-08:** textDocument/definition handler -- resolve &varname to %LET/parameter, %macroname to %MACRO
- **D-09:** Return all matching definitions as Location[] (not single Location)
- **D-10:** Use tree-sitter AST to identify what's under cursor
- **D-11:** textDocument/references handler -- search all indexed documents
- **D-12:** AST-aware matching for references (not plain text)
- **D-13:** Include definition site in reference results
- **D-14:** textDocument/rename handler -- AST-aware rename only
- **D-15:** Workspace-wide rename, WorkspaceEdit grouped by URI
- **D-16:** Macro rename: %MACRO name, %MEND label, all call sites
- **D-17:** Variable rename: %LET name or parameter name, all &varname references
- **D-18:** textDocument/prepareRename validates cursor is on renameable symbol
- **D-19:** Declare definitionProvider, referencesProvider, renameProvider with prepareProvider
- **D-20:** Only allow renaming user-defined symbols (not keywords or &SYS* variables)

### Claude's Discretion
- Exact file structure for symbol index module
- Internal data structures for the index
- Error handling for edge cases
- Test organization and naming conventions

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| NAV-01 | User can navigate to definition of macros (%MACRO) and global variables (%LET) across the workspace | Symbol index with macro_definition and macro_let_statement extraction; connection.onDefinition handler returning Location[]; tree-sitter position-to-node resolution |
| NAV-02 | User can find all references to a macro or variable across the workspace | AST-aware reference scanning: macro_variable_reference nodes for variables; hybrid text+AST scanning for macro call sites; connection.onReferences handler |
| NAV-03 | User can rename a macro or variable symbol across the entire workspace | WorkspaceEdit with changes grouped by URI; AST-aware rename targeting only symbol nodes; prepareRename for validation; connection.onRenameRequest + connection.onPrepareRename handlers |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Symbol index building | API / Backend | -- | Server-side workspace scanning and AST parsing |
| Go-to-definition resolution | API / Backend | -- | LSP server resolves symbol at cursor position |
| Find-all-references search | API / Backend | -- | Server searches workspace symbol index |
| Rename refactoring | API / Backend | -- | Server computes WorkspaceEdit |
| Definition/reference navigation UI | Browser / Client | -- | Zed editor renders locations and navigates |
| Incremental index updates | API / Backend | -- | Server hooks into document lifecycle events |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vscode-languageserver | 9.0.1 | LSP protocol types and connection | [VERIFIED: npm registry] Already installed, provides onDefinition/onReferences/onRenameRequest/onPrepareRename handlers |
| vscode-languageserver-textdocument | 1.0.12 | Text document management | [VERIFIED: npm registry] Already installed, used by TextDocuments |
| web-tree-sitter | 0.26.8 | AST parsing via WASM | [VERIFIED: npm registry] Already installed, provides tree-sitter Node API for symbol extraction |
| vitest | 3.1.0 (installed) / 4.1.5 (latest) | Test framework | [VERIFIED: npm registry] Already configured with vitest.config.ts |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vscode-uri | 3.1.0 | URI handling for file paths | [VERIFIED: package.json] Already installed, may be useful for workspace root URI to file path conversion |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hybrid text+AST for macro calls | Grammar extension for macro calls | Grammar change would cascade to all phases; hybrid approach is simpler for v1 |

**Installation:**
No new packages needed -- all dependencies already installed in `lsp-server/`.

**Version verification:**
```
vscode-languageserver: 9.0.1 (installed === latest)
web-tree-sitter: 0.26.8 (installed === latest)
vitest: 3.1.0 installed, 4.1.5 latest (acceptable gap)
```

## Architecture Patterns

### System Architecture Diagram

```
                            Zed Editor (LSP Client)
                                    |
                          textDocument/definition
                          textDocument/references
                          textDocument/rename
                          textDocument/prepareRename
                                    |
                                    v
                        +-----------------------+
                        |     server.ts         |
                        |  (LSP Connection)     |
                        |                       |
                        | connection.onDefinition(handler)
                        | connection.onReferences(handler)
                        | connection.onRenameRequest(handler)
                        | connection.onPrepareRename(handler)
                        +-----------------------+
                                    |
                                    v
                        +-----------------------+
                        |   symbol-index.ts     |
                        |  (NEW - core module)  |
                        |                       |
                        | SymbolIndex class:    |
                        |  - symbols: Map       |
                        |  - parseFile(uri)     |
                        |  - removeFile(uri)    |
                        |  - lookup(name)       |
                        |  - findReferences(name)|
                        +-----------------------+
                          /              |              \
                         v               v               v
              +----------------+  +---------------+  +------------------+
              | ast-helpers.ts |  | documents.ts  |  | utils/position.ts|
              | (EXISTING)     |  | (MODIFIED)    |  | (EXISTING)       |
              |                |  |               |  |                  |
              | findNodesByType|  | onDidOpen:    |  | nodeToRange()    |
              | extractParams  |  |   index.update|  |                  |
              | findRefVars    |  | onDidChange:  |  +------------------+
              +----------------+  |   index.update|
                                  | onDidClose:   |
                                  |   index.remove|
                                  +---------------+

        Workspace Initialization (onInitialized):
        1. Read workspace root URI from InitializeParams
        2. Glob for **/*.sas files
        3. Parse each file -> extract symbols -> populate index
```

### Recommended Project Structure
```
lsp-server/src/
  server.ts            -- MODIFY: add capabilities, register handlers
  documents.ts         -- MODIFY: hook symbol index into lifecycle
  symbol-index.ts      -- NEW: SymbolIndex class with parse/lookup/find
  navigation.ts        -- NEW: handler functions for definition/references/rename
  analysis/
    ast-helpers.ts     -- EXTEND: add macro call site scanning helpers
    node-types.ts      -- EXTEND: add symbol kind constants
    scope-tracker.ts   -- EXISTING: reuse case-insensitive pattern
```

### Pattern 1: Symbol Index (In-Memory Map)
**What:** Central registry of all workspace symbols, keyed by lowercase name
**When to use:** Every navigation query reads from this index
**Example:**
```typescript
// Source: [CITED: CONTEXT.md D-03]
interface SymbolEntry {
  name: string;           // original case
  kind: SymbolKind;       // macro | variable | parameter
  uri: string;            // file URI
  range: Range;           // definition location
  scope: string;          // "global" | "macro:foo" (parent macro name)
}

class SymbolIndex {
  // Map<lowercase_name, SymbolEntry[]>
  private symbols = new Map<string, SymbolEntry[]>();

  updateFile(uri: string, tree: Tree): void { ... }
  removeFile(uri: string): void { ... }
  lookup(name: string): SymbolEntry[] { ... }
  findReferences(name: string, kind: SymbolKind): Location[] { ... }
}
```

### Pattern 2: Hybrid Macro Call Detection
**What:** AST for well-formed nodes, regex for ERROR node macro calls
**When to use:** Finding macro call references and rename targets
**Example:**
```typescript
// Source: [VERIFIED: AST testing in this session]
// User macro calls (%mymacro;) parse as ERROR nodes with zero children.
// Strategy: scan text for %<name> patterns, then validate against symbol index.

function findMacroCalls(text: string, macroName: string): Range[] {
  const results: Range[] = [];
  // Match %name at word boundaries, not followed by known keywords
  // Exclude: %macro, %mend, %let, %do, %end, %if, %then, %else, %global, %local
  // and built-in functions: %sysfunc, %eval, %scan, etc.
  const pattern = new RegExp(`%${escapeRegex(macroName)}\\b`, 'gi');
  let match;
  while ((match = pattern.exec(text)) !== null) {
    results.push({
      start: { line: getLine(text, match.index), character: getColumn(text, match.index) },
      end: { line: getLine(text, match.index), character: getColumn(text, match.index) + match[0].length },
    });
  }
  return results;
}
```

### Pattern 3: LSP Handler Registration
**What:** Follow existing `connection.onXxx()` pattern from server.ts
**When to use:** Registering definition, references, rename, prepareRename handlers
**Example:**
```typescript
// Source: [VERIFIED: codebase -- server.ts lines 51, existing onCodeAction pattern]
import { handleDefinition, handleReferences, handleRename, handlePrepareRename } from './navigation.js';

connection.onDefinition((params) => handleDefinition(params, symbolIndex, documents));
connection.onReferences((params) => handleReferences(params, symbolIndex, documents));
connection.onRenameRequest((params) => handleRename(params, symbolIndex, documents));
connection.onPrepareRename((params) => handlePrepareRename(params, symbolIndex, documents));
```

### Anti-Patterns to Avoid
- **Plain text search for references:** [CITED: CONTEXT.md D-12] Must be AST-aware. Macro name "foo" appears in comments, strings, and unrelated identifiers -- only AST-resolved references should be returned. However, for macro call sites specifically, AST nodes are ERROR nodes, so text scanning within ERROR regions is acceptable.
- **Single Location return for definition:** [CITED: CONTEXT.md D-09] Must return Location[] to handle duplicate macro names across files.
- **Indexing during onInitialize:** [CITED: CONTEXT.md D-05] Workspace scanning must happen in `onInitialized` callback (after `onInitialize` returns capabilities). `onInitialize` is synchronous and must return InitializeResult quickly.
- **Modifying grammar for macro calls:** Grammar changes cascade across all features. Use hybrid text+AST for v1.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| LSP protocol types | Custom request/response types | vscode-languageserver exports (DefinitionParams, ReferenceParams, RenameParams, PrepareRenameParams, Location, WorkspaceEdit) | [VERIFIED: vscode-languageserver-protocol/lib/common/protocol.d.ts] Already typed with full LSP spec compliance |
| Position conversion | Manual line/character calculation | nodeToRange() from utils/position.ts | [VERIFIED: codebase] Already handles encoding negotiation (utf-8/utf-16) |
| AST traversal | Custom tree walkers | findNodesByType() from ast-helpers.ts | [VERIFIED: codebase] Already walks full subtree collecting typed nodes |
| Case-insensitive lookup | Custom normalization | toLowerCase() on Map keys (following ScopeTracker pattern) | [VERIFIED: codebase -- scope-tracker.ts] Established pattern |

**Key insight:** The existing Phase 3 codebase provides 60-70% of the building blocks. The new work is primarily the SymbolIndex class and three LSP handler functions.

## Common Pitfalls

### Pitfall 1: User Macro Calls Parse as ERROR Nodes
**What goes wrong:** `%mymacro;` produces an ERROR node with zero children. Attempting to extract the macro name via `childForFieldName('name')` returns null.
**Why it happens:** The grammar only models macro definitions, macro statements (%LET, %DO, %IF, %GLOBAL, %LOCAL), and built-in macro functions (%SYSFUNC, %EVAL, etc.). User-defined macro invocations have no grammar rule.
**How to avoid:** Use text-based regex scanning for `%name` patterns. Cross-reference against the symbol index to confirm the name is a known user-defined macro. Exclude built-in macro keywords from matching.
**Warning signs:** Empty results from findNodesByType when searching for macro call sites; zero-child ERROR nodes.

### Pitfall 2: Indexing During onInitialize
**What goes wrong:** Scanning workspace files inside `onInitialize` blocks the initialization handshake. The client waits for InitializeResult and may timeout.
**Why it happens:** File scanning with tree-sitter parsing for 100 files takes time.
**How to avoid:** Use `connection.onInitialized()` callback for workspace scanning. Return capabilities from `onInitialize` immediately.
**Warning signs:** Client timeout errors; server appears to hang during startup.

### Pitfall 3: Stale Index After Document Changes
**What goes wrong:** User edits a file, but the symbol index still contains old symbol locations.
**Why it happens:** Documents pipeline only runs diagnostics on change; it does not notify the symbol index.
**How to avoid:** Hook into the existing `onDidChangeContent`, `onDidOpen`, and `onDidClose` callbacks in documents.ts to trigger `symbolIndex.updateFile()` and `symbolIndex.removeFile()`.
**Warning signs:** Go-to-definition jumps to wrong line after editing; references miss newly added symbols.

### Pitfall 4: Renaming Inside Strings and Comments
**What goes wrong:** Rename replaces `%foo` inside a string literal `"using %foo here"` or comment `/* %foo */`.
**Why it happens:** Naive text replacement does not distinguish code context.
**How to avoid:** For macro variable references (`&varname`), use AST (macro_variable_reference nodes are well-formed). For macro calls, validate the position is not inside a string or comment by checking the AST node at that position, or checking line/column against known string/comment ranges.
**Warning signs:** User sees rename applied to documentation comments or string literals.

### Pitfall 5: Case Sensitivity Mismatches
**What goes wrong:** `&MyVar` does not resolve to `%LET myvar` even though SAS treats them identically.
**Why it happens:** Forgetting to normalize to lowercase in one of the lookup paths.
**How to avoid:** Follow the ScopeTracker pattern: all Map keys are `.toLowerCase()`, all lookups use `.toLowerCase()`. Store original-case name for display only.
**Warning signs:** Go-to-definition works for exact-case matches but not case-variant matches.

## Code Examples

### AST Node Structure for Key Symbol Types (VERIFIED)

```typescript
// Source: [VERIFIED: node-types.json and runtime AST testing]

// macro_definition node:
//   Fields: name (identifier), params (macro_parameters)
//   Children: statement | macro_statement nodes
// Example AST: (macro_definition name: (identifier "foo") params: (macro_parameters ...))

// macro_let_statement node:
//   Fields: name (identifier), value (macro_expression)
// Example AST: (macro_let_statement name: (identifier "x") value: (macro_expression (number)))

// macro_variable_reference node:
//   Fields: name (identifier)
// Example AST: (macro_variable_reference name: (identifier "myvar"))

// macro_parameter node:
//   Fields: name (identifier), default (macro_parameter_default, optional)
// Example AST: (macro_parameter name: (identifier "x"))
```

### Symbol Index Extraction Pattern

```typescript
// Source: [VERIFIED: ast-helpers.ts and semantic-linter.ts patterns]
import { NODE_TYPES } from './analysis/node-types.js';
import { findNodesByType, extractParamNames } from './analysis/ast-helpers.js';
import { nodeToRange } from './utils/position.js';

function extractSymbols(rootNode: SyntaxNode, uri: string): SymbolEntry[] {
  const entries: SymbolEntry[] = [];

  // Extract macro definitions
  const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
  for (const macro of macros) {
    const nameNode = macro.childForFieldName('name');
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: 'macro',
        uri,
        range: nodeToRange(nameNode), // Just the name, not the whole definition
        scope: 'global',
      });
    }
    // Extract parameters
    const paramsNode = macro.childForFieldName('params');
    const paramNames = extractParamNames(paramsNode);
    for (const param of paramNames) {
      // Find the parameter node for its range
      if (paramsNode) {
        for (const child of paramsNode.children) {
          if (child.type === NODE_TYPES.macro_parameter) {
            const pn = child.childForFieldName('name');
            if (pn && pn.text.toLowerCase() === param.toLowerCase()) {
              entries.push({
                name: pn.text,
                kind: 'parameter',
                uri,
                range: nodeToRange(pn),
                scope: nameNode!.text, // parent macro name
              });
            }
          }
        }
      }
    }
  }

  // Extract top-level %LET declarations (not inside macros)
  const letStmts = findNodesByType(rootNode, NODE_TYPES.macro_let_statement);
  for (const stmt of letStmts) {
    let parent = stmt.parent;
    let insideMacro = false;
    while (parent) {
      if (parent.type === NODE_TYPES.macro_definition) { insideMacro = true; break; }
      parent = parent.parent;
    }
    if (!insideMacro) {
      const nameNode = stmt.childForFieldName('name');
      if (nameNode) {
        entries.push({
          name: nameNode.text,
          kind: 'variable',
          uri,
          range: nodeToRange(nameNode),
          scope: 'global',
        });
      }
    }
  }

  return entries;
}
```

### LSP Handler Signature Pattern

```typescript
// Source: [VERIFIED: vscode-languageserver-protocol/lib/common/protocol.d.ts lines 2279-2320, 3054-3100]
import {
  DefinitionParams,
  ReferenceParams,
  RenameParams,
  PrepareRenameParams,
  Location,
  WorkspaceEdit,
  Range,
  TextEdit,
} from 'vscode-languageserver/node.js';

// Handler types (from vscode-languageserver/lib/common/server.d.ts):
// connection.onDefinition(handler: (params: DefinitionParams) => Definition | Location[] | null)
// connection.onReferences(handler: (params: ReferenceParams) => Location[] | null)
// connection.onRenameRequest(handler: (params: RenameParams) => WorkspaceEdit | null)
// connection.onPrepareRename(handler: (params: PrepareRenameParams) => Range | { range: Range; placeholder: string } | null)

// ReferenceParams.context.includeDeclaration: boolean
// PrepareRenameResult: Range | { range: Range; placeholder: string } | { defaultBehavior: boolean }
```

### InitializeResult Capabilities Extension

```typescript
// Source: [VERIFIED: server.ts current capabilities + CONTEXT.md D-19]
const result: InitializeResult = {
  capabilities: {
    textDocumentSync: TextDocumentSyncKind.Incremental,
    codeActionProvider: true,
    // NEW for Phase 4:
    definitionProvider: true,
    referencesProvider: true,
    renameProvider: {
      prepareProvider: true,  // Enables textDocument/prepareRename
    },
  },
};
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| vscode-languageserver 7.x | vscode-languageserver 9.0.x | 2023 | Handler types use ServerRequestHandler generic; connection.onDefinition etc. are first-class methods |
| Native tree-sitter (node-gyp) | web-tree-sitter 0.26.8 WASM | Phase 3 (D-01) | Node class is `Node` from web-tree-sitter, not `SyntaxNode` |

**Deprecated/outdated:**
- `vscode-languageserver` `DocumentSymbol` approach for workspace symbols: Not needed -- we use our own SymbolIndex
- LSP 3.15 `positionEncoding` negotiation: Already handled in Phase 3

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | User-defined macro calls (`%mymacro;`) will always parse as ERROR nodes with zero children | Common Pitfalls / Pattern 2 | If grammar is later extended to support macro calls, hybrid approach can be simplified; text scanning would remain as fallback |
| A2 | Regex-based macro call detection is sufficient for v1 accuracy | Architecture Patterns | Could produce false positives in edge cases (e.g., `%name` inside complex macro expressions); mitigated by cross-referencing against symbol index |
| A3 | 10-100 file workspaces can be fully scanned on initialization without noticeable delay | Architecture Patterns | Large workspaces (>500 files) might cause startup delay; can add progressive indexing if needed |
| A4 | `connection.onInitialized()` callback fires after InitializeResult is sent to client | Common Pitfalls | Standard LSP behavior -- well-documented in LSP spec |

**If this table is empty:** All claims in this research were verified or cited.

## Open Questions

1. **Grammar extension for macro calls?**
   - What we know: User macro calls parse as ERROR nodes with zero children. Text-based scanning works but is less precise than AST-based.
   - What's unclear: Whether a grammar change to support macro calls would cascade to other grammar features (it likely would).
   - Recommendation: Proceed with hybrid text+AST for v1. Grammar extension can be a future enhancement if precision issues arise.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js 20+ | LSP server runtime | Available | v22.x | -- |
| tree-sitter-sas.wasm | AST parsing | Available | In lsp-server/grammars/ | -- |
| vitest | Test runner | Available | 3.1.0 | -- |
| TypeScript | Type checking | Available | 6.0.3 | -- |

**Missing dependencies with no fallback:**
None -- all dependencies already installed from Phase 3.

**Missing dependencies with fallback:**
None.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 3.1.0 |
| Config file | vitest.config.ts |
| Quick run command | `cd lsp-server && npx vitest run --reporter=verbose` |
| Full suite command | `cd lsp-server && npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| NAV-01 | Go-to-definition resolves macro %MACRO definitions | unit | `npx vitest run tests/navigation.test.ts -t "definition"` | Wave 0 |
| NAV-01 | Go-to-definition resolves &varname to %LET declarations | unit | `npx vitest run tests/navigation.test.ts -t "definition"` | Wave 0 |
| NAV-01 | Go-to-definition resolves &param to macro parameter | unit | `npx vitest run tests/navigation.test.ts -t "definition"` | Wave 0 |
| NAV-01 | Go-to-definition handles cursor not on symbol (returns null) | unit | `npx vitest run tests/navigation.test.ts -t "definition"` | Wave 0 |
| NAV-02 | Find references returns all &varname across workspace | unit | `npx vitest run tests/navigation.test.ts -t "references"` | Wave 0 |
| NAV-02 | Find references returns all macro call sites | unit | `npx vitest run tests/navigation.test.ts -t "references"` | Wave 0 |
| NAV-02 | Find references includes definition site | unit | `npx vitest run tests/navigation.test.ts -t "references"` | Wave 0 |
| NAV-03 | Rename macro across workspace (definition + calls + %MEND) | unit | `npx vitest run tests/navigation.test.ts -t "rename"` | Wave 0 |
| NAV-03 | Rename variable across workspace (%LET + all &refs) | unit | `npx vitest run tests/navigation.test.ts -t "rename"` | Wave 0 |
| NAV-03 | prepareRename validates cursor is on renameable symbol | unit | `npx vitest run tests/navigation.test.ts -t "prepareRename"` | Wave 0 |
| NAV-03 | Rename rejects &SYS* automatic variables | unit | `npx vitest run tests/navigation.test.ts -t "rename"` | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd lsp-server && npx vitest run --reporter=verbose`
- **Per wave merge:** `cd lsp-server && npx vitest run`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/navigation.test.ts` -- covers NAV-01, NAV-02, NAV-03
- [ ] `tests/symbol-index.test.ts` -- covers symbol extraction and lookup logic

*(Test infrastructure: vitest + web-tree-sitter WASM loading already established from Phase 3 tests)*

## Security Domain

> Minimal security concerns -- this is a local LSP server operating on workspace files with no network access.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | N/A -- local server, no auth |
| V3 Session Management | no | N/A -- no sessions |
| V4 Access Control | no | N/A -- reads workspace files only |
| V5 Input Validation | yes | LSP params validated before use; regex inputs escaped |
| V6 Cryptography | no | N/A |

### Known Threat Patterns for LSP Navigation

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Path traversal via crafted URI | Tampering | Validate URIs are within workspace root before reading |
| Regex DoS via malicious symbol names | Denial of Service | Escape regex special characters in user-provided names |

## Sources

### Primary (HIGH confidence)
- Codebase analysis: server.ts, documents.ts, ast-helpers.ts, scope-tracker.ts, node-types.ts, semantic-linter.ts, diagnostics.ts, code-actions.ts, position.ts, debounce.ts
- node-types.json: Complete AST node type catalog with field definitions
- grammar.js: Grammar rules confirming macro_definition, macro_let_statement, macro_variable_reference structure
- vscode-languageserver-protocol/lib/common/protocol.d.ts: DefinitionParams (line 2279), ReferenceParams (line 2309), RenameParams (line 3054), PrepareRenameParams (line 3094)
- vscode-languageserver/lib/common/server.d.ts: onDefinition (line 613), onReferences (line 631), onRenameRequest (line 706), onPrepareRename (line 712)

### Secondary (MEDIUM confidence)
- Context7 docs for vscode-languageserver-node: Handler registration patterns and capability declarations
- npm registry: Package version verification

### Tertiary (LOW confidence)
None -- all findings verified against codebase or type definitions.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All packages already installed, versions verified against npm registry
- Architecture: HIGH - Patterns verified against existing codebase; AST node structure verified via runtime testing
- Pitfalls: HIGH - Macro call ERROR node behavior verified via runtime testing; handler signatures verified against .d.ts files

**Research date:** 2026-04-26
**Valid until:** 2026-05-26 (stable -- all dependencies locked)
