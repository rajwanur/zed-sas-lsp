# Developer Guide — zed-sas

> **Audience:** developers working **on** the extension. For using it, see the [README](README.md).

This document is the developer-facing reference: architecture, repository layout, build & test commands, grammar rollout procedure, implemented capability inventory, and conventions.

---

## Table of Contents

- [Architecture](#architecture)
- [Repository Layout](#repository-layout)
- [Build & Test](#build--test)
- [The Grammar Rollout Procedure](#the-grammar-rollout-procedure)
- [Capability Inventory](#capability-inventory)
- [Key Files](#key-files)
- [Conventions](#conventions)

---

## Architecture

Three decoupled layers share one grammar source of truth (the tree-sitter concrete syntax tree, CST):

```
Zed Editor Process
 ├── Rust/WASM extension wrapper  (src/lib.rs, zed_extension_api 0.7, wasm32-wasip2)
 │     • registers the grammar via extension.toml [grammars.sas] commit pin
 │     • language_server_command() → detects host OS via zed::current_platform(),
 │       installs local lsp-server/sas-lsp-server-0.1.0.tgz into node_modules/
 │       using BUILD_STAMP cache invalidation, and spawns Node --stdio
 │
 ├── Tree-sitter SAS grammar  (C, compiled by Zed from the pinned GitHub commit)
 │     • editor surface: highlights.scm, brackets.scm, indents.scm, folding.scm,
 │       outline.scm, textobjects.scm
 │
 └── Node.js/TypeScript LSP server  (lsp-server/, JSON-RPC over stdio, LSP 3.17)
       • web-tree-sitter@0.26.8 WASM at lsp-server/grammars/tree-sitter-sas.wasm (~4.99 MB)
       • LSP surface: diagnostics, hover, navigation, symbols, completion, signature help,
         code actions, document/range/on-type formatting
```

### The dual-parse model

SAS is parsed **twice**:

1. **Editor surface** — Zed compiles the grammar to C from the commit pinned in [`extension.toml`](extension.toml) and evaluates `languages/sas/*.scm`.
2. **LSP surface** — the TypeScript LSP server loads the matching WASM grammar via `web-tree-sitter` and parses documents for LSP features.

Both surfaces MUST point at the same commit of [`github.com/rajwanur/tree-sitter-sas`](https://github.com/rajwanur/tree-sitter-sas). Keeping them aligned is handled by [the grammar rollout procedure](#the-grammar-rollout-procedure).

### Architectural invariants

- **No LSP logic in the Rust sandbox** — `src/lib.rs` only handles OS-aware extension root resolution, `BUILD_STAMP`-guarded tarball installation, and Node spawning.
- **CST-driven analysis** — operate on tree-sitter AST/CST nodes (including dedicated `macro_call_statement`, `macro_function_call`, `proc_generic_step`, `proc_statement`, `proc_option_key`, `fcmp_*`, `gtl_define_block`, `select_statement`, and `sql_*` nodes).
- **Never attempt full macro expansion** — the macro processor is Turing-complete; static analysis treats `%MACRO` scopes, `%GLOBAL`/`%LOCAL`, `SQL INTO :var`, and `CALL SYMPUT`/`SYMPUTX` without runtime evaluation.
- **Centralize node-type strings** in `lsp-server/src/analysis/node-types.ts`.

### Local Tarball Delivery (`src/lib.rs`)

Because Zed runs Rust extensions inside a WASI sandbox whose durable storage directory is the per-extension `node_modules/`, `src/lib.rs` delivers `lsp-server/sas-lsp-server-0.1.0.tgz` via `zed::npm_install_package("sas-lsp-server", "file:<repo>/lsp-server/sas-lsp-server-0.1.0.tgz")`:

- `zed_extension_roots(shell_env)` calls `zed::current_platform()` to choose OS-specific extension roots (`Windows`: `%LOCALAPPDATA%\Zed\extensions` / `%USERPROFILE%\AppData\Local\Zed\extensions`; `Mac`: `~/Library/Application Support/Zed/extensions`; `Linux`: `$XDG_DATA_HOME/zed/extensions` -> `$HOME/.local/share/zed/extensions` -> `$XDG_CONFIG_HOME/zed/extensions` -> `$HOME/.config/zed/extensions`), ensuring Linux/macOS/Windows always check the right root first.
- `BUILD_STAMP` + `node_modules/.sas-lsp-stamp` ensure Zed reinstalls refreshed `0.1.0` tarballs whenever `BUILD_STAMP` is bumped, instead of sticking on a previously extracted copy in `node_modules/sas-lsp-server/`.

---

## Repository Layout

```
.
├── extension.toml              # Zed manifest: [grammars.sas] pin + LSP + snippets
├── Cargo.toml / src/lib.rs     # Rust/WASI extension wrapper
├── snippets/sas.json           # Zed snippets
│
├── languages/sas/              # Zed language config + tree-sitter queries
│   ├── config.toml             #   language descriptor (comments, brackets, tab_size)
│   ├── highlights.scm          #   token highlighting (base SAS, macro, PROC, SQL)
│   ├── brackets.scm            #   bracket pairs (( ), [ ], { })
│   ├── indents.scm             #   auto-indent anchors & outdents
│   ├── folding.scm             #   code-folding rules
│   ├── outline.scm             #   anchored editor outline entries
│   ├── injections.scm          #   placeholder
│   └── textobjects.scm         #   Vim text objects
│
├── lsp-server/                 # TypeScript LSP server
│   ├── package.json            #   deps: web-tree-sitter, vscode-languageserver, vitest, esbuild
│   ├── esbuild.config.mjs      #   bundles src/server.ts → dist/server.js (ESM + createRequire)
│   ├── src/                    #   server, feature modules, catalogs, pubsdata/server-data JSON
│   ├── grammars/tree-sitter-sas.wasm  # runtime WASM (5,228,791 bytes, ~4.99 MB)
│   ├── sas-lsp-server-0.1.0.tgz       # packed tarball delivered by src/lib.rs (gitignored)
│   └── tests/                  #   19 Vitest suites (365 tests)
│
├── grammars/
│   ├── sas/                    # CANONICAL grammar repo clone (gitignored; separate git repo
│   │                           # pushing to github.com/rajwanur/tree-sitter-sas)
│   └── sas.wasm                # Zed's local compiled cache (gitignored — delete to force recompile)
│
├── s-test/                     # real-world & stress conformance SAS corpus (01–13)
├── test.sas / test2.sas / test3.sas  # standalone SAS samples (test3.sas = ADaM clinical program)
├── DEVELOPER.md
├── CONTRIBUTING.md
├── PROJECT_RULES.md
└── README.md
```

### Grammar assets (important distinction)

| Path | Role | Edit directly? |
|------|------|----------------|
| `grammars/sas/` | Canonical standalone grammar git repo (`origin -> github.com/rajwanur/tree-sitter-sas`). `extension.toml` pins a commit here. | Edit `grammar.js` / `src/scanner.c` / `test/corpus/` here |
| `lsp-server/grammars/tree-sitter-sas.wasm` | Compiled runtime WASM (~4.99 MB) used by the LSP server & packed into `.tgz`. | Rebuild via `tree-sitter build --wasm` and copy here |
| `grammars/sas.wasm` | Zed's compiled native grammar cache (gitignored). | Delete before reinstalling the dev extension |

### LSP server module map (`lsp-server/src/`)

| File / Directory | Responsibility |
|------------------|----------------|
| `server.ts` | Entry point, LSP capability registration, UTF-8/UTF-16 negotiation, workspace scan & `onDidChangeWatchedFiles` |
| `documents.ts` | `TextDocuments` sync + debounced (500 ms) diagnostic pipeline & scope updates |
| `diagnostics.ts` | Parse error collection (`ERROR` / `MISSING`) with cascade suppression |
| `semantic-linter.ts` | 9 semantic lint rules (scope-isolated macros, `%GLOBAL`, `SQL INTO`, `CALL SYMPUT`, invalid PROC options, unbalanced blocks) |
| `code-actions.ts` | 9 `QuickFix` actions linked to SAS diagnostic codes |
| `hover.ts` / `doc-renderer.ts` | Syntactic cursor symbol hover -> Markdown documentation |
| `navigation.ts` | Definition, cross-file references (incl. unopened disk files), sigil-preserving rename, `DocumentSymbol`, `WorkspaceSymbol` |
| `completion.ts` | Zone-aware keyword/PROC/function/statement/option/`%`/`&`/`.` completion + lazy `completionItem/resolve` |
| `signature-help.ts` | Signature + active parameter tracking for functions, `%macro` functions, and user `%MACRO` definitions |
| `formatting.ts` / `formatting-ontype.ts` | AST-driven document, range, and on-type (`\n`, `;`) formatting with CRLF-safe `=` alignment and verbatim `CARDS` |
| `symbol-index.ts` | Case-insensitive `SymbolIndex` (macros, parameters, `%LET`/`%GLOBAL`/`%LOCAL`, datasets, libraries) |
| `catalog-provider.ts` / `catalogs.ts` | Loads adopted SAS JSON documentation + high-fidelity overlays (197 keywords, 423 PROCs, 869 functions, 71 auto-macro vars) |
| `analysis/` | `ast-helpers.ts`, `cursor-symbol.ts`, `node-types.ts`, `proc-options.ts`, `scope-tracker.ts` |
| `utils/` | `position.ts` (`web-tree-sitter` UTF-16 columns + optional UTF-8 conversion), `debounce.ts` |

---

## Build & Test

### Prerequisites

- **Bun** (`bun`) — JS package manager & script/test runner (`vitest`, `tsc`, `esbuild`).
- **Node.js 20+ & npm** — `node` runs `dist/server.js` (and standalone smoke tests); `npm pack` generates the Zed tarball.
- **Rust (`rustup`)** with `wasm32-wasip2` target (`rustup target add wasm32-wasip2`).
- **Windows grammar build tools:** `CC=gcc` (MinGW `gcc`) for native `tree-sitter test`; `tree-sitter build --wasm` uses `wasi-sdk`.

### Commands

```bash
# LSP server
cd lsp-server
bun install
bun run check          # tsc --noEmit (0 errors)
bunx vitest run        # 19 suites, 365 tests
bun run build          # esbuild -> dist/server.js
npm pack               # produces sas-lsp-server-0.1.0.tgz

# Zed extension wrapper (repo root)
cargo check --target wasm32-wasip2
cargo build --target wasm32-wasip2 --release

# Grammar (when modifying grammars/sas/)
cd grammars/sas
npx tree-sitter generate
CC=gcc npx tree-sitter test     # 267/267 passing
npx tree-sitter build --wasm    # builds tree-sitter-sas.wasm (~4.99 MB)
```

### Test suite (`lsp-server/tests/`)

19 Vitest suites (**365 tests, 0 skipped**):
- `grammar-loading.test.ts`, `stress-conformance.test.ts` (all `s-test/01`–`13` files passing), `clinical-program.test.ts` (`test3.sas`: 0 grammar errors, 0 undeclared macro refs)
- `query-files.test.ts` (real `web-tree-sitter` `new Query(...)` validation on all 6 `.scm` query files), `highlights.test.ts` (last-wins token highlight assertions inside `%MACRO`, PROCs, GTL, FCMP)
- `diagnostics.test.ts`, `linter.test.ts`, `proc-options.test.ts`, `code-actions.test.ts`
- `symbol-index.test.ts`, `navigation.test.ts`, `cursor-symbol.test.ts`, `hover.test.ts`
- `completion.test.ts`, `signature-help.test.ts`, `catalog-provider.test.ts`
- `formatting.test.ts`, `formatting-ontype.test.ts`, `integration.test.ts`

### Grammar corpus baseline

`CC=gcc npx tree-sitter test` inside `grammars/sas/` reports **267 / 267 parses passing (100%, 0 failures)** across base SAS, expressions, comments, strings, macro language, macro bodies, FCMP, error recovery, regression suite, and all PROC test suites.

---

## The Grammar Rollout Procedure

Whenever modifying `grammars/sas/grammar.js`, `grammars/sas/src/scanner.c`, or `languages/sas/*.scm`:

1. Edit inside `grammars/sas/` (never maintain a separate duplicate `tree-sitter-sas/` folder).
2. Regenerate, test, and build WASM inside `grammars/sas/`:
   ```bash
   npx tree-sitter generate
   CC=gcc npx tree-sitter test
   npx tree-sitter build --wasm
   ```
3. Copy WASM to the LSP server: `cp grammars/sas/tree-sitter-sas.wasm lsp-server/grammars/tree-sitter-sas.wasm`.
4. Commit inside `grammars/sas/` (clean of `.ts-cache/` and `log.html`) and push `git -C grammars/sas push origin main`.
5. Update `commit = "<NEW_HASH>"` under `[grammars.sas]` in `extension.toml`.
6. Delete Zed's stale compiled grammar cache if present: `rm -f grammars/sas.wasm`.
7. Validate all `.scm` queries and LSP tests:
   ```bash
   cd lsp-server && bun run check && bunx vitest run && bun run build && npm pack
   ```
8. If reinstalling over an existing Zed work dir, bump `BUILD_STAMP` in `src/lib.rs` and run `cargo build --target wasm32-wasip2 --release`, then run **`zed: install dev extension`** in Zed.

### Highlight-query rules

- **No broad container `@preproc` overrides:** Do not tag `(macro_definition)`, `(macro_do_block)`, `(macro_if_statement)`, `(macro_else_clause)`, `(macro_let_statement)`, etc. with container-wide captures that wash out inner DATA/PROC/expression highlighting. Capture individual macro keyword tokens and macro function names cleanly instead.
- **Verify node types exist** in `grammars/sas/src/node-types.json` before adding query patterns.
- **Validate query compilation** with `bunx vitest run tests/query-files.test.ts tests/highlights.test.ts` — `new Query(...)` catches any unknown node/token before Zed loads it.

---

## Capability Inventory

All capabilities registered in `lsp-server/src/server.ts`:

| Capability | Handler |
|------------|---------|
| `textDocumentSync` (`Incremental`) | `documents.ts` |
| `textDocument/publishDiagnostics` (push) | `documents.ts` (`diagnostics.ts` + `semantic-linter.ts`) |
| `textDocument/hover` | `hover.ts` |
| `textDocument/completion` & `completionItem/resolve` | `completion.ts` |
| `textDocument/signatureHelp` | `signature-help.ts` |
| `textDocument/definition` | `navigation.ts` |
| `textDocument/references` | `navigation.ts` |
| `textDocument/rename` & `textDocument/prepareRename` | `navigation.ts` |
| `textDocument/documentSymbol` & `workspace/symbol` | `navigation.ts` |
| `textDocument/codeAction` | `code-actions.ts` |
| `textDocument/formatting`, `rangeFormatting`, `onTypeFormatting` | `formatting.ts`, `formatting-ontype.ts` |
| `workspace/didChangeWatchedFiles` | `server.ts` |

---

## Key Files

| Area | Location |
|------|----------|
| Zed extension wrapper | [`src/lib.rs`](src/lib.rs), [`Cargo.toml`](Cargo.toml), [`extension.toml`](extension.toml) |
| Language config & queries | [`languages/sas/`](languages/sas/config.toml), [`snippets/sas.json`](snippets/sas.json) |
| Grammar repo | `grammars/sas/` (remote `github.com/rajwanur/tree-sitter-sas`) |
| LSP server entry | [`lsp-server/src/server.ts`](lsp-server/src/server.ts) |
| LSP tests | `lsp-server/tests/` (19 files, 365 tests) |

---

## Conventions

- **Package management:** Use `bun` for JS/TS dependencies, type-checking, Vitest, and bundling; use `npm pack` only for building `.tgz` for Zed's npm loader. Use `uv` if Python scripts are added.
- **TypeScript:** Strict mode, ES modules (`NodeNext`), 2-space indent, semicolons, `tsc --noEmit` clean.
- **Rust:** Edition 2024, `cargo build --target wasm32-wasip2 --release`.
- **Grammar:** Edit `grammars/sas/grammar.js` / `grammars/sas/src/scanner.c` only (`src/` generated files stay committed in `grammars/sas`). Every rule change requires corpus tests and query validation.
