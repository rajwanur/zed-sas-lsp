# Phase 2: Editor Integration - Research

**Researched:** 2026-04-25
**Domain:** Zed extension wrapper + Tree-sitter query files for SAS language support
**Confidence:** HIGH

## Summary

Phase 2 builds the editor-facing layer of the Zed SAS extension: a minimal Rust/WASM extension wrapper and all Tree-sitter query files that deliver syntax highlighting, bracket matching, code folding, comment toggling, auto-indentation, document outline, SQL-aware highlighting, and vim text-object motions. The grammar (Phase 1, complete with 135 passing tests and 130+ named node types) provides the AST that all query files consume.

The core deliverables are six `.scm` query files (highlights.scm, brackets.scm, outline.scm, indents.scm, injections.scm, textobjects.scm), a config.toml for language configuration, and a minimal Rust extension skeleton (extension.toml + Cargo.toml + src/lib.rs). The Rust extension is deliberately thin -- it registers the grammar and provides the LSP startup command for Phase 3+. All editor intelligence comes from Tree-sitter query files, which run synchronously in Zed's process with zero-latency feedback.

The primary risk is the SAS line comment (`*text;`) which is semicolon-terminated rather than prefix-based. Zed's config.toml `line_comments` field expects prefix strings, so an alternative approach may be needed. A secondary uncertainty is whether `extension.toml` grammar entries use `rev` or `commit` for the commit SHA -- the official docs show `rev` but the reference Java extension uses `commit`.

**Primary recommendation:** Write query files referencing the verified node types from node-types.json, using Zed's verified capture name sets. For the line comment problem, register only block comments in config.toml and rely on the grammar's `line_comment` node type for highlighting. Use `commit` for the grammar SHA (matching real extension examples) and validate during integration testing.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Use extended standard Tree-sitter captures for rich visual distinction. Map SAS constructs to Zed's built-in capture names beyond the basics -- @type for PROC names, @constructor for DATA step names, @constant for macro variables, @attribute for formats/informats, @number for numeric literals, etc.
- **D-02:** Macro language constructs (%MACRO, %DO, %LET, %MEND, %IF, etc.) use @preproc capture -- visually distinct from base SAS @keyword captures. This separates the two SAS sub-languages in the editor.
- **D-03:** PROC step names (SQL, MEANS, FREQ, etc.) and DATA step names use @constructor capture. These are the "section headers" of SAS programs and should stand out.
- **D-04:** Minimal skeleton Rust extension -- only what's mandatory: grammar registration via extension.toml, language config via config.toml, and `language_server_command()` pointing to Node.js LSP (for Phase 3+). Zero custom Rust logic.
- **D-05:** Follow ARCHITECTURE.md recommended project structure: extension.toml + Cargo.toml + src/lib.rs at repo root, languages/sas/config.toml + query files in languages/sas/, tree-sitter-sas/ as grammar subtree. Grammar referenced via local path during dev, commit SHA for release.
- **D-06:** Register both SAS comment styles in config.toml: block comments (`/* */`) and line comments (`* ;`). Note: SAS line comments are semicolon-terminated (not prefix-based) -- researcher must verify Zed handles this correctly.
- **D-07:** Use SAS grammar's existing SQL node types (sql_select_statement, sql_from_clause, sql_where_clause, etc.) for PROC SQL highlighting. No external tree-sitter-sql dependency.
- **D-08:** Map SQL-specific clauses to @type capture for visual distinction from base SAS keywords. SQL sections look subtly different without a separate grammar.
- **D-09:** Full nesting for code folding -- DATA steps, PROC steps, macro definitions, DO blocks, and %DO blocks are all foldable. Users can collapse at every nesting level.
- **D-10:** Standard Vim text object mappings: %MACRO definitions -> @function.around/@function.inside, DATA steps -> @class.around/@class.inside, DO blocks -> @block.around/@block.inside.
- **D-11:** Document outline shows DATA steps, PROC steps, macro definitions, AND global statements (LIBNAME, FILENAME, OPTIONS, TITLE, FOOTNOTE). SAS programmers frequently reference LIBNAME/FILENAME declarations.

### Claude's Discretion
- Exact highlight capture assignments for individual node types (which specific @capture for which specific node)
- indents.scm indentation increment size
- Bracket pair definitions beyond obvious ones (parentheses, brackets)
- Query file organization within languages/sas/
- Whether to create separate fold.scm or use Zed's built-in folding from AST structure

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PARSE-01 | Syntax highlighting for SAS keywords, strings, comments, DATA/PROC steps, and macro calls via highlights.scm | Grammar has 130+ named node types. Zed highlights capture names verified (40+ captures). Capture-to-node mapping defined below in Code Examples section. |
| PARSE-02 | Bracket matching and rainbow brackets for parentheses, brackets, and quoted strings via brackets.scm | Zed brackets captures: @open, @close. Grammar has parenthesized_expression, DO/END, %DO/%END pairs. |
| PARSE-03 | Code folding for DATA/PROC steps, macro definitions, and DO blocks via AST-based folding ranges | Zed derives folding from AST node structure. All foldable node types (data_step, proc_step, macro_definition, do_block, macro_do_block) are named container nodes with children. |
| PARSE-04 | Comment toggling for block comments (`/* */`) and line comments (`* ;`) | Block comments straightforward via config.toml block_comment. Line comments (`*text;`) are semicolon-terminated -- flagged as open question requiring validation. |
| PARSE-05 | Auto-indentation for DO/END and DATA/PROC blocks via indents.scm | Zed indents captures: @indent, @end. Grammar has do_block, macro_do_block, data_step, proc_step, macro_definition containers. |
| PARSE-06 | Document outline listing DATA/PROC steps and macro definitions via outline.scm | Zed outline captures: @name, @item, @context. Grammar has named fields: data_step.name, proc_step.name, macro_definition.name. Global statements contain libname/filename/options/title/footnote_statement children. |
| PARSE-07 | Distinct SQL syntax highlighting inside PROC SQL blocks via injections.scm | Zed injections captures: @injection.language, @injection.content. Grammar has sql_select_statement, sql_from_clause, sql_where_clause, etc. inside proc_body. Decision D-07: use grammar's own SQL nodes, no external grammar. |
| PARSE-08 | Vim-mode text object motions for SAS constructs via textobjects.scm | Zed text object captures: @function.around, @function.inside, @class.around, @class.inside, @block.around, @block.inside. Decision D-10 maps these to macro_definition, data_step, do_block respectively. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Syntax highlighting | Zed Runtime (Tree-sitter queries) | -- | highlights.scm runs synchronously in Zed's process against the AST. No LSP involvement. |
| Bracket matching | Zed Runtime (Tree-sitter queries) | -- | brackets.scm matched in Zed's process. Zero-latency requirement. |
| Code folding | Zed Runtime (AST structure) | -- | Zed derives fold ranges from named container nodes in the AST. No separate query file needed. |
| Comment toggling | Zed Runtime (config.toml) | -- | config.toml defines comment delimiters. Editor commands use these directly. |
| Auto-indentation | Zed Runtime (Tree-sitter queries) | -- | indents.scm runs in Zed's process. |
| Document outline | Zed Runtime (Tree-sitter queries) | -- | outline.scm extracts symbols from AST. No LSP involvement for structural outline. |
| SQL injection highlighting | Zed Runtime (Tree-sitter queries) | -- | injections.scm tells Zed to apply different capture styles within SQL node regions. |
| Vim text objects | Zed Runtime (Tree-sitter queries) | -- | textobjects.scm maps node ranges to Vim motions. No LSP involvement. |
| Extension registration | Rust/WASM layer | -- | extension.toml + config.toml + minimal src/lib.rs register the language and grammar. |
| Grammar loading | Zed Runtime (C compiled) | -- | Zed compiles tree-sitter-sas C code from commit SHA in extension.toml. |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| zed-extension-api | 0.7.0 | Rust extension trait | Official Zed extension API. Apache-2.0. Edition 2024. Published 2025-09-12. [VERIFIED: crates.io 2026-04-24] |
| tree-sitter (Rust crate) | 0.26.5 | Grammar runtime bindings | Latest stable. ABI must match CLI. [VERIFIED: crates.io 2026-04-24] |
| tree-sitter-cli | 0.26.8 | Grammar dev, testing, query debugging | For `tree-sitter query` to test .scm files. [VERIFIED: npm 2026-04-24] |
| Rust | 1.94.1 | Extension wrapper compilation | Installed on this machine. [VERIFIED: rustc --version] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| tree-sitter-sas (grammar) | Phase 1 (local) | SAS grammar providing all node types | The 130+ named node types in node-types.json are the foundation for all query files. [VERIFIED: node-types.json in repo] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Grammar's SQL nodes for PROC SQL | External tree-sitter-sql | D-07 locks decision: use grammar's own SQL nodes. External grammar adds dependency and potential ABI conflicts for marginal gain. |
| `rev` field in extension.toml | `commit` field | Official docs show `rev`; Java extension uses `commit`. Both appear to work. Planner should test which Zed accepts. [ASSUMED -- see Open Questions] |

**Installation:**
```bash
# Already installed and verified:
# - tree-sitter-cli 0.26.8 (npm global)
# - Rust 1.94.1 (rustup)
# - Node.js v22.22.2

# No new installs needed for Phase 2 -- all tools available.
```

**Version verification:** Versions confirmed via direct tool invocation on this machine (2026-04-25):
- `rustc 1.94.1` [VERIFIED]
- `cargo 1.94.1` [VERIFIED]
- `node v22.22.2` [VERIFIED]
- `tree-sitter 0.26.8` [VERIFIED]
- `zed-extension-api 0.7.0` [VERIFIED: crates.io query 2026-04-24]

## Architecture Patterns

### System Architecture Diagram

```
User opens .sas file in Zed
        |
        v
Zed reads extension.toml --> matches .sas suffix --> activates "SAS" language
        |
        v
Zed loads Tree-sitter SAS grammar (C, compiled from commit SHA)
        |
        v
Zed parses file --> produces AST (source_file as root)
        |
        +---> highlights.scm  --> @keyword, @string, @comment, @preproc, @constructor, etc.
        +---> brackets.scm    --> @open, @close for (), DO/END, %DO/%END
        +---> outline.scm     --> @name, @item for DATA, PROC, macro, global stmts
        +---> indents.scm     --> @indent, @end for block containers
        +---> injections.scm  --> @injection.content for SQL regions
        +---> textobjects.scm --> @function.around, @class.around, @block.around
        |
        v
Zed renders highlighted, folded, outlined editor view
        |
        v
(Phase 3+) Zed calls language_server_command() --> starts Node.js LSP
```

### Recommended Project Structure
```
zed-sas/                          # Extension root (can be repo root or subdirectory)
  extension.toml                  # Extension manifest (id, name, grammars, language_servers)
  Cargo.toml                      # Rust crate config (cdylib target, zed_extension_api dep)
  LICENSE                         # MIT or Apache-2.0
  src/
    lib.rs                        # Minimal: impl zed::Extension + register_extension!
  languages/
    sas/
      config.toml                 # Language config (name, grammar, suffixes, comments, brackets)
      highlights.scm              # Syntax highlighting captures
      brackets.scm                # Bracket matching pairs
      outline.scm                 # Document outline items
      indents.scm                 # Auto-indentation rules
      injections.scm              # SQL language injection
      textobjects.scm             # Vim text object definitions
  tree-sitter-sas/                # Grammar (existing, Phase 1)
    grammar.js
    src/
      parser.c                    # Generated
      scanner.c                   # External scanner (CARDS/DATALINES)
    test/corpus/                  # 135 passing tests
    src/node-types.json           # 130+ named node types (query file reference)
```

### Pattern 1: Extension Trait Skeleton

**What:** Minimal Rust struct implementing `zed::Extension`, only providing the LSP startup command stub.
**When:** Always -- this is the mandatory Zed extension entry point.

**Example:**
```rust
// Source: ARCHITECTURE.md Pattern 1 + Zed official docs
use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

struct SasExtension;

impl zed::Extension for SasExtension {
    fn language_server_command(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        // Phase 3+: Return Node.js LSP server command
        // For now, return error -- LSP not yet implemented
        Err("SAS LSP server not yet available".into())
    }
}

zed::register_extension!(SasExtension);
```

### Pattern 2: Tree-sitter Query File with Zed Captures

**What:** Each `.scm` file maps grammar node types to Zed-specific capture names. Captures must use Zed's recognized set -- arbitrary names are silently ignored.
**When:** Every query file (highlights, brackets, outline, indents, injections, textobjects).

**Example (highlights.scm):**
```scheme
; Source: Zed official docs capture list + grammar node-types.json

; Comments
(block_comment) @comment
(line_comment) @comment
(macro_comment) @comment

; Strings
(quoted_string) @string

; Numbers
(number) @number

; Macro language (D-02: visually distinct via @preproc)
(macro_definition) @preproc
(macro_do_block) @preproc
(macro_variable_reference) @constant
(macro_function_call) @function

; DATA/PROC step names (D-03: @constructor for section headers)
(data_step name: (data_name) @constructor)
(proc_step name: (proc_name) @constructor)
```

### Pattern 3: Outline Extraction with Named Fields

**What:** outline.scm uses `@name` for the symbol text, `@item` for the container, and `@context` for parent context. The grammar has named fields (`name:`) on key nodes.
**When:** Document outline feature.

**Example (outline.scm):**
```scheme
; Source: Zed outline capture names + grammar node-types.json field structure

(data_step
  name: (data_name) @name) @item

(proc_step
  name: (proc_name) @name) @item

(macro_definition
  name: (identifier) @name) @item

(global_statement
  (libname_statement) @context) @item
```

### Pattern 4: Indentation with Container Nodes

**What:** indents.scm marks container nodes that increase indent level with `@indent` and their closing delimiters with `@end`.
**When:** Auto-indentation on Enter keypress.

**Example (indents.scm):**
```scheme
; Source: Zed indents capture names

(data_step) @indent
(proc_step) @indent
(do_block) @indent
(macro_definition) @indent
(macro_do_block) @indent
```

### Anti-Patterns to Avoid
- **Using unsupported capture names:** Zed silently ignores captures it does not recognize. Only use the verified capture sets listed in the Code Examples section. [CITED: zed.dev/docs/extensions/languages]
- **Putting logic in the Rust extension:** The WASM sandbox restricts filesystem and network access. All intelligence belongs in query files or the LSP server. [CITED: ARCHITECTURE.md Anti-Pattern 1]
- **Assuming Zed has a fold.scm:** Zed derives code folding from AST node structure (named container nodes with children), not from a separate fold query file. Do NOT create fold.scm. [VERIFIED: Zed docs show no fold capture names]
- **Ordering captures incorrectly:** Zed resolves multiple captures on the same node right-to-left. Put lowest-priority captures left, highest right. [CITED: PITFALLS.md Minor Pitfall 5]

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| LSP message framing | Custom Content-Length parser | vscode-jsonrpc / vscode-languageserver | Byte-length edge cases, Windows stdio differences, multi-byte characters [CITED: PITFALLS.md Pitfall 4] |
| Bracket matching logic | Custom bracket pair algorithm | brackets.scm with @open/@close | Zed handles rainbow brackets and matching UI; queries define the pairs |
| Code folding ranges | Custom fold range computation | Zed AST-based folding | Zed folds any named container node with children. No query file needed. |
| Syntax highlighting engine | Custom token coloring | highlights.scm with @captures | Zed maps captures to theme colors. Queries just declare what to capture. |
| Comment toggling | Custom comment insert/delete logic | config.toml block_comment / line_comments | Zed editor commands handle insert/remove of comment delimiters |

**Key insight:** Tree-sitter query files are declarative, not imperative. They declare *what* to match, not *how* to process it. Zed handles all rendering and interaction. The entire editor integration is configuration, not code.

## Common Pitfalls

### Pitfall 1: SAS Line Comments Are Semicolon-Terminated (Not Prefix-Based)

**What goes wrong:** SAS line comments (`*text;`) end at a semicolon, not at a fixed prefix. Zed's `line_comments` config expects prefix strings like `"# "` or `"// "`. Registering `"*"` as a line_comment prefix would incorrectly comment every line starting with `*`.
**Why it happens:** SAS has an unusual comment model -- `*text;` is a full statement where the `*` begins a comment and `;` terminates it. This is fundamentally different from `//` or `#` prefix-based line comments.
**How to avoid:** Two options: (a) Register only block comments (`/* */`) in config.toml and let the grammar handle line_comment node highlighting via highlights.scm. Users toggle block comments only. (b) Investigate if Zed has an undocumented mechanism for non-prefix line comments. Option (a) is the safe default.
**Warning signs:** Line comment toggle inserts `* ` at line start but does not remove it correctly, or breaks SAS statement parsing.

### Pitfall 2: Using Unsupported Capture Names in Query Files

**What goes wrong:** Query files use capture names like `@data-step` or `@proc-name` that Zed does not recognize. The queries match nodes but Zed ignores the captures, producing no visible effect.
**Why it happens:** Zed has a fixed set of recognized capture names per query type. The developer assumes arbitrary names work based on general Tree-sitter knowledge.
**How to avoid:** Use ONLY the verified capture sets documented in this research. For highlights, only the 40+ names listed. For brackets, only @open/@close. For outline, only @name/@item/@context/@context.extra/@annotation. For indents, only @indent/@end. For injections, only @injection.language/@injection.content. For textobjects, only @function.around/.inside, @class.around/.inside, @comment.around/.inside, @block.around/.inside.
**Warning signs:** Query matches produce results in `tree-sitter query` CLI but have no visible effect in Zed.

### Pitfall 3: Fallback Capture Resolution Order

**What goes wrong:** Multiple captures apply to the same node but the wrong one wins because the developer does not understand Zed's right-to-left resolution.
**Why it happens:** Zed processes captures on the same node right-to-left in the query match. The rightmost capture takes priority.
**How to avoid:** Order captures in highlights.scm from lowest priority (leftmost) to highest (rightmost). Test with representative SAS code.
**Warning signs:** Certain tokens have unexpected highlight colors consistently.

### Pitfall 4: extension.toml `rev` vs `commit` Field Name

**What goes wrong:** The grammar reference in extension.toml uses the wrong field name and Zed fails to load the grammar.
**Why it happens:** Official Zed documentation shows `rev` but the actual Java extension reference implementation uses `commit`. The correct field name is unclear.
**How to avoid:** Test both during the first task. Use whichever Zed accepts. Document the finding.
**Warning signs:** Extension loads but no syntax highlighting appears. Zed logs show grammar load failure.

### Pitfall 5: Grammar Query Mismatch After Node Type Changes

**What goes wrong:** Query files reference node types that were renamed or removed from the grammar. Queries silently fail to match.
**Why it happens:** Grammar and query files are maintained separately. If the grammar changes node type names without updating queries, captures break.
**How to avoid:** Cross-reference all node type names in query files against node-types.json. Use `tree-sitter query` CLI to test queries against sample SAS files.
**Warning signs:** Highlighting gaps that correspond to specific SAS constructs. Outline missing certain items.

### Pitfall 6: Outline Showing Anonymous Nodes

**What goes wrong:** outline.scm captures anonymous (unnamed) nodes, but Zed's outline only works with named nodes that have meaningful text content.
**Why it happens:** The grammar has both named and anonymous nodes. Anonymous nodes (keywords like `data`, `proc`) do not have `.type` accessible in the same way.
**How to avoid:** Only capture named nodes in outline.scm. Use named fields (name:, params:) to extract display text. The grammar provides `data_name`, `proc_name`, and `identifier` as named children for outline display.
**Warning signs:** Outline panel shows empty entries or displays raw node type names instead of actual DATA/PROC names.

## Code Examples

### Verified Zed Capture Name Sets

Source: Zed official documentation at zed.dev/docs/extensions/languages [VERIFIED: fetched 2026-04-25]

**highlights.scm captures (40+ names):**
@attribute, @boolean, @comment, @comment.doc, @constant, @constant.builtin, @constructor, @embedded, @emphasis, @emphasis.strong, @enum, @function, @hint, @keyword, @label, @link_text, @link_uri, @number, @operator, @predictive, @preproc, @primary, @property, @punctuation, @punctuation.bracket, @punctuation.delimiter, @punctuation.list_marker, @punctuation.special, @string, @string.escape, @string.regex, @string.special, @string.special.symbol, @tag, @tag.doctype, @text.literal, @title, @type, @type.builtin, @variable, @variable.special, @variable.parameter, @variant

**brackets.scm captures:** @open, @close

**outline.scm captures:** @name, @item, @context, @context.extra, @annotation

**indents.scm captures:** @indent, @end

**injections.scm captures:** @injection.language, @injection.content

**textobjects.scm captures:** @function.around, @function.inside, @class.around, @class.inside, @comment.around, @comment.inside, @block.around, @block.inside

### Grammar Node Types for Query Files

Source: tree-sitter-sas/src/node-types.json [VERIFIED: read from repo 2026-04-25]

**Root node:** `source_file` (root: true) -- children: data_step, global_statement, line_comment, macro_comment, macro_definition, macro_global_statement, macro_let_statement, macro_local_statement, proc_step

**Key container nodes (for folding, indentation, text objects):**
- `data_step` -- fields: name (data_name), option (data_set_option[]); children: cards4_statement, cards_statement, statement
- `proc_step` -- fields: name (proc_name), body (proc_body), options (proc_options)
- `macro_definition` -- fields: name (identifier[]), params (macro_parameters); children: statement
- `do_block` -- children: expression, statement
- `macro_do_block` -- children: identifier, macro_expression, statement

**Key leaf nodes (for highlighting):**
- `block_comment` -- extra: true (can appear anywhere)
- `line_comment` -- named
- `macro_comment` -- named
- `quoted_string` -- children: double_quoted_string, single_quoted_string
- `number` -- named
- `identifier` -- named
- `macro_variable_reference` -- field: name (identifier)
- `macro_function_call` -- field: name (%bquote, %eval, %index, %length, %nrquote, %nrstr, %scan, %str, %substr, %sysfunc, %upcase)
- `binary_expression` -- fields: left, operator, right
- `function_call` -- children: expression

**SQL nodes (for injection):**
- `sql_select_statement` -- children: sql_from_clause, sql_group_by_clause, sql_having_clause, sql_join_clause, sql_order_by_clause, sql_select_list, sql_where_clause
- `sql_create_table`, `sql_create_view`, `sql_insert_into`, `sql_validate` -- similar clause children
- `sql_from_clause`, `sql_where_clause`, `sql_join_clause`, `sql_group_by_clause`, `sql_having_clause`, `sql_order_by_clause` -- individual SQL clauses
- `sql_select_list` -- children: sql_expression
- `sql_table_ref` -- children: identifier, sql_from_clause, etc.
- `sql_expression` -- children: function_call, identifier, macro_variable_reference, number, quoted_string

**Global statement types (for outline):**
- `global_statement` -- children: filename_statement, footnote_statement, libname_statement, options_statement, title_statement, x_statement

**Statement types within macro_statement:**
- `macro_statement` -- children: macro_definition, macro_do_block, macro_function_call, macro_global_statement, macro_if_statement, macro_let_statement, macro_local_statement

### highlights.scm Template

```scheme
; Source: Grammar node-types.json + Zed capture names
; Ordered lowest priority (left) to highest (right)

; --- Comments ---
(block_comment) @comment
(line_comment) @comment
(macro_comment) @comment

; --- Strings ---
(quoted_string) @string

; --- Numbers ---
(number) @number

; --- Operators ---
(binary_expression operator: _ @operator)

; --- Punctuation ---
";" @punctuation.delimiter

; --- Keywords (base SAS) ---
; Assignment targets
(assignment_statement target: (identifier) @variable)

; --- Macro language (D-02: @preproc) ---
(macro_definition) @preproc
(macro_do_block) @preproc
(macro_let_statement) @preproc
(macro_global_statement) @preproc
(macro_if_statement) @preproc
(macro_local_statement) @preproc
(macro_function_call) @function

; --- Macro variables (D-01: @constant) ---
(macro_variable_reference) @constant

; --- Section headers (D-03: @constructor) ---
(data_step name: (data_name) @constructor)
(proc_step name: (proc_name) @constructor)

; --- SQL clauses (D-08: @type for visual distinction) ---
(sql_select_list) @type
(sql_from_clause) @type
(sql_where_clause) @type
(sql_join_clause) @type
(sql_group_by_clause) @type
(sql_having_clause) @type
(sql_order_by_clause) @type

; --- Formats/Informats (D-01: @attribute) ---
(format_statement) @attribute
(informat_statement) @attribute

; --- Function calls ---
(function_call) @function
```

### brackets.scm Template

```scheme
; Source: Grammar node-types.json + Zed @open/@close captures

; Parentheses
"(" @open
")" @close

; Square brackets
"[" @open
"]" @close

; Curly braces (used in SAS macro and array syntax)
"{" @open
"}" @close
```

Note: DO/END and %DO/%END are structural brackets matched via AST node containment (Zed handles this internally), not via brackets.scm.

### outline.scm Template

```scheme
; Source: Grammar node-types.json field structure + Zed outline captures

; DATA steps (D-11: show in outline)
(data_step
  name: (data_name) @name) @item

; PROC steps
(proc_step
  name: (proc_name) @name) @item

; Macro definitions
(macro_definition
  name: (identifier) @name) @item

; Global statements (D-11: include these)
(global_statement
  (libname_statement) @context) @item

(global_statement
  (filename_statement) @context) @item

(global_statement
  (options_statement) @context) @item

(global_statement
  (title_statement) @context) @item

(global_statement
  (footnote_statement) @context) @item
```

### indents.scm Template

```scheme
; Source: Grammar container node types + Zed @indent/@end captures

(data_step) @indent
(proc_step) @indent
(macro_definition) @indent
(do_block) @indent
(macro_do_block) @indent
```

### injections.scm Template

```scheme
; Source: Grammar SQL node types + Zed @injection captures
; D-07: Use grammar's own SQL nodes, no external grammar

; Mark SQL regions within PROC SQL for distinct styling
; Note: Since we use grammar's own SQL nodes (not an external grammar),
; this injection highlights SQL-specific clauses with different captures
; rather than switching to a completely different grammar.

(proc_step
  body: (proc_body
    (sql_select_statement) @injection.content))
```

Note: The injection approach for PROC SQL using the grammar's own SQL nodes is unconventional. Standard injection switches to a different grammar. Here we use the same grammar but could apply different highlighting rules. The planner should evaluate whether a simple approach in highlights.scm (already mapping SQL nodes to @type) is sufficient, making injections.scm unnecessary. [ASSUMED -- see Open Questions]

### textobjects.scm Template

```scheme
; Source: Grammar container nodes + Zed text object captures
; D-10: Standard Vim text object mappings

; %MACRO definitions -> function
(macro_definition) @function.around
(macro_definition
  (statement)*) @function.inside

; DATA steps -> class
(data_step) @class.around
(data_step
  (statement)*) @class.inside

; DO blocks -> block
(do_block) @block.around
(do_block
  (statement)*) @block.inside

; %DO blocks -> block
(macro_do_block) @block.around
(macro_do_block
  (statement)*) @block.inside

; Comments -> comment
(block_comment) @comment.around
(block_comment) @comment.inside
(line_comment) @comment.around
(line_comment) @comment.inside
(macro_comment) @comment.around
(macro_comment) @comment.inside
```

### config.toml Template

```toml
# Source: Zed official docs + Java extension reference + grammar metadata

name = "SAS"
grammar = "sas"
path_suffixes = ["sas"]
block_comment = ["/* ", " */"]
# line_comments = ["* "]  -- PROBLEM: SAS line comments (*text;) are
#   semicolon-terminated, not prefix-based. Cannot use line_comments for this.
#   See Open Questions.
tab_size = 4
word_characters = "_"
autoclose_before = ";, )"

# Bracket definitions
[[brackets]]
start = "("
end = ")"
close = ")"
newline = true

[[brackets]]
start = "["
end = "]"
close = "]"
newline = true

[[brackets]]
start = "{"
end = "}"
close = "}"
newline = true
```

### extension.toml Template

```toml
# Source: Zed official docs + Java extension reference implementation

id = "zed-sas"
name = "SAS Language Support"
description = "Syntax highlighting, code navigation, and intelligence for SAS programs"
version = "0.1.0"
schema_version = 1
authors = ["Your Name <your@email.com>"]

[grammars.sas]
repository = "https://github.com/<org>/tree-sitter-sas"
# During local dev: repository = "file:///path/to/tree-sitter-sas"
commit = "<full-commit-sha>"  # or "rev" -- see Open Questions

# Phase 3+: Uncomment when LSP server is ready
# [language_servers.sas-lsp]
# name = "SAS Language Server"
# language = "SAS"
```

### Cargo.toml Template

```toml
# Source: Zed official docs + STACK.md verified versions

[package]
name = "zed-sas"
version = "0.1.0"
edition = "2024"
license = "MIT"

[lib]
crate-type = ["cdylib"]

[dependencies]
zed-extension-api = "0.7"
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Zed extension `rev` field | May be `commit` field | Unknown | Official docs show `rev`; Java extension uses `commit`. Must test. [ASSUMED] |
| Separate fold.scm file | AST-based folding | Zed current behavior | No fold.scm needed. Zed folds named container nodes automatically. [VERIFIED: Zed docs] |
| External tree-sitter-sql for PROC SQL | Grammar's own SQL nodes | Phase 1 decision D-07 | No external grammar dependency. SQL nodes in grammar are sufficient for injection. [VERIFIED: node-types.json] |

**Deprecated/outdated:**
- `fold.scm`: Zed no longer uses a separate fold query file. Folding is derived from AST structure.
- Arbitrary capture names in query files: Zed only recognizes its documented capture set. Custom names are silently ignored.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Zed extension.toml grammar entries use `commit` (not `rev`) for the SHA field | Code Examples / extension.toml | Extension fails to load grammar; syntax highlighting does not work |
| A2 | Zed AST-based folding works for all named container nodes (data_step, proc_step, macro_definition, do_block, macro_do_block) without a fold.scm | Architecture Patterns | Folding does not work; may need to create fold.scm or find alternative |
| A3 | injections.scm can apply different highlighting rules using the same grammar (not switching to a different grammar) | Code Examples / injections.scm | SQL injection highlighting approach needs revision; may need to rely solely on highlights.scm @type captures |
| A4 | config.toml line_comments cannot handle semicolon-terminated SAS line comments | Common Pitfalls / Pitfall 1 | SAS line comment toggle may not work via editor commands; users can only toggle block comments |
| A5 | proc_body contains sql_select_statement and other SQL nodes as direct children | Code Examples / injections.scm | Injection selector may not match; need to verify proc_body children structure |
| A6 | outline.scm @context capture displays the statement type text (e.g., "libname_statement") | Code Examples / outline.scm | Global statement outline entries may display incorrectly; may need @name instead of @context |
| A7 | Zed resolves multiple captures on the same node right-to-left (last capture wins) | Common Pitfalls / Pitfall 3 | Highlighting priority may be inverted for nodes with multiple captures |

## Open Questions

1. **extension.toml `rev` vs `commit` field**
   - What we know: Official Zed docs show `rev` in examples. Java extension uses `commit`. Multiple web searches returned zero results. Could not fetch other extension repos for comparison.
   - What's unclear: Which field does the current Zed version actually accept?
   - Recommendation: Planner should include a task to test both fields during the extension skeleton setup. Use whichever Zed accepts.

2. **SAS line comment toggle mechanism**
   - What we know: SAS line comments (`*text;`) are semicolon-terminated. Zed's `line_comments` expects prefix strings. Block comments (`/* */`) work fine.
   - What's unclear: Whether Zed has any mechanism for non-prefix line comment toggling. Whether omitting `line_comments` from config.toml causes problems.
   - Recommendation: Register block comments in config.toml. Omit line_comments (or set to empty). Let the grammar handle line_comment highlighting via highlights.scm. Accept that line comment toggle works only for `/* */` blocks. This is a known limitation.

3. **injections.scm necessity for PROC SQL**
   - What we know: Decision D-07 uses grammar's own SQL nodes. D-08 maps SQL clauses to @type capture in highlights.scm. Standard injections.scm switches to a different grammar, but we use the same grammar.
   - What's unclear: Whether injections.scm provides value when using the same grammar (no grammar switch). Whether the @type captures in highlights.scm alone provide sufficient SQL visual distinction.
   - Recommendation: Implement SQL highlighting entirely in highlights.scm (mapping SQL nodes to @type per D-08). Create injections.scm as a placeholder or skip it. The planner can decide to include it for future extensibility or omit it if highlights.scm alone suffices.

4. **proc_body children structure for SQL injection selector**
   - What we know: proc_step has field `body` -> proc_body. proc_body has children including sql_select_statement, sql_create_table, etc.
   - What's unclear: The exact nesting depth between proc_body and SQL statement nodes. Need to verify with `tree-sitter parse` on a PROC SQL example.
   - Recommendation: Test with `tree-sitter parse` on a PROC SQL file to confirm the exact AST structure before writing injection selectors.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Rust toolchain | Extension wrapper | ✓ | 1.94.1 | -- |
| Node.js | tree-sitter-cli | ✓ | v22.22.2 | -- |
| tree-sitter-cli | Query file testing | ✓ | 0.26.8 | -- |
| cargo | Extension build | ✓ | 1.94.1 | -- |
| git | Grammar reference | ✓ | present | -- |

**Missing dependencies with no fallback:**
- None -- all required tools are available.

**Missing dependencies with fallback:**
- None.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | tree-sitter CLI (query testing) + tree-sitter test corpus |
| Config file | tree-sitter-sas/tree-sitter.json (grammar) |
| Quick run command | `cd tree-sitter-sas && tree-sitter test` |
| Full suite command | `cd tree-sitter-sas && tree-sitter test && tree-sitter query queries/highlights.scm test/corpus/proc_sql.txt` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PARSE-01 | Syntax highlighting via highlights.scm | query test | `tree-sitter query languages/sas/highlights.scm <file>` | Wave 0 (create highlights.scm) |
| PARSE-02 | Bracket matching via brackets.scm | query test | `tree-sitter query languages/sas/brackets.scm <file>` | Wave 0 (create brackets.scm) |
| PARSE-03 | Code folding from AST nodes | visual verification | Open .sas in Zed, verify fold markers | Wave 0 (manual) |
| PARSE-04 | Comment toggling | manual testing | Toggle comment on lines in Zed | Wave 0 (manual) |
| PARSE-05 | Auto-indentation via indents.scm | query test | `tree-sitter query languages/sas/indents.scm <file>` | Wave 0 (create indents.scm) |
| PARSE-06 | Document outline via outline.scm | query test | `tree-sitter query languages/sas/outline.scm <file>` | Wave 0 (create outline.scm) |
| PARSE-07 | SQL highlighting in PROC SQL | query test + visual | `tree-sitter query languages/sas/injections.scm <file>` | Wave 0 (create injections.scm or skip) |
| PARSE-08 | Vim text object motions | manual testing | Open .sas in Zed vim mode, test motions | Wave 0 (manual) |

### Sampling Rate
- **Per task commit:** `cd tree-sitter-sas && tree-sitter test`
- **Per wave merge:** `tree-sitter test` + query file syntax validation
- **Phase gate:** Full grammar test suite green + manual Zed integration test with sample .sas file

### Wave 0 Gaps
- [ ] `languages/sas/highlights.scm` -- covers PARSE-01
- [ ] `languages/sas/brackets.scm` -- covers PARSE-02
- [ ] `languages/sas/outline.scm` -- covers PARSE-06
- [ ] `languages/sas/indents.scm` -- covers PARSE-05
- [ ] `languages/sas/injections.scm` -- covers PARSE-07 (may be placeholder or omitted)
- [ ] `languages/sas/textobjects.scm` -- covers PARSE-08
- [ ] `languages/sas/config.toml` -- language configuration
- [ ] `extension.toml` -- extension manifest
- [ ] `Cargo.toml` -- Rust crate config
- [ ] `src/lib.rs` -- extension trait implementation

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | N/A -- extension has no authentication |
| V3 Session Management | no | N/A -- no sessions |
| V4 Access Control | no | N/A -- no access control |
| V5 Input Validation | yes | Grammar validates SAS syntax; query files use fixed capture names |
| V6 Cryptography | no | N/A -- no cryptographic operations |

### Known Threat Patterns for Tree-sitter Query Files

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Malicious grammar causing parser DoS | Denial of Service | Tree-sitter has built-in recursion limits; external scanner has iteration guards (Phase 1) |
| Query injection via .scm files | Tampering | Query files are static, user-controlled only; no dynamic query construction |

## Sources

### Primary (HIGH confidence)
- tree-sitter-sas/src/node-types.json -- all grammar node types and field structures [VERIFIED: read from repo 2026-04-25]
- Zed Language Extensions documentation: https://zed.dev/docs/extensions/languages -- capture names, config.toml format, extension.toml format [VERIFIED: fetched 2026-04-25]
- tree-sitter-cli 0.26.8 -- installed and functional [VERIFIED: version check 2026-04-25]
- CONTEXT.md decisions D-01 through D-11 -- locked user decisions [VERIFIED: read from phase directory]

### Secondary (MEDIUM confidence)
- Zed Java extension (reference implementation): https://github.com/zed-extensions/java -- extension.toml structure, config.toml bracket definitions [VERIFIED: fetched 2026-04-25, but only Java extension accessible]
- ARCHITECTURE.md -- project structure, extension trait pattern, data flows [CITED: project research document]
- STACK.md -- verified technology versions [CITED: project research document]
- PITFALLS.md -- query file pitfalls, capture resolution [CITED: project research document]
- FEATURES.md -- feature dependencies, query file priority table [CITED: project research document]

### Tertiary (LOW confidence)
- extension.toml `commit` vs `rev` field -- only one reference implementation (Java) checked; could not verify with additional extensions. [ASSUMED]
- Zed AST-based folding behavior -- based on documentation reading; not tested against actual Zed version. [ASSUMED]
- injections.scm same-grammar behavior -- not verified with Zed runtime. [ASSUMED]

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all tools installed and versions verified
- Architecture: HIGH -- Zed extension pattern verified against official docs and reference implementation
- Pitfalls: HIGH -- based on verified Zed capture names and grammar node types; SAS-specific pitfalls documented from grammar analysis
- Query file patterns: MEDIUM -- capture names verified against Zed docs, but actual behavior in Zed runtime not tested
- SAS line comment handling: LOW -- specific mechanism unverified, flagged as open question

**Research date:** 2026-04-25
**Valid until:** 2026-05-25 (stable -- Zed extension API changes slowly)
