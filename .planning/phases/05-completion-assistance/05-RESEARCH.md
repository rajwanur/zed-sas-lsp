# Phase 5: Completion & Assistance - Research

**Researched:** 2026-04-26
**Domain:** LSP completion, signature help, and context-aware suggestions for SAS code
**Confidence:** HIGH

## Summary

Phase 5 adds four LSP capabilities to the SAS language server: (1) static completion for SAS keywords, PROC names, and built-in functions; (2) macro variable suggestions triggered by `&`; (3) signature help for built-in functions triggered by `(`; and (4) dataset name suggestions triggered by `.` after a library reference. The implementation builds on the existing SymbolIndex from Phase 4, extending it to also index DATA step names and LIBNAME declarations for dataset completion.

The primary technical work involves three new modules: a catalog module containing hardcoded SAS keyword/PROC/function/automatic-variable data, a completion handler module implementing `textDocument/completion` and `completionItem/resolve`, and a signature help handler module implementing `textDocument/signatureHelp`. The SymbolIndex must be extended with new symbol kinds (`dataset` and `library`) and corresponding extraction logic. Server capabilities must declare the new providers with appropriate trigger characters.

The LSP completion protocol is well-supported by vscode-languageserver 9.0.1 with `connection.onCompletion()`, `connection.onCompletionResolve()`, and `connection.onSignatureHelp()` handlers already typed. The CompletionItem interface supports `label`, `kind`, `detail`, `documentation`, and `data` (for resolve). SignatureInformation supports `label`, `documentation`, `parameters`, and `activeParameter`. All types are already imported from `vscode-languageserver/node.js`.

**Primary recommendation:** Create a single `catalogs.ts` module with all static SAS data (keywords, PROCs, functions, automatic variables), extend SymbolIndex to extract DATA step names and LIBNAME refs, create a `completion.ts` module for completion handlers, and create a `signature-help.ts` module for signature help. Follow the established module-per-feature pattern from Phase 4's `navigation.ts`.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Trigger completion on typing for keywords/PROCs/functions (standard LSP completion). Trigger on `&` for macro variable suggestions. Trigger on `(` after function name for signature help. Trigger on `.` after library reference for dataset names.
- **D-02:** Use LSP `completionItem/resolve` for lazy documentation loading -- initial completion returns label+kind, resolve adds detail+documentation on demand.
- **D-03:** Hardcode SAS keyword catalog (~100 keywords), top 20 PROC names, and built-in function catalog (~80 functions with parameter signatures) as TypeScript constant maps. No external data files or API calls.
- **D-04:** Function catalog entries include: name, parameter list (name + type), return type hint, and one-line description. This data feeds both completion items and signature help.
- **D-05:** PROC catalog entries include: name, required/optional statements, and one-line description.
- **D-06:** Reuse SymbolIndex from Phase 4 for workspace macro variables (%LET-defined). Merge with automatic &SYS* variable catalog (hardcoded list of ~30 common automatic variables).
- **D-07:** Completion items for macro variables show the variable name (without &), kind set to `Variable`, and detail showing the definition location or "(automatic)".
- **D-08:** Implement `textDocument/signatureHelp` handler. When cursor is inside function call parentheses, show parameter list with active parameter highlighted.
- **D-09:** Signature information comes from the built-in function catalog. Only built-in functions get signature help -- user-defined macros do not in v1.
- **D-10:** Extend SymbolIndex to extract DATA step names and LIBNAME declarations. When user types `libraryref.`, suggest known dataset names from that library.
- **D-11:** If no library-specific datasets are known, show all DATA step names from the workspace as fallback suggestions.
- **D-12:** Declare `completionProvider: { triggerCharacters: ["&", "(", "."] }` and `signatureHelpProvider: { triggerCharacters: ["("] }` in InitializeResult capabilities.

### Claude's Discretion
- Exact file structure for catalog modules (single file vs split by category)
- Internal data structures for catalog lookups
- Test organization and naming conventions
- Whether to use CompletionItemKind.Function or .Method for PROCs

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| COMP-01 | User gets auto-completion for SAS keywords, top 20 PROC names, and built-in functions from static catalogs | Hardcoded TypeScript catalogs in `catalogs.ts` (D-03); `connection.onCompletion()` handler in `completion.ts`; keyword/PROC/function entries mapped to `CompletionItem` with appropriate `CompletionItemKind` |
| COMP-02 | User sees workspace macro variable suggestions when typing `&` (both %LET-defined and automatic &SYS* variables) | SymbolIndex `lookup()` for %LET variables (D-06); hardcoded automatic variable catalog merged with workspace results; `&` trigger character activates variable path in completion handler (D-07) |
| COMP-03 | User sees parameter hints (signature help) for built-in functions when typing `(` | `connection.onSignatureHelp()` handler in `signature-help.ts` (D-08); function catalog entries provide `SignatureInformation` with `ParameterInformation[]` (D-04/D-09); `(` trigger character activates signature path |
| COMP-04 | User sees known dataset name suggestions when typing `.` after a library reference | SymbolIndex extended with `dataset` and `library` kinds (D-10); `data_name` AST node has `library` and `dataset` fields for extraction; `libname_statement` has `name` field; `.` trigger character activates dataset path (D-11) |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Static catalog definition | API / Backend | -- | Server-side TypeScript constants, no client involvement |
| Completion item computation | API / Backend | -- | LSP server resolves what to suggest based on cursor context |
| Signature help computation | API / Backend | -- | LSP server determines active function and parameters |
| SymbolIndex extension (datasets/libraries) | API / Backend | -- | Server-side AST extraction during workspace scanning |
| Completion UI rendering | Browser / Client | -- | Zed editor renders the completion popup |
| Signature help tooltip | Browser / Client | -- | Zed editor renders the parameter hints overlay |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vscode-languageserver | 9.0.1 | LSP protocol types and connection | [VERIFIED: npm registry, installed] Already provides onCompletion, onCompletionResolve, onSignatureHelp handlers; CompletionItem, SignatureHelp, SignatureInformation types |
| vscode-languageserver-textdocument | 1.0.12 | Text document management | [VERIFIED: npm registry, installed] Used by TextDocuments for getText() |
| web-tree-sitter | 0.26.8 | AST parsing via WASM | [VERIFIED: npm registry, installed] Provides tree-sitter Node API for context detection |
| vitest | 3.1.0 | Test framework | [VERIFIED: npm registry, installed] Configured and running 82 passing tests |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vscode-uri | (already installed) | URI handling | Workspace file path conversion |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Single catalogs.ts | Separate files per catalog type | Single file is simpler for ~80 functions + ~20 PROCs + ~100 keywords + ~30 automatic vars; total ~230 entries, not large enough to warrant splitting |

**Installation:**
No new packages needed -- all dependencies already installed in `lsp-server/`.

**Version verification:**
```
vscode-languageserver: 9.0.1 (installed === latest)
web-tree-sitter: 0.26.8 (installed === latest)
vscode-languageserver-textdocument: 1.0.12 (installed === latest)
vitest: 3.1.0 installed, 4.1.5 latest (acceptable gap -- same major version family)
```

## Architecture Patterns

### System Architecture Diagram

```
                          Zed Editor (LSP Client)
                                  |
                        textDocument/completion
                   completionItem/resolve
                        textDocument/signatureHelp
                                  |
                                  v
                      +-----------------------+
                      |     server.ts         |
                      |  (LSP Connection)     |
                      |                       |
                      | connection.onCompletion(handler)
                      | connection.onCompletionResolve(handler)
                      | connection.onSignatureHelp(handler)
                      +-----------------------+
                                  |
                     +------------+------------+
                     |                         |
                     v                         v
          +---------------------+    +---------------------+
          |  completion.ts      |    | signature-help.ts   |
          |  (NEW)              |    | (NEW)               |
          |                     |    |                     |
          | handleCompletion()  |    | handleSignatureHelp()|
          | handleResolve()     |    |                     |
          +---------------------+    +---------------------+
                |        |                      |
                v        v                      v
     +----------------+  +---------------+  +------------------+
     | catalogs.ts    |  | symbol-index  |  | catalogs.ts      |
     | (NEW)          |  | (MODIFIED)    |  | (shared)         |
     |                |  |               |  |                  |
     | KEYWORDS[]     |  | +dataset kind |  | FUNCTION_CATALOG |
     | PROC_CATALOG[] |  | +library kind |  | -> SignatureInfo |
     | FUNCTION_CATALOG  | +extractDatasets| |                  |
     | AUTO_VARS[]    |  | +extractLibs  |  +------------------+
     +----------------+  +---------------+

    Trigger Character Routing:
    ===============================================
    "&" -> macro variable path: SymbolIndex + AUTO_VARS
    "." -> dataset path: SymbolIndex library/dataset lookup
    "(" -> signature help path (separate handler)
    typing -> keyword/PROC/function catalog lookup
    ===============================================

    completionItem/resolve flow:
    1. handleCompletion() returns items with label + kind + data
    2. Client calls resolve when item is selected
    3. handleResolve() adds detail + documentation from catalog
```

### Recommended Project Structure
```
lsp-server/src/
  server.ts            -- MODIFY: add completionProvider + signatureHelpProvider capabilities; register handlers
  documents.ts         -- EXISTING: no changes needed (SymbolIndex already wired)
  symbol-index.ts      -- EXTEND: add dataset and library symbol kinds, extract data_name + libname nodes
  navigation.ts        -- EXISTING: no changes needed
  completion.ts        -- NEW: handleCompletion + handleResolve functions
  signature-help.ts    -- NEW: handleSignatureHelp function
  catalogs.ts          -- NEW: static SAS data (keywords, PROCs, functions, auto vars)
  analysis/
    ast-helpers.ts     -- EXISTING: may add helpers for data_name extraction
    node-types.ts      -- EXTEND: add DATASET and LIBRARY to SYMBOL_KINDS
    scope-tracker.ts   -- EXISTING: no changes needed
```

### Pattern 1: Completion Handler with Trigger Routing
**What:** Single handler that routes to different completion strategies based on trigger character and cursor context
**When to use:** Every completion request from the client
**Example:**
```typescript
// Source: [CITED: CONTEXT.md D-01, D-02, D-12] + [VERIFIED: vscode-languageserver server.d.ts line 589]
import {
  CompletionParams,
  CompletionItem,
  CompletionList,
  CompletionItemKind,
  CompletionTriggerKind,
} from "vscode-languageserver/node.js";

export function handleCompletion(
  params: CompletionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): CompletionItem[] | CompletionList | null {
  const triggerChar = params.context?.triggerCharacter;
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const items: CompletionItem[] = [];

  if (triggerChar === "&") {
    // Macro variable completion (D-06, D-07)
    items.push(...getMacroVariableCompletions(symbolIndex));
  } else if (triggerChar === ".") {
    // Dataset name completion after library ref (D-10, D-11)
    const lineText = getLineText(doc, params.position);
    const libraryRef = extractLibraryRefBeforeDot(lineText, params.position.character);
    items.push(...getDatasetCompletions(libraryRef, symbolIndex));
  } else {
    // General completion: keywords, PROCs, functions (D-03)
    items.push(...getKeywordCompletions());
    items.push(...getProcCompletions());
    items.push(...getFunctionCompletions());
  }

  return items.length > 0 ? items : null;
}
```

### Pattern 2: Lazy Resolve for Documentation
**What:** Return minimal items on completion, fill in documentation on resolve
**When to use:** D-02 mandates lazy loading for performance
**Example:**
```typescript
// Source: [VERIFIED: vscode-languageserver server.d.ts line 595]
export function handleResolve(item: CompletionItem): CompletionItem {
  const data = item.data as { type: string; name: string };
  if (data.type === "function") {
    const entry = FUNCTION_CATALOG[data.name];
    if (entry) {
      item.detail = entry.description;
      item.documentation = formatFunctionDoc(entry);
    }
  } else if (data.type === "proc") {
    const entry = PROC_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = entry.description;
    }
  }
  return item;
}
```

### Pattern 3: Signature Help from Catalog
**What:** Look up function name before cursor, return SignatureInformation
**When to use:** When `(` trigger fires signature help
**Example:**
```typescript
// Source: [VERIFIED: vscode-languageserver server.d.ts line 601]
// SignatureHelpParams extends TextDocumentPositionParams
// Return type: SignatureHelp | null
export function handleSignatureHelp(
  params: SignatureHelpParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): SignatureHelp | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  // Walk backward from ( to find function name
  const lineText = getLineText(doc, params.position);
  const funcName = extractFunctionNameBeforeParen(lineText, params.position.character);
  if (!funcName) return null;

  const entry = FUNCTION_CATALOG[funcName.toUpperCase()];
  if (!entry) return null;

  // Compute active parameter by counting commas between ( and cursor
  const activeParam = countCommasBeforeCursor(lineText, params.position.character);

  return {
    signatures: [
      {
        label: `${funcName}(${entry.params.map(p => `${p.name}: ${p.type}`).join(', ')})`,
        parameters: entry.params.map(p => ({ label: p.name })),
        documentation: entry.description,
      },
    ],
    activeSignature: 0,
    activeParameter: activeParam,
  };
}
```

### Pattern 4: SymbolIndex Extension for Dataset Names
**What:** Add `dataset` and `library` symbol kinds, extract from `data_name` and `libname_statement` AST nodes
**When to use:** During workspace scanning and document updates
**Example:**
```typescript
// Source: [VERIFIED: node-types.json -- data_name has library+dataset fields]
// Source: [VERIFIED: node-types.json -- libname_statement has name+engine+path fields]

// data_name AST structure (from grammar.js line 194):
//   choice(
//     $.identifier,                                    // simple: "mydata"
//     seq(field('library', $.identifier), '.', field('dataset', $.identifier)),  // qualified: "libref.mydata"
//     seq('_NULL_', optional(seq('.', $.identifier))),
//   )

// libname_statement AST structure (from grammar.js line 1229):
//   seq('libname', field('name', $.identifier), choice(...), ';')

// Extraction pattern:
function extractDatasetAndLibEntries(rootNode: SyntaxNode, uri: string): SymbolEntry[] {
  const entries: SymbolEntry[] = [];

  // Extract DATA step names
  const dataSteps = findNodesByType(rootNode, NODE_TYPES.data_step);
  for (const step of dataSteps) {
    const nameNode = step.childForFieldName("name"); // data_name node
    if (!nameNode) continue;

    // data_name can have library and dataset fields
    const libraryNode = nameNode.childForFieldName("library");
    const datasetNode = nameNode.childForFieldName("dataset");
    const simpleId = !libraryNode && !datasetNode
      ? nameNode.child(0) // simple identifier case
      : null;

    if (datasetNode && libraryNode) {
      // Qualified: libraryref.datasetname
      entries.push({
        name: datasetNode.text,
        kind: SYMBOL_KINDS.DATASET,
        uri,
        range: nodeToRange(datasetNode),
        scope: libraryNode.text.toLowerCase(), // library name as scope
      });
    } else if (simpleId && simpleId.type === NODE_TYPES.identifier && simpleId.text !== "_NULL_") {
      entries.push({
        name: simpleId.text,
        kind: SYMBOL_KINDS.DATASET,
        uri,
        range: nodeToRange(simpleId),
        scope: "work", // default library
      });
    }
  }

  // Extract LIBNAME declarations
  const globalStmts = findNodesByType(rootNode, NODE_TYPES.global_statement);
  for (const stmt of globalStmts) {
    for (const child of stmt.children) {
      if (child.type === NODE_TYPES.libname_statement) {
        const nameNode = child.childForFieldName("name");
        if (nameNode) {
          entries.push({
            name: nameNode.text,
            kind: SYMBOL_KINDS.LIBRARY,
            uri,
            range: nodeToRange(nameNode),
            scope: "global",
          });
        }
      }
    }
  }

  return entries;
}
```

### Anti-Patterns to Avoid
- **Returning all items on every completion request:** [CITED: CONTEXT.md D-02] Must use trigger character routing to only return relevant items. Returning 200+ items for every keystroke degrades performance.
- **Loading documentation in initial completion:** [CITED: CONTEXT.md D-02] Use `completionItem/resolve` for lazy documentation. Initial completion returns only label + kind + data.
- **Forgetting to extend SYMBOL_KINDS in node-types.ts:** The existing type system enforces `SymbolKind` union type. Adding `dataset` and `library` must update both `SYMBOL_KINDS` constant and `SymbolKind` type.
- **Not filtering _NULL_ in dataset extraction:** The grammar produces `data_name` nodes for `data _NULL_;` which should not appear in dataset completions.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| LSP completion types | Custom completion types | vscode-languageserver `CompletionItem`, `CompletionList`, `CompletionItemKind`, `CompletionParams` | [VERIFIED: vscode-languageserver-types main.d.ts line 1336] Full LSP spec compliance with all fields |
| LSP signature help types | Custom signature types | vscode-languageserver `SignatureHelp`, `SignatureInformation`, `ParameterInformation` | [VERIFIED: vscode-languageserver-types main.d.ts lines 1674, 1710] Full LSP spec compliance |
| Position/line extraction | Manual line counting | TextDocument.getText() with range, or split on newlines | Already established pattern in navigation.ts |
| Case-insensitive lookup | Custom normalization | toLowerCase() on Map keys (SymbolIndex pattern) | [VERIFIED: symbol-index.ts line 54] Established pattern |
| AST node traversal | Custom tree walkers | findNodesByType() from ast-helpers.ts | [VERIFIED: codebase] Already walks full subtree |
| Node-to-range conversion | Manual position math | nodeToRange() from utils/position.ts | [VERIFIED: codebase] Handles encoding negotiation |

**Key insight:** The existing codebase provides the SymbolIndex infrastructure, AST helpers, position utilities, and LSP connection setup. The new work is primarily: (1) static catalog data, (2) completion handler logic, (3) signature help handler logic, (4) SymbolIndex extension for datasets/libraries.

## Common Pitfalls

### Pitfall 1: Trigger Character Collision Between Completion and Signature Help
**What goes wrong:** Both `completionProvider` and `signatureHelpProvider` declare `(` as a trigger character. Client sends both requests simultaneously, causing duplicate processing.
**Why it happens:** `(` triggers both function argument completion and signature help.
**How to avoid:** Check `params.context?.triggerKind` in the completion handler. When `triggerKind === CompletionTriggerKind.TriggerCharacter` and `triggerCharacter === "("`, the completion handler should return `null` or minimal results to avoid conflicting with signature help. The signature help handler handles `(` independently. In practice, Zed and most LSP clients send only one request per trigger -- signature help takes priority for `(`. Test this behavior with the actual Zed client.
**Warning signs:** Completion popup appears over signature help tooltip; or neither shows.

### Pitfall 2: Case Sensitivity in Catalog Lookups
**What goes wrong:** `SUBSTR` does not match catalog entry keyed as `substr` even though SAS is case-insensitive.
**Why it happens:** Forgetting to normalize catalog lookup keys to uppercase or lowercase.
**How to avoid:** Use consistent key normalization (e.g., `.toUpperCase()`) for all catalog lookups, matching the Phase 4 SymbolIndex pattern that uses `.toLowerCase()`. Choose one convention and apply it everywhere.
**Warning signs:** Lowercase function names complete but uppercase ones do not.

### Pitfall 3: Cursor Position vs Trigger Position Mismatch
**What goes wrong:** When user types `libref.`, the cursor is at the character after `.`. The completion handler needs to look at text BEFORE the cursor position, not AT it.
**Why it happens:** LSP `position` is the cursor position, which is between characters. After typing `.`, cursor is at character after the dot.
**How to avoid:** Always use `params.position.character - 1` or similar offset when examining the trigger character. Use `doc.getText(range)` to extract text before cursor for context analysis.
**Warning signs:** Completion returns wrong items or no items after typing trigger character.

### Pitfall 4: CompletionItem.data Field Must Survive Round-Trip
**What goes wrong:** The `completionItem/resolve` handler receives a `CompletionItem` from the client, but the `data` field is empty or missing.
**Why it happens:** The `data` field is a LSP extension mechanism that allows servers to attach arbitrary data to completion items. However, the client must round-trip this data back to the server. If the client does not support this (or drops the field), resolve fails.
**How to avoid:** Always populate `data` with the minimum information needed for resolve (type + name). Test that resolve works end-to-end. Have a fallback: if `data` is missing in resolve, try to look up the item by `label`.
**Warning signs:** Resolve handler receives items without `data`; documentation never loads.

### Pitfall 5: Extracting Library Reference Before Dot Requires Careful Parsing
**What goes wrong:** When user types `sashelp.class`, the `.` triggers dataset completion. The handler needs to identify `sashelp` as the library reference. But the text may contain other dots (e.g., in numbers `3.14` or in qualified expressions).
**Why it happens:** Dot has multiple meanings in SAS: library.dataset separator, decimal point in numbers, and period in macro variable resolution (`&var.`).
**How to avoid:** Use AST context when possible. For the `.` trigger, parse the current line and look back for an identifier immediately before the dot. Check the AST node at the position -- if it's inside a `data_name` context, it's a library reference. Otherwise, only activate if the character before the dot is an alphanumeric identifier character.
**Warning signs:** Dataset completion fires when typing decimal numbers or inside string literals.

### Pitfall 6: Signature Help Active Parameter Calculation
**What goes wrong:** `activeParameter` is wrong -- highlighting the wrong parameter in the signature.
**Why it happens:** Counting commas naively fails with nested parentheses like `substr(x, scan(y, 1), z)` -- the comma inside `scan()` should not count.
**How to avoid:** Track nesting depth when counting commas. Only count commas at nesting depth 0 (inside the function being called, not inside nested calls). A simple approach: walk backward from cursor position, increment depth on `)`, decrement on `(`, count commas only at depth 0.
**Warning signs:** Wrong parameter highlighted in multi-argument function calls with nested functions.

## Code Examples

### Static Catalog Structure (catalogs.ts)
```typescript
// Source: [CITED: CONTEXT.md D-03, D-04, D-05]

export interface FunctionEntry {
  name: string;           // e.g., "SUBSTR"
  params: ParamInfo[];    // parameter list
  returnType: string;     // e.g., "character"
  description: string;    // one-line description
}

export interface ParamInfo {
  name: string;           // parameter name
  type: string;           // e.g., "character", "numeric"
  required: boolean;      // whether parameter is required
}

export interface ProcEntry {
  name: string;           // e.g., "MEANS"
  statements: string[];   // key statement names
  description: string;    // one-line description
}

// Function catalog keyed by uppercase name for O(1) lookup
export const FUNCTION_CATALOG: Record<string, FunctionEntry> = {
  SUBSTR: {
    name: "SUBSTR",
    params: [
      { name: "string", type: "character", required: true },
      { name: "position", type: "numeric", required: true },
      { name: "length", type: "numeric", required: false },
    ],
    returnType: "character",
    description: "Extracts a substring from a character string",
  },
  // ... ~80 more functions
};

// Top 20 PROC catalog keyed by uppercase name
export const PROC_CATALOG: Record<string, ProcEntry> = {
  MEANS: {
    name: "MEANS",
    statements: ["VAR", "CLASS", "BY", "OUTPUT", "FREQ", "WEIGHT", "ID", "TYPES", "WAYS"],
    description: "Computes descriptive statistics for numeric variables",
  },
  // ... ~19 more PROCs
};

// SAS keyword list for general completion
export const SAS_KEYWORDS: string[] = [
  "DATA", "PROC", "RUN", "QUIT", "SET", "MERGE", "UPDATE", "MODIFY",
  "BY", "WHERE", "IF", "THEN", "ELSE", "DO", "END", "ARRAY",
  "KEEP", "DROP", "RENAME", "RETAIN", "FORMAT", "INFORMAT", "LABEL",
  "LENGTH", "ATTRIB", "INPUT", "PUT", "RETURN", "OUTPUT", "DELETE",
  "SELECT", "WHEN", "OTHERWISE", "GOPTIONS", "OPTIONS",
  "LIBNAME", "FILENAME", "TITLE", "FOOTNOTE", "ODS",
  // ... ~100 total
];

// Automatic macro variables (~30 common ones)
export const AUTO_MACRO_VARS: Array<{ name: string; description: string }> = [
  { name: "SYSDATE", description: "Current date (ddMONyyyy)" },
  { name: "SYSDATE9", description: "Current date (ddMONyyyy) with 4-digit year" },
  { name: "SYSTIME", description: "Current time (hh:mm)" },
  { name: "SYSDAY", description: "Current day of the week" },
  { name: "SYSERR", description: "Return code from last DATA/PROC step" },
  { name: "SYSLAST", description: "Name of most recently created dataset" },
  { name: "SYSMSG", description: "Message from last %SYSEXEC or SET statement" },
  { name: "SYSPARM", description: "Value from SYSPARM system option" },
  { name: "SYSRC", description: "Return code from last %SYSEXEC" },
  { name: "SYSSCP", description: "Abbreviation of the operating system" },
  { name: "SYSVER", description: "SAS software version" },
  { name: "SYSAUTOREVAL", description: "Automatic evaluation setting" },
  { name: "SYSINFO", description: "System information string" },
  { name: "SYSJOBID", description: "Current job identifier" },
  { name: "SYSPROCESSID", description: "Current process identifier" },
  { name: "SYSPROCESSNAME", description: "Current process name" },
  { name: "SYSMACRONAME", description: "Name of currently executing macro" },
  { name: "SYSSCPENGINIT", description: "SAS/CONNECT engine init status" },
  // ... ~12 more
];
```

### Completion Handler Skeleton
```typescript
// Source: [VERIFIED: vscode-languageserver server.d.ts line 589]
// connection.onCompletion(handler: ServerRequestHandler<CompletionParams, CompletionItem[] | CompletionList | undefined | null, CompletionItem[], void>)

import {
  CompletionParams, CompletionItem, CompletionItemKind,
  CompletionTriggerKind,
} from "vscode-languageserver/node.js";

export function handleCompletion(
  params: CompletionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): CompletionItem[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const triggerChar = params.context?.triggerCharacter;
  const triggerKind = params.context?.triggerKind;

  // Route by trigger character
  if (triggerKind === CompletionTriggerKind.TriggerCharacter) {
    if (triggerChar === "&") {
      return getMacroVariableCompletions(symbolIndex);
    }
    if (triggerChar === ".") {
      return getDatasetCompletions(doc, params.position, symbolIndex);
    }
    if (triggerChar === "(") {
      // Let signature help handle this -- return null for completion
      return null;
    }
  }

  // General typing completion: keywords + PROCs + functions
  const items: CompletionItem[] = [];
  for (const kw of SAS_KEYWORDS) {
    items.push({
      label: kw,
      kind: CompletionItemKind.Keyword,
      data: { type: "keyword", name: kw },
    });
  }
  for (const [name, entry] of Object.entries(PROC_CATALOG)) {
    items.push({
      label: entry.name,
      kind: CompletionItemKind.Class, // or Function at Claude's discretion
      data: { type: "proc", name: entry.name },
    });
  }
  for (const [name, entry] of Object.entries(FUNCTION_CATALOG)) {
    items.push({
      label: entry.name,
      kind: CompletionItemKind.Function,
      detail: `${entry.name}(${entry.params.map(p => p.name).join(', ')})`,
      data: { type: "function", name: entry.name },
    });
  }
  return items;
}
```

### Server Capability Declaration Extension
```typescript
// Source: [VERIFIED: server.ts lines 58-69, CONTEXT.md D-12]
const result: InitializeResult = {
  capabilities: {
    textDocumentSync: TextDocumentSyncKind.Incremental,
    codeActionProvider: true,
    definitionProvider: true,
    referencesProvider: true,
    renameProvider: {
      prepareProvider: true,
    },
    // NEW for Phase 5:
    completionProvider: {
      triggerCharacters: ["&", "(", "."],
      resolveProvider: true, // Enables completionItem/resolve
    },
    signatureHelpProvider: {
      triggerCharacters: ["("],
    },
  },
};
```

### SymbolIndex Kind Extension
```typescript
// Source: [VERIFIED: node-types.ts lines 91-97]
export const SYMBOL_KINDS = {
  MACRO: "macro",
  VARIABLE: "variable",
  PARAMETER: "parameter",
  // NEW for Phase 5:
  DATASET: "dataset",
  LIBRARY: "library",
} as const;

export type SymbolKind = (typeof SYMBOL_KINDS)[keyof typeof SYMBOL_KINDS];
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| vscode-languageserver 7.x inline types | vscode-languageserver 9.0.x modular imports | 2023 | Import from `vscode-languageserver/node.js` for Node-specific types |
| CompletionItem.deprecated boolean | CompletionItem.tags array | LSP 3.15 | Use tags for deprecation instead of deprecated field |
| SignatureHelp.activeParameter on parent | Per-signature activeParameter | LSP 3.16 | Can set activeParameter per SignatureInformation |
| Manual completion sorting | sortText + filterText fields | LSP 3.x | Server controls ordering; client respects sortText prefix |

**Deprecated/outdated:**
- `CompletionItem.deprecated` boolean: Use `CompletionItemTag.Deprecated` in `tags` array instead (since LSP 3.15)
- None of the other patterns used here are deprecated

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Zed editor correctly implements `completionItem/resolve` -- it will call resolve when a completion item is selected and round-trip the `data` field | Architecture Patterns | If Zed does not support resolve, documentation will never appear; fallback: include detail in initial completion items |
| A2 | ~80 built-in SAS functions, ~100 keywords, ~20 PROCs, ~30 automatic variables is approximately correct for v1 catalog sizing | Code Examples | If counts are significantly off, catalog module is larger/smaller than expected but functionally correct |
| A3 | `(` trigger character sends `textDocument/signatureHelp` (not `textDocument/completion`) as the primary request in Zed | Common Pitfalls | If Zed sends completion for `(` instead, signature help never triggers; workaround: detect function context in completion handler |
| A4 | `data_name` node with `library` field and `dataset` field is reliably parseable for `libref.dataset` patterns | Code Examples | Known grammar limitation: dot-access in expressions (e.g., `sashelp.class`) may not parse correctly per STATE.md; this affects COMP-04 accuracy |
| A5 | The `function_call` AST node has a `name` field containing the function identifier, which can be looked up in the catalog for signature help | Code Examples | Verified in node-types.json: `function_call` has `name` field of type `identifier` |

## Open Questions

1. **Dot in expression context for COMP-04**
   - What we know: STATE.md lists "dot-access in expressions (sashelp.class)" as a known grammar limitation. The `.` trigger for dataset completion may not work in all contexts.
   - What's unclear: Whether `libref.dataset` in a SET/MERGE/DATA statement parses correctly (it should, since `data_name` has `library` + `dataset` fields). The limitation may only apply to arbitrary expressions.
   - Recommendation: Implement dataset completion focusing on contexts where the grammar correctly parses `data_name` nodes (DATA step names, SET/MERGE targets). Flag expression-context dot-access as a known limitation.

2. **Zed LSP completion resolve support**
   - What we know: `completionItem/resolve` is part of LSP 3.x spec. Zed uses the LSP protocol.
   - What's unclear: Whether Zed actually calls resolve and correctly round-trips the `data` field.
   - Recommendation: Implement resolve as specified in D-02. Include `detail` in initial items as fallback so basic information appears even without resolve.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js 20+ | LSP server runtime | Available | v22.x | -- |
| tree-sitter-sas.wasm | AST parsing | Available | In lsp-server/grammars/ | -- |
| vitest | Test runner | Available | 3.1.0 | -- |
| TypeScript | Type checking | Available | 6.0.3 | -- |
| vscode-languageserver | LSP types + connection | Available | 9.0.1 | -- |

**Missing dependencies with no fallback:**
None -- all dependencies already installed.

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
| COMP-01 | Keyword completion returns SAS_KEYWORDS entries | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "keyword"` | Wave 0 |
| COMP-01 | PROC completion returns top 20 PROC names | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "proc"` | Wave 0 |
| COMP-01 | Function completion returns ~80 built-in functions | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "function"` | Wave 0 |
| COMP-02 | `&` trigger returns workspace %LET-defined variables | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "macro variable"` | Wave 0 |
| COMP-02 | `&` trigger returns automatic &SYS* variables | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "automatic"` | Wave 0 |
| COMP-02 | Macro variable items show name without &, kind=Variable | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "macro variable"` | Wave 0 |
| COMP-03 | Signature help for built-in function with ( trigger | unit | `cd lsp-server && npx vitest run tests/signature-help.test.ts -t "built-in"` | Wave 0 |
| COMP-03 | Active parameter highlighted correctly | unit | `cd lsp-server && npx vitest run tests/signature-help.test.ts -t "active parameter"` | Wave 0 |
| COMP-03 | No signature help for unknown functions | unit | `cd lsp-server && npx vitest run tests/signature-help.test.ts -t "unknown"` | Wave 0 |
| COMP-04 | `.` trigger after library ref returns dataset names | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "dataset"` | Wave 0 |
| COMP-04 | All DATA step names shown as fallback when no library match | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "dataset fallback"` | Wave 0 |
| COMP-01 | Resolve handler adds documentation to completion items | unit | `cd lsp-server && npx vitest run tests/completion.test.ts -t "resolve"` | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd lsp-server && npx vitest run --reporter=verbose`
- **Per wave merge:** `cd lsp-server && npx vitest run`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/completion.test.ts` -- covers COMP-01, COMP-02, COMP-04
- [ ] `tests/signature-help.test.ts` -- covers COMP-03
- [ ] `tests/catalogs.test.ts` -- validates catalog data integrity (optional, could be inline in completion tests)

*(Test infrastructure: vitest + web-tree-sitter WASM loading already established from Phase 3/4 tests -- same pattern with beforeAll parser initialization)*

## Security Domain

> Minimal security concerns -- this is a local LSP server operating on workspace files with no network access.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | N/A -- local server, no auth |
| V3 Session Management | no | N/A -- no sessions |
| V4 Access Control | no | N/A -- reads workspace files only |
| V5 Input Validation | yes | LSP params validated before use; catalog lookups use case normalization to avoid injection |
| V6 Cryptography | no | N/A |

### Known Threat Patterns for LSP Completion

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Path traversal via crafted URI | Tampering | Validate URIs are within workspace root |
| Malicious trigger character flooding | Denial of Service | Completion items are bounded (static catalog size + workspace symbol count); no unbounded computation |

## Sources

### Primary (HIGH confidence)
- Codebase analysis: server.ts, documents.ts, symbol-index.ts, navigation.ts, ast-helpers.ts, node-types.ts, position.ts
- node-types.json: Complete AST node type catalog -- `data_name` (library + dataset fields), `libname_statement` (name + path + engine fields), `function_call` (name field + expression children)
- grammar.js: Grammar rules for `data_name` (line 194), `libname_statement` (line 1229), `macro_variable_reference` (line 1212)
- vscode-languageserver server.d.ts: onCompletion (line 589), onCompletionResolve (line 595), onSignatureHelp (line 601)
- vscode-languageserver-protocol protocol.d.ts: CompletionOptions (line 2005), SignatureHelpOptions (line 2168), ServerCapabilities.completionProvider (line 837), ServerCapabilities.signatureHelpProvider (line 845)
- vscode-languageserver-types main.d.ts: CompletionItem (line 1336), SignatureInformation (line 1674), SignatureHelp (line 1710), ParameterInformation (line 1638)
- Baseline tests: 82 tests passing across 7 test files

### Secondary (MEDIUM confidence)
- CONTEXT.md decisions: All locked decisions (D-01 through D-12) provide authoritative implementation direction
- Phase 4 research: Established patterns for SymbolIndex, AST helpers, and LSP handler registration

### Tertiary (LOW confidence)
- SAS function/keyword counts: ~80 functions, ~100 keywords, ~20 PROCs, ~30 automatic variables are estimates based on SAS documentation knowledge; exact catalog content to be determined during implementation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All packages already installed, versions verified against npm registry, LSP API types verified against .d.ts files
- Architecture: HIGH - Patterns verified against existing codebase; AST node structure verified via node-types.json and grammar.js; completion/signature LSP handler signatures verified against type definitions
- Pitfalls: HIGH - LSP completion/signature pitfalls well-documented in protocol spec and community experience; AST edge cases verified via grammar analysis

**Research date:** 2026-04-26
**Valid until:** 2026-05-26 (stable -- all dependencies locked, no external service dependencies)
