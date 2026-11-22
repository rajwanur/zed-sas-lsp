# zed-sas

SAS language support for the [Zed editor](https://zed.dev) — syntax highlighting, diagnostics, hover docs, code navigation, zone-aware completion, signature help, code actions, document/workspace symbols, and formatting for SAS programs.

Built for SAS programmers working with clinical-trials and statistical codebases (typically 10–100 files), `zed-sas` turns Zed into a capable SAS editor: parse errors and semantic warnings surface as you type, macros and macro variables navigate cleanly across the workspace, and common syntax mistakes come with one-click fixes.

> **Status:** v0.1.0 — development extension (dev-install). See [Installing in Zed](#installing-in-zed) and the [developer guide](DEVELOPER.md).

---

## Table of Contents

- [Features at a Glance](#features-at-a-glance)
- [SAS Language Coverage](#sas-language-coverage)
- [Feature Reference](#feature-reference)
  - [Syntax Highlighting & Editor Queries](#syntax-highlighting--editor-queries)
  - [Hover Documentation](#hover-documentation)
  - [Diagnostics](#diagnostics)
  - [Code Actions (Quick Fixes)](#code-actions-quick-fixes)
  - [Go to Definition, References & Rename](#go-to-definition-references--rename)
  - [Document & Workspace Symbols](#document--workspace-symbols)
  - [Auto-Completion](#auto-completion)
  - [Signature Help](#signature-help)
  - [Document, Range & On-Type Formatting](#document-range--on-type-formatting)
- [Installing in Zed](#installing-in-zed)
- [Requirements](#requirements)
- [Configuration](#configuration)
- [Scope & Design Boundaries](#scope--design-boundaries)
- [How It Works](#how-it-works)
- [License](#license)

---

## Features at a Glance

| Area | What you get |
|------|--------------|
| **Highlighting & Queries** | Full last-wins token coloring for base SAS, the macro language (including full DATA/PROC highlighting inside `%MACRO` bodies without container washout), PROCs, SQL, GTL, and FCMP — plus brackets (`() [] {}`), folding, outline, indentation, and Vim text objects. |
| **Hover** | Rich Markdown documentation on hover for SAS keywords, 423 PROCs, PROC statements/options, 869 built-in/macro functions, SAS formats/informats (`BESTw.`, `$w.`, `YYMMDDw.`, `DOLLARw.d`), automatic macro variables, and workspace `%MACRO` / `%LET` definitions. |
| **Diagnostics** | Cascading-suppressed syntax diagnostics **plus** 9 semantic rules covering nested macro scoping, `%GLOBAL`/`%LOCAL`, `SQL INTO :var`, `CALL SYMPUT`/`SYMPUTX`, `%do` loop vars, invalid PROC options, unbalanced `PROC`/`RUN`/`QUIT`, and unmatched `DO`/`%DO`/`SELECT`/GTL blocks. |
| **Quick fixes** | 9 one-click `QuickFix` actions covering missing `;`, `END;`, `RUN;`, `QUIT;`, `%END;`/`%MEND;`, mismatched `%MEND` labels, unbalanced `PROC`/`RUN`, and undeclared macro variables (`%LOCAL` / `%LET`). |
| **Navigation** | Cross-file go-to-definition, find references (including unopened workspace files on disk), and sigil-preserving workspace-wide rename (`%`, `&`, trailing `.`), updated live via file watching. |
| **Symbols** | Document outline (`textDocument/documentSymbol`) and project search (`workspace/symbol`). |
| **Completion** | Zone-aware completion: 197 keywords, 423 PROCs, 869 functions, 71 automatic macro vars + workspace `%LET` on `&`, user `%MACRO` / `%macro_fn` on `%`, dataset completion on `.`, and per-PROC statement/option suggestions. |
| **Signature help** | Parameter hints with active-parameter tracking on `(` and `,` for built-in SAS functions, built-in `%macro` functions, and user-defined `%MACRO` definitions. |
| **Formatting** | Full-document, range, and on-type (`\n`, `;`) formatting with cumulative block indentation (`DO`/`%DO`/`SELECT`/`FCMP`/`GTL`/`COMPUTE`), CRLF-safe `=` alignment, and verbatim preservation of `CARDS`/`DATALINES`. |

---

## SAS Language Coverage

The extension is built on a custom [tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar validated across **267 / 267** corpus test cases and clinical/macro stress suites with zero false syntax errors.

### Supported Constructs

**Base SAS (DATA step):**
- Control flow: `IF/THEN/ELSE`, `DO` (iterative, `WHILE`, `UNTIL`), `SELECT/WHEN/OTHERWISE`, `RETURN`, `GOTO`, `LINK`
- Data-handling & declarations: `SET`, `MERGE`, `UPDATE`, `MODIFY`, `KEEP`, `DROP`, `RETAIN`, `LENGTH`, `FORMAT`, `INFORMAT`, `LABEL`, `ATTRIB`, `ARRAY` (incl. bounds and `_temporary_`), `BY`, `WHERE`, `OUTPUT`, `DELETE`, `CALL`, `INPUT` (incl. pointer/column controls), `PUT`, hash objects (`DECLARE HASH`)
- `CARDS` / `DATALINES` / `CARDS4` / `DATALINES4` raw data blocks (external-scanned and preserved verbatim)
- Expressions, array element access (`x[i]`, `x{i}`), function calls, comparison & logical operators

**SAS Macro language:**
- Definitions & scoping: `%MACRO`/`%MEND` (with optional positional/keyword parameters, default values, and optional label), `%GLOBAL`, `%LOCAL`, `%SYMDEL`
- Full `DATA` and `PROC` steps nested inside `%MACRO ... %MEND` bodies
- Control flow: `%DO` (plain, `%WHILE`, `%UNTIL`, iterative `%TO`/`%BY`), `%IF`/`%THEN`/`%ELSE`, `%GOTO`, `%RETURN`, `%ABORT`, labels (`%label:`)
- Declarations & I/O: `%LET` (incl. empty `%let x =;`), `%PUT`, `%INCLUDE`/`%INC`
- User macro calls (`%foo;`, `%foo(a, b);`), variable references (`&var`, `&var.`, indirect `&&var&i.`), and compound dataset/identifier concatenation
- Built-in macro functions: `%sysfunc`, `%scan`, `%substr`, `%upcase`, `%lowcase`, `%length`, `%index`, `%eval`, `%sysevalf`, `%str`, `%nrstr`, `%bquote`, `%nrbquote`, `%unquote`, etc.
- Macro comments: `%* ... ;`

**Procedures & DSLs:**
- Consolidated procedure grammar + per-PROC statement & option intelligence across clinical and analytics workflows: `SQL`, `MEANS`/`SUMMARY`, `FREQ`, `REPORT` (`column`, `define`, `compute` / `endcomp`), `TABULATE`, `PRINT`, `SORT`, `TRANSPOSE`, `CONTENTS`, `IMPORT`, `EXPORT`, `COMPARE`, `DATASETS`, `OPTIONS`, `APPEND`, `UNIVARIATE`, `CORR`, `REG`, `GLM`, `MIXED`, `LOGISTIC`, `PHREG`, `LIFETEST`, `GPLOT`, `SGPLOT`, `FORMAT` (`value`/`invalue`/`picture`), `FCMP` (`function`/`subroutine`), `TEMPLATE` / GTL (`define statgraph`, `layout` / `endlayout`), and more.

**PROC SQL:**
- `SELECT [DISTINCT]`, `AS` aliases, `*`, `a.*`, `FROM` (librefs, macro refs, subqueries, aliases), `WHERE`, joins (`INNER/LEFT/RIGHT/FULL/CROSS JOIN ... ON`), `GROUP BY [CALCULATED]`, `HAVING`, `ORDER BY [CALCULATED] ASC/DESC`, `INTO :var [SEPARATED BY ...]` (including macro variable ranges), `CREATE TABLE/VIEW ... AS SELECT`, `DROP`, `INSERT`, `UPDATE`, `DELETE`, `ALTER`, `DISCONNECT`, `RESET`, `VALIDATE`.

**Literals, Formats & Comments:**
- Quoted strings with doubled-quote escaping, name literals (`'subject id'n`), missing values (`.`, `.A`–`.Z`, `._`)
- SAS formats/informats (`$10.`, `$char10.`, `8.`, `8.2`, `yymmdd10.`, `date9.`, `is8601da.`, `dollar12.2`)
- Block comments `/* ... */` (including nested comments), line comments `* ... ;`, macro comments `%* ... ;`
- Global statements: `LIBNAME`, `FILENAME`, `OPTIONS`, `TITLE`/`TITLE1`–`TITLE9`, `FOOTNOTE`/`FOOTNOTE1`–`FOOTNOTE9`, `ODS`, `X`

---

## Feature Reference

### Syntax Highlighting & Editor Queries

Query files under `languages/sas/` configure:

- **Token highlighting (`highlights.scm`):** base SAS keywords, `data`/`proc` markers, PROC statement keywords, SQL clauses, operators, formats, strings, comments, macro keywords (`%macro`, `%do`, `%if`, `%let`, etc.), macro functions (`%sysfunc`, `%scan`, etc.), and `&var` references. Container macro rules do not wash out inner SAS tokens.
- **Brackets (`brackets.scm`):** `( )`, `[ ]`, `{ }`
- **Indentation (`indents.scm`):** `DATA`/`PROC`, `%MACRO`, `DO`/`%DO`, `SELECT`, `FCMP`, `GTL`, and `REPORT` `COMPUTE` blocks
- **Folding (`folding.scm`)** & **Outline (`outline.scm`):** anchored step/macro/block outlines without duplicate entries
- **Text objects (`textobjects.scm`):** functions (`%macro`, `fcmp`), classes (`data_step`, `proc_step`), blocks (`do_block`, `%do`, `select_statement`, `gtl`), comments

### Hover Documentation

`textDocument/hover` resolves the cursor token syntactically (`cursor-symbol.ts`) and renders Markdown via `doc-renderer.ts`:
- Built-in SAS functions and `%macro` functions (signature, syntax, description, parameters)
- Procedures, global statements, and context-specific PROC statements/options
- Formats & informats (`BESTw.`, `$w.`, `YYMMDDw.`, `DOLLARw.d`, etc.)
- Automatic `&SYS*` macro variables plus workspace `%MACRO` and `%LET` definitions

### Diagnostics

Diagnostics publish after edits (debounced 500 ms) and combine syntax + semantic analysis:

**Syntax diagnostics** (Severity: Error — `ERROR` and `MISSING` nodes with cascading-error suppression):

| Code | Message |
|------|---------|
| `sas.syntax.error` | `Syntax error: unexpected <context>` |
| `sas.syntax.missing-semicolon` | Missing semicolon |
| `sas.syntax.missing-run` | Missing RUN statement |
| `sas.syntax.missing-quit` | Missing QUIT statement |
| `sas.syntax.missing-end` | Missing END |
| `sas.syntax.missing-mend` | Missing %MEND / Missing %END |
| `sas.syntax.unclosed-construct` | `Missing <type>` |

**Semantic diagnostics** (Severity: Warning — 9 rules emitting 10 diagnostic codes in `semantic-linter.ts`):

| Code | What it checks |
|------|----------------|
| `sas.semantic.undeclared-variable` | `&var` reference with no in-scope `%LET`, macro param, `%GLOBAL`/`%LOCAL`, `%DO` loop var, `SQL INTO :var`, `CALL SYMPUT`/`SYMPUTX`, or automatic macro var (respecting nested macro scopes, `%nrstr`, and indirect `&&` refs). |
| `sas.semantic.missing-mend-label` | `%MEND` is missing its label or mismatches the enclosing `%MACRO` name. |
| `sas.semantic.unused-param` | Macro parameter is declared on `%MACRO` but never referenced in the body. |
| `sas.semantic.unmatched-do` | Unclosed `DO`, `%DO`, `SELECT`, or `GTL` layout/define block. |
| `sas.semantic.unmatched-end` | Stray `END`, `%END`, `ENDSELECT`, or `ENDLAYOUT` without an opener. |
| `sas.semantic.unbalanced-proc-run` | Unclosed interactive/step PROC missing its `RUN;` or `QUIT;`. |
| `sas.semantic.invalid-proc-option` | Option key used on a `PROC` step that is not valid for that procedure (checked against `proc-options.generated.json` + overlay, excluding `(dataset options)`). |
| `sas.semantic.deprecated-syntax` | Legacy/deprecated SAS constructs where modern equivalents exist. |
| `sas.semantic.naming-convention` | Optional style/naming checks where applicable. |
| `sas.semantic.unreachable-after-run` | Unreachable statements in contexts terminated earlier inside a step. |

### Code Actions (Quick Fixes)

Every diagnostic emitted with `source: "sas"` supports quick fixes via `textDocument/codeAction`:
- `sas.syntax.missing-semicolon` → Insert `;`
- `sas.syntax.missing-end` → Insert `END;`
- `sas.syntax.missing-run` → Insert `RUN;`
- `sas.syntax.missing-quit` → Insert `QUIT;`
- `sas.syntax.missing-mend` → Insert `%END;` or `%MEND;`
- `sas.syntax.unclosed-construct` → Insert `RUN;`
- `sas.semantic.unbalanced-proc-run` → Insert missing `RUN;` or `QUIT;`
- `sas.semantic.missing-mend-label` → Fix `%MEND <correctLabel>;`
- `sas.semantic.undeclared-variable` → Insert `%LOCAL <var>;` (inside macro) or `%LET <var> = ;` (top-level)

### Go to Definition, References & Rename

- **Go to Definition (`textDocument/definition`):** resolves `%macro`, `&var`, and parameter usages to definitions (including across indexed workspace files).
- **Find References (`textDocument/references`):** finds macro definitions/`%MEND`/calls (`macro_call_statement` AST + comments/strings excluded appropriately), `&var` declarations/references, libraries, and datasets across all indexed workspace `.sas` files (reading unopened files from disk).
- **Rename (`textDocument/rename` & `prepareRename`):** workspace-wide sigil-preserving edits (`%`, `&`, trailing `.`, `%MEND` labels), protecting automatic `&SYS*` macro variables from accidental rename.
- **Live Workspace Watching:** `workspace/didChangeWatchedFiles` keeps the index current when `.sas` files are created, modified, or deleted outside open tabs.

### Document & Workspace Symbols

- **Document Symbols (`textDocument/documentSymbol`):** hierarchical outline for `%MACRO`, `DATA`, `PROC`, and global statements.
- **Workspace Symbols (`workspace/symbol`):** fast fuzzy/prefix search across all indexed SAS symbols in the workspace.

### Auto-Completion

Triggered automatically on typing and via `&`, `%`, `(`, `.`:
- **Static & Adopted Catalogs:** **197 keywords**, **423 PROCs**, **869 functions/macro functions**, **71 automatic macro variables** (with lazy documentation resolution via `completionItem/resolve`).
- **Context / Zone-Aware:** offers PROC-specific statements and valid options inside `PROC` blocks, DATA-step statements inside `DATA` steps, user `%MACRO` & `%macro_fn` suggestions on `%`, workspace/local `%LET` + automatic macro variables on `&`, and library datasets on `.`.

### Signature Help

Triggered by `(` and `,`:
- Shows signatures and highlights the active comma-delimited parameter (respecting nested calls) for:
  - Built-in SAS functions
  - Built-in `%macro` functions
  - User-defined `%MACRO` definitions in the workspace

### Document, Range & On-Type Formatting

- **Full Document (`textDocument/formatting`)** & **Range Formatting (`textDocument/rangeFormatting`)**
- **On-Type Formatting (`textDocument/onTypeFormatting` on `\n` and `;`):** automatic indentation adjustments as you finish a block header or closing statement
- **CRLF-safe `=` alignment:** aligns contiguous assignment groups accurately across both LF and CRLF files
- **Verbatim data blocks:** `CARDS` / `DATALINES` blocks are never modified

---

## Installing in Zed

This is currently a **development extension** — install from a local checkout:

1. Build the LSP server tarball and Rust extension (see [Building from source](#building-from-source)).
2. Open Zed → Command Palette (`Ctrl+Shift+P`).
3. Run **`zed: install dev extension`**.
4. Select this repository's root directory (`d:\Work\zed-sas-lsp`).
5. Open a `.sas` file — highlighting, LSP diagnostics, hover, completion, and formatting activate automatically.

> **Reinstalling after changes:** rebuild `sas-lsp-server-0.1.0.tgz` (and bump `BUILD_STAMP` in `src/lib.rs` if reinstalling over a prior dev extension work dir) and run **`zed: install dev extension`** again so Zed recompiles any grammar update and unpacks the updated server tarball.

### Building from source

```bash
# 1. LSP server tests, type-check, bundle & tarball
cd lsp-server
bun install
bun run check          # tsc --noEmit
bunx vitest run        # 19 suites, 365 tests
bun run build          # esbuild -> dist/server.js
npm pack               # produces sas-lsp-server-0.1.0.tgz

# 2. (Optional) Rebuild grammar WASM when grammars/sas/grammar.js changes
cd ../grammars/sas
npx tree-sitter generate
CC=gcc npx tree-sitter test   # 267/267 passing
npx tree-sitter build --wasm
cp tree-sitter-sas.wasm ../../lsp-server/grammars/

# 3. Zed extension wrapper (WASI WASM component)
cd ../..
cargo build --target wasm32-wasip2 --release
```

Pre-built artifacts are tracked where needed (`lsp-server/dist/server.js`, `lsp-server/grammars/tree-sitter-sas.wasm`), so step 2 is only needed if you modify the grammar itself.

---

## Requirements

- **[Node.js](https://nodejs.org/) 20+** — must be available on PATH / Zed node runtime for running the LSP server.
- **[Bun](https://bun.sh/)** — JavaScript package manager and script/test runner used during development (with `npm pack` used to generate the Zed-compatible `.tgz` package).
- **[Zed editor](https://zed.dev)** — latest stable.
- **[Rust](https://www.rust-lang.org/tools/install)** with `wasm32-wasip2` target (`rustup target add wasm32-wasip2`) — needed to compile `src/lib.rs`.

---

## Configuration

Language editor defaults are defined in [`languages/sas/config.toml`](languages/sas/config.toml):
- **Tab size:** 2 spaces
- **Word characters:** `_`
- **Line/Block comments:** `/* ... */`
- **Brackets:** `( )`, `[ ]`, `{ }`
- **Snippets:** [`snippets/sas.json`](snippets/sas.json)

---

## Scope & Design Boundaries

- **No SAS code execution** — `zed-sas` is purely static analysis; running SAS code requires a SAS runtime and is out of scope.
- **No full Turing-complete macro execution** — macro bodies, dynamic string generation, and conditional `%if` branches are analyzed statically using best-effort scope tracking.
- **UTF-16 / UTF-8 position negotiation** — negotiates UTF-8 or UTF-16 accurately with the client and converts `web-tree-sitter` UTF-16 columns cleanly when UTF-8 is selected.
- **Dev-install delivery** — delivered via a local tarball unpacked into Zed's per-extension `node_modules` via `zed::npm_install_package`.

---

## How It Works

Three decoupled layers share the same tree-sitter grammar:

```
Zed Editor
 ├── Rust extension wrapper (src/lib.rs -> wasm32-wasip2)
 │     Detects host OS via zed::current_platform(), unpacks sas-lsp-server-0.1.0.tgz
 │     into durable node_modules/ (tracked via BUILD_STAMP), and spawns Node LSP.
 │
 ├── Tree-sitter SAS grammar (C, compiled by Zed from pinned commit in extension.toml)
 │     Editor surface: drives highlights, brackets, indents, folding, outline, textobjects.
 │
 └── TypeScript LSP server (lsp-server/)
       Diagnostics, hover, symbols, navigation, completion, signature help, formatting.
       Parses via web-tree-sitter WASM (lsp-server/grammars/tree-sitter-sas.wasm).
```

SAS source is parsed **twice** — once natively by Zed for editor queries, and once by the LSP via `web-tree-sitter` WASM. Keeping `extension.toml`'s pinned commit and `lsp-server/grammars/tree-sitter-sas.wasm` in sync ensures editor highlighting and LSP intelligence stay aligned.

---

## License

MIT (see also [`lsp-server/src/data/LICENSE.apache`](lsp-server/src/data/LICENSE.apache) for adopted SAS documentation JSON assets).
