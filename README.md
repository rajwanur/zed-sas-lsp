# zed-sas

SAS language support for the [Zed editor](https://zed.dev), combining a custom tree-sitter grammar with a TypeScript Language Server Protocol (LSP) backend.

This extension is currently installed from source as a Zed development extension.

## Features

### Syntax Highlighting and Editor Queries
Configured under [`languages/sas/`](languages/sas/config.toml):
- **Token highlighting (`highlights.scm`):** base SAS keywords, `DATA`/`PROC` step markers, procedure statements, SQL clauses, operators, formats, literals, comments (`/* ... */`, `* ... ;`, `%* ... ;`), macro keywords (`%macro`, `%do`, `%if`, `%let`, etc.), macro functions, and `&var` references. Tokens inside `%MACRO ... %MEND` blocks keep full highlighting rather than being washed out by a container rule.
- **Brackets (`brackets.scm`):** `( )`, `[ ]`, and `{ }`.
- **Indentation (`indents.scm`):** `DATA`/`PROC` steps, `%MACRO` blocks, `DO`/`%DO`, `SELECT`, `PROC FCMP`, GTL blocks, and `PROC REPORT` `COMPUTE` blocks.
- **Outline and folding (`outline.scm`, `folding.scm`):** step, macro, and block folding with deduplicated outline entries.
- **Text objects (`textobjects.scm`):** `%macro`/FCMP functions, `DATA`/`PROC` steps, `DO`/`%DO`/`SELECT`/GTL blocks, and comments.
- **Snippets:** [`snippets/sas.json`](snippets/sas.json).

### Hover Documentation
Hover works across both catalog symbols and local program definitions:
- **Built-in reference:** 423 procedures, 197 keywords, 869 SAS functions and `%macro` functions, CALL routines, context-specific PROC statements and options, formats/informats (`BESTw.`, `$w.`, `YYMMDDw.`, `DOLLARw.d`), and 71 automatic macro variables.
- **Workspace and local symbols:** global `%LET`/`%GLOBAL` declarations, macro parameters and macro-local variables (`%LOCAL`, nested `%LET`, `%DO` loop indices, `PROC SQL INTO :var`, `CALL SYMPUT`/`SYMPUTX`, `&var` inside double-quoted strings), user `%MACRO` signatures, user `PROC FCMP` functions/subroutines, and `DATA` step / FCMP variables (`LENGTH`, `FORMAT`, `INFORMAT`, `LABEL`, `ATTRIB`, `RETAIN`, `ARRAY`, `DO`, assignments).

### Diagnostics and Quick Fixes
Diagnostics run on open and after edits (500 ms debounce):
- **Syntax diagnostics (Error):** `ERROR` and `MISSING` nodes from the parse tree with cascading-error suppression (`sas.syntax.error`, `missing-semicolon`, `missing-run`, `missing-quit`, `missing-end`, `missing-mend`, `unclosed-construct`).
- **Semantic diagnostics (Warning, 9 rules):** undeclared macro variable references (respecting nested macro scopes, `%GLOBAL`, `SQL INTO :var`, `CALL SYMPUT`/`SYMPUTX`, `%DO` loop variables, `%nrstr`, and indirect `&&` references), `%MEND` label mismatches, unused macro parameters, unmatched `DO`/`%DO`/`SELECT`/GTL blocks, unbalanced `PROC`/`RUN`/`QUIT`, invalid per-PROC options (excluding dataset options), deprecated syntax, naming checks, and unreachable statements after step termination.
- **Code actions:** 9 quick fixes covering `;`, `END;`, `RUN;`, `QUIT;`, `%END;`/`%MEND;`, `%MEND` labels, unbalanced `PROC`/`RUN`, and `%LOCAL`/`%LET` declarations.

### Navigation and Symbols
- **Go to Definition:** resolves `%macro`, `&var`, and parameter usages to definitions across indexed workspace files.
- **Find References:** finds usages of macros (`%macro`, `%mend`, calls), macro variables, datasets, and libraries across all indexed workspace `.sas` files, including unopened files on disk.
- **Rename (`prepareRename` + `rename`):** workspace-wide, sigil-preserving renames (`%`, `&`, trailing `.`, `%MEND` labels), with automatic `&SYS*` macro variables protected from rename.
- **Document and Workspace Symbols:** file outline (`textDocument/documentSymbol`) and project symbol search (`workspace/symbol`), kept in sync by `workspace/didChangeWatchedFiles`.

### Completion and Signature Help
- **Completion:** triggered on typing and on `&`, `%`, `(`, and `.`, with lazy documentation loading (`completionItem/resolve`). Covers keywords, PROCs, functions, automatic/user macro variables (`&`), user macros and macro directives/functions (`%`), datasets (`.`), and zone-aware statement/option suggestions inside `DATA` and `PROC` steps.
- **Signature Help:** triggered on `(` and `,` with nested call tracking for built-in SAS functions, `%macro` functions, and user-defined `%MACRO` definitions.

### Formatting
- Full-document (`textDocument/formatting`), selection range (`textDocument/rangeFormatting`), and on-type (`\n` and `;`) formatting.
- Cumulative block indentation, CRLF-safe `=` alignment across contiguous assignments, and verbatim preservation of `CARDS`/`DATALINES` blocks.

## SAS Language Coverage

- **Base SAS:** `DATA` steps, `IF/THEN/ELSE`, iterative/`WHILE`/`UNTIL` `DO` loops, `SELECT/WHEN/OTHERWISE`, `SET`/`MERGE`/`UPDATE`/`MODIFY`, `KEEP`/`DROP`/`RETAIN`/`LENGTH`/`FORMAT`/`INFORMAT`/`LABEL`/`ATTRIB`/`ARRAY`, `INPUT`/`PUT`, `CARDS`/`DATALINES`/`CARDS4`/`DATALINES4`, `DECLARE HASH`, name literals (`'subject id'n`), missing values (`.`, `.A`–`.Z`, `._`), formats/informats, and global statements (`LIBNAME`, `FILENAME`, `OPTIONS`, `TITLE`, `FOOTNOTE`, `ODS`, `X`).
- **Macro language:** `%MACRO`/`%MEND`, positional and keyword parameters with defaults, `%LOCAL`/`%GLOBAL`/`%SYMDEL`, full `DATA`/`PROC` steps nested inside macro definitions, `%DO`/`%TO`/`%BY`/`%WHILE`/`%UNTIL`, `%IF/%THEN/%ELSE`, `%LET`, `%PUT`, `%INCLUDE`, macro calls, `&var.` references, indirect `&&` references, and macro functions (`%sysfunc`, `%eval`, `%sysevalf`, `%scan`, `%substr`, `%bquote`, `%nrstr`, etc.).
- **Procedures and SQL:** `PROC SQL` (`SELECT`, joins, subqueries, `INTO :var`, `CREATE TABLE/VIEW`, DML/DDL), clinical/statistical procedures (`MEANS`, `SUMMARY`, `FREQ`, `UNIVARIATE`, `CORR`, `REG`, `GLM`, `MIXED`, `LOGISTIC`, `PHREG`, `LIFETEST`, `REPORT`, `TABULATE`, `PRINT`, `SORT`, `TRANSPOSE`, `CONTENTS`, `COMPARE`, `DATASETS`, `IMPORT`, `EXPORT`, `APPEND`, `SGPLOT`, `GPLOT`, `FORMAT`, `FCMP`, `TEMPLATE`/GTL).

## Installing in Zed

1. Ensure the LSP bundle and Rust extension build cleanly (see [Building from Source](#building-from-source)).
2. Open Zed's Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
3. Run **`zed: install dev extension`** and select the root of this repository.
4. Open any `.sas` file.

Pre-built artifacts (`lsp-server/dist/server.js` and `lsp-server/grammars/tree-sitter-sas.wasm`) are already committed, so rebuilding the tarball or grammar is only necessary when modifying the server or grammar sources.

> **Windows note:** Zed looks up Node.js and `npm` from `PATH`. If your local `npm` fails during dev-extension installation, [`src/lib.rs`](src/lib.rs) automatically falls back to launching `<extensions>/installed/zed-sas/lsp-server/dist/server.js` directly with `node`.

## Building from Source

### Prerequisites
- **[Node.js](https://nodejs.org/) 20+** (required on `PATH` to run the LSP server)
- **[Bun](https://bun.sh/)** (used for LSP dependency management, tests, and bundling)
- **[Rust](https://www.rust-lang.org/tools/install)** with the WASI target installed:
  ```bash
  rustup target add wasm32-wasip2
  ```
- **MinGW `gcc`** (Windows only, needed if running native `tree-sitter test`)

### Commands

```bash
# 1. LSP server checks, tests, bundle, and local tarball
cd lsp-server
bun install
bun run check          # tsc --noEmit
bunx vitest run        # 19 test suites, 372 tests
bun run build          # esbuild -> dist/server.js
npm pack               # produces sas-lsp-server-0.1.0.tgz

# 2. Rust extension wrapper (from repo root)
cd ..
cargo build --target wasm32-wasip2 --release
```

## Defaults and Configuration

Language editor defaults live in [`languages/sas/config.toml`](languages/sas/config.toml):
- Indentation: 2 spaces
- Word characters: `_`
- Block comments: `/* ... */`
- Auto-close before: `;, )`
- Brackets: `( )`, `[ ]`, `{ }`

The LSP server negotiates `utf-8` or `utf-16` position encoding during initialization (supporting Zed's UTF-8 offsets as well as standard UTF-16 clients).

## Known Limitations

- **Static analysis only:** `zed-sas` does not connect to a SAS runtime or execute code.
- **No dynamic macro execution:** Turing-complete macro expansion and dynamically constructed tokens (such as runtime string-built code via `CALL EXECUTE` or macro-concatenated identifiers constructed conditionally) cannot be evaluated statically; macro scopes are analyzed syntactically.
- **Dev extension distribution:** `src/lib.rs` resolves the repo root via Zed's `installed/zed-sas` symlink rather than fetching a published npm package from a remote registry.

## Architecture

```
Zed Editor
 ├── Rust/WASM wrapper (src/lib.rs, target: wasm32-wasip2)
 │     Detects host OS via zed::current_platform(), unpacks sas-lsp-server-0.1.0.tgz
 │     into node_modules/ (or falls back to installed/zed-sas/lsp-server/dist/server.js),
 │     and launches Node over stdio.
 │
 ├── Native tree-sitter grammar (compiled by Zed from extension.toml commit pin)
 │     Drives editor highlighting, brackets, indentation, folding, outline, text objects.
 │
 └── TypeScript LSP server (lsp-server/, bundled to dist/server.js)
       Uses web-tree-sitter (lsp-server/grammars/tree-sitter-sas.wasm) for diagnostics,
       hover, navigation, symbols, completion, signature help, and formatting.
```

## License

MIT. Catalog JSON assets under `lsp-server/src/data/` are adopted from [`sassoftware/vscode-sas-extension`](https://github.com/sassoftware/vscode-sas-extension) under the Apache License 2.0 (see [`lsp-server/src/data/LICENSE.apache`](lsp-server/src/data/LICENSE.apache) and [`NOTICE`](NOTICE)).
