# Developer Guide

This document covers the architecture, repository layout, test suite, and build/release workflow for the `sas` Zed extension (`zed-sas-lsp`). For end-user setup and feature overview, see [`README.md`](README.md).

## Architecture

SAS code is parsed in two places using the same grammar definition:

1. **Editor side:** Zed clones and compiles the grammar repository pinned in [`extension.toml`](extension.toml) (`https://github.com/rajwanur/tree-sitter-sas`) to native code, then runs the query files under [`languages/sas/`](languages/sas/config.toml).
2. **LSP side:** [`lsp-server/`](lsp-server/README.md) loads the compiled WASM build of that grammar (`lsp-server/grammars/tree-sitter-sas.wasm`) through `web-tree-sitter` to drive diagnostics, hover, navigation, completion, signature help, and formatting.

Both sides need to stay on the same commit of `tree-sitter-sas` so AST node types expected by queries and TypeScript analyzers match what Zed parses.

### Rust Extension Wrapper (`src/lib.rs`)

Zed executes extensions inside a WASI sandbox (`wasm32-wasip2`) whose working directory is isolated to `.../Zed/extensions/work/sas/`. [`src/lib.rs`](src/lib.rs) resolves `dist/server.js` in the following order:

1. **Developer override (`ZED_SAS_LSP_PATH`):** if set in `worktree.shell_env()`, launches that path directly (useful when iterating on `lsp-server/dist/server.js` locally).
2. **GitHub Release bundle:** queries `zed::latest_github_release("rajwanur/zed-sas-lsp", ...)`, extracts `sas-lsp-server.tar.gz` into `sas-lsp-server-<version>/` inside the extension work dir if not already present, prunes older `sas-lsp-server-*` directories, and launches `<work_dir>/sas-lsp-server-<version>/dist/server.js`.
3. **Offline cached release fallback:** if GitHub is unreachable, reuses the newest `sas-lsp-server-*/dist/server.js` already present in the extension work dir.
4. **Local dev-extension fallback:** resolves `<extensions>/installed/sas/lsp-server/dist/server.js` via `worktree.shell_env()` and `zed::current_platform()` (Windows `%LOCALAPPDATA%\Zed\extensions`, macOS `~/Library/Application Support/Zed/extensions`, Linux `$XDG_DATA_HOME/zed/extensions` / `~/.local/share/zed/extensions`).

## Repository Layout

```
.
├── extension.toml                  # Zed manifest (id = "sas", grammar pin, LSP entry, snippets)
├── Cargo.toml / src/lib.rs         # Rust WASI wrapper
├── LICENSE / NOTICE                # MIT license + Apache-2.0 data attribution
├── snippets/sas.json               # SAS snippets
├── languages/sas/                  # config.toml + .scm queries (incl. injections.scm)
├── .github/workflows/              # CI and tagged Release automation
├── scripts/
│   ├── package-lsp.mjs             # Builds self-contained sas-lsp-server.tar.gz
│   └── extract-proc-option-keywords.mjs
├── lsp-server/
│   ├── esbuild.config.mjs          # Bundles src/server.ts -> dist/server.js (ESM)
│   ├── package.json / bun.lock
│   ├── dist/server.js              # Committed runtime bundle
│   ├── grammars/tree-sitter-sas.wasm
│   ├── src/
│   │   ├── server.ts               # LSP wiring, capability registration, workspace scan
│   │   ├── documents.ts            # Sync + 500 ms debounced diagnostic pipeline
│   │   ├── diagnostics.ts          # Syntax error extraction + cascade suppression
│   │   ├── semantic-linter.ts      # 9 semantic lint rules
│   │   ├── code-actions.ts         # 9 QuickFix providers
│   │   ├── hover.ts                # Context-aware hover handler
│   │   ├── doc-renderer.ts         # Entity/HTML sanitization + Markdown renderers + Help URLs
│   │   ├── completion.ts           # Zone/trigger completion + tiered ranking + resolve
│   │   ├── signature-help.ts       # Function, CALL routine, %macro func, and user/custom %macro hints
│   │   ├── navigation.ts           # Definition, references, rename, highlight, doc/workspace symbols
│   │   ├── folding.ts              # AST block, multi-line comment, and #region/#endregion folding
│   │   ├── custom-macros.ts        # Custom macro registry (sas/setCustomMacros / initializationOptions)
│   │   ├── formatting.ts           # Document & range formatting + '=' alignment
│   │   ├── formatting-ontype.ts    # On-type indentation (\n, ;)
│   │   ├── symbol-index.ts         # Case-insensitive workspace index (incl. FCMP, datasets, libs)
│   │   ├── catalog-provider.ts     # Runtime loader for server-data/ + pubsdata/ JSON
│   │   ├── catalogs.ts             # Curated overlay + catalog exports
│   │   ├── analysis/
│   │   │   ├── ast-helpers.ts      # Half-open findNodeAtPosition + scoped tree walkers
│   │   │   ├── cursor-symbol.ts    # Syntactic symbol classification + zone detection
│   │   │   ├── local-symbols.ts    # Macro-scope & DATA step / FCMP variable resolvers
│   │   │   ├── node-types.ts       # Grammar node names & diagnostic code constants
│   │   │   ├── proc-options.ts     # Per-PROC option lookup & validation
│   │   │   └── scope-tracker.ts    # Nested macro scope stack
│   │   ├── utils/
│   │   │   ├── debounce.ts
│   │   │   └── position.ts         # UTF-16 <-> UTF-8 LSP position/range conversion
│   │   └── data/                   # SAS docs JSON (server-data, pubsdata, proc-options)
│   └── tests/                      # 20 Vitest suites (426 tests) + fixtures/clinical-program.sas
├── grammars/
│   ├── sas/                        # Separate git clone of github.com/rajwanur/tree-sitter-sas (gitignored)
│   └── sas.wasm                    # Zed native grammar cache (gitignored)
└── s-test/                         # Real-world and stress SAS conformance programs (01–16)
```

## LSP Capabilities and Data

Registered in [`lsp-server/src/server.ts`](lsp-server/src/server.ts):

- `positionEncoding: "utf-16"`, `textDocumentSync` (`Incremental` via cached `DocumentStore` + `tree.edit()` + deterministic `tree.delete()`)
- `workspace.workspaceFolders` (multi-root), `workspace/didChangeConfiguration`, `workspace/didChangeWatchedFiles`, `window/workDoneProgress`
- `diagnosticProvider` (Pull Diagnostics: `textDocument/diagnostic` + `workspace/diagnostic` with `resultId` caching; push `publishDiagnostics` fallback), 15 configurable semantic lint rules with `DiagnosticTag` and `relatedInformation`
- `textDocument/hover` (incl. `FILENAME`, `IML_MODULE`, custom `FORMAT`, dataset column preview)
- `textDocument/completion` (`&`, `%`, `(`, `.`, returning `CompletionList` with `labelDetails`, optional snippets, `%INCLUDE` path completion, comment/string suppression, narrow contexts, scope-aware `&`, dataset columns) + Markdown `completionItem/resolve`
- `textDocument/signatureHelp` (`(`, `,`)
- `textDocument/definition`, `textDocument/references`, `textDocument/rename` (`prepareProvider: true`) — scope-safe for macro locals & complete across `FILENAME`, `FORMAT`, `TEMPLATE`, `IML_MODULE`, and dataset columns
- `textDocument/documentHighlight`, `textDocument/foldingRange`, `textDocument/documentLink` (incl. `FILENAME` fileref `%INCLUDE`), `textDocument/selectionRange`
- `textDocument/linkedEditingRange` (`%macro`/`%mend`, `START`/`FINISH`)
- `textDocument/inlayHint` (parameter names, long-block closing labels, opt-in types/macro values)
- `textDocument/prepareCallHierarchy`, `callHierarchy/incomingCalls`, `callHierarchy/outgoingCalls`
- `textDocument/documentColor`, `textDocument/colorPresentation`
- `textDocument/semanticTokens` (`full: { delta: true }`, `range: true`, `parameter` type + 5 modifiers)
- `textDocument/documentSymbol`, `workspace/symbol`
- `textDocument/codeAction` (`QuickFix`, `RefactorExtract`, `source.fixAll.sas`)
- `textDocument/formatting`, `textDocument/rangeFormatting`, `textDocument/onTypeFormatting` (`\n`, `;` block-closing dedent)
- `sas/setCustomMacros` notification + Zed `LspSettings` (`binary`, `initialization_options`, `settings`) and `CodeLabel` rendering in `src/lib.rs`

Catalog size loaded by [`catalogs.ts`](lsp-server/src/catalogs.ts): 197 keywords, 423 procedures, 869 functions, and 71 automatic macro variables.

## Build and Test

```bash
# Type-check, test, bundle, and package the LSP server
cd lsp-server
bun install --frozen-lockfile
bun run check
bun run test           # 30 suites, 475 tests
bun run build
bun run package        # creates ../sas-lsp-server.tar.gz

# Build and lint the Rust extension wrapper (from repo root)
cd ..
cargo clippy --target wasm32-wasip2 -- -D warnings
cargo build --target wasm32-wasip2 --release

# Grammar generation and corpus suite (when changing grammar rules)
cd grammars/sas
npx tree-sitter generate
CC=gcc npx tree-sitter test     # 273/273 passing
npx tree-sitter build --wasm
```

## Updating the Grammar or Queries

Follow these steps whenever modifying [`grammars/sas/`](https://github.com/rajwanur/tree-sitter-sas) or [`languages/sas/*.scm`](languages/sas/highlights.scm):

1. Make grammar changes in `grammars/sas/` (`grammar.js` or `src/scanner.c`) and add corpus cases under `grammars/sas/test/corpus/`.
2. Run `npx tree-sitter generate`, `CC=gcc npx tree-sitter test` (verify 273/273+ pass), and `npx tree-sitter build --wasm`.
3. Copy `grammars/sas/tree-sitter-sas.wasm` to `lsp-server/grammars/tree-sitter-sas.wasm`.
4. Commit in `grammars/sas/` (excluding temporary `.ts-cache/` or `log.html`) and push to `origin main`, then set `[grammars.sas].commit` in [`extension.toml`](extension.toml) to that commit hash.
5. Delete any cached `grammars/sas.wasm` so Zed compiles the new commit instead of reusing the old native parser.
6. Validate all queries and LSP code:
   ```bash
   cd lsp-server
   bun run check
   bun run test
   bun run build
   bun run package
   ```
7. Run `cargo clippy --target wasm32-wasip2 -- -D warnings` and `cargo build --target wasm32-wasip2 --release`, then test via **`zed: install dev extension`** in Zed.

### Query Notes

- **Do not apply `@preproc` across whole macro containers** (`macro_definition`, `macro_do_block`, `macro_if_statement`, `macro_else_clause`, `macro_let_statement`). Zed applies captures last-wins, and broad container captures wash out SAS syntax inside macro bodies. Capture macro keywords (`%macro`, `%do`, `%if`, `%mend`, etc.) and macro functions individually instead.
- Check new node or token names against `grammars/sas/src/node-types.json` and run `bun run test -- tests/query-files.test.ts tests/highlights.test.ts`. A single invalid node name in any `.scm` file disables the entire SAS language in Zed.

## Troubleshooting

Check `%LocalAppData%\Zed\logs\Zed.log` (or `~/.local/share/zed/logs/Zed.log`) when an install or server startup fails:

- **Grammar checkout failure in `grammars/sas/`:** Zed checks out the pinned commit inside `grammars/sas/`. Stash or clean uncommitted files there, or delete stale `grammars/sas.wasm` if Zed logs that compilation was skipped.
- **`Error loading highlights query` / `Invalid node type`:** mismatch between `languages/sas/*.scm` and the commit pinned in `extension.toml`. Run `query-files.test.ts` to catch unknown node names early.
- **LSP server startup or download issues:** verify `node` 20+ is available, check whether `sas-lsp-server-<version>/dist/server.js` exists in Zed's extension work directory, or set `ZED_SAS_LSP_PATH` to point directly at `lsp-server/dist/server.js` while developing locally.
