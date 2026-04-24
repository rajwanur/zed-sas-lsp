# Phase 1: Grammar Foundation - Context

**Gathered:** 2026-04-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a complete Tree-sitter grammar for SAS from scratch that produces valid parse trees for base SAS (DATA/PROC steps, macro language, statements, comments, strings, CARDS/DATALINES blocks). This is pure infrastructure — no user-facing features — but enables all downstream Tree-sitter query features and LSP semantic analysis.

</domain>

<decisions>
## Implementation Decisions

### PROC Syntax Depth
- **D-01:** Write dedicated grammar rules for the top 20 most-used PROCs (SQL, MEANS, FREQ, PRINT, SORT, TRANSPOSE, REPORT, TABULATE, CONTENTS, IMPORT, EXPORT, COMPARE, DATASETS, OPTIONS, APPEND, SUMMARY, UNIVARIATE, REG, GPLOT, SGPLOT). All other PROCs use a generic catch-all body parser.

### Macro Language Scope
- **D-02:** Implement full macro language support (%DO/%IF/%THEN/%ELSE/%SCAN/%SYSFUNC nesting, %MACRO/%MEND definitions, &variable references, %let/%global/%local declarations). Not just structural parsing — complete macro syntax.

### Test Corpus
- **D-03:** User has sample CRO (clinical trials) SAS code available for grammar validation. Use real-world CRO code alongside synthetic test cases.

### Project Structure
- **D-04:** Monorepo — grammar, LSP server, and Rust extension wrapper all in one repository.

### Claude's Discretion
- Exact directory layout within monorepo
- Tree-sitter CLI version pinning (within 0.26.x range)
- Grammar grammar.js structure and organization
- Error recovery granularity details
- CI/testing pipeline setup

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### SAS Grammar References
- `https://github.com/sassoftware/vscode-sas-extension` — Official SAS VS Code extension (Apache-2.0). May contain complete grammar rules for SAS that can inform the tree-sitter grammar structure. Examine its TextMate grammar files for token classification patterns and keyword/construct coverage.
- `.planning/research/ARCHITECTURE.md` — Three-layer architecture patterns, tree-sitter grammar requirements, query file dependencies, build order
- `.planning/research/STACK.md` — Verified technology versions (tree-sitter 0.26.x, tree-sitter-cli 0.26.8), compatibility matrix
- `.planning/research/PITFALLS.md` — Critical pitfalls: case-insensitive keyword handling via `word` token (must be done from day one), lexical vs parse precedence, external scanner risks, CARDS/DATALINES block handling

### Project Context
- `.planning/PROJECT.md` — Project vision, constraints, key decisions
- `.planning/REQUIREMENTS.md` — All v1 requirements (this phase enables PARSE-01 through PARSE-08, DIAG-01)
- `.planning/ROADMAP.md` — Phase structure and dependencies
- `.planning/research/SUMMARY.md` — Research synthesis with phase ordering rationale

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None — greenfield project. No existing codebase to build on.

### Established Patterns
- No patterns established yet. This is the foundational phase that establishes patterns for all subsequent work.

### Integration Points
- Grammar output (C parser + Node.js bindings) will be consumed by:
  - Phase 2: Tree-sitter query files (highlights.scm, brackets.scm, etc.) referencing grammar node types
  - Phase 3: LSP server using tree-sitter npm bindings for AST-based diagnostics
  - Zed editor: Grammar registered via `extension.toml` grammar entry with commit SHA

</code_context>

<specifics>
## Specific Ideas

- User has real CRO SAS code available — researcher/planner should account for using real clinical trials code as test corpus, not just synthetic examples
- Official SAS VS Code extension should be studied as a reference for grammar completeness — it likely has the most comprehensive SAS token classification publicly available

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-grammar-foundation*
*Context gathered: 2026-04-24*
