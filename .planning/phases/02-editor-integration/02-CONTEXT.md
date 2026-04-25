# Phase 2: Editor Integration - Context

**Gathered:** 2026-04-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the Rust/WASM extension wrapper and all Tree-sitter query files so users see rich syntax highlighting, bracket matching, code folding, document outline, auto-indentation, SQL-aware highlighting inside PROC SQL, and vim text-object motions when opening SAS files in Zed. This phase delivers the editor-facing layer — no LSP server (that's Phase 3+).

</domain>

<decisions>
## Implementation Decisions

### Highlighting Granularity
- **D-01:** Use extended standard Tree-sitter captures for rich visual distinction. Map SAS constructs to Zed's built-in capture names beyond the basics — @type for PROC names, @constructor for DATA step names, @constant for macro variables, @attribute for formats/informats, @number for numeric literals, etc.
- **D-02:** Macro language constructs (%MACRO, %DO, %LET, %MEND, %IF, etc.) use @preproc capture — visually distinct from base SAS @keyword captures. This separates the two SAS sub-languages in the editor.
- **D-03:** PROC step names (SQL, MEANS, FREQ, etc.) and DATA step names use @constructor capture. These are the "section headers" of SAS programs and should stand out.

### Extension Wrapper Design
- **D-04:** Minimal skeleton Rust extension — only what's mandatory: grammar registration via extension.toml, language config via config.toml, and `language_server_command()` pointing to Node.js LSP (for Phase 3+). Zero custom Rust logic.
- **D-05:** Follow ARCHITECTURE.md recommended project structure: extension.toml + Cargo.toml + src/lib.rs at repo root, languages/sas/config.toml + query files in languages/sas/, tree-sitter-sas/ as grammar subtree. Grammar referenced via local path during dev, commit SHA for release.
- **D-06:** Register both SAS comment styles in config.toml: block comments (`/* */`) and line comments (`* ;`). Note: SAS line comments are semicolon-terminated (not prefix-based) — researcher must verify Zed handles this correctly.

### SQL Injection Scope
- **D-07:** Use SAS grammar's existing SQL node types (sql_select_statement, sql_from_clause, sql_where_clause, etc.) for PROC SQL highlighting. No external tree-sitter-sql dependency.
- **D-08:** Map SQL-specific clauses to @type capture for visual distinction from base SAS keywords. SQL sections look subtly different without a separate grammar.

### Text Objects & Folding
- **D-09:** Full nesting for code folding — DATA steps, PROC steps, macro definitions, DO blocks, and %DO blocks are all foldable. Users can collapse at every nesting level.
- **D-10:** Standard Vim text object mappings: %MACRO definitions → @function.around/@function.inside, DATA steps → @class.around/@class.inside, DO blocks → @block.around/@block.inside.
- **D-11:** Document outline shows DATA steps, PROC steps, macro definitions, AND global statements (LIBNAME, FILENAME, OPTIONS, TITLE, FOOTNOTE). SAS programmers frequently reference LIBNAME/FILENAME declarations.

### Claude's Discretion
- Exact highlight capture assignments for individual node types (which specific @capture for which specific node)
- indents.scm indentation increment size
- Bracket pair definitions beyond obvious ones (parentheses, brackets)
- Query file organization within languages/sas/
- Whether to create separate fold.scm or use Zed's built-in folding from AST structure

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Architecture & Stack
- `.planning/research/ARCHITECTURE.md` — Three-layer architecture, recommended project structure, extension trait pattern, query-file feature matrix, data flows
- `.planning/research/STACK.md` — Verified technology versions (zed-extension-api 0.7.0, tree-sitter 0.26.x, Rust edition 2024), query file priority table
- `.planning/research/FEATURES.md` — Feature landscape, query-file dependencies, SAS-specific capture recommendations
- `.planning/research/PITFALLS.md` — Critical pitfalls for tree-sitter query development, external scanner risks, LSP Content-Length issues

### Project Context
- `.planning/PROJECT.md` — Project vision, constraints, key decisions
- `.planning/REQUIREMENTS.md` — Requirements PARSE-01 through PARSE-08 (this phase's deliverables)
- `.planning/ROADMAP.md` — Phase structure and dependencies
- `.planning/phases/01-grammar-foundation/01-CONTEXT.md` — Phase 1 decisions (dedicated PROC grammars, monorepo, macro language scope)

### Grammar Reference
- `tree-sitter-sas/grammar.js` — Grammar definition with all rules and node types
- `tree-sitter-sas/src/node-types.json` — Complete list of 130+ named node types available for query captures
- `tree-sitter-sas/tree-sitter.json` — Grammar metadata (scope: source.sas, file-types: sas)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `tree-sitter-sas/` grammar: Complete with 135 tests passing, 130+ named node types including data_step, proc_step, macro_definition, sql_select_statement, do_block, block_comment, line_comment, macro_variable_reference, etc.
- `tree-sitter-sas/src/node-types.json`: Machine-readable list of all grammar node types — essential reference for writing query files
- `tree-sitter-sas/queries/`: Empty directory — query files will go here OR in languages/sas/ per ARCHITECTURE.md structure

### Established Patterns
- Monorepo structure from Phase 1 (D-04)
- Case-insensitive keyword handling via `word` token in grammar
- Flat proc_body dispatch with unique prefixed statement types
- External scanner for CARDS/DATALINES blocks

### Integration Points
- Grammar output consumed by Zed via extension.toml grammar entry with commit SHA
- Query files loaded by Zed at language activation time (highlights.scm, brackets.scm, etc.)
- config.toml defines comment delimiters, tab size, word characters, bracket definitions
- LSP server startup command in extension wrapper (for Phase 3+)
- Node types from grammar must match query file captures exactly

</code_context>

<specifics>
## Specific Ideas

- SAS line comments (`*text;`) are unusual — semicolon-terminated, not prefix-based. Researcher must verify Zed's config.toml line_comment mechanism handles this correctly. May need alternative approach.
- The SAS VS Code extension (sassoftware/vscode-sas-extension) uses 15+ custom semantic token types — useful reference for what SAS programmers expect visually, but Zed has a fixed capture set so we adapt.
- Grammar has dedicated SQL node types (sql_select_statement, sql_from_clause, sql_where_clause, sql_join_clause, etc.) that enable SQL-specific highlighting without external grammar.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-editor-integration*
*Context gathered: 2026-04-25*
