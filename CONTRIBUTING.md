# Contributing to zed-sas-lsp

Contributions are welcome. This guide covers environment setup, running tests, and submitting changes.

## Development Setup

### Prerequisites

- **Rust** (`rustup`) with the WASI target: `rustup target add wasm32-wasip2`
- **Bun** (`bun`) for LSP dependencies, TypeScript checks, Vitest, and bundling
- **Node.js 20+** (`node` executes the LSP server and release packager)
- **MinGW `gcc`** (Windows only, needed for `tree-sitter test`)
- **Zed** for manual testing

### Getting Started

```bash
git clone https://github.com/rajwanur/zed-sas-lsp.git
cd zed-sas-lsp

cd lsp-server
bun install --frozen-lockfile
bun run check
bun run test
bun run build
bun run package
cd ..

cargo build --target wasm32-wasip2 --release
```

To test locally in Zed, open the Command Palette, run **`zed: install dev extension`**, and select the repository root. If a GitHub Release already exists and you want Zed to run your local uncommitted `dist/server.js` instead of the downloaded release bundle, set `ZED_SAS_LSP_PATH` to the absolute path of `lsp-server/dist/server.js`.

## Project Structure

| Path | Purpose |
|------|---------|
| `src/lib.rs` | Rust/WASI extension wrapper that downloads the GitHub Release archive (or locates a local dev server) and launches Node |
| `languages/sas/` | Language configuration and tree-sitter queries (`highlights`, `brackets`, `indents`, `folding`, `outline`, `textobjects`, `injections`) |
| `snippets/sas.json` | SAS snippets |
| `scripts/package-lsp.mjs` | Packages `sas-lsp-server.tar.gz` with bundled server, grammar WASM, SAS data catalogs, and `web-tree-sitter` |
| `lsp-server/` | TypeScript LSP server source, catalogs, tests, and bundled `dist/server.js` |
| `lsp-server/grammars/` | Compiled `tree-sitter-sas.wasm` loaded by `web-tree-sitter` |
| `grammars/sas/` | Separate git clone of `github.com/rajwanur/tree-sitter-sas` (gitignored) |

## Running Tests

### LSP Server (`lsp-server/`)

```bash
cd lsp-server
bun run check          # TypeScript check (tsc --noEmit)
bun run test           # Run all 20 suites (426 tests)
bun run test:watch     # Watch mode
```

Test coverage across `lsp-server/tests/`:
- **Grammar & queries:** `grammar-loading.test.ts`, `stress-conformance.test.ts`, `clinical-program.test.ts`, `query-files.test.ts`, `highlights.test.ts`
- **Diagnostics & quick fixes:** `diagnostics.test.ts`, `linter.test.ts`, `proc-options.test.ts`, `code-actions.test.ts`
- **Hover, navigation & completion:** `hover.test.ts`, `cursor-symbol.test.ts`, `navigation.test.ts`, `symbol-index.test.ts`, `completion.test.ts`, `signature-help.test.ts`, `catalog-provider.test.ts`
- **Formatting & integration:** `formatting.test.ts`, `formatting-ontype.test.ts`, `folding.test.ts`, `integration.test.ts`

### Grammar (`grammars/sas/`)

The grammar corpus holds 273 tests covering base SAS, expressions, macro syntax, macro bodies, `PROC FCMP`, error recovery, and procedure statements:

```bash
cd grammars/sas
npx tree-sitter generate
CC=gcc npx tree-sitter test
```

### Rust Extension Wrapper

```bash
cargo clippy --target wasm32-wasip2 -- -D warnings
cargo build --target wasm32-wasip2 --release
```

## Code Conventions

- **TypeScript:** strict mode, ES modules (`NodeNext`), 2-space indent, semicolons, camelCase for variables/functions, PascalCase for types. Keep `dist/server.js` rebuilt when changing `lsp-server/src/`.
- **Rust:** edition 2024, clean under `cargo clippy --target wasm32-wasip2 -- -D warnings`.
- **Grammar:** edit `grammar.js` / `src/scanner.c` inside `grammars/sas/`, add corpus tests, verify `tree-sitter test`, rebuild WASM, push to `tree-sitter-sas`, and update `extension.toml`.

## Submitting Changes

1. Create a feature or fix branch off `main`.
2. Add or update tests covering your change.
3. Run the verification commands:
   ```bash
   cd lsp-server && bun run check && bun run test && cd ..
   cargo clippy --target wasm32-wasip2 -- -D warnings
   ```
   (Also run `CC=gcc npx tree-sitter test` in `grammars/sas/` if the grammar changed.)
4. Use conventional commit prefixes (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`) and open a pull request with a clear summary of what changed and how it was tested.
