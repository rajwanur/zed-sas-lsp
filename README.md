# zed-sas

SAS language support for the [Zed editor](https://zed.dev) — syntax highlighting, diagnostics, code navigation, completion, signature help, code actions, and formatting for SAS programs.

Built for SAS programmers working with clinical-trials codebases (typically 10–100 files), zed-sas turns Zed into a capable SAS editor: parse errors are surfaced as you type, macros and macro variables are navigable across the whole workspace, and common syntax mistakes come with one-click fixes.

> **Status:** v0.1.0 — development extension (dev-install). See [Known Limitations](#known-limitations) and the [developer guide](DEVELOPER.md) for the roadmap.

---

## Table of Contents

- [Features at a Glance](#features-at-a-glance)
- [SAS Language Coverage](#sas-language-coverage)
- [Feature Reference](#feature-reference)
  - [Syntax Highlighting](#syntax-highlighting)
  - [Diagnostics](#diagnostics)
  - [Code Actions (Quick Fixes)](#code-actions-quick-fixes)
  - [Go to Definition](#go-to-definition)
  - [Find References](#find-references)
  - [Rename Symbol](#rename-symbol)
  - [Auto-Completion](#auto-completion)
  - [Signature Help](#signature-help)
  - [Document Formatting](#document-formatting)
- [Installing in Zed](#installing-in-zed)
- [Requirements](#requirements)
- [Configuration](#configuration)
- [Known Limitations](#known-limitations)
- [How It Works](#how-it-works)
- [License](#license)

---

## Features at a Glance

| Area | What you get |
|------|--------------|
| **Highlighting** | Full token coloring for base SAS, the macro language, 20 PROC families, and PROC SQL — including dedicated colors for every macro keyword (`%do`, `%if`, `%mend`…) and macro function (`%sysfunc`, `%scan`…). |
| **Diagnostics** | Parse errors (with cascading-error suppression) **plus** 5 semantic rules: undeclared macro variables, `%MEND` label mismatch, unused macro parameters, unmatched `DO`/`%DO`, unmatched `END`/`%END`. |
| **Quick fixes** | 7 one-click code actions for the most common syntax errors. |
| **Navigation** | Go-to-definition, find references, and project-wide rename for macros, macro variables, and macro parameters. |
| **Completion** | 116 keywords, 20 PROCs, 98 built-in functions; macro-variable completion on `&`; library/dataset completion on `.`. |
| **Signature help** | Parameter hints with active-parameter highlighting for the 98 built-in SAS functions. |
| **Formatting** | AST-aware indentation of `DO`/`%DO` blocks and `DATA`/`PROC`/`%MACRO` steps, plus `=` alignment in contiguous assignment groups. |

---

## SAS Language Coverage

The extension is built on a custom [tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar (~200 node types). This is what parses cleanly today.

### Fully supported

**Base SAS (DATA step):**
- All control flow: `IF/THEN/ELSE`, `DO` (iterative/`WHILE`/`UNTIL`), `SELECT/WHEN/OTHERWISE`, `RETURN`, `GOTO`
- Data-handling statements: `SET`, `MERGE`, `UPDATE`, `MODIFY`, `KEEP`, `DROP`, `RETAIN`, `LENGTH`, `FORMAT`, `INFORMAT`, `LABEL`, `ATTRIB`, `ARRAY`, `BY`, `WHERE`, `OUTPUT`, `DELETE`, `CALL`, `INPUT`, `PUT`
- `CARDS` / `DATALINES` / `CARDS4` / `DATALINES4` data blocks (external-scanned — raw data rows are preserved verbatim)
- Assignments, expressions, array element access (`x[i]`, `x{i}`), function calls

**SAS Macro language (full coverage):**
- Definitions and scoping: `%MACRO`/`%MEND` (with optional label), `%GLOBAL`, `%LOCAL`
- Control flow: `%DO` (plain, `%WHILE`, `%UNTIL`, iterative `%to`/`%by`), `%IF`/`%THEN`/`%ELSE`
- Declarations: `%LET` (including empty `%let x =;`)
- I/O: `%PUT <freeform text>;`, `%INCLUDE`/`%INC` (with `/source2` options)
- User macro calls: `%foo;` and `%foo(a,b);`, including inside macro bodies
- Macro variable references: `&var` and `&var.` (with trailing-dot terminator)
- **14 macro functions:** `%sysfunc`, `%scan`, `%substr`, `%upcase`, `%lowcase`, `%length`, `%index`, `%eval`, `%sysevalf`, `%str`, `%nrstr`, `%bquote`, `%nrbquote`, `%unquote`
- Macro comments: `%* ... ;`

**PROC families with dedicated grammar rules (20):**
`MEANS`/`SUMMARY`, `FREQ`, `REPORT`, `TABULATE`, `PRINT`, `TRANSPOSE`, `CONTENTS`, `IMPORT`, `EXPORT`, `COMPARE`, `DATASETS`, `OPTIONS`, `APPEND`, `UNIVARIATE`, `REG`, `GPLOT`, `SGPLOT`, `SQL`, `LOGISTIC`, `FORMAT` (`value`/`invalue`/`picture`)

> `SORT` parses via a permissive fallback (its `BY` statement and options work; it has no dedicated rule).

**PROC SQL (full):**
`SELECT [DISTINCT]` with `AS` aliases, `*`, qualified `a.*`; `FROM` (incl. `lib.ds`, macro refs, subqueries, aliases); `WHERE`; joins (`INNER/LEFT/RIGHT/FULL/CROSS JOIN ... ON`, chained); `GROUP BY [CALCULATED]`; `HAVING`; `ORDER BY [CALCULATED] ASC/DESC`; `CREATE TABLE`/`CREATE VIEW ... AS SELECT`; `DROP TABLE/VIEW/INDEX`; `INSERT INTO ... VALUES`; `DISCONNECT`, `RESET`, `VALIDATE`; qualified columns (`b.x`, `lib.tbl.col`).

**Literals, formats, expressions:**
- Strings: single/double quotes with doubled-quote escaping (`'don''t'`, `"he said ""hi"""`)
- Name literals (VALIDVARNAME=ANY): `'subject id'n`
- Missing values: `.`, `.A`–`.Z`
- Formats/informats: `$10.`, `$char10.`, `8.`, `8.2`, `yymmdd10.`, `date9.`, `is8601da.`
- Operators: `||`, arithmetic, `**`, comparisons (`= ^= ~= <= >= < >`), `IN`, `AND`, `OR`, `NOT`
- Macro-variable refs embedded in dataset names: `adam.&ds`, `&lib.&ds`

**Comments:** block `/* */`, line `* ... ;`, macro `%* ... ;`

**Global statements:** `LIBNAME` (with key=value options), `FILENAME`, `OPTIONS` (incl. `noX` negation), `TITLE`/`TITLE1`–`TITLE9`, `FOOTNOTE`/`FOOTNOTE1`–`FOOTNOTE9`, `ODS`, host `X` command

### Parses via permissive fallback (no errors, shallow AST)

These PROCs and constructs don't have dedicated rules but parse without ERROR nodes — you get highlighting and indentation, just not deep statement-level intelligence:

- Most statistical PROCs: `PHREG`, `MIXED`, `GLM`, `ANOVA`, `LIFETEST`, `NPAR1WAY`, `MI`, `MIANALYZE`
- Graph Template Language (`PROC TEMPLATE` / `DEFINE STATGRAPH` / `LAYOUT`…)
- Hash objects (`DECLARE HASH`)
- Host/command constructs (`DOSUBL`, `CALL EXECUTE`, `FILENAME PIPE`, `RUN CANCEL`)
- PRX (regular expression) functions with embedded delimiters

See [Known Limitations](#known-limitations) for what still produces parse errors.

---

## Feature Reference

### Syntax Highlighting

Token-level coloring via Zed's tree-sitter query engine. Highlights include:

- **Comments** (block, line, macro), **strings**, **numbers**, **operators**, **punctuation**
- **Base-SAS keywords** (`if`/`then`/`do`/`end`/`run`/`set`/`merge`/…) and **section markers** (`data`, `proc`)
- **PROC statement keywords** (`var`, `class`, `tables`, `model`, `column`, `define`, `histogram`, …)
- **Macro keywords** — every `%` keyword gets its own keyword color that stands out against the macro-block tint: `%macro %mend %do %to %by %while %until %if %then %else %let %global %local %put`
- **Macro functions** (`%sysfunc %scan %substr %upcase %eval %str …`) colored as functions
- **Macro variable references** (`&var`) colored as constants
- **DATA/PROC names** highlighted as constructors; **SQL clauses** (`SELECT`/`FROM`/`WHERE`/`JOIN`…) as types
- **Vim text objects** (see `languages/sas/textobjects.scm`): `%macro` → `@function`, DATA step → `@class`, `DO`/`%DO` → `@block`, comments → `@comment`

> **Auto-indent** and **bracket matching** are configured alongside highlighting. Brackets matched: `( )` and `[ ]`. (`{ }` are excluded from bracket-matching because SAS uses braces for array dimensions, not grouping.) Outline and indentation are also driven by the grammar.

### Diagnostics

Diagnostics fire on every save (debounced 500 ms after you stop typing) and combine two sources:

**Syntax diagnostics** (severity: Error) — collected from `ERROR` and `MISSING` nodes in the parse tree. Cascading errors are suppressed: when an `ERROR` node is found, its children aren't walked, so one missing semicolon doesn't produce a wall of red.

| Code | Message |
|------|---------|
| `sas.syntax.error` | Syntax error: unexpected construct |
| `sas.syntax.missing-semicolon` | Missing semicolon |
| `sas.syntax.missing-run` | Missing RUN statement |
| `sas.syntax.missing-quit` | Missing QUIT statement |
| `sas.syntax.missing-end` | Missing END |
| `sas.syntax.missing-mend` | Missing %MEND / Missing %END |
| `sas.syntax.unclosed-construct` | Missing `<type>` |

**Semantic diagnostics** (severity: Warning) — five lint rules:

| Code | What it catches |
|------|-----------------|
| `sas.semantic.undeclared-variable` | A `&var` reference with no matching `%LET`, macro parameter, `%GLOBAL`, or `%LOCAL` declaration in scope. *(Best-effort — macro expansion is not performed. Known to over-warn inside nested macros.)* |
| `sas.semantic.missing-mend-label` | `%MEND` is missing its label, or the label doesn't match the enclosing `%MACRO` name. |
| `sas.semantic.unused-param` | A macro parameter is never referenced via `&param` in the body. |
| `sas.semantic.unmatched-do` | A `DO`/`%DO` block has no matching `END`/`%END`. |
| `sas.semantic.unmatched-end` | An `END`/`%END` appears outside any matched `DO`/`%DO` block. |

### Code Actions (Quick Fixes)

Triggered from the warning/error bulb. Each is a `QuickFix` linked to its diagnostic. Only SAS diagnostics are acted on (other sources are ignored).

| Triggering diagnostic | Action |
|-----------------------|--------|
| `sas.syntax.missing-semicolon` | Add missing semicolon |
| `sas.syntax.missing-end` | Add missing `END;` |
| `sas.syntax.missing-run` | Add missing `RUN;` |
| `sas.syntax.missing-quit` | Add missing `QUIT;` |
| `sas.syntax.missing-mend` | Add missing `%END;` |
| `sas.semantic.missing-mend-label` | Fix `%MEND` label to `%MEND <correctLabel>;` |
| `sas.syntax.unclosed-construct` | Close unclosed construct (adds `RUN;`) |

### Go to Definition

Jump to the definition of the symbol under the cursor. Resolves:

- `&varname` → its `%LET` declaration or macro-parameter definition
- `%macroname` (at a call site) → its `%MACRO` definition
- An identifier inside `%MACRO name` → that macro's definition
- A macro-parameter identifier → its parameter declaration

Returns multiple locations when a name is defined in more than one file. Does **not** resolve dataset or library references to their definitions.

### Find References

Finds all usages of a symbol across **all indexed `.sas` files** in the workspace, including the definition site itself. Works for macros, macro variables/parameters, and datasets/libraries.

For macros, references are matched textually (scanning for `%name` patterns) because user macro calls don't produce dedicated AST nodes. Built-in macro keywords (`%let`, `%do`, `%sysfunc`, …) are excluded so they aren't mistaken for call sites.

### Rename Symbol

Renames a symbol **workspace-wide**, producing a grouped `WorkspaceEdit` across every affected file. Works on macros, macro variables, and macro parameters. Renaming a macro also updates its `%MEND` label.

`prepareRename` guards against mistakes: you can't rename automatic `&SYS*` macro variables (e.g. `&SYSDATE`, `&SYSVER`) — but a user-defined variable whose name happens to start with `sys` *can* be renamed.

### Auto-Completion

Completion routes by trigger character and context:

| Trigger | What you get |
|---------|--------------|
| **Typing (default)** | The full static catalog: **116 keywords**, **20 PROCs** (with descriptions), **98 built-in functions** (with signature detail). |
| **`&`** | Macro variables: workspace-wide `%LET` variables plus **31 automatic macro variables** (`&SYSDATE`, `&SYSVER`, `&SYSLAST`, …). Each shows its source location, or `(automatic)`. |
| **`.`** (after a libref) | Datasets: scoped to the library if datasets exist for it, otherwise all known workspace datasets. |
| **`(`** | Defers to [Signature Help](#signature-help). |

Item **documentation is resolved lazily** — the completion list returns fast, and hover/resolve fetches full parameter docs on demand.

> **Limitation:** default completion is **not context-aware** — it always returns the full catalog regardless of whether you're in a DATA step, PROC, or macro body. User-defined macros are not offered in the default list (only via navigation).

### Signature Help

Triggered by `(`. Shows the parameter list for **built-in functions** (`SUBSTR`, `PUTN`, `CEIL`, …) with the **active parameter highlighted** as you type commas. Correctly handles nested calls (e.g. inside `substr(x, scan(y, …` it knows the cursor belongs to `scan`).

- Case-insensitive (`substr`, `SUBSTR`, `Substr` all resolve)
- Tracks active parameter by counting top-level commas, respecting nested parens
- Returns nothing for unknown functions or when the cursor isn't in a call

> **Limitation:** signature help covers the 98 **built-in functions only** — not PROCs and not user-defined macros.

### Document Formatting

`Format Document` re-indents the whole file using the parse tree (range formatting is not supported):

- **Block indentation:** `DATA`/`PROC` steps, `%MACRO` bodies, and `DO`/`%DO` blocks are indented one level; closing lines (`run`, `quit`, `end`, `%mend`) stay at the parent depth. Nesting is cumulative.
- **`=` alignment:** the `=` in contiguous groups of assignment statements is aligned to the same column. *(Disabled inside `%MACRO` bodies.)*
- **`CARDS`/`DATALINES` blocks are preserved verbatim** — data rows are never re-indented.
- Blank lines are preserved; broken syntax (ERROR nodes) is skipped gracefully.
- Respects `tabSize` (clamped to 1–8, default 2); idempotent on already-formatted code.

---

## Installing in Zed

This is currently a **development extension** — you install it from a local checkout:

1. Build the project (see [Building](#building-from-source-quick) below) so that `lsp-server/dist/server.js` and the grammar artifacts exist.
2. Open Zed → Command Palette (`Ctrl+Shift+P`).
3. Run **zed: install dev extension**.
4. Select this project's root directory.
5. Open a `.sas` file — highlighting and language features activate automatically.

> **Reinstalling after a grammar change:** you must **reinstall** (not reload) the dev extension. Only a full reinstall recompiles the editor-side grammar. See the [developer guide](DEVELOPER.md#grammar-rollout) for the full rollout procedure.

### Building from source (quick)

```bash
# 1. LSP server
cd lsp-server
npm install
npm run build          # esbuild -> dist/server.js

# 2. (Optional) Rebuild the grammar WASM — see DEVELOPER.md for the full procedure
cd ../tree-sitter-sas  # canonical grammar repo
npx tree-sitter generate
npx tree-sitter build --wasm
cp tree-sitter-sas.wasm ../lsp-server/grammars/

# 3. Zed extension wrapper
cd ..
cargo build
```

A pre-built grammar WASM is committed at `lsp-server/grammars/tree-sitter-sas.wasm`, so step 2 is only needed when the grammar changes.

---

## Requirements

- **[Node.js](https://nodejs.org/) 20+** — *must be on your PATH.* The LSP server runs as a Node process that Zed spawns; without Node in PATH, no language intelligence (only highlighting) will work.
- **[Zed editor](https://zed.dev)** — latest stable.
- **[Rust](https://www.rust-lang.org/tools/install)** — only needed to build the extension wrapper (`src/lib.rs`).

> **Windows note:** the grammar WASM build uses `wasi-sdk` (auto-downloaded by `tree-sitter build --wasm`) and needs no C compiler. The grammar test suite uses `gcc` (set `CC=gcc`).

---

## Configuration

There are no user-facing settings yet — no `didChangeConfiguration` handler. The defaults are baked into `languages/sas/config.toml`:

- **Tab size:** 2 spaces
- **Word characters:** `_`
- **Block comment:** `/* ... */`
- **Auto-close before:** `;`, `,`, ` `, `)`
- **Brackets:** `( )`, `[ ]`, `{ }`

Configurable formatting (keyword casing, comment normalization) and settings support are on the [roadmap](DEVELOPER.md#roadmap).

---

## Known Limitations

These are the things that don't work yet or have caveats. The full list with severity and rationale is in the [developer guide](DEVELOPER.md#known-gaps--tech-debt).

**Grammar (produces parse errors / ERROR nodes):**
- **Identifier + macro concatenation** (`_c&i`, `work._cont_&i`) — fundamentally requires macro expansion; unparseable in a pure grammar. *(Workaround: assign to a macro var first, e.g. `%let ds=_cont_&i; … work.&ds`.)*
- **Hash objects** (`declare hash`, `.add_key()`, `.find()`) — fall back to shallow parsing
- **Advanced `INPUT`** — column input (`name $ start-end`) and pointer controls (`@n`, `@@`, `#`) are not modeled
- **Nested block comments** — an inner `*/` terminates the outer comment
- **Some SQL edges:** `count(*)`, dot-access in expressions (`sashelp.class`), `into :macrovar`, `separated by`
- **GTL / `PROC TEMPLATE`** — Graph Template Language parses shallowly
- **Array initialization** with bounds and `_temporary_` (`array x{5} (1 2 3 4 5)`)

**Language intelligence:**
- **No hover** — there is no `textDocument/hover` provider yet (on the roadmap).
- **No document/workspace symbols** — the outline query exists, but LSP `documentSymbol`/`workspaceSymbol` are not registered.
- **Completion is not context-aware** — always returns the full catalog; doesn't filter by DATA-step/PROC/macro zone.
- **Dataset navigation sees only created datasets** — `SET`/`MERGE` read targets aren't indexed for completion/references.
- **Signature help = functions only**, not PROCs or user macros.
- **No file-system watcher** — new `.sas` files created outside the editor require an LSP restart to be indexed.
- **Range formatting not supported** — full-document only.
- **UTF-16 column offsets** for non-ASCII characters are approximate (the conversion is not fully implemented).
- The `undeclared-variable` lint rule has known false positives inside nested macros.

**Operational:**
- The extension is **dev-install only** — not yet published to the Zed extension marketplace. The Rust wrapper contains a machine-specific absolute path to the LSP server that must be refactored before publishing.
- **No code execution** — zed-sas does not (and will not) run SAS code; that requires proprietary SAS infrastructure and is out of scope.

---

## How It Works

Three decoupled layers, one source of truth (the tree-sitter syntax tree):

```
Zed Editor
 ├── Rust extension wrapper (src/lib.rs)
 │     Registers the grammar and spawns the Node.js LSP server.
 │
 ├── Tree-sitter SAS grammar (C, compiled by Zed from the pinned commit)
 │     Editor surface: drives highlighting, brackets, outline, indentation.
 │
 └── TypeScript LSP server (lsp-server/)
      Diagnostics, navigation, completion, signature help, formatting.
      Re-parses via web-tree-sitter WASM (the LSP surface).
```

SAS source is parsed **twice** — once by Zed's C-compiled grammar (for editor features) and once by the LSP via `web-tree-sitter` WASM (for semantic features). Both must point at the same grammar commit, or highlighting and LSP behavior will diverge. The [developer guide](DEVELOPER.md) covers the build, the dual-grammar rollout procedure, and the architecture in depth.

---

## License

MIT
