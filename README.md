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
- **Built-in reference:** 462+ documented procedures (including selective `vscode-sas-extension` `v1.22.0` sync with `PROC HYPERTUNE`, `QRUN`, `R`, `SUBSTR`, and 37 supplemental overlay procedures such as `GPRINT`, `PLOT`, `CHART`, `FORECAST`, `NLP`, `NETFLOW`, `LP`, `METADATA`, `OLAP`), 197+ keywords, 870+ SAS/macro functions, `SASContextPrompt` (970 entries) and `DS2ContextPrompt` (708 entries) parameter signatures, 111+ CALL routines, 30 hash package methods/attributes, 20 `JAVAOBJ` methods, 143+ DS2 functions, full `PROC IML` catalog (167 functions, 147 CALL routines, 33 statements), context-specific PROC/global/ODS/SAS/GRAPH statements and options (`DATA`, `MACRO`, `GOPTIONS`, `AXISn`, `SYMBOLn`, `PATTERNn`, `LEGENDn`, `TITLEn`, `FOOTNOTEn`, `STATGRAPH`), ODS `OPTIONS(...)` sub-options, formats/informats, 408 named SAS colors, 102 style attributes, 172 style elements, 34 ODS tagsets, 79 GTL (`STATGRAPH`) statements, and 71+ automatic macro variables — preserving all 415 SAS Help Center documentation links (`support.sas.com`).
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
- **Document Links & Semantic Tokens:** clickable `%INCLUDE` file links (`textDocument/documentLink`) and full semantic highlighting (`textDocument/semanticTokens/full`) for `&var`/`&&var.` inside double-quoted strings, user `%macro` calls, `PROC FCMP` calls, custom formats, libraries, and datasets.
- **Document and Workspace Symbols:** file outline (`textDocument/documentSymbol`, including multi-output `DATA`, `PROC TEMPLATE`, `PROC FORMAT`, `PROC IML` `START` modules, `PROC DS2`, and `RSUBMIT` blocks) and project symbol search (`workspace/symbol`), kept in sync by `workspace/didChangeWatchedFiles`.

### Completion and Signature Help
- **Completion:** triggered on typing and on `&`, `%`, `(`, and `.`, with lazy documentation loading (`completionItem/resolve`) and tiered `sortText` ranking (contextual options/values first, global keywords last). Covers `PROC <prefix>` names, local DATA step variables, `LIBNAME` + built-in (`WORK`, `SASHELP`, `SASUSER`) libraries, user `PROC FCMP` functions, custom `PROC FORMAT` formats, keywords, functions, `DATA`/`MACRO` JSON statements & options, dataset options (`SASDataSetOptions` inside `(...)`), automatic/user macro variables (`&`), user/custom macros and macro directives/functions (`%`), datasets (`.`), `CALL` routines, hash/hiter (`DECLARE`/`DCL`/`_NEW_`) and `JAVAOBJ` methods, `PROC IML` statements/functions/CALLs, DS2 keywords/functions, ODS destinations + `OPTIONS(...)` sub-options, SAS/GRAPH numbered statements and in-file `AXISn`/`LEGENDn` refs, GTL (`STATGRAPH`), named colors, formats/informats, and zone-aware suggestions.
- **Signature Help:** triggered on `(` and `,` with string-literal-aware comma tracking, `%sysfunc(fn(...), <format>)` 2nd-arg support, nested call tracking, `SASContextPrompt`/`DS2ContextPrompt` overload resolution, built-in SAS/DS2/IML/macro functions, `CALL` routines, hash/`JAVAOBJ` methods, user `PROC FCMP` functions/subroutines, user `%MACRO` definitions, and configured custom macros.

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
bun run test           # 23 test suites, 454 tests (including 26/26 s-test conformance corpus)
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
