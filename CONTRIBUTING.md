# Contributing to zed-sas

Contributions are welcome. This guide covers environment setup, running tests, and submitting changes.

## Development Setup

### Prerequisites

- **Rust** (`rustup`) with the WASI target: `rustup target add wasm32-wasip2`
- **Bun** (`bun`) for LSP dependencies, TypeScript checks, Vitest, and bundling
- **Node.js 20+** and **npm** (`node` executes the server; `npm pack` creates the local `.tgz`)
- **MinGW `gcc`** (Windows only, needed for `tree-sitter test`)
- **Zed** for manual testing

### Getting Started

```bash
git clone https://github.com/rajwanur/zed-sas.git
cd zed-sas

cd lsp-server
bun install
bun run check
bunx vitest run
bun run build
npm pack
cd ..

cargo build --target wasm32-wasip2 --release
```

To test locally in Zed, open the Command Palette, run **`zed: install dev extension`**, and select the repository root.

## Project Structure

| Path | Purpose |
|------|---------|
| `src/lib.rs` | Rust/WASI extension wrapper that unpacks or locates `dist/server.js` and launches Node |
| `languages/sas/` | Language configuration and tree-sitter queries (`highlights`, `brackets`, `indents`, `folding`, `outline`, `injections`, `textobjects`) |
| `snippets/sas.json` | SAS snippets |
| `lsp-server/` | TypeScript LSP server source, catalogs, tests, and bundled `dist/server.js` |
| `lsp-server/grammars/` | Compiled `tree-sitter-sas.wasm` loaded by `web-tree-sitter` |
| `grammars/sas/` | Separate git clone of `github.com/rajwanur/tree-sitter-sas` (gitignored) |

## Running Tests

### LSP Server (`lsp-server/`)

```bash
cd lsp-server
bun run check          # TypeScript check (tsc --noEmit)
bunx vitest run        # Run all 19 suites (372 tests)
bun run test:watch     # Watch mode
```

Test coverage across `lsp-server/tests/`:
- **Grammar & queries:** `grammar-loading.test.ts`, `stress-conformance.test.ts`, `clinical-program.test.ts`, `query-files.test.ts`, `highlights.test.ts`
- **Diagnostics & quick fixes:** `diagnostics.test.ts`, `linter.test.ts`, `proc-options.test.ts`, `code-actions.test.ts`
- **Hover, navigation & completion:** `hover.test.ts`, `cursor-symbol.test.ts`, `navigation.test.ts`, `symbol-index.test.ts`, `completion.test.ts`, `signature-help.test.ts`, `catalog-provider.test.ts`
- **Formatting & integration:** `formatting.test.ts`, `formatting-ontype.test.ts`, `integration.test.ts`

### Grammar (`grammars/sas/`)

The grammar corpus holds 267 tests covering base SAS, expressions, macro syntax, macro bodies, `PROC FCMP`, error recovery, and procedure statements:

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
   cd lsp-server && bun run check && bunx vitest run && cd ..
   cargo clippy --target wasm32-wasip2 -- -D warnings
   ```
   (Also run `CC=gcc npx tree-sitter test` in `grammars/sas/` if the grammar changed.)
4. Use conventional commit prefixes (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`) and open a pull request with a clear summary of what changed and how it was tested.
