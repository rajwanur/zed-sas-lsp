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
Diagnostics support both **pull diagnostics** (`textDocument/diagnostic` and `workspace/diagnostic` with `resultId` caching) and push fallback (`publishDiagnostics`) on open, after edits, and automatically when workspace scans or cross-file global symbols change:
- **Syntax diagnostics (Error):** `ERROR` and `MISSING` nodes from the parse tree with cascading-error suppression (`sas.syntax.error`, `missing-semicolon`, `missing-run`, `missing-quit`, `missing-end`, `missing-mend`, `unclosed-construct`).
- **Semantic diagnostics (15 configurable rules):** undeclared macro variable references (respecting nested macro scopes, `%GLOBAL`, `SQL INTO :var`, `CALL SYMPUT`/`SYMPUTX`, `%DO` loop variables, `%nrstr`, and indirect `&&` references), `%MEND` label mismatches (with `relatedInformation` pointing to `%MACRO`), unused macro parameters (`DiagnosticTag.Unnecessary`), unmatched `DO`/`%DO`/`SELECT`/GTL/DS2/`RSUBMIT`/`SUBMIT`/`IML` blocks, unbalanced `PROC`/`RUN`/`QUIT`, invalid per-PROC options, deprecated syntax (`DiagnosticTag.Deprecated`), naming checks, unreachable statements after step termination, macro refs inside single quotes (`single-quoted-macro-ref`), `PROC SQL` terminated with `RUN;` (`interactive-proc-run`), `DATA` steps missing `RUN;` (`missing-data-run`), `MERGE` without `BY` (`merge-without-by`), duplicate `%MACRO` definitions (`duplicate-macro`, with `relatedInformation`), and opt-in `%LET` implicit-global warnings (`implicit-global-let`, default `"off"`). Every rule can be configured via `diagnostics.rules` (`"off" | "hint" | "info" | "warning" | "error"`).
- **Code actions:** QuickFixes covering `;`, `END;`, `RUN;`, `QUIT;`, `%END;`/`%MEND;`, `%MEND` labels, unbalanced `PROC`/`RUN`, `RUN;` → `QUIT;`, single-quote → double-quote conversion, unused parameter removal, and `%LOCAL` declarations inserted cleanly right below the enclosing `%MACRO` header — plus **`source.fixAll.sas`** and **"Extract selection into `%MACRO`"** (`refactor.extract`).

### Navigation, Highlights, Folding, Call Hierarchy, and Symbols
- **Scope-safe Go to Definition & References:** resolves `%macro`, `%local`/parameter/global `&var` (strictly isolating local macro variables to their owning `%MACRO` while skipping shadowing nested macros for globals), `PROC FCMP` functions/subroutines, datasets, libraries, `FILENAME` filerefs, custom `PROC FORMAT` formats, `PROC TEMPLATE` definitions, `PROC IML` `START` modules, and dataset columns across indexed workspace `.sas` files and `sasautos` macro libraries.
- **Rename (`prepareRename` + `rename`) & Linked Editing:** workspace-wide, sigil-preserving renames (`%`, `&`, trailing `.`, `%MEND` labels) with scope-safe macro variable isolation, protection for `&SYS*` and built-in libraries, plus live synchronized **Linked Editing Ranges** for `%macro`/`%mend` and `PROC IML` `START`/`FINISH`.
- **Call Hierarchy & Selection Ranges:** `callHierarchy/incomingCalls` & `outgoingCalls` for `%MACRO` and `PROC FCMP` callables, plus AST-backed smart selection expansion (`textDocument/selectionRange`).
- **Dataset Schema & Lineage Index:** tracks column metadata (type, length, format, informat, label, definition range) across `DATA` steps (`SET`/`MERGE`/`UPDATE`, `KEEP`/`DROP`/`RENAME`), `PROC SQL CREATE TABLE/VIEW`, `PROC MEANS`/`SUMMARY`, and `PROC FREQ` outputs — powering column hover, go-to-definition, completion, and `_LAST_` fallback inside `PROC` steps.
- **Inlay Hints & Document Colors:** optional parameter name hints for positional `%MACRO`, `PROC FCMP`, and multi-arg built-in function calls, trailing block-closing labels on long blocks (≥ 25 lines), opt-in inferred variable type/format and constant macro value hints, and inline color previews/presentations for `CXrrggbb` and 408 named SAS colors.
- **Document Highlights, Folding, Links & Semantic Tokens v2:** `Read` vs `Write` highlights; AST block, comment, and `#region`/`#endregion` folding; `%INCLUDE` links (static paths and `FILENAME` filerefs across multi-root workspaces and `sasautos`); and **Semantic Tokens v2** (`full: { delta: true }`, `range: true`, `parameter` type, and `declaration`/`readonly`/`defaultLibrary`/`static`/`deprecated` modifiers).
- **Document and Workspace Symbols:** file outline (`textDocument/documentSymbol`) and project symbol search (`workspace/symbol`) with accurate kinds and Zed `CodeLabel` syntax highlighting.

### Completion and Signature Help
- **Completion v2:** returns `CompletionList` with `labelDetails`, optional snippet `insertTextFormat`, context suppression inside comments/single-quoted strings, relative `.sas` path completion inside `%INCLUDE "..."` / `FILENAME ... "..."`, narrowed specialized contexts (formats, style attrs, dataset options, option values), scope-aware `&` completion (no cross-macro parameter leaks), dataset column completion at Tier 0, and full Markdown `completionItem/resolve`. Covers `PROC <prefix>` names, local DATA step variables, `LIBNAME` + built-in libraries, user `PROC FCMP` functions, custom `PROC FORMAT` formats, keywords, functions, `DATA`/`MACRO` JSON statements & options, dataset options, automatic/user macro variables (`&`), user/custom macros and macro directives/functions (`%`), datasets (`.`), `CALL` routines, hash/hiter and `JAVAOBJ` methods, `PROC IML`, DS2, ODS + `OPTIONS(...)` sub-options, SAS/GRAPH numbered statements and in-file `AXISn`/`LEGENDn` refs, GTL (`STATGRAPH`), named colors, and formats/informats.
- **Signature Help:** triggered on `(` and `,` with string-literal-aware comma tracking, `%sysfunc(fn(...), <format>)` 2nd-arg support, nested call tracking, `SASContextPrompt`/`DS2ContextPrompt` overload resolution, built-in SAS/DS2/IML/macro functions, `CALL` routines, hash/`JAVAOBJ` methods, user `PROC FCMP` functions/subroutines, user `%MACRO` definitions, and configured custom macros.

### Formatting v2
- Full-document (`textDocument/formatting`), selection range (`textDocument/rangeFormatting`), and on-type (`\n` and `;` block-closing dedent) formatting.
- Honors `insertSpaces` (spaces vs tabs), `trimTrailingWhitespace`, `insertFinalNewline`, configurable `alignEquals`, and optional `keywordCase` (`"preserve" | "upper" | "lower"`).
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
bun run test           # 30 test suites, 475 tests (incl. stdio E2E & 26/26 s-test corpus)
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

The LSP server explicitly negotiates **`utf-16` position encoding** (matching `web-tree-sitter`, JS strings, `vscode-languageserver-textdocument`, and Zed's native UTF-8 ↔ UTF-16 translation) and supports multi-root `workspaceFolders` with live `WorkDoneProgress` indexing.

### Configuring via Zed `settings.json`

`src/lib.rs` forwards Zed's `LspSettings` (`binary`, `initialization_options`, and `settings`) to `sas-language-server` with live reload via `workspace/didChangeConfiguration`:

```jsonc
{
  "lsp": {
    "sas-language-server": {
      // Optional binary override
      // "binary": { "path": "/path/to/node", "arguments": ["/path/to/dist/server.js", "--stdio"] },
      "settings": {
        "sas": {
          "sasautos": ["/path/to/shared-macros"],
          "customMacros": [
            {
              "name": "my_corp_macro",
              "description": "Corporate reporting helper",
              "parameters": [{ "name": "indata" }, { "name": "outdata", "defaultValue": "work.out" }]
            }
          ],
          "workspace": {
            "maxIndexedFiles": 1000,
            "maxFileSizeBytes": 2097152,
            "excludeGlobs": []
          },
          "diagnostics": {
            "enabled": true,
            "debounceMs": 300,
            "rules": {
              "implicit-global-let": "hint",
              "merge-without-by": "warning",
              "unused-param": "warning"
            }
          },
          "inlayHints": {
            "parameterNames": true,
            "blockClosingLabels": true,
            "blockClosingMinLines": 25,
            "dataVariableTypes": false,
            "macroValues": false
          },
          "formatting": {
            "alignEquals": true,
            "keywordCase": "preserve"
          }
        }
      }
    }
  }
}
```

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
