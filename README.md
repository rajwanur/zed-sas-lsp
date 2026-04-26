# zed-sas

SAS language support for the [Zed editor](https://zed.dev). Provides syntax highlighting, code navigation, diagnostics, completion, and formatting for SAS programs.

Built for SAS programmers at CROs working with clinical trials codebases.

## Features

- **Syntax highlighting** -- Brackets, folds, outlines, indents, SQL injection, and vim text objects
- **Diagnostics** -- Parse errors plus 4 semantic linter rules:
  - Undeclared variable detection
  - `%MEND` label mismatch
  - Unused macro parameters
  - Unmatched `DO`/`END` blocks
- **Code actions** -- 7 quick fixes for common syntax errors (unclosed constructs, missing semicolons, etc.)
- **Go to Definition** -- Jump to macro, data step, or PROC definitions
- **Find References** -- Locate all usages of a symbol across the workspace
- **Rename Symbol** -- Rename macros, variables, and dataset references project-wide
- **Auto-completion** -- 116 keywords, 20 PROCs, 98 built-in functions, macro variables, and library/dataset names
- **Signature help** -- Parameter hints for built-in functions and procedures
- **Document formatting** -- Statement alignment and `DO`/`END` block indentation

## Architecture

```
+----------------------------------+
|         Zed Editor               |
|  (loads extension via WASM)      |
+---------------+------------------+
                |
                v
+---------------+------------------+
|     zed-sas (Rust/WASM)          |
|  extension.toml / Cargo.toml     |
|  Spawns Node.js LSP server       |
+---------------+------------------+
                |
                v
+---------------+------------------+
|   sas-lsp-server (TypeScript)    |
|  Diagnostics, navigation,        |
|  completion, formatting           |
+---------------+------------------+
                |
                v
+---------------+------------------+
|  tree-sitter-sas (C/JS grammar)  |
|  436 node types, 135 tests       |
|  Base SAS + macro + 20 PROCs     |
+----------------------------------+
```

The extension has three layers:

1. **Rust/WASM extension wrapper** (`src/lib.rs`) -- Registers with Zed and spawns the LSP server process
2. **TypeScript LSP server** (`lsp-server/`) -- Implements the Language Server Protocol for all language intelligence features
3. **Tree-sitter grammar** (`tree-sitter-sas/`) -- Parses SAS source into a concrete syntax tree used by the LSP server

## Prerequisites

- [Rust](https://www.rust-lang.org/tools/install) (for the Zed extension wrapper)
- [Node.js](https://nodejs.org/) 20+ and npm (for the LSP server)
- [Zed editor](https://zed.dev) (latest stable)

## Building from Source

### 1. Build the grammar WASM

The pre-built WASM is included at `lsp-server/grammars/tree-sitter-sas.wasm`. To rebuild from source:

```bash
cd tree-sitter-sas
npx tree-sitter generate
npx tree-sitter build --wasm
cp tree-sitter-sas.wasm ../lsp-server/grammars/
```

### 2. Build the LSP server

```bash
cd lsp-server
npm install
npm run build
```

### 3. Build the Zed extension

```bash
cargo build
```

## Installing in Zed

1. Build the project following the steps above
2. Open Zed and press `Cmd+Shift+P` (macOS) or `Ctrl+Shift+P` (Linux)
3. Run **zed: install dev extension**
4. Select this project's root directory
5. Open a `.sas` file -- syntax highlighting and language features will activate automatically

## Development

### Running tests

**LSP server tests:**

```bash
cd lsp-server
npm test
```

Test suites cover diagnostics, code actions, completion, navigation, formatting, signature help, semantic linting, symbol indexing, grammar loading, and integration.

**Grammar tests:**

```bash
cd tree-sitter-sas
npx tree-sitter test
```

135 test cases covering base SAS, macro language, PROCs, and SQL.

### Project structure

```
.
├── extension.toml           # Zed extension manifest
├── Cargo.toml               # Rust crate configuration
├── src/
│   └── lib.rs               # Extension entry point
├── languages/
│   └── sas/
│       ├── config.toml      # Language configuration (comments, brackets, tab size)
│       ├── highlights.scm   # Syntax highlighting queries
│       ├── brackets.scm     # Bracket matching
│       ├── folds.scm        # Code folding
│       ├── indents.scm      # Auto-indentation
│       ├── outline.scm      # Symbol outline
│       ├── injections.scm   # SQL injection
│       └── textobjects.scm  # Vim text objects
├── lsp-server/
│   ├── package.json         # Node.js dependencies
│   ├── tsconfig.json        # TypeScript configuration
│   ├── esbuild.config.mjs   # Build configuration
│   ├── src/
│   │   ├── server.ts            # Main server entry and request handlers
│   │   ├── diagnostics.ts       # Parse error collection
│   │   ├── semantic-linter.ts   # 4 semantic rules
│   │   ├── code-actions.ts      # Quick fix mappings
│   │   ├── navigation.ts        # Go-to-def, references, rename
│   │   ├── completion.ts        # Keyword/PROC/function completion
│   │   ├── signature-help.ts    # Parameter hints
│   │   ├── formatting.ts        # Statement alignment, indentation
│   │   ├── documents.ts         # Document synchronization
│   │   ├── catalogs.ts          # Static keyword/PROC/function catalogs
│   │   ├── symbol-index.ts      # Workspace symbol index
│   │   ├── analysis/            # AST helpers, node types, scope tracking
│   │   └── utils/               # Position conversion, debounce
│   ├── grammars/
│   │   └── tree-sitter-sas.wasm # Pre-built grammar WASM
│   └── tests/                   # Vitest test suites
└── tree-sitter-sas/
    ├── grammar.js            # Tree-sitter grammar definition
    ├── src/                  # Generated C parser
    ├── test/                 # 135 grammar test cases
    └── queries/              # Highlight queries for tree-sitter CLI
```

## Known Limitations

- Dot-access in expressions (e.g., `sashelp.class`) is not fully supported in the grammar
- `COUNT(*)` in PROC SQL is not parsed correctly
- The extension requires Node.js to be available in PATH (the LSP server runs as a Node process)
- Grammar test corpus does not yet include real-world clinical trials SAS code

## License

MIT
