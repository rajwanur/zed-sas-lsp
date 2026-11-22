# sas-lsp-server

Language Server Protocol implementation for SAS. Provides diagnostics, hover documentation, navigation, symbols, zone-aware completion, signature help, code actions, and formatting for SAS programs.

Used by the [zed-sas](https://github.com/rajwanur/zed-sas) Zed extension, and can also run standalone with any LSP-compatible editor.

## Server Capabilities

| Capability | Details |
|------------|---------|
| **Diagnostics** | Parse errors (`ERROR`/`MISSING` with cascade suppression) plus 9 semantic lint rules: undeclared macro vars (scope-isolated macros, `%GLOBAL`, `SQL INTO :var`, `CALL SYMPUT/SYMPUTX`, `%do` loop vars), `%MEND` labels, unused macro params, unmatched `DO`/`%DO`/`SELECT`/GTL blocks, unbalanced `PROC`/`RUN`/`QUIT`, invalid PROC options, deprecated syntax, naming checks, unreachable statements |
| **Hover** | Syntactic hover -> Markdown docs for 197 keywords, 423 PROCs, PROC statements/options, 869 built-in/macro functions, SAS formats/informats, automatic macro variables, and workspace `%MACRO`/`%LET` definitions |
| **Code actions** | 9 quick fixes covering `;`, `END;`, `RUN;`, `QUIT;`, `%END;`/`%MEND;`, `%MEND` label fixes, unbalanced `PROC`/`RUN`, and `%LOCAL`/`%LET` declarations |
| **Go to Definition** | Cross-file navigation for macros, macro variables, and parameters |
| **Find References** | Cross-file references (including unopened `.sas` files on disk) for macros, variables, datasets, and libraries |
| **Rename** | Workspace-wide sigil-preserving rename (`%`, `&`, trailing `.`, `%MEND` labels) with `&SYS*` guard |
| **Document & Workspace Symbols** | `textDocument/documentSymbol` outline and `workspace/symbol` index search |
| **Completion** | Zone-aware keyword/PROC/function/statement/option completion plus `&`, `%`, and `.` triggers (`resolveProvider: true`) |
| **Signature help** | Parameter hints on `(` and `,` for built-in functions, `%macro` functions, and user `%MACRO` definitions |
| **Formatting** | AST-aware document formatting, range formatting, and on-type formatting (`\n`, `;`) with CRLF-safe `=` alignment and verbatim `CARDS`/`DATALINES` |
| **Workspace watching** | `workspace/didChangeWatchedFiles` incremental index updates for `.sas` files |

## Building

```bash
bun install
bun run build
```

The build uses [esbuild](https://esbuild.github.io/) to bundle TypeScript into `dist/server.js` (ESM with `createRequire` shim). `web-tree-sitter` is kept external because it loads WASM at runtime.

The grammar WASM is expected at `grammars/tree-sitter-sas.wasm` (relative to the server script).

### Dev extension: local npm tarball + `BUILD_STAMP`

Zed runs the Rust extension (`src/lib.rs`) inside a WASI sandbox whose durable storage directory is the per-extension `node_modules/`. The extension resolves the host OS root via `zed::current_platform()` and installs `lsp-server/sas-lsp-server-0.1.0.tgz` via `zed::npm_install_package("sas-lsp-server", "file:<repo>/lsp-server/sas-lsp-server-0.1.0.tgz")`, gated by `BUILD_STAMP` (`node_modules/.sas-lsp-stamp`) so updates to `0.1.0` tarballs reinstall cleanly.

To rebuild and pack the tarball after changing server code or grammar WASM:

```bash
cd lsp-server
bun run check
bunx vitest run
bun run build          # rebuilds dist/server.js
npm pack               # produces sas-lsp-server-0.1.0.tgz
```

If reinstalling over a prior Zed work dir, bump `BUILD_STAMP` in `src/lib.rs`, rebuild `cargo build --target wasm32-wasip2 --release`, and reinstall the dev extension in Zed.

## Running Standalone

```bash
node dist/server.js --stdio
```

## Configuration

Behavior adjusts dynamically to client capabilities (such as `utf-8` vs `utf-16` position encoding negotiation during `initialize`).

### Workspace scanning

On `initialized`, the server scans the workspace root for `.sas` files (skipping hidden dirs, `.git`, `node_modules`, `target`, `dist`, `build`, `.ts-cache`, `.venv`, `__pycache__`) and builds the case-insensitive symbol index, kept current via document events and `didChangeWatchedFiles`.

## Test Suite

19 Vitest suites (**365 tests**):

```bash
bun run check          # TypeScript check (tsc --noEmit)
bunx vitest run        # Run all 19 suites (365 tests)
bun run test:watch     # Watch mode
```

| Test file | Coverage |
|-----------|----------|
| `grammar-loading.test.ts` | WASM init, parse tree generation, error recovery |
| `stress-conformance.test.ts` | Conformance across `s-test/01`–`13` real/stress programs |
| `clinical-program.test.ts` | ADaM clinical program (`test3.sas`) parse & semantic audit |
| `query-files.test.ts` | Real `web-tree-sitter` `new Query(...)` compilation for all 6 `.scm` files |
| `highlights.test.ts` | Token highlight assertions inside `%MACRO`, PROCs, GTL, FCMP |
| `diagnostics.test.ts` | Syntax diagnostic mapping and cascade suppression |
| `linter.test.ts` | Semantic rules: scoping, `%GLOBAL`, `SQL INTO`, `CALL SYMPUT`, blocks, `%MEND` |
| `proc-options.test.ts` | Per-PROC option validation and dataset option exclusions |
| `code-actions.test.ts` | Quick-fix code actions |
| `completion.test.ts` | Zone-aware, `&`, `%`, `.`, and PROC option completion |
| `cursor-symbol.test.ts` | Syntactic cursor symbol classification |
| `hover.test.ts` | Markdown hover rendering |
| `signature-help.test.ts` | Parameter hints for functions, `%macro` functions, and user macros |
| `navigation.test.ts` | Go-to-definition, cross-file references, rename, document/workspace symbols |
| `formatting.test.ts` | Indentation, CRLF-safe `=` alignment, range formatting, verbatim `CARDS` |
| `formatting-ontype.test.ts` | On-type formatting (`\n`, `;`) |
| `symbol-index.test.ts` | Case-insensitive workspace index updates |
| `catalog-provider.test.ts` | SAS documentation JSON catalog loading and overlay merge |
| `integration.test.ts` | Full LSP server pipeline integration |

## Source Files

| File | Purpose |
|------|---------|
| `server.ts` | LSP entry point, capabilities, workspace scan, file watcher, encoding setup |
| `documents.ts` | Document synchronization and debounced diagnostic/index updates |
| `diagnostics.ts` | Tree-sitter `ERROR`/`MISSING` diagnostic collection and suppression |
| `semantic-linter.ts` | 9 semantic lint rules |
| `code-actions.ts` | Quick-fix action providers |
| `hover.ts` / `doc-renderer.ts` | Context-aware Markdown hover documentation |
| `navigation.ts` | Definition, references, rename, `DocumentSymbol`, `WorkspaceSymbol` |
| `completion.ts` | Zone-aware completion provider and lazy documentation resolve |
| `signature-help.ts` | Signature and active parameter help |
| `formatting.ts` / `formatting-ontype.ts` | Document, range, and on-type formatting |
| `symbol-index.ts` | Case-insensitive workspace symbol index |
| `catalog-provider.ts` / `catalogs.ts` | Adopted SAS docs + curated catalogs |
| `analysis/ast-helpers.ts` | Tree traversal and macro scope helpers |
| `analysis/cursor-symbol.ts` | Syntactic cursor classification |
| `analysis/node-types.ts` | Grammar node type and diagnostic code constants |
| `analysis/proc-options.ts` | Per-PROC option lookup and validation |
| `analysis/scope-tracker.ts` | Nested macro scope tracking |
| `utils/position.ts` | UTF-16 / UTF-8 position and range conversion |
| `utils/debounce.ts` | Diagnostic debounce timer |

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `vscode-languageserver` | 9.0.1 | LSP protocol server runtime |
| `vscode-languageserver-textdocument` | 1.0.12 | Text document sync |
| `vscode-uri` | 3.1.0 | Cross-platform URI / file path conversion |
| `web-tree-sitter` | 0.26.8 | Tree-sitter WASM bindings |
