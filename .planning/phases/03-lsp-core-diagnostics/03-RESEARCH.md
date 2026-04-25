# Phase 3: LSP Core & Diagnostics - Research

**Researched:** 2026-04-25
**Domain:** Node.js/TypeScript LSP server, Tree-sitter error diagnostics, semantic linting, code actions
**Confidence:** HIGH

## Summary

Phase 3 builds the Node.js/TypeScript LSP server that provides real-time syntax diagnostics and semantic linting for SAS files in Zed. The server communicates with Zed over stdio using JSON-RPC (LSP 3.17), parses SAS files independently using the same Tree-sitter grammar via the `tree-sitter` npm bindings, and publishes diagnostics back to Zed. Three capabilities are delivered: syntax error detection from Tree-sitter ERROR/MISSING nodes (DIAG-01), a rule-based semantic linter for undeclared variables, missing %MEND labels, unused parameters, and unmatched DO/END (DIAG-02), and quick-fix code actions for common errors (DIAG-03).

The architecture is a dual-parse pattern: Zed uses the C-compiled grammar for editor features (highlighting, folding, outline), while the LSP server parses independently using the `tree-sitter` npm package for semantic analysis. Both consume the same `grammar.js` definition, ensuring consistency. The LSP server is bundled with esbuild into a single JS file for fast startup (<2s target).

**Critical version finding:** The `tree-sitter` npm package (native Node.js bindings) is at version **0.25.0**, not 0.26.x as stated in CONTEXT.md D-02 and STACK.md. The 0.26.x versions exist only for `tree-sitter-cli` and `web-tree-sitter` (WASM). This must be validated before implementation -- the LSP server will either use tree-sitter 0.25.0 (native bindings) or web-tree-sitter 0.26.8 (WASM bindings). The native bindings are preferred for performance.

**Primary recommendation:** Use `tree-sitter` npm 0.25.0 for the LSP server with the native Node.js bindings, bundled with esbuild, using `vscode-languageserver` 9.0.1 for JSON-RPC framing and document management.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Use `lsp-server/` directory at repo root per ARCHITECTURE.md recommended project structure
- **D-02:** Use `tree-sitter` npm bindings for SAS AST parsing in the LSP server
- **D-03:** Bundle with `esbuild` into a single JS file for fast startup
- **D-04:** Use `vscode-languageserver` 9.0.1 with `vscode-languageserver-textdocument` for document management
- **D-05:** Use `vscode-uri` for cross-platform URI/path handling
- **D-06:** Walk the Tree-sitter parse tree to detect ERROR nodes and MISSING nodes for diagnostics
- **D-07:** Suppress cascading errors -- only report the first (outermost) error per subtree region
- **D-08:** Derive error message from the MISSING node's expected symbol when available
- **D-09:** Re-parse and re-diagnose on every document change
- **D-10:** Implement a rule-based linter with initial rules: undeclared variable detection, missing %MEND label, unused macro parameters, unmatched DO/END
- **D-11:** Best-effort scope resolution with depth limit; do NOT attempt macro expansion
- **D-12:** All linter diagnostics use Warning severity (not Error)
- **D-13:** Implement quick fixes: add missing semicolon, close unclosed construct, fix %MEND label
- **D-14:** Each code action is a `CodeAction` with `kind: quickfix`, linked to triggering diagnostic
- **D-15:** Use push diagnostics (`textDocument/publishDiagnostics`)
- **D-16:** Debounce diagnostics: recompute 500ms after the last document change
- **D-17:** Track document version from `textDocument/didChange`; discard stale diagnostic results
- **D-18:** Update `src/lib.rs` `language_server_command()` to point to bundled LSP server entry point
- **D-19:** Negotiate position encoding during LSP initialize; prefer UTF-8, fall back to UTF-16

### Claude's Discretion
- Exact file organization within lsp-server/src/
- Error message wording details
- Linter rule implementation order within the phase
- TypeScript type hierarchy for AST node mapping
- esbuild configuration specifics
- Whether to use tree-sitter query language or direct node walking for error detection
- Test structure and test framework choice (vitest, jest, or node:test)
- Exact debounce timing (500ms is a starting point)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| DIAG-01 | User sees red squiggly underlines for syntax errors (missing semicolons, unclosed constructs) from Tree-sitter error nodes | Tree-sitter ERROR/MISSING node walking pattern; vscode-languageserver Diagnostic type; push diagnostics via `textDocument/publishDiagnostics` |
| DIAG-02 | User sees semantic warnings for undeclared variables, macro parameter issues, and missing %MEND labels via rule-based linter | Grammar node types for macro_definition, macro_let_statement, macro_variable_reference, do_block, macro_do_block; scope tracking pattern; Warning severity per D-12 |
| DIAG-03 | User can apply quick fixes for common syntax errors via LSP Code Actions | LSP CodeAction type with `kind: quickfix`; WorkspaceEdit with TextDocumentEdit; diagnostic code linkage per D-13/D-14 |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| SAS AST parsing | API / Backend | -- | Tree-sitter npm bindings run in Node.js process; grammar loaded and parsed server-side |
| Syntax error detection | API / Backend | -- | ERROR/MISSING node traversal requires full parse tree access; only LSP server has this |
| Semantic linting | API / Backend | -- | Scope tracking, variable resolution, DO/END matching all require AST analysis |
| Diagnostic display | Browser / Client | -- | Zed renders Diagnostic objects as squiggly underlines in the editor |
| Code action computation | API / Backend | -- | Quick fix logic requires AST context and diagnostic state |
| Code action application | Browser / Client | -- | Zed applies WorkspaceEdit to the document |
| Document synchronization | API / Backend | -- | LSP server tracks document versions and content via didOpen/didChange/didClose |
| Position encoding | API / Backend | -- | Server must negotiate and convert positions during initialize |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vscode-languageserver | 9.0.1 | LSP server framework | De facto standard for Node.js LSP servers; handles JSON-RPC framing, document sync, capability negotiation [VERIFIED: npm registry 2026-04-25] |
| tree-sitter (npm) | 0.25.0 | SAS AST parsing via native bindings | Native C++ bindings for Tree-sitter; parses using same grammar.js definition [VERIFIED: npm registry 2026-04-25] |
| vscode-languageserver-textdocument | 1.0.12 | Text document management | Handles incremental document updates; pairs with vscode-languageserver [VERIFIED: npm registry 2026-04-25] |
| vscode-uri | 3.1.0 | Cross-platform URI handling | Standard URI parsing for file:// schemes; critical for Windows compatibility [VERIFIED: npm registry 2026-04-25] |
| TypeScript | 6.0.3 | Type safety for LSP protocol | Current latest; type system for complex LSP protocol handling [VERIFIED: npm registry 2026-04-25] |
| Node.js | 22.x | LSP server runtime | Current active LTS; cross-platform support [VERIFIED: local environment 2026-04-25] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| esbuild | 0.28.0 | Bundle LSP server into single JS file | Build step for production; reduces startup time and avoids node_modules shipping [VERIFIED: npm registry 2026-04-25] |
| @types/node | latest | Node.js type definitions | TypeScript development; matches Node.js 22.x runtime |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| tree-sitter npm 0.25.0 (native) | web-tree-sitter 0.26.8 (WASM) | WASM version matches CLI version (0.26.x) but has slower startup and different API; native bindings are faster for server-side parsing [ASSUMED] |
| vscode-languageserver | Raw JSON-RPC (vscode-jsonrpc) | Raw JSON-RPC gives more control but requires manual document sync, framing, and capability handling; vscode-languageserver handles all of this correctly [CITED: STACK.md] |
| vitest | node:test or jest | vitest has best TypeScript/esbuild integration; node:test is zero-dependency but lacks some DX features; jest is heavier [ASSUMED] |

**Installation:**
```bash
cd lsp-server
npm init -y
npm install vscode-languageserver@9.0.1
npm install vscode-languageserver-textdocument
npm install vscode-uri
npm install tree-sitter
npm install -D typescript @types/node esbuild
```

**Version verification (2026-04-25):**
- tree-sitter: 0.25.0 (native Node.js bindings; NOT 0.26.x -- 0.26.x only for CLI and WASM)
- vscode-languageserver: 9.0.1
- vscode-languageserver-textdocument: 1.0.12
- vscode-uri: 3.1.0
- esbuild: 0.28.0
- TypeScript: 6.0.3

**CRITICAL VERSION NOTE:** CONTEXT.md D-02 states "tree-sitter npm bindings (v0.26.x)" but `npm view tree-sitter version` returns **0.25.0**. The 0.26.x line exists only for `tree-sitter-cli` (0.26.8) and `web-tree-sitter` (0.26.8), not the native Node.js bindings package. The planner must account for this -- the LSP server will use tree-sitter 0.25.0 or consider web-tree-sitter 0.26.8 as an alternative.

## Architecture Patterns

### System Architecture Diagram

```
User edits .sas file in Zed
        |
        v
Zed Editor Process
   |
   +--- Tree-sitter C parser (grammar compiled into Zed)
   |    -> highlights, brackets, outline, indents, folding
   |
   +--- JSON-RPC over stdio (via language_server_command)
        |
        v
Node.js LSP Server (bundled single JS file via esbuild)
   |
   +--- tree-sitter npm 0.25.0 (loads same grammar.js)
   |    -> independent AST for semantic analysis
   |
   +--- Document Manager (vscode-languageserver-textdocument)
   |    -> tracks content, versions, incremental changes
   |
   +--- Diagnostic Engine
   |    +--- Syntax Error Walker
   |    |    -> traverses ERROR/MISSING nodes -> LSP Diagnostics (Error)
   |    |
   |    +--- Semantic Linter
   |         -> rule-based checks -> LSP Diagnostics (Warning)
   |         -> tracks scopes: %LET vars, macro params, DO/END nesting
   |
   +--- Code Action Provider
   |    -> maps diagnostic codes to quick fixes
   |    -> returns CodeAction with WorkspaceEdit
   |
   +--- Debounce Timer
   |    -> 500ms after last didChange -> re-parse + re-diagnose
   |
   +--- Version Guard
        -> discard results if document version changed since parse started
        |
        v
textDocument/publishDiagnostics (push notification to Zed)
        |
        v
Zed renders squiggly underlines and quick fix suggestions
```

### Recommended Project Structure
```
lsp-server/
  package.json                    # Dependencies and build scripts
  tsconfig.json                   # TypeScript config (strict mode, ES2022 target)
  src/
    server.ts                     # Entry point: createConnection, wire handlers
    documents.ts                  # Document manager wrapper (parse tree cache)
    diagnostics.ts                # DIAG-01: syntax error detection from ERROR nodes
    semantic-linter.ts            # DIAG-02: rule-based semantic linter
    code-actions.ts               # DIAG-03: quick fix code actions
    analysis/
      scope-tracker.ts            # Scope tracking for %LET, macro params, %GLOBAL/%LOCAL
      ast-helpers.ts              # Tree-sitter node traversal utilities
      node-types.ts               # TypeScript constants for grammar node type names
    utils/
      debounce.ts                 # Debounce utility for diagnostic recomputation
      position.ts                 # Position conversion (UTF-8/UTF-16) per D-19
  tests/
    diagnostics.test.ts           # Syntax error detection tests
    linter.test.ts                # Semantic linter rule tests
    code-actions.test.ts          # Code action tests
    fixtures/                     # Sample SAS files for testing
```

### Pattern 1: LSP Server Lifecycle (from ARCHITECTURE.md Pattern 3)

**What:** Node.js LSP server communicates with Zed via JSON-RPC over stdin/stdout. Zed manages process lifecycle.

**When to use:** This is the mandatory communication pattern for Zed language servers.

**Example:**
```typescript
// Source: ARCHITECTURE.md Pattern 3, vscode-languageserver API
import {
    createConnection,
    TextDocuments,
    Diagnostic,
    DiagnosticSeverity,
    ProposedFeatures,
    InitializeParams,
    InitializeResult,
    TextDocumentSyncKind,
    CodeAction,
    CodeActionKind,
} from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);

connection.onInitialize((params: InitializeParams) => {
    // D-19: Negotiate position encoding
    const positionEncodings = params.capabilities.general?.positionEncodings;
    const encoding = positionEncodings?.includes("utf-8") ? "utf-8" : "utf-16";

    return {
        capabilities: {
            textDocumentSync: TextDocumentSyncKind.Incremental,
            codeActionProvider: true,  // DIAG-03
            publishDiagnostics: {
                versionSupport: true,  // D-17: version tracking
            },
        },
    } as InitializeResult;
});

connection.listen();
documents.listen(connection);
```

### Pattern 2: Tree-sitter Error Node Walking (DIAG-01)

**What:** Traverse the Tree-sitter parse tree to find ERROR and MISSING nodes, convert to LSP Diagnostics.

**When to use:** Every document change triggers re-parse and error detection (D-09).

**Example:**
```typescript
// Source: tree-sitter npm API [VERIFIED: tree-sitter docs]
import Parser from "tree-sitter";

// NOTE: tree-sitter 0.25.0 API
const parser = new Parser();
// Load grammar -- requires tree-sitter-sas to be compiled for Node.js

function collectErrors(rootNode: Parser.SyntaxNode): Diagnostic[] {
    const diagnostics: Diagnostic[] = [];

    function walk(node: Parser.SyntaxNode): void {
        if (node.isError) {
            // D-08: Map ERROR node to user-friendly message
            const msg = deriveErrorMessage(node);
            diagnostics.push({
                severity: DiagnosticSeverity.Error,
                range: nodeToRange(node),
                message: msg,
                source: "sas",
                code: "sas.syntax.error",
            });
            // D-07: Suppress cascading -- don't walk children of error nodes
            return;
        }
        if (node.isMissing) {
            // MISSING node: expected symbol not found
            const msg = `Missing ${node.type}`;
            diagnostics.push({
                severity: DiagnosticSeverity.Error,
                range: nodeToRange(node),
                message: msg,
                source: "sas",
                code: "sas.syntax.missing",
            });
            return;
        }
        for (const child of node.children) {
            walk(child);
        }
    }

    walk(rootNode);
    return diagnostics;
}
```

### Pattern 3: Semantic Linter Scope Tracking (DIAG-02)

**What:** Build scope tracking for macro variables (%LET), macro parameters, and DO/END nesting.

**When to use:** After each parse, run linter rules against the AST.

**Example:**
```typescript
// Grammar node types used by linter [VERIFIED: tree-sitter-sas/node-types.json]
// macro_definition: has 'name' field, optional 'params' field
// macro_let_statement: has 'name' and 'value' fields
// macro_variable_reference: has 'name' field (identifier after &)
// macro_do_block: %DO/%END with optional WHILE/UNTIL/iterative
// do_block: DO/END

interface Scope {
    declaredVars: Set<string>;      // %LET declarations
    macroParams: Set<string>;       // %MACRO parameters
    referencedVars: Set<string>;    // &var references
    doDepth: number;                // DO/%DO nesting tracking
}

function lintSemantic(rootNode: Parser.SyntaxNode): Diagnostic[] {
    const diagnostics: Diagnostic[] = [];

    // Walk macro_definition nodes
    const macros = findNodesByType(rootNode, "macro_definition");
    for (const macro of macros) {
        const nameNode = macro.childForFieldName("name");
        const paramsNode = macro.childForFieldName("params");
        const paramNameSet = extractParamNames(paramsNode);

        // D-10: Check %MEND label matches %MACRO name
        // Last identifier before final ; should match nameNode text

        // D-10: Check unused macro parameters
        const body = macro.children;
        const referencedParams = findReferencedVars(body);
        for (const param of paramNameSet) {
            if (!referencedParams.has(param.toLowerCase())) {
                diagnostics.push({
                    severity: DiagnosticSeverity.Warning,  // D-12
                    range: /* param location */,
                    message: `Macro parameter '${param}' is never used`,
                    source: "sas",
                    code: "sas.semantic.unused-param",
                });
            }
        }
    }

    // D-10: Unmatched DO/END detection
    // Track do_block and macro_do_block nesting

    // D-10: Undeclared variable detection
    // Track %LET declarations, macro params, %GLOBAL/%LOCAL
    // Flag &var references not in scope

    return diagnostics;
}
```

### Pattern 4: Code Action with Diagnostic Linkage (DIAG-03)

**What:** Map diagnostic codes to quick fix CodeActions using LSP CodeAction pattern.

**When to use:** When Zed requests code actions for a diagnostic.

**Example:**
```typescript
// Source: LSP 3.17 specification [CITED: microsoft.github.io/language-server-protocol]
connection.onCodeAction((params) => {
    const actions: CodeAction[] = [];

    for (const diag of params.context.diagnostics) {
        if (diag.code === "sas.syntax.missing-semicolon") {
            actions.push({
                title: "Add missing semicolon",
                kind: CodeActionKind.QuickFix,
                diagnostics: [diag],
                edit: {
                    changes: {
                        [params.textDocument.uri]: [{
                            range: { start: diag.range.end, end: diag.range.end },
                            newText: ";",
                        }],
                    },
                },
            });
        }
        if (diag.code === "sas.semantic.missing-mend-label") {
            actions.push({
                title: `Fix %MEND label to match %MACRO name`,
                kind: CodeActionKind.QuickFix,
                diagnostics: [diag],
                edit: {
                    changes: {
                        [params.textDocument.uri]: [{
                            range: diag.range,
                            newText: diag.data?.correctLabel + ";",
                        }],
                    },
                },
            });
        }
    }

    return actions;
});
```

### Pattern 5: Debounced Diagnostic Pipeline (D-16, D-17)

**What:** Debounce document changes, re-parse and re-diagnose with version guard.

**When to use:** Every `textDocument/didChange` notification.

**Example:**
```typescript
// D-16: 500ms debounce, D-17: version tracking
const pendingVersions = new Map<string, number>();
let debounceTimer: NodeJS.Timeout | undefined;

documents.onDidChangeContent((change) => {
    const version = change.document.version;
    pendingVersions.set(change.document.uri, version);

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        const uri = change.document.uri;
        const currentVersion = pendingVersions.get(uri);

        // D-17: Discard if version has moved on
        if (currentVersion !== version) return;

        const text = change.document.getText();
        const tree = parser.parse(text);
        const syntaxDiags = collectErrors(tree.rootNode);
        const semanticDiags = lintSemantic(tree.rootNode);

        connection.sendDiagnostics({
            uri,
            version,  // D-17: Include version in diagnostics
            diagnostics: [...syntaxDiags, ...semanticDiags],
        });
    }, 500);  // D-16: 500ms debounce
});
```

### Anti-Patterns to Avoid

- **Raw JSON-RPC implementation:** Never hand-roll Content-Length framing or message parsing. vscode-languageserver handles this correctly including byte counting. [CITED: PITFALLS.md Pitfall 4]
- **Position encoding assumption:** Never assume UTF-16 positions. Negotiate during initialize. Zed prefers UTF-8. [CITED: PITFALLS.md Pitfall 5]
- **Macro expansion for linting:** Never attempt to expand macros for variable resolution. SAS macros are Turing-complete; treat as opaque. [CITED: PITFALLS.md Pitfall 7, PROJECT.md Out of Scope]
- **LSP logic in Rust extension:** Never put diagnostic or linting logic in the WASM sandbox. The Rust extension is a thin orchestrator only. [CITED: ARCHITECTURE.md anti-pattern]
- **Reporting all ERROR nodes:** Never report every ERROR node in a subtree. Tree-sitter error recovery cascades; report only outermost. [CITED: CONTEXT.md D-07]

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| JSON-RPC message framing | Custom Content-Length parser | vscode-languageserver `createConnection` | Byte counting on Windows, line ending differences, multi-byte characters [CITED: PITFALLS.md Pitfall 4] |
| Document sync | Manual text tracking | vscode-languageserver-textdocument `TextDocuments` | Incremental merge of changes, version tracking [VERIFIED: npm package] |
| URI/path handling | String splitting on `/` or `\` | vscode-uri `URI.parse` | Windows backslash paths, encoded characters, scheme handling [CITED: PITFALLS.md Pitfall 4 mod] |
| Position conversion | Manual offset math | Custom utility using negotiated encoding | UTF-8 vs UTF-16 column counting for multi-byte SAS strings [CITED: PITFALLS.md Pitfall 5] |
| SAS parsing | Regex-based statement splitting | tree-sitter npm with SAS grammar | Semicolons in strings, comments, macro quoting, nested blocks [CITED: ARCHITECTURE.md] |
| Debounce timing | Manual setTimeout chains | Simple debounce utility | Must track latest version per document [ASSUMED] |

**Key insight:** The SAS language has too many edge cases (semicolon-delimited statements, macro quoting functions, nested DATA/PROC/macro contexts) for regex-based parsing to ever work reliably. Tree-sitter handles these correctly through the grammar definition that Phase 1 already built.

## Common Pitfalls

### Pitfall 1: tree-sitter npm Version Mismatch

**What goes wrong:** CONTEXT.md and STACK.md reference tree-sitter npm v0.26.x, but the actual npm package is at 0.25.0. Installing `tree-sitter@latest` gives 0.25.0, not 0.26.x.

**Why it happens:** The tree-sitter ecosystem has three npm packages with different version lines: `tree-sitter` (native bindings, 0.25.0), `tree-sitter-cli` (CLI tool, 0.26.8), and `web-tree-sitter` (WASM, 0.26.8). The native bindings package lags behind.

**How to avoid:** Use `tree-sitter@0.25.0` explicitly. If 0.25.0 cannot load the grammar compiled by tree-sitter-cli 0.26.8, consider using `web-tree-sitter@0.26.8` instead (WASM-based, matches CLI version). Test grammar loading early in implementation.

**Warning signs:** `Parser.setLanguage()` throws an error about ABI incompatibility; parse returns null tree; grammar node types don't match expected structure.

### Pitfall 2: Grammar Loading in Node.js

**What goes wrong:** The `tree-sitter` npm package needs a compiled `.so`/`.dll`/`.node` binary for the SAS grammar, but `tree-sitter-sas/bindings/node/` is currently empty.

**Why it happens:** Tree-sitter grammars must be compiled to native binaries for each platform. The bindings/node/ directory needs configuration for building via node-gyp or prebuild.

**How to avoid:** The LSP server must either (a) compile the grammar at install time using node-gyp and the tree-sitter CLI, or (b) use a pre-built binary. The simplest approach for development: use `tree-sitter-cli` to generate the C parser, then compile with node-gyp. Alternatively, investigate if `web-tree-sitter` (WASM) avoids this compilation step entirely since it loads the grammar as WASM.

**Warning signs:** `Parser.setLanguage()` fails; cannot find native module; build errors during `npm install`.

### Pitfall 3: Position Encoding Drift

**What goes wrong:** Diagnostics appear at wrong columns in the editor, with the offset growing larger further into the file.

**Why it happens:** LSP 3.17 supports UTF-8, UTF-16, and UTF-32 position encodings. If the server assumes UTF-16 but Zed sends/expects UTF-8, positions diverge after multi-byte characters (accented characters in SAS labels: `label='Donnees du patient'`).

**How to avoid:** During `onInitialize`, read `params.capabilities.general?.positionEncodings` and respond with the negotiated encoding. Implement a position conversion utility. Prefer UTF-8 (Zed's preference). [CITED: PITFALLS.md Pitfall 5, CONTEXT.md D-19]

**Warning signs:** Diagnostic underlines shifted from actual error location; offset accumulates with distance into file.

### Pitfall 4: Stale Diagnostics After Rapid Edits

**What goes wrong:** Old diagnostics briefly appear after the user fixes an error, then flicker to the correct state.

**Why it happens:** Without version checking, a slow parse from version N can overwrite diagnostics from a faster parse of version N+1. The stale results "un-fix" the display.

**How to avoid:** Include `version` in `sendDiagnostics` calls. Before sending, check if the version is still current. If a newer version arrived during parsing, discard the stale results. [CITED: CONTEXT.md D-17, PITFALLS.md Pitfall 8]

**Warning signs:** Diagnostics flicker during typing; error markers appear at correct locations then jump to wrong ones.

### Pitfall 5: Cascading ERROR Nodes Creating Diagnostic Noise

**What goes wrong:** A single missing semicolon produces 15+ ERROR nodes in the parse tree, overwhelming the user with diagnostic spam.

**Why it happens:** Tree-sitter's error recovery attempts to continue parsing after an error, but the misalignment cascades. Each subsequent statement boundary becomes uncertain, producing more ERROR nodes.

**How to avoid:** D-07 mandates suppressing cascading errors. When an ERROR node is found, do NOT walk its children. Only report the outermost ERROR per subtree region. [CITED: CONTEXT.md D-07]

**Warning signs:** One missing semicolon generates dozens of diagnostics; diagnostic count is much higher than expected for simple errors.

### Pitfall 6: Windows stdio Framing

**What goes wrong:** LSP server works on Linux/macOS but hangs or corrupts messages on Windows.

**Why it happens:** Windows stdio has different pipe behavior under load and different line ending conventions. Many CRO SAS programmers use Windows workstations.

**How to avoid:** Use `vscode-languageserver` which handles platform differences internally. Use `vscode-uri` for path handling. Test on Windows from the start. [CITED: PITFALLS.md Pitfall 4 mod]

**Warning signs:** LSP works on one OS but not another; path-based features fail on Windows.

## Code Examples

### Tree-sitter Node.js Initialization with Grammar Loading

```typescript
// Source: tree-sitter npm API [VERIFIED: npm registry 2026-04-25]
import Parser from "tree-sitter";
// Grammar loading approach depends on whether native bindings or WASM is used

// Option A: Native bindings (tree-sitter 0.25.0)
// Requires compiled grammar binary (.node/.so/.dll)
import SAS from "tree-sitter-sas";  // hypothetical compiled grammar module
const parser = new Parser();
parser.setLanguage(SAS);

// Option B: WASM bindings (web-tree-sitter 0.26.8)
// Loads grammar as WASM -- no native compilation needed
import { Parser } from "web-tree-sitter";
await Parser.init();
const parser = new Parser();
await parser.setLanguage(await Parser.Language.load("path/to/tree-sitter-sas.wasm"));

const tree = parser.parse(documentText);
// tree.rootNode: SyntaxNode with .isError, .isMissing, .type, .children, .startPosition, .endPosition
```

### SAS Grammar Key Node Types for Linting

```typescript
// Source: tree-sitter-sas/src/node-types.json [VERIFIED: read from codebase]
// Key node types and their fields for semantic analysis:

const NODE_TYPES = {
    // Top-level structures
    source_file: "source_file",           // Root node; contains top_level_items
    data_step: "data_step",               // fields: name, option; ends with 'run' ';'
    proc_step: "proc_step",               // fields: name, options, body; ends with run/quit

    // Macro language
    macro_definition: "macro_definition",  // fields: name, params; body contains statements
    macro_parameters: "macro_parameters",  // contains macro_parameter children
    macro_parameter: "macro_parameter",    // fields: name, default
    macro_let_statement: "macro_let_statement",  // fields: name, value
    macro_variable_reference: "macro_variable_reference",  // field: name (identifier after &)
    macro_do_block: "macro_do_block",      // %DO/%END with optional variants
    macro_global_statement: "macro_global_statement",  // %GLOBAL identifier_list ;
    macro_local_statement: "macro_local_statement",    // %LOCAL identifier_list ;

    // DATA step
    do_block: "do_block",                  // DO/END with optional WHILE/UNTIL/iterative
    statement: "statement",                // Union type for all DATA step statements
} as const;
```

### Diagnostic Code Naming Convention

```typescript
// Source: CONTEXT.md D-13 specifics
// Diagnostic codes follow sas.{category}.{specific} pattern

const DIAGNOSTIC_CODES = {
    // Syntax errors (from tree-sitter ERROR/MISSING nodes)
    SYNTAX_ERROR: "sas.syntax.error",
    MISSING_SEMICOLON: "sas.syntax.missing-semicolon",
    MISSING_RUN: "sas.syntax.missing-run",
    MISSING_QUIT: "sas.syntax.missing-quit",
    MISSING_END: "sas.syntax.missing-end",
    MISSING_MACRO_END: "sas.syntax.missing-mend",
    UNCLOSED_CONSTRUCT: "sas.syntax.unclosed-construct",

    // Semantic warnings (from rule-based linter)
    UNDECLARED_VARIABLE: "sas.semantic.undeclared-variable",
    MISSING_MEND_LABEL: "sas.semantic.missing-mend-label",
    UNUSED_PARAM: "sas.semantic.unused-param",
    UNMATCHED_DO: "sas.semantic.unmatched-do",
    UNMATCHED_END: "sas.semantic.unmatched-end",
} as const;
```

### Rust Extension Update (src/lib.rs)

```rust
// Source: existing src/lib.rs + ARCHITECTURE.md Pattern 1
use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

struct SasExtension;

impl zed::Extension for SasExtension {
    fn new() -> Self {
        Self
    }

    fn language_server_command(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        // D-18: Point to bundled LSP server entry point
        let path = worktree.which("node").ok_or("node not found in PATH")?;
        let server_path = "lsp-server/dist/server.js";  // esbuild output
        Ok(zed::Command {
            command: path,
            args: vec![server_path.to_string(), "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
```

### esbuild Configuration

```typescript
// esbuild.config.mjs -- Claude's discretion on exact config
import { build } from "esbuild";

await build({
    entryPoints: ["src/server.ts"],
    bundle: true,
    platform: "node",
    target: "node20",
    outfile: "dist/server.js",
    external: [
        "tree-sitter",  // native module -- cannot be bundled
    ],
    // D-03: Single JS file for fast startup
    // Note: tree-sitter native bindings must be loaded at runtime, not bundled
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| LSP pull diagnostics (`textDocument/diagnostic`) | Push diagnostics (`textDocument/publishDiagnostics`) for simplicity | LSP 3.17 (2023) | Push model is simpler and well-supported by Zed; pull model is newer but unnecessary for our scale [CITED: LSP 3.17 spec] |
| UTF-16 position encoding (VS Code default) | UTF-8 position encoding (Zed preference) | LSP 3.17 | Must negotiate during initialize; Zed prefers UTF-8 [CITED: PITFALLS.md Pitfall 5] |
| tree-sitter 0.22.x npm (many patch releases) | tree-sitter 0.25.0 npm (jumped from 0.22.4) | 2025 | Large version jump; API may differ from older tutorials [VERIFIED: npm registry] |
| Full document sync | Incremental document sync | LSP 3.x standard | vscode-languageserver-textdocument handles incremental merge; reduces bandwidth [VERIFIED: npm package] |

**Deprecated/outdated:**
- `vscode-languageserver` 7.x/8.x: Use 9.0.1 for LSP 3.17 support [VERIFIED: npm registry]
- Manual JSON-RPC framing: Use vscode-languageserver's built-in connection handling [CITED: PITFALLS.md Pitfall 4]

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | tree-sitter npm 0.25.0 can load grammar compiled by tree-sitter-cli 0.26.8 (ABI compatibility across minor versions) | Standard Stack, Pitfall 1 | Grammar won't load; need to switch to web-tree-sitter 0.26.8 or compile grammar with matching CLI version |
| A2 | web-tree-sitter (WASM) is slower than native tree-sitter bindings for server-side parsing | Standard Stack, Alternatives | If WASM is comparable, version alignment becomes easier |
| A3 | vitest is the best test framework for this project (TypeScript + esbuild integration) | Standard Stack, Supporting | May need to use node:test if vitest has compatibility issues |
| A4 | esbuild can externalize tree-sitter native module and the bundled server can load it at runtime | Code Examples, esbuild config | May need different bundling strategy or skip bundling of native module |
| A5 | The 500ms debounce is appropriate for SAS file sizes (10-100 files, typical 100-2000 lines each) | Architecture Patterns | May need tuning based on actual parse performance |

## Open Questions

1. **Grammar loading mechanism for LSP server -- RESOLVED**
   - Original question: Whether 0.25.0 native bindings can load a grammar compiled by 0.26.8 CLI; whether node-gyp compilation of tree-sitter-sas will work on Windows; whether web-tree-sitter 0.26.8 is a viable alternative
   - Resolution: Plan 03-01 Task 1 includes explicit grammar loading validation with native-first strategy and web-tree-sitter fallback. The task runs `npx tree-sitter-cli generate` to compile the grammar, then tests loading. If native bindings fail (ABI mismatch or Windows node-gyp issues), the task falls back to web-tree-sitter 0.26.8 (WASM) which avoids native compilation entirely. The test file `grammar-loading.test.ts` validates both paths. Package.json is updated after validation to reflect whichever binding works.

2. **Diagnostic code granularity -- RESOLVED**
   - Original question: How many distinct MISSING node types the grammar produces and whether we can reliably map them to specific codes
   - Resolution: Plan 03-01 Task 2 implements `deriveDiagnosticCode()` and `deriveErrorMessage()` in diagnostics.ts, using the MISSING node's `type` field to map to specific codes. The implementation handles known types (`";"` -> MISSING_SEMICOLON, `"end"` -> MISSING_END, `"run"` -> MISSING_RUN, `"quit"` -> MISSING_QUIT) with UNCLOSED_CONSTRUCT as the generic fallback for unrecognized MISSING nodes. This matches the diagnostic code convention established in NODE_TYPES.ts. The test file `diagnostics.test.ts` validates the mapping with concrete cases.

3. **%MEND label matching across nested macros -- RESOLVED**
   - Original question: Whether the linter should validate %MEND labels only for top-level macros or also nested ones
   - Resolution: Plan 03-02 Task 2 implements %MEND label validation via `findNodesByType(rootNode, NODE_TYPES.macro_definition)`, which finds ALL macro_definition nodes at every nesting level. The linter processes each one independently, checking that the closing identifier matches the opening identifier. This naturally handles nested macros because `findNodesByType` walks the entire tree. Each macro's scope is computed independently with a fresh ScopeTracker that inherits from the parent scope.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | LSP server runtime | Yes | 22.22.2 | -- |
| npm | Package management | Yes | 10.9.7 | -- |
| TypeScript | LSP server development | Yes (via npm install) | 6.0.3 (latest) | -- |
| cargo | Rust extension compilation | Yes | 1.94.1 | -- |
| tree-sitter-cli | Grammar compilation | Needs install | -- | Install via `npm install -g tree-sitter-cli` |
| esbuild | Bundling | Yes (via npm install) | 0.28.0 | -- |

**Missing dependencies with no fallback:**
- None -- all required tools are available or installable via npm.

**Missing dependencies with fallback:**
- tree-sitter-cli: Not currently installed globally but can be installed via `npm install -g tree-sitter-cli@0.26.8` or used as a devDependency.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (recommended) [ASSUMED] |
| Config file | None -- Wave 0 creates `lsp-server/vitest.config.ts` |
| Quick run command | `cd lsp-server && npx vitest run --reporter=verbose` |
| Full suite command | `cd lsp-server && npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DIAG-01 | ERROR nodes produce LSP Diagnostics with Error severity | unit | `cd lsp-server && npx vitest run diagnostics` | No -- Wave 0 |
| DIAG-01 | MISSING nodes mapped to user-friendly messages | unit | `cd lsp-server && npx vitest run diagnostics` | No -- Wave 0 |
| DIAG-01 | Cascading errors suppressed (outermost only) | unit | `cd lsp-server && npx vitest run diagnostics` | No -- Wave 0 |
| DIAG-02 | Undeclared variable references flagged as Warning | unit | `cd lsp-server && npx vitest run linter` | No -- Wave 0 |
| DIAG-02 | Missing %MEND label detected | unit | `cd lsp-server && npx vitest run linter` | No -- Wave 0 |
| DIAG-02 | Unused macro parameters warned | unit | `cd lsp-server && npx vitest run linter` | No -- Wave 0 |
| DIAG-02 | Unmatched DO/END detected | unit | `cd lsp-server && npx vitest run linter` | No -- Wave 0 |
| DIAG-02 | All linter diagnostics are Warning severity (not Error) | unit | `cd lsp-server && npx vitest run linter` | No -- Wave 0 |
| DIAG-03 | Missing semicolon quick fix inserts `;` | unit | `cd lsp-server && npx vitest run code-actions` | No -- Wave 0 |
| DIAG-03 | Close unclosed construct adds RUN/QUIT/END | unit | `cd lsp-server && npx vitest run code-actions` | No -- Wave 0 |
| DIAG-03 | Fix %MEND label replaces with correct name | unit | `cd lsp-server && npx vitest run code-actions` | No -- Wave 0 |
| DIAG-03 | Code actions have kind quickfix and link to diagnostic | unit | `cd lsp-server && npx vitest run code-actions` | No -- Wave 0 |
| -- | LSP server starts and responds to initialize | smoke | `cd lsp-server && npx vitest run smoke` | No -- Wave 0 |
| -- | Document version tracking prevents stale diagnostics | unit | `cd lsp-server && npx vitest run documents` | No -- Wave 0 |
| -- | Position encoding negotiated during initialize | unit | `cd lsp-server && npx vitest run smoke` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `cd lsp-server && npx vitest run --reporter=verbose`
- **Per wave merge:** `cd lsp-server && npx vitest run`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `lsp-server/package.json` -- project initialization with dependencies
- [ ] `lsp-server/tsconfig.json` -- TypeScript configuration
- [ ] `lsp-server/vitest.config.ts` -- test framework configuration
- [ ] `lsp-server/tests/diagnostics.test.ts` -- covers DIAG-01
- [ ] `lsp-server/tests/linter.test.ts` -- covers DIAG-02
- [ ] `lsp-server/tests/code-actions.test.ts` -- covers DIAG-03
- [ ] `lsp-server/tests/fixtures/` -- sample SAS files for test cases
- [ ] `lsp-server/src/server.ts` -- LSP server entry point
- [ ] Grammar loading validation: test that tree-sitter npm can parse SAS files using tree-sitter-sas grammar

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | LSP server has no auth; local stdio communication |
| V3 Session Management | No | No sessions; stateless request-response |
| V4 Access Control | No | LSP server processes files the user already has access to |
| V5 Input Validation | Yes | Tree-sitter handles syntactic validation; linter validates semantic correctness |
| V6 Cryptography | No | No encryption needed; local stdio pipe |

### Known Threat Patterns for Node.js LSP over stdio

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Malicious SAS file causing parser DoS | Denial of Service | Tree-sitter has built-in parse timeout/memory limits; 500ms debounce prevents parse storms |
| Path traversal via crafted file URIs | Tampering | vscode-uri handles URI parsing safely; never construct paths from raw URI strings |
| Diagnostic information disclosure | Information Disclosure | Diagnostics only contain file content the user already has; no external data exposure |

## Sources

### Primary (HIGH confidence)
- npm registry -- package versions verified 2026-04-25 (tree-sitter 0.25.0, vscode-languageserver 9.0.1, vscode-languageserver-textdocument 1.0.12, vscode-uri 3.1.0, esbuild 0.28.0, typescript 6.0.3)
- `.planning/research/ARCHITECTURE.md` -- Three-layer architecture, dual-parse pattern (Pattern 4), LSP over stdio (Pattern 3)
- `.planning/research/PITFALLS.md` -- Content-Length bytes (Pitfall 4), position encoding (Pitfall 5), macro Turing-completeness (Pitfall 7), diagnostic staleness (Pitfall 8), Windows stdio (Pitfall 4 mod)
- `.planning/research/STACK.md` -- Technology stack recommendations and version compatibility
- `tree-sitter-sas/grammar.js` -- Grammar node structures for macro_definition, do_block, macro_variable_reference, etc.
- `tree-sitter-sas/src/node-types.json` -- Complete list of named node types

### Secondary (MEDIUM confidence)
- LSP 3.17 specification (microsoft.github.io/language-server-protocol) -- Diagnostic, CodeAction, position encoding APIs
- tree-sitter npm documentation -- Parser class, parse method, SyntaxNode API
- `.planning/PROJECT.md` -- Project vision, constraints, best-effort macro handling

### Tertiary (LOW confidence)
- SAS VS Code extension (sassoftware/vscode-sas-extension) -- May inform linter rule patterns but not directly verified

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all package versions verified against npm registry 2026-04-25
- Architecture: HIGH -- patterns established in ARCHITECTURE.md and verified against LSP specification
- Pitfalls: HIGH -- sourced from PITFALLS.md research document and verified against LSP spec
- Grammar loading: MEDIUM -- tree-sitter npm version mismatch flagged as open question; needs Wave 0 validation

**Research date:** 2026-04-25
**Valid until:** 2026-05-25 (stable libraries, low churn expected)
