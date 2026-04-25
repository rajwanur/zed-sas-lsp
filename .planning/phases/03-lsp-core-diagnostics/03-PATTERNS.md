# Phase 3: LSP Core & Diagnostics - Pattern Map

**Mapped:** 2026-04-25
**Files analyzed:** 15 new/modified files
**Analogs found:** 8 / 15

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `lsp-server/package.json` | config | N/A | `tree-sitter-sas/package.json` | partial (same ecosystem, different purpose) |
| `lsp-server/tsconfig.json` | config | N/A | none | no-analog |
| `lsp-server/src/server.ts` | controller | request-response | `src/lib.rs` (extension entry point) | role-match (both are entry points) |
| `lsp-server/src/connection.ts` | service | request-response | none (delegated to vscode-languageserver) | no-analog |
| `lsp-server/src/documents.ts` | service | event-driven | none (delegated to vscode-languageserver-textdocument) | no-analog |
| `lsp-server/src/diagnostics.ts` | service | transform | `tree-sitter-sas/grammar.js` error recovery structure | data-flow-match |
| `lsp-server/src/linter.ts` | service | transform | `tree-sitter-sas/src/node-types.json` (node structure for rule traversal) | data-flow-match |
| `lsp-server/src/code-actions.ts` | controller | request-response | none (LSP CodeAction pattern from RESEARCH.md) | no-analog |
| `lsp-server/src/analysis/sas-ast.ts` | model | transform | `tree-sitter-sas/src/node-types.json` | exact (maps same types) |
| `lsp-server/src/utils/position.ts` | utility | transform | none (LSP encoding pattern) | no-analog |
| `lsp-server/src/utils/debounce.ts` | utility | event-driven | none (standard debounce) | no-analog |
| `lsp-server/esbuild.config.mjs` | config | N/A | none | no-analog |
| `src/lib.rs` (modified) | controller | request-response | `src/lib.rs` (current) | exact (modify existing) |
| `lsp-server/tests/diagnostics.test.ts` | test | N/A | `tree-sitter-sas/test/corpus/error_recovery.txt` | role-match |
| `lsp-server/tests/linter.test.ts` | test | N/A | `tree-sitter-sas/test/corpus/macro_language.txt` | role-match |

## Pattern Assignments

### `lsp-server/package.json` (config)

**Analog:** `tree-sitter-sas/package.json`

**Base structure** (full file):
```json
{
  "name": "tree-sitter-sas",
  "version": "0.1.0",
  "description": "SAS grammar for tree-sitter",
  "main": "bindings/node.js",
  "types": "bindings/node.d.ts",
  "keywords": ["parser", "sas", "tree-sitter"],
  "license": "Apache-2.0",
  "dependencies": {
    "node-addon-api": "^8.0.0"
  },
  "peerDependencies": {
    "tree-sitter": "^0.26.0"
  },
  "peerDependenciesMeta": {
    "tree-sitter": { "optional": true }
  },
  "devDependencies": {
    "tree-sitter-cli": "^0.26.0"
  },
  "tree-sitter": [
    { "scope": "source.sas", "file-types": ["sas"] }
  ]
}
```

**Deviation for LSP server:** Replace `dependencies` with `vscode-languageserver`, `vscode-languageserver-textdocument`, `vscode-uri`, `tree-sitter`. Replace `devDependencies` with `typescript`, `@types/node`, `esbuild`. Add `scripts` block for `build`, `test`, `watch`. No `tree-sitter` or `peerDependencies` sections. License field follows same Apache-2.0.

---

### `lsp-server/tsconfig.json` (config)

**No analog.** Use RESEARCH.md standard stack: TypeScript 6.0.3, target ES2022, module NodeNext, strict mode. No existing TypeScript config in the repo to copy from.

---

### `lsp-server/src/server.ts` (controller, request-response)

**Analog:** `src/lib.rs` (Rust extension entry point)

**Current entry point pattern** (`src/lib.rs`, full file):
```rust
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
        _worktree: &Worktree,
    ) -> Result<zed::Command> {
        // Phase 3+: Return Node.js LSP server command
        Err("SAS LSP server not yet available".into())
    }
}

zed::register_extension!(SasExtension);
```

**Pattern to follow:** Both files are entry points that (1) initialize the system, (2) wire up handlers/callbacks, (3) delegate to libraries for the heavy lifting. The Rust entry uses `zed::register_extension!`; the LSP entry uses `connection.listen()`. Both are thin orchestrators.

**RESEARCH.md Pattern 1 (LSP Server Lifecycle) is the authoritative template for this file:**
```typescript
// Source: RESEARCH.md Pattern 1, vscode-languageserver API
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
    const positionEncodings = params.capabilities.general?.positionEncodings;
    const encoding = positionEncodings?.includes("utf-8") ? "utf-8" : "utf-16";

    return {
        capabilities: {
            textDocumentSync: TextDocumentSyncKind.Incremental,
            codeActionProvider: true,
            publishDiagnostics: {
                versionSupport: true,
            },
        },
    } as InitializeResult;
});

connection.listen();
documents.listen(connection);
```

---

### `lsp-server/src/connection.ts` (service, request-response)

**No direct analog.** This module wraps `vscode-languageserver` connection setup. Follow the same separation-of-concerns pattern as `src/lib.rs` (thin orchestrator that delegates to `zed_extension_api`).

**RESEARCH.md Pattern 1 provides the canonical connection setup:**
- `createConnection(ProposedFeatures.all)` for the JSON-RPC connection
- Connection listens on stdin/stdout (handled by vscode-languageserver)
- No custom Content-Length parsing (PITFALLS.md Pitfall 4)

---

### `lsp-server/src/documents.ts` (service, event-driven)

**No direct analog.** Wraps `vscode-languageserver-textdocument` for document tracking plus tree-sitter parse tree caching.

**RESEARCH.md Pattern 5 (Debounced Diagnostic Pipeline) shows the document event wiring:**
```typescript
const pendingVersions = new Map<string, number>();
let debounceTimer: NodeJS.Timeout | undefined;

documents.onDidChangeContent((change) => {
    const version = change.document.version;
    pendingVersions.set(change.document.uri, version);

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        const uri = change.document.uri;
        const currentVersion = pendingVersions.get(uri);
        if (currentVersion !== version) return;

        const text = change.document.getText();
        const tree = parser.parse(text);
        const syntaxDiags = collectErrors(tree.rootNode);
        const semanticDiags = lintSemantic(tree.rootNode);

        connection.sendDiagnostics({
            uri,
            version,
            diagnostics: [...syntaxDiags, ...semanticDiags],
        });
    }, 500);
});
```

This module should encapsulate: document manager, parser instance, parse tree cache (Map<uri, Tree>), version tracking, and debounce timer.

---

### `lsp-server/src/diagnostics.ts` (service, transform)

**Analog:** `tree-sitter-sas/grammar.js` (error recovery structure)

The grammar defines error recovery behavior via `extras` (whitespace and block comments) at lines 18-21:
```javascript
extras: $ => [
    /\s/,
    $.block_comment,
],
```

And `source_file` at line 158 uses `repeat($._top_level_item)` which means tree-sitter produces ERROR/MISSING nodes for invalid syntax rather than failing.

**RESEARCH.md Pattern 2 (Tree-sitter Error Node Walking) is the authoritative template:**
```typescript
import Parser from "tree-sitter";

function collectErrors(rootNode: Parser.SyntaxNode): Diagnostic[] {
    const diagnostics: Diagnostic[] = [];

    function walk(node: Parser.SyntaxNode): void {
        if (node.isError) {
            const msg = deriveErrorMessage(node);
            diagnostics.push({
                severity: DiagnosticSeverity.Error,
                range: nodeToRange(node),
                message: msg,
                source: "sas",
                code: "sas.syntax.error",
            });
            return; // D-07: suppress cascading
        }
        if (node.isMissing) {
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

**Key node structure for error detection** (`tree-sitter-sas/grammar.js` line 156-170):
```javascript
source_file: $ => repeat($._top_level_item),

_top_level_item: $ => choice(
    $.data_step,
    $.proc_step,
    $.macro_definition,
    $.global_statement,
    $.macro_let_statement,
    $.macro_global_statement,
    $.macro_local_statement,
    $.line_comment,
    $.macro_comment,
),
```

ERROR nodes appear when input does not match any `_top_level_item`. MISSING nodes appear when an expected sub-token is absent (e.g., MISSING `";"`).

---

### `lsp-server/src/linter.ts` (service, transform)

**Analog:** `tree-sitter-sas/src/node-types.json` (defines all AST node structures the linter traverses)

**Critical node structures from node-types.json:**

`macro_definition` (lines 1652-1687) -- for %MEND label checking and unused parameter detection:
```json
{
    "type": "macro_definition",
    "named": true,
    "fields": {
        "name": { "multiple": true, "required": true, "types": [{"type": "identifier", "named": true}] },
        "params": { "multiple": false, "required": false, "types": [{"type": "macro_parameters", "named": true}] }
    },
    "children": { "multiple": true, "required": false, "types": [{"type": "statement", "named": true}] }
}
```

`macro_parameter` (lines 1914-1938) -- for extracting param names:
```json
{
    "type": "macro_parameter",
    "named": true,
    "fields": {
        "default": { "multiple": false, "required": false, "types": [{"type": "macro_parameter_default", "named": true}] },
        "name": { "multiple": false, "required": true, "types": [{"type": "identifier", "named": true}] }
    }
}
```

`macro_let_statement` (lines 1874-1897) -- for scope tracking:
```json
{
    "type": "macro_let_statement",
    "named": true,
    "fields": {
        "name": { "multiple": false, "required": true, "types": [{"type": "identifier", "named": true}] },
        "value": { "multiple": false, "required": true, "types": [{"type": "macro_expression", "named": true}] }
    }
}
```

`macro_variable_reference` (lines 2010-2023) -- for undeclared variable detection:
```json
{
    "type": "macro_variable_reference",
    "named": true,
    "fields": {
        "name": { "multiple": false, "required": true, "types": [{"type": "identifier", "named": true}] }
    }
}
```

`do_block` (lines 840-858) -- for unmatched DO/END:
```json
{
    "type": "do_block",
    "named": true,
    "fields": {},
    "children": { "multiple": true, "required": false, "types": [{"type": "expression", "named": true}, {"type": "statement", "named": true}] }
}
```

`macro_do_block` (lines 1688-1709) -- for unmatched %DO/%END:
```json
{
    "type": "macro_do_block",
    "named": true,
    "fields": {},
    "children": { "multiple": true, "required": false, "types": [{"type": "identifier", "named": true}, {"type": "macro_expression", "named": true}, {"type": "statement", "named": true}] }
}
```

**Grammar source for macro_definition** (`grammar.js` lines 397-406):
```javascript
macro_definition: $ => seq(
    alias($._macro_keyword, '%macro'),
    field('name', $.identifier),
    optional(field('params', $.macro_parameters)),
    ';',
    repeat(choice($.statement, $.macro_statement)),
    alias($._mend_keyword, '%mend'),
    optional(field('name', $.identifier)),
    ';'
),
```

Note: The grammar allows an optional `field('name', $.identifier)` after `%mend` -- the linter must check if this second name matches the opening `%macro` name.

**Grammar source for macro_variable_reference** (`grammar.js` line 1212):
```javascript
macro_variable_reference: $ => seq('&', field('name', $.identifier)),
```

**RESEARCH.md Pattern 3 (Semantic Linter Scope Tracking) is the authoritative template for this file.**

---

### `lsp-server/src/code-actions.ts` (controller, request-response)

**No direct analog in codebase.** Follow RESEARCH.md Pattern 4 (Code Action with Diagnostic Linkage).

```typescript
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
    }

    return actions;
});
```

**Pattern:** Each code action is a switch/map on `diag.code` string. Code codes follow `sas.{syntax|semantic}.{specific-error}` naming convention from RESEARCH.md. Each action creates a `CodeAction` with `kind: CodeActionKind.QuickFix`, linked to the triggering diagnostic via `diagnostics: [diag]`, with a `WorkspaceEdit` containing the fix.

---

### `lsp-server/src/analysis/sas-ast.ts` (model, transform)

**Analog:** `tree-sitter-sas/src/node-types.json` (exact mapping)

This file defines TypeScript constants and types that mirror the grammar's node types. It centralizes the string constants so grammar changes only require updating this one file (ARCHITECTURE.md Anti-Pattern 4).

**Source data** (`tree-sitter-sas/src/node-types.json`):
- `source_file` -- root node, contains top-level items
- `data_step`, `proc_step` -- top-level step constructs
- `macro_definition` -- fields: name (identifier), params (macro_parameters)
- `macro_parameters` -- children: macro_parameter
- `macro_parameter` -- fields: name (identifier), default (macro_parameter_default)
- `macro_let_statement` -- fields: name (identifier), value (macro_expression)
- `macro_variable_reference` -- field: name (identifier)
- `macro_do_block` -- children: identifier, macro_expression, statement
- `do_block` -- children: expression, statement
- `macro_global_statement`, `macro_local_statement` -- for scope tracking
- `block_comment`, `line_comment`, `macro_comment` -- comment nodes

**RESEARCH.md "SAS Grammar Key Node Types for Linting" section provides the template:**
```typescript
const NODE_TYPES = {
    source_file: "source_file",
    data_step: "data_step",
    proc_step: "proc_step",
    macro_definition: "macro_definition",
    macro_parameters: "macro_parameters",
    macro_parameter: "macro_parameter",
    macro_let_statement: "macro_let_statement",
    macro_variable_reference: "macro_variable_reference",
    macro_do_block: "macro_do_block",
    macro_global_statement: "macro_global_statement",
    macro_local_statement: "macro_local_statement",
    do_block: "do_block",
    statement: "statement",
} as const;
```

---

### `lsp-server/src/utils/position.ts` (utility, transform)

**No analog.** Pure utility for converting between tree-sitter's 0-indexed byte positions and LSP's Position type. Per D-19, negotiate UTF-8 vs UTF-16 during initialize.

**Pattern:** Tree-sitter returns `startPosition`/`endPosition` as `{row, column}` (0-indexed, byte-offset for column). LSP `Position` is `{line, character}` (0-indexed). For UTF-8, column == character. For UTF-16, must count UTF-16 code units.

---

### `lsp-server/src/utils/debounce.ts` (utility, event-driven)

**No analog.** Standard debounce utility. RESEARCH.md Pattern 5 shows the inline debounce pattern; extract into a reusable function.

---

### `lsp-server/esbuild.config.mjs` (config)

**No analog.** RESEARCH.md provides the template:

```typescript
import { build } from "esbuild";

await build({
    entryPoints: ["src/server.ts"],
    bundle: true,
    platform: "node",
    target: "node20",
    outfile: "dist/server.js",
    external: ["tree-sitter"],  // native module cannot be bundled
});
```

---

### `src/lib.rs` (modified, controller, request-response)

**Analog:** `src/lib.rs` itself (modify existing)

**Current state** (full file):
```rust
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
        _worktree: &Worktree,
    ) -> Result<zed::Command> {
        // Phase 3+: Return Node.js LSP server command
        Err("SAS LSP server not yet available".into())
    }
}

zed::register_extension!(SasExtension);
```

**Target state** (from RESEARCH.md "Rust Extension Update" and ARCHITECTURE.md Pattern 1):
```rust
fn language_server_command(
    &mut self,
    _language_server_id: &LanguageServerId,
    worktree: &Worktree,
) -> Result<zed::Command> {
    let path = worktree.which("node").ok_or("node not found in PATH")?;
    let server_path = "lsp-server/dist/server.js";
    Ok(zed::Command {
        command: path,
        args: vec![server_path.to_string(), "--stdio".to_string()],
        env: Default::default(),
    })
}
```

Changes: (1) Remove underscore from `_worktree` parameter, (2) Replace error return with `worktree.which("node")` lookup, (3) Return `zed::Command` pointing to bundled LSP server.

---

### `lsp-server/tests/diagnostics.test.ts` (test)

**Analog:** `tree-sitter-sas/test/corpus/error_recovery.txt` (test structure pattern)

**Test pattern from existing grammar tests:** Tree-sitter corpus tests use a header/body/assertion format:
```
================================================================================
Test name
================================================================================
source code here
--------------------------------------------------------------------------------
(expected parse tree)
```

**Deviation for LSP tests:** Use vitest (Claude's discretion per CONTEXT.md) with describe/it blocks. Test SAS source strings, parse them, run diagnostics, assert on Diagnostic arrays. Pattern:

```typescript
import { describe, it, expect } from "vitest";
import { collectErrors } from "../src/diagnostics.js";

describe("diagnostics", () => {
    it("detects missing semicolon", () => {
        const tree = parser.parse("data a\nrun;");
        const diags = collectErrors(tree.rootNode);
        expect(diags).toHaveLength(1);
        expect(diags[0].code).toBe("sas.syntax.missing-semicolon");
        expect(diags[0].severity).toBe(DiagnosticSeverity.Error);
    });
});
```

---

### `lsp-server/tests/linter.test.ts` (test)

**Analog:** `tree-sitter-sas/test/corpus/macro_language.txt` (macro test patterns)

Same test structure as diagnostics.test.ts but for semantic linter rules. Test macro_definition parsing, scope tracking, %MEND label matching, unused parameter detection, DO/END matching.

---

## Shared Patterns

### Extension Entry Point
**Source:** `src/lib.rs`
**Apply to:** `lsp-server/src/server.ts` (both are thin orchestrators)

Pattern: Struct/module initialization, delegate to library, register callbacks. Rust uses `impl zed::Extension` + `register_extension!`; TypeScript uses `createConnection` + `connection.listen()`.

### Node Type Constants
**Source:** `tree-sitter-sas/src/node-types.json`
**Apply to:** `lsp-server/src/analysis/sas-ast.ts`, `lsp-server/src/linter.ts`, `lsp-server/src/diagnostics.ts`

All AST traversal in the LSP server uses node type strings that must match the grammar. Centralize in `sas-ast.ts` as `const` objects to avoid Anti-Pattern 4 (hardcoding node type strings throughout the codebase).

Key fields accessed via `childForFieldName()`:
- `macro_definition`: `name` (identifier), `params` (macro_parameters)
- `macro_parameter`: `name` (identifier), `default` (macro_parameter_default)
- `macro_let_statement`: `name` (identifier), `value` (macro_expression)
- `macro_variable_reference`: `name` (identifier)

### Diagnostic Code Convention
**Source:** RESEARCH.md "Diagnostic Code Naming Convention"
**Apply to:** `lsp-server/src/diagnostics.ts`, `lsp-server/src/linter.ts`, `lsp-server/src/code-actions.ts`

All diagnostic codes follow `sas.{category}.{specific}` pattern:
- Syntax errors: `sas.syntax.error`, `sas.syntax.missing-semicolon`, `sas.syntax.missing-run`, `sas.syntax.missing-end`, `sas.syntax.unclosed-construct`
- Semantic warnings: `sas.semantic.undeclared-variable`, `sas.semantic.missing-mend-label`, `sas.semantic.unused-param`, `sas.semantic.unmatched-do`, `sas.semantic.unmatched-end`

### Error Severity Convention
**Source:** CONTEXT.md D-12
**Apply to:** `lsp-server/src/diagnostics.ts`, `lsp-server/src/linter.ts`

- Syntax errors from tree-sitter ERROR/MISSING nodes: `DiagnosticSeverity.Error`
- Semantic linter warnings: `DiagnosticSeverity.Warning` (always, per D-12 -- false positives are more damaging than missed warnings)

### Debounce + Version Guard
**Source:** RESEARCH.md Pattern 5
**Apply to:** `lsp-server/src/documents.ts`, `lsp-server/src/utils/debounce.ts`

Every document change triggers a 500ms debounced re-parse (D-16). Before publishing diagnostics, check document version to discard stale results (D-17).

## No Analog Found

Files with no close match in the codebase (planner should use RESEARCH.md patterns instead):

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `lsp-server/tsconfig.json` | config | N/A | No TypeScript config exists in repo; use RESEARCH.md Standard Stack values (target ES2022, module NodeNext, strict) |
| `lsp-server/src/connection.ts` | service | request-response | Entirely delegated to vscode-languageserver; no custom JSON-RPC code needed. Use RESEARCH.md Pattern 1 |
| `lsp-server/src/documents.ts` | service | event-driven | Wraps vscode-languageserver-textdocument; no existing document manager in repo. Use RESEARCH.md Pattern 5 |
| `lsp-server/src/code-actions.ts` | controller | request-response | No code action pattern exists. Use RESEARCH.md Pattern 4 |
| `lsp-server/src/utils/position.ts` | utility | transform | No position conversion code exists. Use LSP 3.17 spec for UTF-8/UTF-16 handling per D-19 |
| `lsp-server/src/utils/debounce.ts` | utility | event-driven | No debounce utility exists. Standard implementation; see RESEARCH.md Pattern 5 for the inline pattern to extract |
| `lsp-server/esbuild.config.mjs` | config | N/A | No bundler config exists. Use RESEARCH.md "esbuild Configuration" template |

## Metadata

**Analog search scope:** `src/`, `tree-sitter-sas/`, `languages/sas/`, `extension.toml`, `Cargo.toml`
**Files scanned:** 18 (lib.rs, extension.toml, Cargo.toml, package.json, grammar.js, node-types.json, config.toml, 6 .scm files, 14 test corpus files)
**Pattern extraction date:** 2026-04-25
