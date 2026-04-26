# Phase 6: Formatting & Polish - Context

**Gathered:** 2026-04-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Implement document formatting via LSP `textDocument/formatting` so users can format SAS documents with proper DO/END indentation and statement alignment. This phase delivers the formatting handler only — no new navigation, completion, or diagnostic features.

</domain>

<decisions>
## Implementation Decisions

### Indentation Strategy
- **D-01:** Tree-sitter AST-based indentation. Walk the parse tree to determine nesting depth — increment indent for data_step, proc_step, macro_definition, do_block, macro_do_block nodes (same nodes already identified in indents.scm). This guarantees indentation matches actual SAS structure, not regex heuristics.
- **D-02:** Indent increment: 2 spaces per nesting level. This is the most common SAS convention and matches the default tab size in SAS Studio and most CRO style guides.
- **D-03:** Handle mixed indentation in one pass — compute correct indent for every line from the AST, then apply all changes as a single batch of TextEdits. Do not iteratively fix indentation.

### Statement Alignment
- **D-04:** Align equals signs within DATA step statements (e.g., `x = 1; y = 2;` → align `=` to same column within a contiguous group). This is the most impactful SAS-specific alignment — SAS programmers frequently have long assignment blocks.
- **D-05:** Do NOT attempt keyword alignment (PROC/DATA statement alignment, WHERE clause alignment, etc.) in v1. These are style preferences that vary across teams and risk breaking valid code.
- **D-06:** Skip alignment inside macro definitions entirely — macro bodies may use conditional logic where alignment would be misleading.

### Formatting Scope
- **D-07:** Support full document formatting (`textDocument/formatting`) only. Range formatting (`textDocument/rangeFormatting`) adds complexity with partial AST coverage for minimal user benefit — users format the whole file or nothing.
- **D-08:** Preserve blank lines between logical sections (DATA steps, PROC steps, macro definitions). Do not collapse consecutive blank lines — SAS programmers use spacing to visually separate sections.
- **D-09:** Do not change line endings, trailing whitespace inside strings/comments, or comment formatting. These are separate concerns that risk data corruption in CARDS/DATALINES blocks.

### Configuration
- **D-10:** Read `tabSize` from LSP `FormattingOptions` parameter (passed by the editor). Do not hardcode indent size — respect the editor's configured tab width. Default fallback: 2 spaces if not provided.
- **D-11:** Use spaces only for indentation (not tabs). SAS codebases overwhelmingly use spaces, and mixing tabs/spaces causes display inconsistencies across editors.
- **D-12:** Declare `documentFormattingProvider: true` in server capabilities. No formatting options registration — use LSP standard `FormattingOptions`.

### CARDS/DATALINES Handling
- **D-13:** Detect CARDS and DATALINES blocks and preserve their content verbatim — no indentation changes inside freeform data sections. Reformatting data rows would corrupt the input data.

### Claude's Discretion
- Exact AST walking algorithm (recursive descent vs node-type list)
- Internal data structures for tracking indentation levels
- Whether to use tree-sitter queries or direct node walking for block detection
- Test organization and naming conventions
- Edge case handling for ERROR nodes (format only valid subtrees)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Existing LSP Infrastructure
- `lsp-server/src/server.ts` — LSP server entry point, capability registration pattern, handler wiring
- `lsp-server/src/documents.ts` — Document manager with TextDocument, debounced pipeline
- `lsp-server/src/utils/position.ts` — Position encoding utilities (UTF-8/UTF-16)

### Grammar & Indentation Reference
- `tree-sitter-sas/grammar.js` — Grammar rules for all SAS constructs (data_step, proc_step, do_block, etc.)
- `tree-sitter-sas/src/node-types.json` — Complete node type catalog for AST traversal
- `languages/sas/indents.scm` — Existing indent capture definitions (reuse the same node types for formatting)

### Requirements
- `.planning/REQUIREMENTS.md` — FMT-01 acceptance criteria
- `.planning/ROADMAP.md` — Phase 6 goal and success criteria

### Prior Phase Context
- `.planning/phases/03-lsp-core-diagnostics/03-CONTEXT.md` — LSP server setup decisions (esbuild, web-tree-sitter, vscode-languageserver)
- `.planning/phases/02-editor-integration/02-CONTEXT.md` — Extension wrapper design, config.toml

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `lsp-server/src/server.ts` — Parser instance at module scope, capability registration pattern, handler wiring convention
- `lsp-server/src/documents.ts` — TextDocuments manager providing document text for formatting
- `lsp-server/src/analysis/ast-helpers.ts` — findNodesByType, findNodeAtPosition (reuse for AST walking)
- `languages/sas/indents.scm` — Already identifies indentation nodes: data_step, proc_step, macro_definition, do_block, macro_do_block
- `tree-sitter-sas/src/node-types.json` — Complete node type catalog for determining which nodes are block containers

### Established Patterns
- Module-per-feature: formatting.ts follows completion.ts / navigation.ts pattern
- LSP handler registration: `connection.onDocumentFormatting()` in server.ts
- Parser at module scope: `parser` variable shared across handlers
- Test setup: web-tree-sitter WASM loaded in beforeAll, inline SAS code parsed
- TextEdit construction: vscode-languageserver TextEdit type with Range and replacement text

### Integration Points
- `server.ts` — Add `documentFormattingProvider: true` to capabilities; register `connection.onDocumentFormatting()` handler
- `documents.ts` — Get document text via documents.get(uri).getText()
- `tree-sitter-sas/` — Parse tree provides structural information for indentation decisions

</code_context>

<specifics>
## Specific Ideas

- SAS formatting is simpler than most languages — statements are semicolon-terminated and nesting is explicit (DO/END, DATA/RUN, PROC/RUN or QUIT). The main value is consistent indentation.
- Equals-sign alignment is the most requested SAS formatting feature — it makes long DATA step assignment blocks readable.
- CARDS/DATALINES blocks MUST be protected from formatting — these contain freeform data where whitespace is significant.
- The grammar's node types (data_step, proc_step, do_block, macro_do_block, macro_definition) directly map to indentation increments, matching the existing indents.scm logic.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 06-formatting-polish*
*Context gathered: 2026-04-26 via --auto mode*
