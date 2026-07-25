# sas-lsp-server

Language Server Protocol implementation for SAS. Provides diagnostics, navigation, completion, signature help, and formatting for SAS programs.

Used by the [zed-sas](https://github.com/rajwanur/zed-sas) Zed extension, but can also run standalone with any LSP-compatible editor.

## Server Capabilities

| Capability | Details |
|------------|---------|
| **Diagnostics** | Parse errors from tree-sitter plus 4 semantic rules: undeclared variables, %MEND label mismatches, unused macro parameters, unmatched DO/END blocks |
| **Code actions** | 7 quick fixes for common syntax errors |
| **Go to Definition** | Macros, data steps, PROC definitions |
| **Find References** | All usages of a symbol across the workspace |
| **Rename** | Rename macros, variables, and dataset references |
| **Completion** | 116 keywords, 20 PROCs, 98 built-in functions, macro variables (&name), library/dataset names |
| **Signature help** | Parameter hints for built-in functions and procedures |
| **Formatting** | Statement alignment and DO/END block indentation |
| **Document symbols** | Macro definitions, data steps, PROC steps, global statements |
| **Workspace symbols** | Full-text search across workspace symbol index |

## Building

```bash
npm install
npm run build
```

The build uses [esbuild](https://esbuild.github.io/) to bundle TypeScript into a single `dist/server.js`. The `web-tree-sitter` module is excluded from the bundle because it loads a WASM binary at runtime.

The grammar WASM is expected at `grammars/tree-sitter-sas.wasm` (relative to the server script). This file is included in the repository.

### Packaging: `dist/server.js` is committed

Unlike most build output, **`dist/server.js` is committed to the repository** and ships with the Zed extension package. There is no install-time build hook in `zed_extension_api 0.7.0`, so the built server must be present in the package. (The sourcemap `dist/server.js.map` stays gitignored — debug-only.)

**After editing any TypeScript in `src/`, re-run the build and commit the result:**

```bash
npm run build
git add lsp-server/dist/server.js
git commit -m "build(lsp): rebuild dist/server.js"
```

Forgetting this step means the extension runs stale server code. The extension crate (`src/lib.rs`) locates the server via `resolve_server_path()`: it walks up from the extension process's working directory and, at each ancestor, probes that directory plus its `installed/zed-sas` and `work/zed-sas` siblings for `lsp-server/dist/server.js`. Under Zed's wasm runtime, `current_dir` is the only reliable path signal (env vars come back empty, `current_exe` reflects the host); it points at the per-extension npm work dir, whose ancestors include the Zed extensions root, where `installed/zed-sas` is a symlink to the repo. This resolves correctly across dev extensions (symlinked to the repo), published extensions (extracted tarball), and the npm-work-dir cwd case, without any manual asset copying. It also installs `web-tree-sitter` into the extension's `node_modules` on first start.

> Note: if the server ever fails to load, the error message lists every path `resolve_server_path` examined, which pinpoints whether the issue is a missing build artifact or an unexpected Zed layout.

## Running Standalone

The server communicates over stdio, which is the standard transport for LSP:

```bash
node dist/server.js --stdio
```

To integrate with an editor, configure it to launch `node dist/server.js --stdio` as the language server command for `.sas` files.

## Configuration

The server has no external configuration file. Behavior is determined by client capabilities reported during the LSP initialization handshake.

### Workspace scanning

On initialization, the server scans the workspace root for `.sas` files and builds a symbol index. This index powers go-to-definition, find-references, rename, and workspace symbol search. The scan uses case-insensitive matching to handle SAS's case-insensitive identifier rules.

### Grammar loading

The tree-sitter WASM grammar is loaded once during server initialization. If the WASM file is missing or fails to load, the server will start but all tree-sitter-dependent features (diagnostics, navigation, completion, formatting) will be non-functional.

## Test Suite

Tests use [Vitest](https://vitest.dev/) and cover all major features:

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Type-check only
npm run check
```

| Test file | Tests |
|-----------|-------|
| `grammar-loading.test.ts` | WASM initialization, parse tree generation |
| `diagnostics.test.ts` | Parse error collection, error-to-diagnostic mapping |
| `linter.test.ts` | Semantic rules: undeclared vars, %MEND labels, unused params, DO/END matching |
| `code-actions.test.ts` | Quick fix generation for diagnostic codes |
| `completion.test.ts` | Keyword, PROC, function, macro variable, dataset completion |
| `signature-help.ts` | Function/procedure parameter hints |
| `navigation.test.ts` | Go-to-definition, references, rename, prepare-rename |
| `formatting.test.ts` | Statement alignment, DO/END indentation |
| `symbol-index.test.ts` | Workspace scanning, symbol lookup, case-insensitive matching |
| `integration.test.ts` | Full server lifecycle with request/response simulation |

## Source Files

| File | Purpose |
|------|---------|
| `server.ts` | Main entry point. Initializes the LSP connection, loads the grammar, registers request handlers. |
| `diagnostics.ts` | Walks the parse tree for ERROR nodes and publishes diagnostics. |
| `semantic-linter.ts` | Four semantic rules that analyze the AST beyond parse errors. |
| `code-actions.ts` | Maps diagnostic codes to quick fix code actions. |
| `navigation.ts` | Go-to-definition, find-references, prepare-rename, and rename handlers. |
| `completion.ts` | Completion provider with keyword, PROC, function, macro variable, and dataset sources. |
| `signature-help.ts` | Signature help provider for built-in functions and procedures. |
| `formatting.ts` | Document formatting provider with statement alignment and block indentation. |
| `documents.ts` | Document synchronization manager (open, change, close). |
| `catalogs.ts` | Static catalogs of 116 keywords, 20 PROCs, and 98 built-in functions. |
| `symbol-index.ts` | Workspace symbol index with case-insensitive Map-based lookup. |
| `analysis/ast-helpers.ts` | Tree traversal and node query utilities. |
| `analysis/node-types.ts` | Type definitions for tree-sitter node types. |
| `analysis/scope-tracker.ts` | Scope management with macro-local scope inheritance. |
| `utils/position.ts` | LSP position / tree-sitter byte offset conversion. |
| `utils/debounce.ts` | Debounce utility for diagnostics publishing. |

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `vscode-languageserver` | 9.0.1 | LSP protocol implementation (server side) |
| `vscode-languageserver-textdocument` | 1.0.12 | Text document synchronization |
| `vscode-uri` | 3.1.0 | URI parsing for file path handling |
| `web-tree-sitter` | 0.26.8 | Tree-sitter WASM bindings for parsing |
