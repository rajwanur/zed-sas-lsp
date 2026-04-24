# Phase 1: Grammar Foundation - Research

**Researched:** 2026-04-24
**Domain:** Tree-sitter grammar authoring for the SAS programming language
**Confidence:** HIGH

## Summary

This phase builds a Tree-sitter grammar for SAS from scratch. No public tree-sitter-sas grammar exists anywhere (confirmed via exhaustive search of GitHub, npm, and crates.io). This is the foundational dependency for every downstream feature in the project -- syntax highlighting, bracket matching, code folding, document outline, indentation, SQL injection, text objects, and diagnostics all depend on the grammar producing valid parse trees.

SAS presents three major grammar authoring challenges: (1) case-insensitive keywords (DATA/Data/data are all valid), (2) a Turing-complete macro preprocessor layered on top of base SAS, and (3) CARDS/DATALINES blocks containing freeform data that cannot be parsed as SAS code. The Tree-sitter DSL provides mechanisms for all three: `word` token with case-insensitive regex for keyword handling, first-class grammar rules for macro constructs, and external scanners (custom C code in src/scanner.c) for CARDS/DATALINES blocks.

The grammar must cover base SAS (DATA steps, PROC steps, global statements, expressions), full macro language (%MACRO/%MEND, %DO/%IF/%THEN/%ELSE, &variable references, %let/%global/%local), the top 20 most-used PROCs with dedicated rules, and a generic catch-all for all other PROCs. Real clinical trials (CRO) SAS code is available for validation alongside synthetic test cases.

**Primary recommendation:** Use `word` token with `RustRegex('(?i)')` inline flags for case-insensitive keywords from day one. Implement an external scanner for CARDS/DATALINES blocks. Organize grammar.js with separate rule groups for base SAS, macro language, and the 20 dedicated PROC rules. Iterate in waves: (1) tokenizer/keywords, (2) DATA step, (3) PROC steps, (4) macro language, (5) dedicated PROC bodies, (6) edge cases and error recovery.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Write dedicated grammar rules for the top 20 most-used PROCs (SQL, MEANS, FREQ, PRINT, SORT, TRANSPOSE, REPORT, TABULATE, CONTENTS, IMPORT, EXPORT, COMPARE, DATASETS, OPTIONS, APPEND, SUMMARY, UNIVARIATE, REG, GPLOT, SGPLOT). All other PROCs use a generic catch-all body parser.
- **D-02:** Implement full macro language support (%DO/%IF/%THEN/%ELSE/%SCAN/%SYSFUNC nesting, %MACRO/%MEND definitions, &variable references, %let/%global/%local declarations). Not just structural parsing -- complete macro syntax.
- **D-03:** User has sample CRO (clinical trials) SAS code available for grammar validation. Use real-world CRO code alongside synthetic test cases.
- **D-04:** Monorepo -- grammar, LSP server, and Rust extension wrapper all in one repository.

### Claude's Discretion
- Exact directory layout within monorepo
- Tree-sitter CLI version pinning (within 0.26.x range)
- Grammar grammar.js structure and organization
- Error recovery granularity details
- CI/testing pipeline setup

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PARSE-01 | Syntax highlighting for SAS keywords, strings, comments, DATA/PROC steps, and macro calls via highlights.scm | Grammar must produce distinct node types for each token category: `keyword`, `string`, `comment`, `data_step`, `proc_step`, `macro_call`. These node types are consumed by highlights.scm capture rules. |
| PARSE-02 | Bracket matching and rainbow brackets for parentheses, brackets, and quoted strings via brackets.scm | Grammar must produce `(`, `)`, `[`, `]`, DO/END node pairs that brackets.scm can match with `@open`/`@close` captures. |
| PARSE-03 | Fold DATA/PROC steps, macro definitions, and DO blocks via AST-based folding ranges | Grammar must produce bounded node types (`data_step`, `proc_step`, `macro_definition`, `do_block`) with clear start/end children for folding range extraction. |
| PARSE-04 | Toggle block comments (/* */) and line comments (* ;) via editor commands | Grammar must produce `block_comment` and `line_comment` node types. config.toml defines comment toggle rules referencing these node boundaries. |
| PARSE-05 | Auto-indentation for DO/END and DATA/PROC blocks via indents.scm | Grammar must produce nested block structures with `@indent`/`@end` node positions that indents.scm can capture. |
| PARSE-06 | Document outline listing DATA/PROC steps and macro definitions via outline.scm | Grammar must produce named node types (`data_step`, `proc_step`, `macro_definition`) with `name` field children that outline.scm captures with `@name` and `@item`. |
| PARSE-07 | SQL syntax highlighting inside PROC SQL blocks via injections.scm | Grammar must produce a `proc_sql` node type with a `body` field containing SQL text, enabling injections.scm to switch to SQL grammar for that region. |
| PARSE-08 | Vim-mode text object motions for SAS constructs via textobjects.scm | Grammar must produce function-like (`proc_step`) and class-like (`data_step`) node types that textobjects.scm can bind to Vim text object motions. |
| DIAG-01 | Syntax error underlines from Tree-sitter error nodes | Grammar must produce meaningful ERROR nodes on invalid syntax. Error recovery should not consume excessive valid code. Grammar should use `extras` for whitespace/comments to enable recovery at any statement boundary. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| SAS tokenization (keywords, identifiers, operators, literals) | Tree-sitter Grammar (C runtime) | -- | Tokenization is the grammar's core job. Tree-sitter compiles grammar.js to a C lexer+parser that runs in Zed's process. |
| Statement/block structure (DATA, PROC, DO, macro blocks) | Tree-sitter Grammar (C runtime) | -- | Parse tree structure drives all downstream features. Grammar rules define what constitutes a valid SAS program. |
| CARDS/DATALINES freeform data handling | Tree-sitter External Scanner (src/scanner.c) | -- | Token regex cannot express "match everything until semicolon-on-own-line." Requires custom C scanner with state tracking. |
| Case-insensitive keyword matching | Tree-sitter Grammar (word token + regex) | -- | Handled via `word` token declaration with `RustRegex('(?i)')` inline flags. Must be configured at grammar level from day one. |
| Macro language syntax (%MACRO, &var, %DO) | Tree-sitter Grammar (C runtime) | -- | Macro constructs are first-class grammar rules producing first-class AST nodes. Not a separate grammar -- embedded in base SAS. |
| Grammar test corpus execution | tree-sitter-cli (Node.js) | -- | CLI runs `tree-sitter test` against test/corpus/ files. Test infrastructure lives outside the grammar itself. |
| Grammar code generation (grammar.js -> parser.c) | tree-sitter-cli (Node.js) | -- | `tree-sitter generate` compiles grammar.js to C. Must run before grammar can be used. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| tree-sitter-cli | 0.26.8 | Grammar development, testing, codegen | [VERIFIED: npm registry 2026-04-24] Generates C parser from grammar.js. Must match runtime ABI (0.26.x). |
| tree-sitter (Rust crate) | 0.26.5 | Grammar runtime bindings (consumed by Zed) | [VERIFIED: crates.io API 2026-04-24] Zed embeds tree-sitter 0.26.x. Grammar ABI must match. |
| grammar.js (Tree-sitter DSL) | N/A | SAS grammar definition | [CITED: tree-sitter.github.io/tree-sitter/creating-parsers] All tree-sitter grammars use this JavaScript DSL. |
| src/scanner.c (External Scanner) | N/A | Custom lexer for CARDS/DATALINES blocks | [CITED: tree-sitter.github.io/tree-sitter/creating-parsers/4-external-scanners.html] Required when token regex cannot express a construct. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Node.js | 22.22.2 (installed) | tree-sitter-cli runtime | Grammar development. Already installed. |
| npm | 10.9.7 (installed) | tree-sitter-cli package management | Installing tree-sitter-cli. Already installed. |
| cargo | 1.94.1 (installed) | Rust toolchain for extension build | Compiling extension wrapper (Phase 2+). Already installed. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| tree-sitter-cli 0.26.8 | tree-sitter-cli 0.25.x or earlier | [ASSUMED] 0.26.x is required for ABI compat with Zed's embedded tree-sitter. Older CLI generates incompatible grammar output. |
| External scanner for CARDS | Regex-based token rule | Regex cannot express "match until bare semicolon on its own line." External scanner is the only correct approach. [CITED: tree-sitter.github.io -- external scanners for tokens impossible with regex] |
| Dedicated PROC grammar rules | All PROCs use generic body | Decision D-01 locks 20 dedicated PROCs. Generic catch-all handles the rest. Dedicated rules enable PROC-specific completion/navigation later. |

**Installation:**
```bash
# Already installed globally:
npm list -g tree-sitter-cli  # tree-sitter-cli@0.26.8

# For local development (if needed):
npm install -g tree-sitter-cli@0.26.8

# Grammar initialization:
tree-sitter init --name sas
# Creates: grammar.js, src/, test/corpus/, queries/, package.json
```

**Version verification:**
```
tree-sitter-cli: 0.26.8  (npm registry, verified 2026-04-24, 181 versions published)
tree-sitter Rust crate: 0.26.5  (crates.io API, verified 2026-04-24, MSRV 1.77)
tree-sitter npm bindings: 0.25.0  (npm registry, verified 2026-04-24)
Node.js: v22.22.2  (installed locally)
cargo: 1.94.1  (installed locally)
```

## Architecture Patterns

### System Architecture Diagram

```
SAS Source File (.sas)
        |
        v
+--------------------------------------------------+
| Tree-sitter SAS Parser (generated C code)         |
|                                                    |
|  grammar.js                                       |
|    |-- rules: source_file, data_step, proc_step,  |
|    |   macro_definition, statement, expression,    |
|    |   comment, string, keyword, identifier,       |
|    |   proc_sql_body, proc_sort_body, ...          |
|    |                                               |
|    |-- word: $ => $.identifier  (case-insensitive) |
|    |-- extras: [$._whitespace, $.comment]          |
|    |-- externals: [$._cards_block]                 |
|    |                                               |
|    +-- src/scanner.c (external scanner)            |
|        +-- CARDS/DATALINES freeform data handling  |
|        +-- CARDS4/DATALINES4 ;;;; termination      |
+--------------------------------------------------+
        |
        v
  Parse Tree (concrete syntax tree)
        |
        +---> test/corpus/ validation (tree-sitter test)
        |
        +---> Downstream consumers (Phase 2+):
              +-- highlights.scm (syntax coloring)
              +-- brackets.scm (bracket matching)
              +-- outline.scm (document structure)
              +-- indents.scm (indentation guides)
              +-- injections.scm (SQL in PROC SQL)
              +-- textobjects.scm (Vim motions)
              +-- LSP server (DIAG-01 error nodes)
```

### Recommended Project Structure

```
tree-sitter-sas/              # Grammar subdirectory within monorepo
  grammar.js                  # Main grammar definition (~1500-2500 lines expected)
  src/
    parser.c                  # Generated by tree-sitter generate (DO NOT EDIT)
    scanner.c                 # Hand-written external scanner for CARDS/DATALINES
    tree_sitter/
      parser.h                # Generated tree-sitter header
  test/
    corpus/
      base_sas.txt            # DATA step, PROC step, global statement tests
      macro_language.txt      # %MACRO/%MEND, &var, %IF/%THEN/%ELSE tests
      proc_sql.txt            # PROC SQL dedicated body tests
      proc_sort.txt           # PROC SORT dedicated body tests
      proc_means.txt          # PROC MEANS dedicated body tests
      ... (other dedicated PROCs)
      edge_cases.txt          # Comments in strings, escaped quotes, datalines
      error_recovery.txt      # Missing semicolons, unclosed constructs
      real_world/             # CRO clinical trials code samples (D-03)
        adsl.sas
        efficacy.sas
        ... (user-provided samples)
  queries/                    # Phase 2 -- placeholder during Phase 1
    highlights.scm
  bindings/
    node/                     # Node.js bindings (generated)
    rust/                     # Rust bindings (generated)
  package.json                # tree-sitter package metadata
  Cargo.toml                  # Rust crate metadata
```

### Pattern 1: Word Token with Case-Insensitive Keywords

**What:** Declare a `word` token that matches identifiers using a case-insensitive regex, then define keyword rules that Tree-sitter extracts from the identifier token.

**When to use:** Always for SAS -- every keyword is case-insensitive.

**Example:**
```javascript
// grammar.js
module.exports = grammar({
  name: 'sas',

  // Case-insensitive identifier matching using RustRegex inline flags
  // Tree-sitter will first match input against this pattern,
  // then check if the matched text corresponds to a keyword rule.
  word: $ => $.identifier,

  rules: {
    identifier: $ => /[$a-zA-Z_][a-zA-Z0-9_]*/,

    // Keywords are defined as rules that match specific case-insensitive patterns.
    // Because `word` is declared, Tree-sitter extracts these from identifier matches.
    _data_keyword: $ => /[dD][aA][tT][aA]/,
    _proc_keyword: $ => /[pP][rR][oO][cC]/,
    _run_keyword:  $ => /[rR][uU][nN]/,
    _end_keyword:  $ => /[eE][nN][dD]/,
    _do_keyword:   $ => /[dD][oO]/,

    // OR: Using RustRegex with (?i) inline flag (if supported by grammar.js version)
    // This is cleaner but needs verification that tree-sitter-cli 0.26.8 supports it.
    _data_keyword_alt: $ => RustRegex('(?i)data'),
  }
});
```

### Pattern 2: External Scanner for CARDS/DATALINES

**What:** Custom C code in src/scanner.c that handles CARDS/DATALINES blocks where the content between the keyword+semicolon and the terminating delimiter is freeform text (not SAS code).

**When to use:** CARDS, CARDS4, DATALINES, DATALINES4 blocks. These use a completely different delimiter model than normal SAS statements.

**Example:**
```c
// src/scanner.c (simplified structure)
// CARDS/DATALINES: terminated by a bare semicolon on its own line
// CARDS4/DATALINES4: terminated by ;;;; on its own line

#include "tree_sitter/parser.h"

typedef struct {
  uint8_t in_cards_block;
  uint8_t in_cards4_block;
} ScannerState;

void *tree_sitter_sas_external_scanner_create() {
    ScannerState *state = ts_calloc(1, sizeof(ScannerState));
    return state;
}

void tree_sitter_sas_external_scanner_destroy(void *payload) {
    ts_free(payload);
}

unsigned tree_sitter_sas_external_scanner_serialize(void *payload, char *buffer) {
    ScannerState *state = payload;
    buffer[0] = state->in_cards_block;
    buffer[1] = state->in_cards4_block;
    return 2;  // 2 bytes serialized
}

void tree_sitter_sas_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
    ScannerState *state = payload;
    if (length >= 2) {
        state->in_cards_block = buffer[0];
        state->in_cards4_block = buffer[1];
    } else {
        state->in_cards_block = 0;
        state->in_cards4_block = 0;
    }
}

bool tree_sitter_sas_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
    ScannerState *state = payload;

    // CRITICAL: Always check eof before accessing lookahead in loops
    // CRITICAL: Always advance in every code path (avoid infinite loops)

    if (valid_symbols[CARDS_BLOCK]) {
        // Read characters until we find a semicolon on its own line
        // (preceded only by whitespace since the last newline)
        // ...
        // On success: set result_symbol, return true
        // On failure: return false (do NOT set result_symbol)
    }

    return false;
}
```

### Pattern 3: PROC Step with Dedicated vs. Generic Body

**What:** Each of the 20 dedicated PROCs gets its own body rule with PROC-specific statement parsing. All other PROCs use a generic catch-all that consumes statements until RUN/QUIT.

**When to use:** For every PROC step in the grammar.

**Example:**
```javascript
// grammar.js -- PROC step dispatch

rules: {
  proc_step: $ => seq(
    field('keyword', alias($._proc_keyword, 'proc')),
    field('name', $.proc_name),
    optional(field('options', $.proc_options)),
    ';',
    field('body', $.proc_body),
    optional(seq(alias($._run_keyword, 'run'), ';'))
  ),

  proc_name: $ => $.identifier,

  proc_body: $ => choice(
    // Dedicated PROC bodies (top 20)
    alias($.proc_sql_body, $.body),
    alias($.proc_sort_body, $.body),
    alias($.proc_means_body, $.body),
    alias($.proc_freq_body, $.body),
    alias($.proc_print_body, $.body),
    // ... (remaining 15 dedicated PROCs)
    // Generic catch-all
    $.proc_generic_body
  ),

  proc_sql_body: $ => repeat1(choice(
    $.sql_select_statement,
    $.sql_from_statement,
    $.sql_where_statement,
    $.sql_join_clause,
    // SQL-specific constructs...
    alias($._quit_keyword, 'quit'), ';'
  )),

  proc_generic_body: $ => repeat1(choice(
    $.statement,
    // Generic statements until RUN or QUIT
  )),
}
```

### Pattern 4: Macro Language as First-Class Grammar Rules

**What:** Macro constructs (%MACRO/%MEND, &var, %DO, %IF) are parsed as regular grammar rules, producing dedicated AST nodes. No separate grammar or injection -- macro language is part of the base SAS grammar.

**When to use:** All macro constructs, per decision D-02.

**Example:**
```javascript
// grammar.js -- Macro language rules

rules: {
  macro_definition: $ => seq(
    alias($._macro_keyword, '%macro'),
    field('name', $.identifier),
    optional(field('parameters', $.macro_parameters)),
    ';',
    repeat(choice($.statement, $.macro_statement)),
    alias($._mend_keyword, '%mend'),
    optional(field('name', $.identifier)),
    ';'
  ),

  macro_variable_reference: $ => seq(
    '&',
    field('name', $.identifier)
  ),

  macro_do_block: $ => seq(
    alias($._macro_do_keyword, '%do'),
    optional(choice(
      $.macro_do_while,
      $.macro_do_until,
      $.macro_do_iterative
    )),
    ';',
    repeat(choice($.statement, $.macro_statement)),
    alias($._macro_end_keyword, '%end'),
    ';'
  ),

  macro_if_statement: $ => seq(
    alias($._macro_if_keyword, '%if'),
    field('condition', $.macro_expression),
    alias($._macro_then_keyword, '%then'),
    choice(
      $.statement,
      seq($.statement, alias($._macro_else_keyword, '%else'), $.statement)
    )
  ),

  macro_statement: $ => choice(
    $.macro_definition,
    $.macro_do_block,
    $.macro_if_statement,
    $.macro_let_statement,
    $.macro_global_statement,
    $.macro_local_statement,
    $.macro_call,
  ),
}
```

### Pattern 5: Test Corpus Structure

**What:** Tree-sitter uses a specific test format in test/corpus/ files with `===` headers and `---` separators between test names, source code, and expected parse trees.

**When to use:** All grammar validation. Required by `tree-sitter test`.

**Example:**
```
================================================================================
Data step with set and where
================================================================================
data work.patients;
    set work.demo;
    where age > 18;
run;

--------------------------------------------------------------------------------
(source_file
  (data_step
    keyword: (data_keyword)
    name: (data_name
      library: (identifier)
      (identifier))
    (statement
      (set_statement
        (data_reference)))
    (statement
      (where_statement
        (expression)))
    (run_statement)))

================================================================================
Macro variable reference
================================================================================
%let dsname = &sysuserid;
data &dsname;
run;

--------------------------------------------------------------------------------
(source_file
  (macro_let_statement
    name: (identifier)
    value: (macro_variable_reference
      name: (identifier)))
  (data_step
    keyword: (data_keyword)
    name: (data_name
      (macro_variable_reference
        name: (identifier)))
    (run_statement)))
```

### Anti-Patterns to Avoid

- **Case-sensitive keyword literals:** Writing `seq('data', ...)` instead of case-insensitive patterns. Breaks on ALL CAPS SAS code immediately. Use `word` token with `RustRegex('(?i)')` or character-class regex from day one.
- **Parsing CARDS/DATALINES content as SAS code:** The content between CARDS and the terminating semicolon is freeform data, not SAS code. Using normal grammar rules for this content produces ERROR nodes. Use an external scanner.
- **Skipping `word` token declaration:** Without `word`, Tree-sitter cannot extract keywords from identifiers, causing keyword/identifier ambiguity that requires excessive `conflicts` declarations.
- **Putting whitespace/comments in `inline` instead of `extras`:** Causes parser binary bloat. Use `extras: $ => [$.comment, /\s/]` pattern.
- **Adding `conflicts` without understanding the ambiguity:** Masks real grammar bugs. Every conflict declaration should have a comment explaining the genuine ambiguity.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Case-insensitive keyword matching | Manual `alias()` for every keyword variant | `word` token + case-insensitive regex rules | [CITED: tree-sitter.github.io/tree-sitter/creating-parsers/2-the-grammar-dsl.html] `word` enables keyword extraction optimization. Manual aliasing produces combinatorial explosion and misses mixed-case variants. |
| CARDS/DATALINES block parsing | Regex in grammar.js token rules | External scanner (src/scanner.c) | [CITED: tree-sitter.github.io/tree-sitter/creating-parsers/4-external-scanners.html] Token regex cannot express "match everything until bare semicolon on its own line." Requires stateful scanning. |
| Grammar code generation | Custom parser generator | tree-sitter-cli (`tree-sitter generate`) | [VERIFIED: tree-sitter-cli 0.26.8 installed] Handles LR table generation, conflict resolution, C code emission. |
| Parse tree validation | Manual AST comparison in tests | tree-sitter test corpus format | [CITED: tree-sitter.github.io/tree-sitter/creating-parsers/5-writing-tests.html] Built-in test runner with structured expected-output comparison. |

**Key insight:** Tree-sitter is a full parser generator framework. The grammar author's job is to describe the language syntax in grammar.js, not to build a parser. Every hand-rolled alternative is worse than what tree-sitter generates automatically.

## Common Pitfalls

### Pitfall 1: Case-Insensitive Keywords Tokenizing as Identifiers (CRITICAL)

**What goes wrong:** SAS keywords like DATA, PROC, RUN parse as `identifier` nodes instead of keyword nodes when written in ALL CAPS or Mixed Case.
**Why it happens:** Tree-sitter's default string literal matching is case-sensitive. Without `word` token declaration and case-insensitive regex patterns, keywords only match lowercase.
**How to avoid:** Declare `word: $ => $.identifier` in grammar and define keyword rules with case-insensitive patterns (`/[dD][aA][tT][aA]/` or `RustRegex('(?i)data')`). This must be done from the very first grammar rule written.
**Warning signs:** Opening an ALL CAPS SAS file produces ERROR nodes everywhere. Most keywords parse as identifiers.

### Pitfall 2: External Scanner Infinite Loops (CRITICAL)

**What goes wrong:** Custom scanner code enters infinite loop, freezing Zed editor or consuming 100% CPU.
**Why it happens:** Scanner's `scan()` function does not advance the lexer position in all code paths, or loops without checking `eof()`. Tree-sitter docs explicitly warn about this.
**How to avoid:** Always call `lexer->advance(lexer, false)` in every branch. Always check `lexer->eof(lexer)` before `lexer->lookahead` in loops. Implement maximum iteration count as safety guard. Never emit zero-width tokens carelessly.
**Warning signs:** Editor hangs when opening specific SAS files. CPU spikes to 100%. Consistent hang with specific input patterns.

### Pitfall 3: External Scanner Serialization State Incompleteness (CRITICAL)

**What goes wrong:** After editing a previously parsed file, the parse tree becomes corrupted because the external scanner's `serialize()` function omits state fields needed for correct resumption.
**Why it happens:** Tree-sitter serializes scanner state for incremental parsing. Omitted fields default to zero, producing incorrect scanner behavior after deserialization.
**How to avoid:** Enumerate every piece of state the scanner tracks. Every field must appear in serialize/deserialize. Use version byte for forward compatibility. Test round-trip: serialize, deserialize, verify identical results.
**Warning signs:** Parse tree differs between fresh parse and incremental re-parse of identical content. Editing one part of file causes wrong parse in unrelated section.

### Pitfall 4: Lexical vs Parse Precedence Confusion (CRITICAL)

**What goes wrong:** `prec()` inside `token()` (lexical precedence) is used when parse precedence is needed, or vice versa. Keywords parse as identifiers, operators have wrong associativity.
**Why it happens:** Tree-sitter DSL uses same `prec()` function name for both contexts but the semantics differ entirely. Inside `token()`: controls which token wins when multiple token rules match. Outside `token()`: controls which parse rule is chosen for LR(1) ambiguity.
**How to avoid:** Use `word` token for keyword/identifier disambiguation (not precedence). Use `prec.left()`/`prec.right()` outside `token()` for operator associativity. Use `token(prec(N, ...))` only when two token rules match the same character sequence.
**Warning signs:** Adding `conflicts` declarations does not fix the issue. Keywords appear as `identifier` nodes in parse tree despite explicit keyword rules.

### Pitfall 5: SAS Statement Boundary Ambiguity

**What goes wrong:** ERROR nodes accumulate at statement boundaries in real-world SAS code. Grammar works for simple programs but fails on clinical trials code.
**Why it happens:** SAS semicolon termination has edge cases: semicolons inside quoted strings, semicolons inside comments, optional semicolons in certain positions, and the completely different CARDS/DATALINES delimiter model.
**How to avoid:** Ensure string and comment rules consume semicolons before statement boundary rules can see them. Handle CARDS/DATALINES with external scanner. Test with real CRO code (decision D-03) early, not just synthetic examples.
**Warning signs:** ERROR nodes appear at ends of DATA steps or after long statements. Highlighting breaks mid-file and never recovers.

### Pitfall 6: Conflict Declarations Masking Real Grammar Issues

**What goes wrong:** Developer adds rules to `conflicts` array to suppress warnings without understanding the ambiguity, hiding grammar bugs.
**Why it happens:** Conflicts warnings are annoying and the instinct is to suppress them. But `conflicts` tells tree-sitter to explore both parse paths via GLR, which has performance cost and may produce unexpected parse trees.
**How to avoid:** Only declare conflicts for genuine ambiguities (e.g., dangling else in IF/THEN/ELSE). Try precedence or associativity first. Document every conflict with a comment explaining why it is genuine.
**Warning signs:** `conflicts` array grows beyond 2-3 entries. Parse trees differ for same input when surrounding context changes.

## Code Examples

### Complete grammar.js Skeleton

```javascript
// Source: Tree-sitter official documentation + SAS VS Code extension patterns
// https://tree-sitter.github.io/tree-sitter/creating-parsers/2-the-grammar-dsl.html

module.exports = grammar({
  name: 'sas',

  // Case-insensitive keyword extraction
  word: $ => $.identifier,

  // Whitespace and comments appear between any tokens
  extras: $ => [
    /\s/,                    // whitespace (spaces, tabs, newlines)
    $.block_comment,         // /* ... */
    $.line_comment,          // * ... ;
    $.macro_comment,         // %* ... ;
  ],

  // Custom tokens that regex cannot describe
  externals: $ => [
    $._cards_block,          // CARDS/DATALINES freeform data
    $._cards4_block,         // CARDS4/DATALINES4 freeform data
  ],

  // Genuine ambiguities where GLR should explore both paths
  conflicts: $ => [
    // Dangling else: IF/THEN/ELSE vs IF/THEN
    [$.if_statement, $.if_statement],
  ],

  // Top-level rules exposed as node types
  supertypes: $ => [
    $.statement,
    $.expression,
  ],

  rules: {
    // === Top-level ===
    source_file: $ => repeat($._top_level_item),

    _top_level_item: $ => choice(
      $.data_step,
      $.proc_step,
      $.macro_definition,
      $.global_statement,
    ),

    // === Identifiers ===
    identifier: $ => /[$a-zA-Z_][a-zA-Z0-9_]*/,

    // === Comments ===
    block_comment: $ => token(seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/')),
    line_comment: $ => token(seq('*', /[^;]*/, ';')),
    macro_comment: $ => token(seq('%*', /[^;]*/, ';')),

    // === Strings ===
    quoted_string: $ => choice(
      $.single_quoted_string,
      $.double_quoted_string,
    ),
    single_quoted_string: $ => token(seq("'", /([^']|'')*/, "'")),
    double_quoted_string: $ => token(seq('"', /([^"]|"")*/, '"')),

    // === DATA Step ===
    data_step: $ => seq(
      alias($._data_keyword, 'data'),
      field('name', $.data_name),
      repeat(field('option', $.data_option)),
      ';',
      repeat(choice($.statement, $.macro_statement)),
      optional(seq(alias($._run_keyword, 'run'), ';'))
    ),

    // === PROC Step ===
    proc_step: $ => seq(
      alias($._proc_keyword, 'proc'),
      field('name', $.proc_name),
      repeat(field('option', $.proc_option)),
      ';',
      field('body', $.proc_body),
      optional(choice(
        seq(alias($._run_keyword, 'run'), ';'),
        seq(alias($._quit_keyword, 'quit'), ';')
      ))
    ),

    proc_body: $ => choice(
      // 20 dedicated PROC bodies
      alias($.proc_sql_body, $.body),
      alias($.proc_sort_body, $.body),
      // ... 18 more
      // Generic catch-all
      $.proc_generic_body,
    ),

    proc_generic_body: $ => repeat1(choice(
      $.statement,
      $.macro_statement,
    )),

    // === Macro Language ===
    macro_definition: $ => seq(
      alias($._macro_keyword, '%macro'),
      field('name', $.identifier),
      optional(field('params', $.macro_params)),
      ';',
      repeat(choice($.statement, $.macro_statement)),
      alias($._mend_keyword, '%mend'),
      optional(field('name', $.identifier)),
      ';'
    ),

    macro_variable_reference: $ => /&[a-zA-Z_][a-zA-Z0-9_]*/,

    // === Keywords (case-insensitive patterns) ===
    _data_keyword:  $ => /[dD][aA][tT][aA]/,
    _proc_keyword:  $ => /[pP][rR][oO][cC]/,
    _run_keyword:   $ => /[rR][uU][nN]/,
    _quit_keyword:  $ => /[qQ][uU][iI][tT]/,
    _do_keyword:    $ => /[dD][oO]/,
    _end_keyword:   $ => /[eE][nN][dD]/,
    _if_keyword:    $ => /[iI][fF]/,
    _then_keyword:  $ => /[tT][hH][eE][nN]/,
    _else_keyword:  $ => /[eE][lL][sS][eE]/,
    _set_keyword:   $ => /[sS][eE][tT]/,
    _merge_keyword: $ => /[mM][eE][rR][gG][eE]/,
    _where_keyword: $ => /[wW][hH][eE][rR][eE]/,
    _macro_keyword: $ => /%[mM][aA][cC][rR][oO]/,
    _mend_keyword:  $ => /%[mM][eE][nN][dD]/,
    // ...
  }
});
```

### Test Corpus Entry for DATA Step

```
================================================================================
Simple data step
================================================================================
data work.output;
    set work.input;
    where age > 18;
run;

--------------------------------------------------------------------------------
(source_file
  (data_step
    (identifier)
    (identifier)
    (statement
      (identifier)
      (identifier))
    (statement
      (expression))
    (identifier)))
```

### External Scanner Skeleton (src/scanner.c)

```c
// Source: Tree-sitter official docs on External Scanners
// https://tree-sitter.github.io/tree-sitter/creating-parsers/4-external-scanners.html

#include "tree_sitter/parser.h"

enum TokenType {
  CARDS_BLOCK,
  CARDS4_BLOCK,
};

typedef struct {
  bool in_cards;
  bool in_cards4;
} ScannerState;

void *tree_sitter_sas_external_scanner_create() {
    ScannerState *s = ts_calloc(1, sizeof(ScannerState));
    return s;
}

void tree_sitter_sas_external_scanner_destroy(void *p) { ts_free(p); }

unsigned tree_sitter_sas_external_scanner_serialize(void *p, char *buf) {
    ScannerState *s = p;
    buf[0] = s->in_cards;
    buf[1] = s->in_cards4;
    return 2;
}

void tree_sitter_sas_external_scanner_deserialize(void *p, const char *buf, unsigned n) {
    ScannerState *s = p;
    s->in_cards = (n >= 1) ? buf[0] : 0;
    s->in_cards4 = (n >= 2) ? buf[1] : 0;
}

bool tree_sitter_sas_external_scanner_scan(void *p, TSLexer *lex, const bool *ok) {
    // CARDS: read lines until bare ; on its own line
    // CARDS4: read lines until bare ;;;; on its own line
    // CRITICAL: always advance, always check eof
    // Implementation must handle:
    //  - Leading whitespace on terminator line
    //  - Content containing semicolons (not terminator if not alone on line)
    //  - Empty lines
    //  - EOF before terminator (error recovery)
    return false;  // placeholder
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Case-sensitive keyword matching | `word` token with case-insensitive regex | Tree-sitter 0.19+ | All SAS keywords must use this pattern. No alternative. |
| Inline external scanner in grammar.js | Separate src/scanner.c with standard API | Tree-sitter always | External scanner is pure C with create/destroy/serialize/deserialize/scan functions. |
| tree-sitter 0.20.x ABI | tree-sitter 0.26.x ABI | 2024-2025 | ABI break. Grammar generated with 0.24.x CLI will not load in 0.26.x runtime. Must use 0.26.x CLI. |
| `tree-sitter init` creating package.json | Updated template structure | tree-sitter-cli 0.24+ | Generates standard project layout with bindings/, test/corpus/, queries/. |

**Deprecated/outdated:**
- tree-sitter-cli < 0.24.x: Old grammar.js syntax, missing features. Do not use. [ASSUMED]
- Hand-writing parser.c: Never correct. Always use `tree-sitter generate`. [CITED: tree-sitter docs]

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `RustRegex('(?i)data')` syntax works in tree-sitter-cli 0.26.8 grammar.js for case-insensitive matching. Standard docs show it but it was not tested in this session. | Pattern 1, Code Examples | If unsupported, must use character-class regex (`/[dD][aA][tT][aA]/`) which is verbose but guaranteed to work. |
| A2 | Tree-sitter 0.26.x is the version embedded in the current Zed release. Not verified against Zed's Cargo.toml or release notes. | Standard Stack | If Zed embeds 0.24.x, grammar generated with 0.26.x CLI will be ABI-incompatible. Must verify before implementation. |
| A3 | The SAS VS Code extension TextMate grammar covers the complete set of SAS token types. Based on reading the sas.tmLanguage.json file, but there may be edge cases in PROC-specific syntax not covered. | Code Examples, Pitfalls | May miss token types needed for 20 dedicated PROC rules. Mitigated by using real CRO code for testing (D-03). |
| A4 | Grammar.js will be approximately 1500-2500 lines for the complete SAS grammar with 20 dedicated PROC rules. This is an estimate based on comparable grammars (Python ~1800 lines, Java ~1200 lines) plus the additional PROC-specific rules. | Project Structure | If significantly larger, may need to split into multiple files (Tree-sitter supports `include` via `require()` in grammar.js). |

## Open Questions

1. **Zed's embedded tree-sitter version**
   - What we know: tree-sitter-cli 0.26.8 is installed. The STACK.md specifies 0.26.x for ABI compat.
   - What's unclear: Exact version Zed currently embeds in its binary. If Zed uses 0.24.x, grammar output will be incompatible.
   - Recommendation: Check Zed's Cargo.lock or Cargo.toml for the exact tree-sitter dependency version before starting grammar work. This can be verified by examining a local Zed installation or the Zed GitHub repo.

2. **RustRegex support in tree-sitter-cli 0.26.8**
   - What we know: Tree-sitter official docs show `RustRegex('(?i)...')` syntax. Character-class regex (`/[dD][aA][tT][aA]/`) definitely works.
   - What's unclear: Whether `RustRegex` is available in grammar.js files processed by tree-sitter-cli 0.26.8, or if it is only for direct Rust API usage.
   - Recommendation: Test `RustRegex` in a minimal grammar.js before committing to it. If it fails, fall back to character-class regex which is verbose but guaranteed.

3. **Scope of the 20 dedicated PROC body rules**
   - What we know: Decision D-01 lists the 20 PROCs. The SAS VS Code extension TextMate grammar shows token patterns for some of them.
   - What's unclear: How detailed each dedicated PROC body rule must be. PROC SQL needs full SQL statement parsing. PROC SORT has a small fixed set of statements. PROC MEANS has a medium-sized statement set.
   - Recommendation: Start with PROC SQL (most complex) and PROC SORT (simplest) to calibrate effort, then scope the remaining 18 based on what is learned.

4. **Grammar.js file organization for 20+ PROC rules**
   - What we know: grammar.js is a single file by convention. Complex grammars sometimes use `require()` to split rules across files.
   - What's unclear: Whether splitting is supported and recommended for tree-sitter-cli 0.26.8.
   - Recommendation: Start with single grammar.js. If it exceeds ~3000 lines, investigate splitting using Node.js `require()`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| tree-sitter-cli | Grammar development, testing, codegen | Yes | 0.26.8 | -- |
| Node.js | tree-sitter-cli runtime | Yes | v22.22.2 | -- |
| npm | Package management | Yes | 10.9.7 | -- |
| cargo / Rust | Extension build (Phase 2+) | Yes | 1.94.1 | -- |
| just (task runner) | Build automation | No | -- | Use npm scripts or shell scripts |
| C compiler (gcc/clang) | tree-sitter generate output compilation | Yes (via cargo/node-gyp) | -- | Required for `tree-sitter test` to compile generated C code |

**Missing dependencies with no fallback:**
- None -- all core dependencies are available.

**Missing dependencies with fallback:**
- `just` task runner: Not installed. Use npm scripts in package.json or shell scripts for build automation. `just` was listed as recommended in STACK.md but npm scripts are sufficient for Phase 1 grammar development workflow.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | tree-sitter built-in test runner |
| Config file | None -- test corpus files in test/corpus/ are auto-discovered |
| Quick run command | `tree-sitter test` |
| Full suite command | `tree-sitter test && tree-sitter parse test/corpus/real_world/*.sas --quiet` |

### Phase Requirements -> Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PARSE-01 | Keywords, strings, comments, DATA/PROC steps, macro calls produce distinct node types | unit (corpus) | `tree-sitter test -f "keyword" -f "string" -f "comment" -f "data step" -f "proc step" -f "macro call"` | No -- Wave 0 |
| PARSE-02 | Parentheses, brackets, DO/END pairs produce matching open/close nodes | unit (corpus) | `tree-sitter test -f "bracket" -f "do end pair"` | No -- Wave 0 |
| PARSE-03 | DATA/PROC steps, macro definitions, DO blocks produce bounded nodes | unit (corpus) | `tree-sitter test -f "data step" -f "proc step" -f "macro definition" -f "do block"` | No -- Wave 0 |
| PARSE-04 | Block comments and line comments produce comment nodes with correct boundaries | unit (corpus) | `tree-sitter test -f "block comment" -f "line comment"` | No -- Wave 0 |
| PARSE-05 | DO/END and DATA/PROC blocks produce nested structures with indent/end positions | unit (corpus) | `tree-sitter test -f "nested do" -f "data proc indent"` | No -- Wave 0 |
| PARSE-06 | DATA/PROC steps and macro definitions produce nodes with name fields | unit (corpus) | `tree-sitter test -f "data name" -f "proc name" -f "macro name"` | No -- Wave 0 |
| PARSE-07 | PROC SQL body contains SQL-like content as distinct nodes | unit (corpus) | `tree-sitter test -f "proc sql" -f "sql select"` | No -- Wave 0 |
| PARSE-08 | DATA/PROC steps and macro definitions produce function/class-like nodes for Vim motions | unit (corpus) | `tree-sitter test -f "data step" -f "proc step"` | No -- Wave 0 |
| DIAG-01 | Invalid syntax produces ERROR nodes; error recovery does not consume excessive valid code | unit (corpus) | `tree-sitter test -f "error" -f "missing semicolon" -f "unclosed"` | No -- Wave 0 |

### Sampling Rate

- **Per task commit:** `tree-sitter test`
- **Per wave merge:** `tree-sitter test && tree-sitter parse test/corpus/real_world/*.sas --quiet`
- **Phase gate:** Full test suite green + real CRO code parses without ERROR nodes on valid code + `tree-sitter parse` on all test files produces expected tree depth

### Wave 0 Gaps

- [ ] `tree-sitter-sas/test/corpus/` directory -- must be created with `tree-sitter init --name sas`
- [ ] `tree-sitter-sas/test/corpus/base_sas.txt` -- covers PARSE-01 through PARSE-08 for base SAS constructs
- [ ] `tree-sitter-sas/test/corpus/macro_language.txt` -- covers macro constructs for PARSE-01, PARSE-03
- [ ] `tree-sitter-sas/test/corpus/proc_sql.txt` -- covers PROC SQL body for PARSE-07
- [ ] `tree-sitter-sas/test/corpus/edge_cases.txt` -- covers comments-in-strings, escaped quotes, CARDS/DATALINES
- [ ] `tree-sitter-sas/test/corpus/error_recovery.txt` -- covers DIAG-01 error node behavior
- [ ] `tree-sitter-sas/test/corpus/real_world/` -- directory for CRO clinical trials code samples (D-03)

## Security Domain

> Phase 1 is grammar-only infrastructure with no network, authentication, or data persistence. Security considerations are minimal.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | No auth in grammar tooling |
| V3 Session Management | No | No sessions |
| V4 Access Control | No | No access control |
| V5 Input Validation | Yes (partial) | tree-sitter handles malformed input via error recovery. Grammar must not crash on arbitrary input. |
| V6 Cryptography | No | No crypto |

### Known Threat Patterns for Tree-sitter Grammar Development

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Malformed SAS file causing external scanner crash | Denial of Service | External scanner must handle all input gracefully: always check eof(), always advance, set iteration limits. |
| Infinite loop in external scanner | Denial of Service | Maximum iteration count guard in scanner loops. |
| Stack overflow from deeply nested SAS constructs | Denial of Service | Tree-sitter has built-in depth limits. Grammar should not define excessively recursive rules. |

## Sources

### Primary (HIGH confidence)
- Tree-sitter official documentation (Grammar DSL): https://tree-sitter.github.io/tree-sitter/creating-parsers/2-the-grammar-dsl.html -- fetched 2026-04-24
- Tree-sitter official documentation (Writing the Grammar): https://tree-sitter.github.io/tree-sitter/creating-parsers/3-writing-the-grammar.html -- fetched 2026-04-24
- Tree-sitter official documentation (External Scanners): https://tree-sitter.github.io/tree-sitter/creating-parsers/4-external-scanners.html -- fetched 2026-04-24
- Tree-sitter official documentation (Writing Tests): https://tree-sitter.github.io/tree-sitter/creating-parsers/5-writing-tests.html -- fetched 2026-04-24
- npm registry: tree-sitter-cli@0.26.8 verified 2026-04-24
- crates.io API: tree-sitter 0.26.5 verified 2026-04-24

### Secondary (MEDIUM confidence)
- SAS VS Code extension TextMate grammar (sas.tmLanguage.json): https://github.com/sassoftware/vscode-sas-extension -- fetched via raw.githubusercontent.com 2026-04-24. Contains complete SAS token classification patterns including PROC SQL boundaries, DATA step boundaries, CARDS/DATALINES patterns, macro quoting, and comment patterns.
- .planning/research/ARCHITECTURE.md -- project architecture research from 2026-04-24
- .planning/research/STACK.md -- technology stack verification from 2026-04-24
- .planning/research/PITFALLS.md -- domain pitfalls research from 2026-04-24

### Tertiary (LOW confidence)
- [ASSUMED] RustRegex grammar.js syntax -- shown in tree-sitter docs but not tested with tree-sitter-cli 0.26.8 in this session. Character-class regex is the safe fallback.
- [ASSUMED] Zed embeds tree-sitter 0.26.x -- not verified against Zed's actual Cargo.toml dependencies. Needs confirmation.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all versions verified against package registries and installed tooling
- Architecture: HIGH -- tree-sitter grammar patterns are well-documented and well-understood
- Pitfalls: HIGH -- all critical pitfalls verified against tree-sitter official documentation which contains explicit warnings about infinite loops, precedence confusion, and serialization issues
- SAS language coverage: MEDIUM -- SAS language knowledge based on project requirements, SAS VS Code extension grammar, and training data. No formal SAS language specification was accessed. Real CRO code testing (D-03) will validate coverage.

**Research date:** 2026-04-24
**Valid until:** 2026-05-24 (stable -- tree-sitter 0.26.x is current and no breaking changes expected within 30 days)
