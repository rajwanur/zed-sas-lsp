# Contributing to zed-sas

Thank you for your interest in contributing. This guide covers setting up the development environment, running tests, and submitting changes.

## Development Setup

### Prerequisites

- **Rust** (`rustup`) with `wasm32-wasip2` target (`rustup target add wasm32-wasip2`) — used for the Zed extension wrapper.
- **Bun** — JavaScript package manager and script/test runner (`vitest`, `tsc`, `esbuild`).
- **Node.js 20+** and **npm** — `node` runs the bundled LSP server; `npm pack` builds the local `.tgz` tarball loaded by Zed.
- **Zed editor** — for testing the extension in its target environment.

### Initial setup

```bash
# Clone the repository
git clone https://github.com/rajwanur/zed-sas.git
cd zed-sas

# Install LSP server dependencies
cd lsp-server
bun install
cd ..

# Build everything
cd lsp-server && bun run build && npm pack && cd ..
cargo build --target wasm32-wasip2 --release
```

## Project Structure

| Directory | Purpose |
|-----------|---------|
| `src/lib.rs` | Rust/WASI extension entry point. Resolves extension roots per OS, unpacks the local LSP tarball using `BUILD_STAMP` invalidation, and spawns Node. |
| `languages/sas/` | Zed language configuration and tree-sitter queries (`highlights`, `brackets`, `indents`, `folding`, `outline`, `injections`, `textobjects`). |
| `snippets/sas.json` | Zed snippet definitions for SAS. |
| `lsp-server/` | TypeScript LSP server implementing diagnostics, hover, navigation, completion, signature help, code actions, symbols, and formatting. |
| `lsp-server/src/` | Server source code (`server.ts`, feature providers, catalogs, adopted SAS documentation assets). |
| `lsp-server/src/analysis/` | AST helpers, cursor symbol classification, centralized node types, PROC option validation, and scope tracking. |
| `lsp-server/src/utils/` | Position encoding conversion (UTF-16 / UTF-8) and debounce utilities. |
| `lsp-server/tests/` | 19 Vitest test suites (365 tests) covering grammar conformance, queries, and all LSP features. |
| `lsp-server/grammars/` | Pre-built tree-sitter WASM (`tree-sitter-sas.wasm`, ~4.99 MB) used by the LSP server at runtime. |
| `grammars/sas/` | Canonical grammar worktree (gitignored; separate clone of `github.com/rajwanur/tree-sitter-sas`). Grammar edits and corpus tests go here. |

## Running Tests

### LSP server tests

The LSP server uses [Vitest](https://vitest.dev/):

```bash
cd lsp-server

# Type-check without emitting
bun run check

# Run all 19 suites (365 tests)
bunx vitest run

# Run tests in watch mode during development
bun run test:watch
```

Test suites in `lsp-server/tests/`:

| Test file | What it covers |
|-----------|---------------|
| `grammar-loading.test.ts` | WASM initialization, parse tree generation, error recovery |
| `stress-conformance.test.ts` | Zero-error parsing across `s-test/01`–`13` real/stress programs |
| `clinical-program.test.ts` | ADaM clinical program (`test3.sas`) parse & semantic audit |
| `query-files.test.ts` | Live `web-tree-sitter` `new Query(...)` compilation for all 6 `.scm` files |
| `highlights.test.ts` | Last-wins token highlight assertions inside `%MACRO`, PROCs, GTL, FCMP |
| `diagnostics.test.ts` | Syntax diagnostics and cascading error suppression |
| `linter.test.ts` | Semantic rules: scoping, `%GLOBAL`, `SQL INTO`, `CALL SYMPUT`, blocks, `%MEND` |
| `proc-options.test.ts` | Per-PROC option validation and dataset option exclusions |
| `code-actions.test.ts` | 9 quick-fix code action generators |
| `completion.test.ts` | Zone-aware, `&`, `%`, `.`, and PROC option completions |
| `cursor-symbol.test.ts` | Syntactic cursor symbol classification |
| `hover.test.ts` | Markdown hover for functions, PROCs, formats, options, and macros |
| `signature-help.test.ts` | Active parameter tracking for functions, `%macro` functions, and user macros |
| `navigation.test.ts` | Cross-file go-to-definition, references, rename, `DocumentSymbol`, `WorkspaceSymbol` |
| `formatting.test.ts` | Block indentation, CRLF-safe `=` alignment, range format, verbatim `CARDS` |
| `formatting-ontype.test.ts` | On-type indentation on `\n` and `;` |
| `symbol-index.test.ts` | Case-insensitive workspace symbol indexing |
| `catalog-provider.test.ts` | SAS documentation JSON loading and overlay merge |
| `integration.test.ts` | End-to-end LSP pipeline integration |

### Grammar tests

The tree-sitter grammar has 267 corpus tests passing across base SAS, expressions, macro language, macro bodies, FCMP, error recovery, regression suite, and PROC families:

```bash
cd grammars/sas
npx tree-sitter generate
CC=gcc npx tree-sitter test
```

### Extension tests / build check

Verify the Rust WASI wrapper compiles cleanly without warnings:

```bash
cargo check --target wasm32-wasip2
cargo build --target wasm32-wasip2 --release
```

## Code Style

### TypeScript (LSP server)

- **Strict mode** is enabled in `tsconfig.json`. All code must pass `tsc --noEmit`.
- **ES modules** -- The project uses `"type": "module"` and `"module": "NodeNext"`. Use `import`/`export` syntax.
- **Formatting** -- 2-space indentation, semicolons, trailing commas; camelCase for values/functions and PascalCase for types/classes.

### Rust (extension wrapper)

- **Edition 2024** as specified in `Cargo.toml`.

### Tree-sitter grammar

- Edit `grammar.js` and `src/scanner.c` inside `grammars/sas/`. Regenerate `src/` via `npx tree-sitter generate`.
- Add corpus tests for new constructs in `grammars/sas/test/corpus/`.
- Run `CC=gcc npx tree-sitter test`, rebuild WASM, push to `github.com/rajwanur/tree-sitter-sas`, and update `extension.toml`.

## Submitting Changes

1. **Create a branch** for your changes.
2. **Write tests** covering new syntax, LSP intelligence, or bug fixes.
3. **Run the full verification suite:**
   ```bash
   cd lsp-server && bun run check && bunx vitest run && cd ..
   cd grammars/sas && CC=gcc npx tree-sitter test && cd ../..
   cargo check --target wasm32-wasip2
   ```
4. **Commit** with conventional commit prefixes (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`).
5. **Open a pull request** describing what changed and how it was verified.
