# SAS Language Support for Zed

SAS language support for the [Zed editor](https://zed.dev), combining a custom tree-sitter grammar (`tree-sitter-sas`) with a TypeScript Language Server Protocol (LSP) backend.

## Features

### Syntax Highlighting and Editor Queries
Configured under [`languages/sas/`](languages/sas/config.toml):
- **Token highlighting (`highlights.scm`):** base SAS keywords, `DATA`/`PROC` step markers, procedure statements, SQL clauses, operators, formats, literals, comments (`/* ... */`, `* ... ;`, `%* ... ;`), macro keywords (`%macro`, `%do`, `%if`, `%let`, etc.), macro functions, and `&var` references. Tokens inside `%MACRO ... %MEND` blocks keep full highlighting rather than being washed out by a container rule.
- **Brackets (`brackets.scm`):** `( )`, `[ ]`, and `{ }`.
- **Indentation (`indents.scm`):** `DATA`/`PROC` steps, `%MACRO` blocks, `DO`/`%DO`, `SELECT`, `PROC FCMP`, GTL blocks, and `PROC REPORT` `COMPUTE` blocks.
- **Outline and folding (`outline.scm`, `folding.scm`):** step, macro, and block folding with deduplicated outline entries.
- **Embedded language injections (`injections.scm`):** syntax highlighting inside `PROC PYTHON`, `PROC LUA`, and `PROC R` `submit; ... endsubmit;` blocks using Zed's built-in grammars.
- **Text objects (`textobjects.scm`):** `%macro`/FCMP functions, `DATA`/`PROC` steps, `DO`/`%DO`/`SELECT`/GTL/DS2/`RSUBMIT` blocks, and comments.
- **Snippets:** [`snippets/sas.json`](snippets/sas.json).

### Hover Documentation
Hover works across both catalog symbols and local program definitions:
- **Built-in reference:** 484 procedures, 197+ keywords, 869+ SAS functions and `%macro` functions, 106 CALL routines, 19 hash package methods, 133 DS2 functions, context-specific PROC/global/ODS/SAS/GRAPH statements and options (`DATA`, `MACRO`, `GOPTIONS`, `STATGRAPH`), formats/informats (`BESTw.`, `$w.`, `YYMMDDw.`, `DOLLARw.d`), 408 named SAS colors (with hex previews), 102 style attributes, 172 style elements, 34 ODS tagsets, 79 GTL (`STATGRAPH`) statements, and 71+ automatic macro variables — with direct SAS Help Center documentation links (`support.sas.com`) when metadata is present.
- **Workspace and local symbols:** global `%LET`/`%GLOBAL` declarations, macro parameters and macro-local variables (`%LOCAL`, nested `%LET`, `%DO` loop indices, `PROC SQL INTO :var`, `CALL SYMPUT`/`SYMPUTX`, `&var` inside double-quoted strings), user `%MACRO` signatures, configured custom macros (`sas/setCustomMacros` / `initializationOptions.customMacros`), user `PROC FCMP` functions/subroutines, library references, and `DATA` step / FCMP variables (`LENGTH`, `FORMAT`, `INFORMAT`, `LABEL`, `ATTRIB`, `RETAIN`, `ARRAY`, `DO`, assignments).

### Diagnostics and Quick Fixes
Diagnostics run on open and after edits (500 ms debounce):
- **Syntax diagnostics (Error):** `ERROR` and `MISSING` nodes from the parse tree with cascading-error suppression (`sas.syntax.error`, `missing-semicolon`, `missing-run`, `missing-quit`, `missing-end`, `missing-mend`, `unclosed-construct`).
- **Semantic diagnostics (Warning, 9 rules):** undeclared macro variable references (respecting nested macro scopes, `%GLOBAL`, `SQL INTO :var`, `CALL SYMPUT`/`SYMPUTX`, `%DO` loop variables, `%nrstr`, and indirect `&&` references), `%MEND` label mismatches, unused macro parameters, unmatched `DO`/`%DO`/`SELECT`/GTL/DS2/`RSUBMIT`/`SUBMIT`/`IML` blocks, unbalanced `PROC`/`RUN`/`QUIT`, invalid per-PROC options (excluding dataset and `STYLE=[...]`/`(...)` overrides), deprecated syntax, naming checks, and unreachable statements after step termination.
- **Code actions:** 9 quick fixes covering `;`, `END;`, `RUN;`, `QUIT;`, `%END;`/`%MEND;`, `%MEND` labels, unbalanced `PROC`/`RUN`, and `%LOCAL`/`%LET` declarations.

### Navigation, Highlights, Folding, and Symbols
- **Go to Definition:** resolves `%macro`, `&var`, parameter usages, `PROC FCMP` functions/subroutines, datasets, libraries, and step-scoped `DATA` step / FCMP variables to their definitions across indexed workspace files.
- **Find References:** finds usages of macros (`%macro`, `%mend`, calls), macro variables, datasets (including SQL table/view refs and `OUT=`/`OUT2=`/`DUPOUT=` options), libraries, `PROC FCMP` functions/subroutines, and step-scoped `DATA` step variables across all indexed workspace `.sas` files, including unopened files on disk.
- **Rename (`prepareRename` + `rename`):** workspace-wide, sigil-preserving renames (`%`, `&`, trailing `.`, `%MEND` labels) for macros, macro variables, datasets, user libraries, `PROC FCMP` functions, and step-scoped `DATA` step variables, with `&SYS*` automatic macro variables and built-in libraries (`WORK`, `SASHELP`, `SASUSER`, `MAPS*`) protected from rename.
- **Document Highlights & Folding:** `textDocument/documentHighlight` highlights in-file `Read` vs `Write` occurrences; `textDocument/foldingRange` provides AST block folding, multi-line comment folding, and `#region`/`#endregion` markers.
- **Document and Workspace Symbols:** file outline (`textDocument/documentSymbol`, including `PROC TEMPLATE`, `PROC DS2`, and `RSUBMIT` blocks) and project symbol search (`workspace/symbol`), kept in sync by `workspace/didChangeWatchedFiles`.

### Completion and Signature Help
- **Completion:** triggered on typing and on `&`, `%`, `(`, and `.`, with lazy documentation loading (`completionItem/resolve`) and tiered `sortText` ranking (contextual options/values first, global keywords last). Covers keywords, PROCs, functions, `DATA`/`MACRO` JSON statements & options, dataset options (`SASDataSetOptions` inside `(...)`), automatic/user macro variables (`&`), user and configured custom macros and macro directives/functions (`%`), datasets (`.`), `CALL` routines, hash package methods, DS2 keywords/functions, ODS/SAS/GRAPH/GTL (`STATGRAPH`), named colors, formats/informats, and zone-aware statement/option suggestions (with EOF recovery past trailing whitespace) inside `DATA` and `PROC` steps.
- **Signature Help:** triggered on `(` and `,` with nested call tracking for built-in SAS functions, `%macro` functions, `CALL` routines (30 routines), user-defined `%MACRO` definitions, and configured custom macros.

### Formatting
- Full-document (`textDocument/formatting`), selection range (`textDocument/rangeFormatting`), and on-type (`\n` and `;`) formatting.
- Cumulative block indentation, CRLF-safe `=` alignment across contiguous assignments, and verbatim preservation of `CARDS`/`DATALINES` and `PROC PYTHON`/`LUA`/`R` `SUBMIT; ... ENDSUBMIT;` blocks.

## SAS Language Coverage

- **Base SAS:** `DATA` steps, `IF/THEN/ELSE`, iterative/`WHILE`/`UNTIL` `DO` loops, `SELECT/WHEN/OTHERWISE`, `SET`/`MERGE`/`UPDATE`/`MODIFY`, `KEEP`/`DROP`/`RETAIN`/`LENGTH`/`FORMAT`/`INFORMAT`/`LABEL`/`ATTRIB`/`ARRAY`, `OF` variable lists (`--`), `WHERE ?` / `=*` operators, `INPUT`/`PUT`, `CARDS`/`DATALINES`/`CARDS4`/`DATALINES4`, `DECLARE HASH` (including named method args), name literals (`'subject id'n`), missing values (`.`, `.A`–`.Z`, `._`), formats/informats, and global statements (`LIBNAME`, `FILENAME`, `OPTIONS`, `TITLE`, `FOOTNOTE`, `ODS`, `CAS`, `CASLIB`, SAS/CONNECT `SIGNON`/`SIGNOFF`/`RSUBMIT`, `SYSTASK`, `WAITFOR`, `LOCK`, `X`).
- **Macro language:** `%MACRO`/`%MEND`, positional and keyword parameters with defaults, `%LOCAL`/`%GLOBAL`/`%SYMDEL`, full `DATA`/`PROC` steps nested inside macro definitions, `%DO`/`%TO`/`%BY`/`%WHILE`/`%UNTIL`, `%IF/%THEN/%ELSE`, `%LET`, `%PUT`, `%INCLUDE`, macro calls, `&var.` references, indirect `&&` references, and macro functions (`%sysfunc`, `%eval`, `%sysevalf`, `%scan`, `%substr`, `%bquote`, `%nrstr`, etc.).
- **Procedures, SQL, ODS, GRAPH & Embedded Languages:** `PROC SQL` (`SELECT`, joins, subqueries, `INTO :var`, `CREATE TABLE/VIEW`, DML/DDL), clinical/statistical procedures (`MEANS`, `SUMMARY`, `FREQ`, `UNIVARIATE`, `CORR`, `REG`, `GLM`, `MIXED`, `LOGISTIC`, `PHREG`, `LIFETEST`, `REPORT`, `TABULATE`, `PRINT`, `SORT`, `TRANSPOSE`, `CONTENTS`, `COMPARE`, `DATASETS`, `IMPORT`, `EXPORT`, `APPEND`, `SGPLOT`, `GPLOT`, `FORMAT`, `FCMP`, `TEMPLATE`/GTL, `DS2`, `IML`, `OPTMODEL`, `PYTHON`, `LUA`, `R`).

## Installing in Zed

### From Zed Extension Gallery (once published)
1. Open Zed and run **`zed: extensions`** from the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
2. Search for **SAS Language Support** (`sas`) and click **Install**.
3. Open any `.sas` file — Zed automatically downloads the self-contained LSP server bundle from GitHub Releases on first activation.

> **Requirement:** Node.js 20+ (or Zed's managed Node runtime) is used to run the LSP server.

### As a Dev Extension (from source)
1. Ensure the LSP bundle and Rust extension build cleanly (see [Building from Source](#building-from-source)).
2. Open Zed's Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
3. Run **`zed: install dev extension`** and select the root of this repository.
4. Open any `.sas` file.

When running locally before a release exists (or offline without a cached release), [`src/lib.rs`](src/lib.rs) automatically falls back to `<extensions>/installed/sas/lsp-server/dist/server.js`. Set `ZED_SAS_LSP_PATH` in your shell environment to point directly to a custom `dist/server.js` during local LSP development.

## Building from Source

### Prerequisites
- **[Node.js](https://nodejs.org/) 20+** (required to run the LSP server)
- **[Bun](https://bun.sh/)** (used for LSP dependency management, type-checking, tests, and bundling)
- **[Rust](https://www.rust-lang.org/tools/install)** with the WASI target installed:
  ```bash
  rustup target add wasm32-wasip2
  ```
- **MinGW `gcc`** (Windows only, needed if running native `tree-sitter test`)

### Commands

```bash
# 1. LSP server checks, tests, bundle, and release archive
cd lsp-server
bun install --frozen-lockfile
bun run check          # tsc --noEmit
bun run test           # 20 test suites, 416 tests
bun run build          # esbuild -> dist/server.js
bun run package        # builds ../sas-lsp-server.tar.gz

# 2. Rust extension wrapper (from repo root)
cd ..
cargo clippy --target wasm32-wasip2 -- -D warnings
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

- **Static analysis only:** `sas` does not connect to a SAS runtime or execute code.
- **No dynamic macro execution:** Turing-complete macro expansion and dynamically constructed tokens (such as runtime string-built code via `CALL EXECUTE` or macro-concatenated identifiers constructed conditionally) cannot be evaluated statically; macro scopes are analyzed syntactically.

## Architecture

```
Zed Editor
 ├── Rust/WASM wrapper (src/lib.rs, target: wasm32-wasip2)
 │     Downloads sas-lsp-server.tar.gz from GitHub Releases into the extension
 │     work dir (with cached offline and local dev-extension fallbacks), and
 │     launches Node over stdio.
 │
 ├── Native tree-sitter grammar (compiled by Zed from extension.toml commit pin)
 │     Drives editor highlighting, brackets, indentation, folding, outline, text objects.
 │
 └── TypeScript LSP server (lsp-server/, bundled to dist/server.js)
       Uses web-tree-sitter (lsp-server/grammars/tree-sitter-sas.wasm) for diagnostics,
       hover, navigation, symbols, completion, signature help, and formatting.
```

## License

MIT — see [`LICENSE`](LICENSE). Catalog JSON assets under `lsp-server/src/data/` are adopted from [`sassoftware/vscode-sas-extension`](https://github.com/sassoftware/vscode-sas-extension) under the Apache License 2.0 (see [`lsp-server/src/data/LICENSE.apache`](lsp-server/src/data/LICENSE.apache) and [`NOTICE`](NOTICE)).
