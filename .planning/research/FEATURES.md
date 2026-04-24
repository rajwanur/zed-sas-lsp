# Feature Landscape

**Domain:** IDE language extension for SAS (statistical/analytical programming language)
**Researched:** 2026-04-24

## Table Stakes

Features users expect. Missing = product feels incomplete. Benchmarked against the official SAS VS Code extension (sassoftware/vscode-sas-extension v1.19.1) and standard IDE language support expectations.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Syntax highlighting (SAS keywords, strings, comments, DATA/PROC steps, macro calls) | Every code editor provides this; the SAS VS Code extension has rich highlighting with 15+ custom semantic token types (date, time, format, macro-ref, proc-name, sec-keyword, etc.) | High | Requires complete tree-sitter grammar. SAS has multiple sub-languages: base SAS, macro language, PROC-specific syntax, SQL pass-through, CARDS/DATALINES blocks. The highlights.scm query file maps AST nodes to Zed's capture types (@keyword, @string, @comment, @function, @preproc, etc.) |
| Bracket matching and rainbow brackets | Standard editor feature; SAS uses parentheses, brackets, and quoted strings extensively in macro code | Low | Requires brackets.scm query file mapping SAS bracket pairs (@open/@close captures). Straightforward once grammar exists |
| Code folding (DATA/PROC steps, macro definitions, DO blocks) | Users navigate large SAS programs by collapsing sections; the SAS VS Code extension supports this | Med | Requires tree-sitter grammar with appropriate folding range node types. Zed derives folding from the AST structure defined in the grammar |
| Comment toggling | Universal editor expectation; SAS has both block (`/* */`) and line (`* ;`) comment styles | Low | Requires config.toml `block_comment` and `line_comment` settings. SAS line comments use `*text;` syntax which is unusual (semicolon-terminated, not prefix-based) -- may need custom handling |
| Auto-indentation (DO/END blocks, DATA/PROC steps) | Users expect proper indentation when pressing Enter inside a block | Med | Requires indents.scm query file. SAS indentation follows block structure (DO/END, DATA/RUN, PROC/RUN or PROC/QUIT). The `@indent` and `@end` captures handle this |
| Document outline (DATA/PROC steps, macro definitions) | Primary navigation mechanism for SAS programs; the SAS VS Code extension provides outline view | Med | Requires outline.scm query file with @name, @item, @context captures. SAS outlines show DATA steps, PROC steps, %MACRO definitions as top-level items |
| Diagnostics (syntax errors) | Red squiggly lines for errors; minimum viable language support | Med | Tree-sitter parse errors translated to LSP diagnostics. Requires the grammar to produce meaningful error nodes, plus LSP code to convert error nodes to publishDiagnostics notifications |
| Go to Definition (macros, global variables) | Users work with existing codebases spanning multiple files; navigation is the primary use case per PROJECT.md | High | Requires workspace symbol index, cross-file resolution. SAS macros defined with %MACRO/%MEND, called with %macroname. Also applicable to %INCLUDE targets |
| Find References | Companion to Go to Definition; standard IDE feature | High | Requires reverse index from definitions to all reference sites across workspace files |
| Basic auto-completion (SAS keywords, PROC names) | Users expect keyword suggestions when typing; the SAS VS Code extension provides completion for keywords, functions, and PROC arguments | Med | LSP textDocument/completion. Can be implemented with static keyword lists initially, then enhanced with context-aware logic. SAS has ~200+ PROC names and hundreds of built-in functions |

## Differentiators

Features that set the product apart from the SAS VS Code extension and other SAS editing tools. Not expected by default, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Tree-sitter-based error recovery | SAS code is frequently in an incomplete state while editing; tree-sitter's incremental parsing with error recovery means highlighting and features degrade gracefully rather than breaking completely | Low (inherent to tree-sitter) | This is a natural advantage of tree-sitter over the regex-based or LSP-only approaches. The grammar just needs to handle partial/incomplete constructs |
| Macro variable suggestions (triggered by `&`) | When users type `&`, suggest workspace macro variables (both user-defined `%LET` variables and automatic `&SYS*` variables) | Med | Requires parsing `%LET` statements and building a variable index. The `&` trigger character is registered via LSP completion trigger characters. The SAS VS Code extension does this but Zed's implementation could be faster due to tree-sitter |
| Signature help for built-in functions | Show parameter hints when calling SUBSTR, INPUT, PUT, TRIM, etc. | Med | LSP textDocument/signatureHelp. Requires a catalog of SAS built-in function signatures. Can be seeded from SAS documentation |
| Semantic linting (undeclared variables, macro issues) | Go beyond syntax errors to warn about likely bugs: using variables never assigned, macro parameters never referenced, missing %MEND labels | High | Rule-based linter layered on top of tree-sitter AST. Requires data flow analysis within DATA steps and macro scope tracking |
| Rename Symbol across workspace | Rename a macro or variable everywhere in the project | High | LSP textDocument/rename. Requires symbol index with reference tracking. Must handle SAS-specific renaming challenges (macro names appear as %name in calls but name in %MACRO definition) |
| Code Actions (quick fixes) | Offer automatic fixes for common syntax errors: missing semicolons, unmatched quotes, misspelled keywords | High | LSP textDocument/codeAction. Requires diagnostic-to-fix mapping. Each fix needs a workspace edit |
| Basic document formatting | Statement alignment, DO/END block indentation, consistent spacing | Med | LSP textDocument/formatting. SAS formatting rules: align ASSIGN statements, indent DO blocks, space around operators. Start with indentation-only, expand to full formatting |
| SQL injection highlighting | SAS programs frequently embed SQL within PROC SQL; inject SQL grammar into PROC SQL blocks | Med | Requires injections.scm to inject tree-sitter-sql into PROC SQL content. Leverages existing tree-sitter-sql grammar. The SAS VS Code extension does not provide distinct SQL highlighting within PROC SQL |
| Text objects for Vim users | Define function.around, class.around, etc. for SAS constructs so Vim-mode users can navigate with ]m, [m, af, if motions | Low | Requires textobjects.scm. Map %MACRO definitions to @function.around, DATA steps to @class.around, DO blocks to @function.inside. Small effort, high value for Vim users in Zed |
| Library/dataset name completion | When users type `libname.` or `work.`, suggest known dataset names from the workspace | Med | Requires parsing LIBNAME statements and tracking dataset references. Limited to static analysis (cannot know actual SAS library contents without execution) |

## Anti-Features

Features to explicitly NOT build. These are traps that consume disproportionate effort for minimal value.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| SAS code execution / run submission | The SAS VS Code extension provides this through proprietary SAS Viya/9.4 connections (REST, SSH, COM, IOM protocols). This requires SAS Institute infrastructure, licenses, and server access. It is a massive feature area (the VS Code extension has connection profiles, authentication, library browsing, table viewing, notebook support) that is orthogonal to code intelligence | Focus purely on code intelligence (editing, navigation, understanding). Users who need to execute code will continue using SAS Studio, SAS EG, or the VS Code extension for that |
| Full macro expansion / static evaluation | SAS macros are Turing-complete preprocessors. Attempting to fully expand `%macro` calls with `%IF/%THEN/%DO`, `%SYSFUNC`, `%SCAN`, etc. is undecidable in general. The SAS VS Code extension itself does not attempt this | Treat macro bodies as opaque text for structural parsing only. Highlight macro syntax, provide navigation to macro definitions, but do not attempt to evaluate or expand macro calls |
| SAS connection profiles / server integration | Connection management (Viya, SAS 9.4, IOM, SSH, COM) is a proprietary integration requiring SAS Institute's backend. The VS Code extension has hundreds of lines of connection profile configuration | Explicitly out of scope per PROJECT.md. This extension is for offline code intelligence |
| Remote file system / SAS Content browsing | The VS Code extension provides tree views for SAS Content and SAS Libraries on remote servers | Out of scope. Users navigate local files only |
| SAS Notebook support | The VS Code extension supports .sasnb notebooks with multi-language cells (SAS, SQL, Python) | Out of scope. Zed's notebook support is different from VS Code's; this would be a separate extension |
| Advanced data flow analysis | Tracking data through SET/MERGE/UPDATE statements to know dataset schemas, variable types, and format assignments at each point. This is an open research problem for SAS (dynamic WHERE clauses, macro-generated variable names) | Provide best-effort symbol indexing (variable names, dataset names) without type/schema tracking |
| PROC-specific argument completion for 200+ PROCs | Each SAS PROC has its own syntax and options. Completing all of them requires maintaining a massive catalog equivalent to SAS documentation | Cover the top 20 most-used PROCs (SQL, MEANS, FREQ, PRINT, SORT, TRANSPOSE, REPORT, TABULATE, CONTENTS, IMPORT, EXPORT, COMPARE, DATASETS, OPTIONS, APPEND, SUMMARY, UNIVARIATE, REG, GPLOT, SGPLOT) and fall back to generic statement completion for others |
| Formatter with SAS-specific style rules (beyond indentation) | Full SAS formatting with statement alignment, keyword casing, comment normalization is complex and opinionated. Users have strong, varied preferences | Provide indentation-only formatting initially. Defer advanced formatting to user configuration in a future phase |

## Feature Dependencies

```
tree-sitter-sas grammar (foundational)
  |
  +---> highlights.scm -----> Syntax highlighting
  +---> brackets.scm -------> Bracket matching
  +---> indents.scm --------> Auto-indentation
  +---> outline.scm --------> Document outline
  +---> textobjects.scm ----> Vim text objects
  +---> injections.scm -----> SQL injection highlighting
  |
  +---> LSP diagnostics ----> Parse error squiggles
        |
        +---> LSP code actions --> Quick fixes
        |
        +---> Symbol index -----> Go to Definition
        |     |
        |     +---> Find References
        |     +---> Rename Symbol
        |     +---> Workspace symbol search
        |
        +---> Static keyword lists --> Basic completion
              |
              +---> Context parsing --> Smart completion
              |     |
              |     +---> Macro variable suggestions (triggered by &)
              |     +---> Library/dataset completion (triggered by .)
              |     +---> Signature help (triggered by ()
              |
              +---> Linting rules --> Semantic warnings
              |
              +---> Formatting rules --> Document formatting
```

Key dependency chains:
- **Grammar is the root dependency** for everything
- **Symbol index is the gateway** to navigation features (go-to-def, references, rename)
- **Context parsing builds on** both the grammar (for AST) and basic completion (for trigger infrastructure)
- **Code actions require diagnostics** (they provide fixes for diagnostics)
- **SQL injection requires** both the SAS grammar and tree-sitter-sql grammar

## MVP Recommendation

Prioritize:

1. **tree-sitter-sas grammar for base SAS** -- Without this, nothing else works. Start with DATA step, PROC step, basic statements, comments, strings. Leave macro language for the next iteration.

2. **Syntax highlighting (highlights.scm) + bracket matching (brackets.scm) + auto-indentation (indents.scm)** -- These three query files provide the minimum viable editing experience. Users see colored code, matching brackets, and proper indentation.

3. **Document outline (outline.scm)** -- DATA/PROC step outline is the primary navigation tool for the target users (CRO programmers reading existing code). High value, moderate effort once grammar exists.

4. **Parse error diagnostics** -- Translate tree-sitter ERROR nodes to LSP diagnostics. Gives users immediate feedback on syntax mistakes.

Defer:

- **Macro language grammar**: Complex sub-language; build after base SAS is solid. The grammar can be extended iteratively.
- **Go to Definition / Find References**: Requires LSP server with symbol index. Valuable but complex.
- **Smart completion**: Requires context parsing infrastructure. Basic keyword completion can be provided sooner via static lists.
- **SQL injection**: Requires integrating tree-sitter-sql. Nice-to-have for PROC SQL users.
- **Formatting**: Low priority for users working with existing codebases.
- **Rename**: High complexity, requires full symbol index with reference tracking.

## Sources

- SAS VS Code extension (sassoftware/vscode-sas-extension v1.19.1): https://github.com/sassoftware/vscode-sas-extension -- Feature benchmark, custom semantic token types (HIGH confidence)
- Zed Language Extension docs: https://zed.dev/docs/extensions/languages -- Tree-sitter query file specifications, capture names (HIGH confidence - official)
- PROJECT.md requirements list: 14 active requirements defining feature scope (HIGH confidence - project definition)
- r-lib/tree-sitter-r: https://github.com/r-lib/tree-sitter-r -- Reference for statistical language tree-sitter grammar structure (MEDIUM confidence - analogous, not SAS-specific)
- GitHub search for tree-sitter SAS: 0 results -- Confirms no existing grammar to build on (HIGH confidence)
- SAS VS Code extension package.json: 15+ custom semantic token types (date, time, dt, format, namelit, numeric, bitmask, hex, sep, macro-sec-keyword, macro-ref, macro-keyword, macro-comment, macro-keyword-param, sec-keyword, proc-name, cards-data) -- Defines the granularity expected for SAS highlighting (MEDIUM confidence - rate limited during research)
