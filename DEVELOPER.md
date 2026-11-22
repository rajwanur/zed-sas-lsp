# Developer Guide

This document covers the architecture, repository layout, test suite, and build/release workflow for `zed-sas`. For end-user setup and feature overview, see [`README.md`](README.md).

## Architecture

SAS code is parsed in two places using the same grammar definition:

1. **Editor side:** Zed clones and compiles the grammar repository pinned in [`extension.toml`](extension.toml) (`https://github.com/rajwanur/tree-sitter-sas`) to native code, then runs the query files under [`languages/sas/`](languages/sas/config.toml).
2. **LSP side:** [`lsp-server/`](lsp-server/README.md) loads the compiled WASM build of that grammar (`lsp-server/grammars/tree-sitter-sas.wasm`, 5,228,791 bytes) through `web-tree-sitter` to drive diagnostics, hover, navigation, completion, signature help, and formatting.

Both sides need to stay on the same commit of `tree-sitter-sas` so AST node types expected by queries and TypeScript analyzers match what Zed parses.

### Rust Extension Wrapper (`src/lib.rs`)

Zed executes extensions inside a WASI sandbox (`wasm32-wasip2`) whose working directory is isolated to `.../Zed/extensions/work/zed-sas/`. Because host filesystem checks outside that directory fail inside WASI, [`src/lib.rs`](src/lib.rs) resolves the host path to the installed extension using `worktree.shell_env()` and `zed::current_platform()`:

- **Windows:** `%LOCALAPPDATA%\Zed\extensions\installed\zed-sas` (fallback `%USERPROFILE%\AppData\Local\...`)
- **macOS:** `$HOME/Library/Application Support/Zed/extensions/installed/zed-sas`
- **Linux:** `$XDG_DATA_HOME/zed/extensions/...` / `$HOME/.local/share/zed/extensions/...` (with `$XDG_CONFIG_HOME` / `~/.config` fallbacks)

On startup, `resolve_server_path`:
1. Reuses `node_modules/sas-lsp-server/dist/server.js` if present and matching `BUILD_STAMP` (`node_modules/.sas-lsp-stamp`).
2. Otherwise clears any stale extracted copy and invokes `zed::npm_install_package("sas-lsp-server", "file:<tarball>")` to unpack `lsp-server/sas-lsp-server-0.1.0.tgz`.
3. If `npm_install_package` fails (for instance, when offline or if the host `npm` CLI errors), falls back directly to `<installed>/zed-sas/lsp-server/dist/server.js` and launches it via `zed::node_binary_path()`.

## Repository Layout

```
.
├── extension.toml                  # Zed manifest (grammar pin, LSP entry, snippets)
├── Cargo.toml / src/lib.rs         # Rust WASI wrapper
├── snippets/sas.json               # SAS snippets
├── languages/sas/                  # config.toml + .scm queries
├── lsp-server/
│   ├── esbuild.config.mjs          # Bundles src/server.ts -> dist/server.js (ESM)
│   ├── package.json
│   ├── dist/server.js              # Committed runtime bundle
│   ├── grammars/tree-sitter-sas.wasm
│   ├── src/
│   │   ├── server.ts               # LSP wiring, capability registration, workspace scan
│   │   ├── documents.ts            # Sync + 500 ms debounced diagnostic pipeline
│   │   ├── diagnostics.ts          # Syntax error extraction + cascade suppression
│   │   ├── semantic-linter.ts      # 9 semantic lint rules
│   │   ├── code-actions.ts         # 9 QuickFix providers
│   │   ├── hover.ts                # Context-aware hover handler
│   │   ├── doc-renderer.ts         # Entity/HTML sanitization + Markdown renderers
│   │   ├── completion.ts           # Zone/trigger completion + resolve
│   │   ├── signature-help.ts       # Function, %macro func, and user %macro hints
│   │   ├── navigation.ts           # Definition, references, rename, doc/workspace symbols
│   │   ├── formatting.ts           # Document & range formatting + '=' alignment
│   │   ├── formatting-ontype.ts    # On-type indentation (\n, ;)
│   │   ├── symbol-index.ts         # Case-insensitive workspace index (incl. FCMP)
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
│   └── tests/                      # 19 Vitest suites (372 tests)
├── grammars/
│   ├── sas/                        # Separate git clone of github.com/rajwanur/tree-sitter-sas (gitignored)
│   └── sas.wasm                    # Zed native grammar cache (gitignored)
└── s-test/                         # Real-world and stress SAS conformance programs (01–13)
```

## LSP Capabilities and Data

Registered in [`lsp-server/src/server.ts`](lsp-server/src/server.ts):

- `textDocumentSync` (`Incremental`)
- `textDocument/publishDiagnostics` (syntax errors + 9 lint rules emitting 10 semantic codes)
- `textDocument/hover`
- `textDocument/completion` (`&`, `%`, `(`, `.`) + `completionItem/resolve`
- `textDocument/signatureHelp` (`(`, `,`)
- `textDocument/definition`, `textDocument/references`, `textDocument/rename` (`prepareProvider: true`)
- `textDocument/documentSymbol`, `workspace/symbol`
- `textDocument/codeAction` (9 quick fixes)
- `textDocument/formatting`, `textDocument/rangeFormatting`, `textDocument/onTypeFormatting` (`\n`, `;`)
- `workspace/didChangeWatchedFiles`

Catalog size loaded by [`catalogs.ts`](lsp-server/src/catalogs.ts): 197 keywords, 423 procedures, 869 functions, and 71 automatic macro variables.

## Build and Test

```bash
# Type-check, test, bundle, and pack the LSP server
cd lsp-server
bun install
bun run check
bunx vitest run        # 19 suites, 372 tests
bun run build
npm pack

# Build and lint the Rust extension wrapper (from repo root)
cd ..
cargo clippy --target wasm32-wasip2 -- -D warnings
cargo build --target wasm32-wasip2 --release

# Grammar generation and corpus suite (when changing grammar rules)
cd grammars/sas
npx tree-sitter generate
CC=gcc npx tree-sitter test     # 267/267 passing
npx tree-sitter build --wasm
```

## Updating the Grammar or Queries

Follow these steps whenever modifying [`grammars/sas/`](https://github.com/rajwanur/tree-sitter-sas) or [`languages/sas/*.scm`](languages/sas/highlights.scm):

1. Make grammar changes in `grammars/sas/` (`grammar.js` or `src/scanner.c`) and add corpus cases under `grammars/sas/test/corpus/`.
2. Run `npx tree-sitter generate`, `CC=gcc npx tree-sitter test` (verify 267/267+ pass), and `npx tree-sitter build --wasm`.
3. Copy `grammars/sas/tree-sitter-sas.wasm` to `lsp-server/grammars/tree-sitter-sas.wasm`.
4. Commit in `grammars/sas/` (excluding temporary `.ts-cache/` or `log.html`) and push to `origin main`, then set `[grammars.sas].commit` in [`extension.toml`](extension.toml) to that commit hash.
5. Delete any cached `grammars/sas.wasm` so Zed compiles the new commit instead of reusing the old native parser.
6. Validate all queries and LSP code:
   ```bash
   cd lsp-server
   bun run check
   bunx vitest run
   bun run build
   npm pack
   ```
7. Bump `BUILD_STAMP` in [`src/lib.rs`](src/lib.rs) so cached `node_modules/` extracts refresh, run `cargo build --target wasm32-wasip2 --release`, and run **`zed: install dev extension`** in Zed.

### Query Notes

- **Do not apply `@preproc` across whole macro containers** (`macro_definition`, `macro_do_block`, `macro_if_statement`, `macro_else_clause`, `macro_let_statement`). Zed applies captures last-wins, and broad container captures wash out SAS syntax inside macro bodies. Capture macro keywords (`%macro`, `%do`, `%if`, `%mend`, etc.) and macro functions individually instead.
- Check new node or token names against `grammars/sas/src/node-types.json` and run `bunx vitest run tests/query-files.test.ts tests/highlights.test.ts`. A single invalid node name in any `.scm` file disables the entire SAS language in Zed.

## Troubleshooting

Check `%LocalAppData%\Zed\logs\Zed.log` when an install or server startup fails:

- **Grammar checkout failure in `grammars/sas/`:** Zed checks out the pinned commit inside `grammars/sas/`. Stash or clean uncommitted files there, or delete stale `grammars/sas.wasm` if Zed logs that compilation was skipped.
- **`Error loading highlights query` / `Invalid node type`:** mismatch between `languages/sas/*.scm` and the commit pinned in `extension.toml`. Run `query-files.test.ts` to catch unknown node names early.
- **Stale server bundle or failing `npm install`:** verify `lsp-server/dist/server.js` was rebuilt, `BUILD_STAMP` in `src/lib.rs` matches, and `node` 20+ is on `PATH`. If the host `npm` fails, `src/lib.rs` automatically falls back to `installed/zed-sas/lsp-server/dist/server.js`.
