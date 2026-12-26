# sas-lsp-server

Language Server Protocol implementation for SAS. Used by [`zed-sas-lsp`](https://github.com/rajwanur/zed-sas-lsp) (Zed extension ID `sas`) and runnable standalone with any LSP editor over stdio.

## Capabilities

- **Diagnostics:** tree-sitter `ERROR`/`MISSING` parse diagnostics (with cascade suppression) and 9 semantic rules covering macro scoping, `%MEND` labels, unused parameters, unmatched `DO`/`%DO`/`SELECT`/GTL blocks, unbalanced `PROC`/`RUN`/`QUIT`, invalid per-PROC options, deprecated syntax, naming conventions, and unreachable statements.
- **Hover:** Markdown documentation for 423 PROCs, 197 keywords, 869 built-in and `%macro` functions, CALL routines, PROC statements/options, formats/informats, 71 automatic macro variables, workspace `%MACRO`/`%LET` symbols, macro-local variables (`%LOCAL`, `%DO`, `SQL INTO :var`, `CALL SYMPUT`), user `PROC FCMP` functions, and `DATA` step variables. Catalog docs automatically decode XML/HTML entities and strip raw syntax emphasis markers.
- **Code Actions:** 9 quick fixes for missing `;`, `END;`, `RUN;`, `QUIT;`, `%END;`/`%MEND;`, mismatched `%MEND` labels, unbalanced `PROC`/`RUN`, and undeclared macro variables (`%LOCAL`/`%LET`).
- **Navigation, Highlights, Folding & Symbols:** cross-file go-to-definition and find references (including unopened `.sas` files on disk) for macros, macro variables, datasets, libraries, `PROC FCMP` functions, and step-scoped `DATA` step variables; sigil-preserving rename (protecting `&SYS*` auto variables and built-in libraries `WORK`, `SASHELP`, `SASUSER`, `MAPS*`); `textDocument/documentHighlight` (`Read`/`Write`); `textDocument/foldingRange` (AST blocks, multi-line comments, `#region`/`#endregion`); `textDocument/documentSymbol`; and `workspace/symbol`.
- **Completion & Signature Help:** zone-aware completion with tiered `sortText` priority triggered on `&`, `%`, `(`, and `.` (incl. `SASDataSetOptions` inside `(...)`, `DATA`/`MACRO` JSON statements, and `customMacroRegistry` via `sas/setCustomMacros`) with lazy `completionItem/resolve`; signature help on `(` and `,` for built-in functions, `CALL` routines (30 routines), `%macro` functions, user `%MACRO` definitions, and custom macros.
- **Formatting:** document formatting, range formatting, and on-type formatting (`\n`, `;`) with CRLF-safe `=` alignment and verbatim `CARDS`/`DATALINES` blocks.
- **Workspace Watching:** `workspace/didChangeWatchedFiles` incremental index updates for `.sas` files.

## Building and Packaging

```bash
bun install --frozen-lockfile
bun run check          # tsc --noEmit
bun run test           # 20 suites, 416 tests
bun run build          # esbuild -> dist/server.js
bun run package        # creates ../sas-lsp-server.tar.gz for GitHub Releases
```

- [`esbuild.config.mjs`](esbuild.config.mjs) bundles TypeScript and all JS dependencies except `web-tree-sitter` into `dist/server.js` (ESM with a `createRequire` shim). `web-tree-sitter` stays external and loads `grammars/tree-sitter-sas.wasm` at runtime.
- `dist/server.js` is committed so local dev installs work without a build hook. Rebuild and commit it whenever TypeScript source files change.
- `bun run package` invokes `../scripts/package-lsp.mjs` to create a self-contained `sas-lsp-server.tar.gz` containing `dist/server.js`, `grammars/tree-sitter-sas.wasm`, `src/data/`, and `node_modules/web-tree-sitter/`. Tagged releases attach this archive to GitHub Releases for `src/lib.rs` to download automatically.

## Running Standalone

```bash
node dist/server.js --stdio
```

Position offsets automatically adapt to the encoding negotiated during `initialize` (`utf-8` or `utf-16`), translating Zed's UTF-8 columns cleanly to and from `web-tree-sitter`'s UTF-16 positions.

On `initialized`, the workspace is scanned for `.sas` files (ignoring hidden directories, `.git`, `node_modules`, `target`, `dist`, `build`, `.ts-cache`, `.venv`, and `__pycache__`).

## Source Layout

| File | Responsibility |
|------|----------------|
| `server.ts` | Entry point, LSP capabilities, encoding negotiation, workspace scan & watcher |
| `documents.ts` | Text sync, 500 ms debounced diagnostics, index updates |
| `diagnostics.ts` | Tree-sitter `ERROR`/`MISSING` extraction and cascade suppression |
| `semantic-linter.ts` | 9 semantic lint rules |
| `code-actions.ts` | 9 quick-fix providers |
| `hover.ts` | Context-aware hover provider |
| `doc-renderer.ts` | Entity/HTML sanitization, SAS Help Center URLs, and Markdown documentation rendering |
| `navigation.ts` | Definition, references, rename, document highlight, document & workspace symbols |
| `folding.ts` | AST block, multi-line comment, and `#region`/`#endregion` folding ranges |
| `custom-macros.ts` | Custom macro registry (`sas/setCustomMacros` / `initializationOptions.customMacros`) |
| `completion.ts` | Zone/trigger completion and lazy documentation resolution |
| `signature-help.ts` | Signature and active-parameter tracking |
| `formatting.ts` / `formatting-ontype.ts` | Document, range, and on-type formatting |
| `symbol-index.ts` | Case-insensitive workspace index (macros, params, globals, datasets, libraries, FCMP) |
| `catalog-provider.ts` / `catalogs.ts` | Adopted SAS JSON doc loader and curated catalog overlay |
| `analysis/ast-helpers.ts` | Half-open `findNodeAtPosition` and AST traversal helpers |
| `analysis/cursor-symbol.ts` | Syntactic cursor symbol classification and zone detection |
| `analysis/local-symbols.ts` | Macro-scope and `DATA` step / `FCMP` local variable resolution |
| `analysis/node-types.ts` | Grammar node types, symbol kinds, and diagnostic code constants |
| `analysis/proc-options.ts` | Per-PROC option validation |
| `analysis/scope-tracker.ts` | Macro scope stack |
| `utils/position.ts` | UTF-16 <-> UTF-8 position/range conversion |
| `utils/debounce.ts` | Diagnostic debounce helper |

## Test Suite

`bun run test` executes 20 suites (416 tests):

- `grammar-loading.test.ts`, `stress-conformance.test.ts`, `clinical-program.test.ts`, `query-files.test.ts`, `highlights.test.ts`
- `diagnostics.test.ts`, `linter.test.ts`, `proc-options.test.ts`, `code-actions.test.ts`
- `hover.test.ts`, `cursor-symbol.test.ts`, `navigation.test.ts`, `symbol-index.test.ts`, `completion.test.ts`, `signature-help.test.ts`, `catalog-provider.test.ts`
- `formatting.test.ts`, `formatting-ontype.test.ts`, `folding.test.ts`, `integration.test.ts`
