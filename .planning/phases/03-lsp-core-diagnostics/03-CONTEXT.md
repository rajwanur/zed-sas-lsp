# Phase 3: LSP Core & Diagnostics - Context

**Gathered:** 2026-04-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Build a Node.js/TypeScript LSP server that provides real-time syntax error diagnostics (from Tree-sitter error nodes), semantic linting warnings (undeclared variables, macro issues), and quick-fix code actions for common SAS mistakes. This phase delivers the LSP server scaffolding and the diagnostic pipeline — no completion, navigation, or formatting (those are separate phases).

</domain>

<decisions>
## Implementation Decisions

### LSP Server Project Setup
- **D-01:** Use `lsp-server/` directory at repo root per ARCHITECTURE.md recommended project structure. Contains package.json, tsconfig.json, src/ with server modules.
- **D-02:** Use `tree-sitter` npm bindings (v0.26.x) for SAS AST parsing in the LSP server. This ensures dual-parse consistency — the LSP server's understanding of SAS syntax matches Zed's Tree-sitter view. The LSP loads the same grammar that Zed uses.
- **D-03:** Bundle with `esbuild` into a single JS file for fast startup. Reduces Node.js module resolution overhead and keeps extension download small. Target: <2s cold start.
- **D-04:** Use `vscode-languageserver` 9.0.1 with `vscode-languageserver-textdocument` for document management. Handles JSON-RPC framing, Content-Length byte counting, and incremental document sync correctly.
- **D-05:** Use `vscode-uri` for cross-platform URI/path handling. Critical for Windows compatibility (CRO workstations).

### Syntax Error Diagnostics (DIAG-01)
- **D-06:** Walk the Tree-sitter parse tree to detect ERROR nodes and MISSING nodes. Map each to an LSP Diagnostic with Error severity and a user-friendly message (e.g., "Missing semicolon after statement" not "ERROR node at line 5").
- **D-07:** Suppress cascading errors — only report the first (outermost) error per subtree region. Tree-sitter error recovery often produces cascading ERROR nodes; reporting all of them creates noise.
- **D-08:** Derive error message from the MISSING node's expected symbol when available (e.g., MISSING `";"` → "Missing semicolon"). For generic ERROR nodes, use "Syntax error: unexpected construct" as fallback.
- **D-09:** Re-parse and re-diagnose on every document change. Tree-sitter's incremental parsing makes this fast enough for interactive use.

### Semantic Linter Rules (DIAG-02)
- **D-10:** Implement a rule-based linter with these initial rules:
  - **Undeclared variable detection:** Track `%LET` declarations and macro parameters as known variables. Flag `&var` references not found in scope as Warning.
  - **Missing %MEND label:** Flag `%MEND` without a matching macro name when the opening `%MACRO` has a name.
  - **Unused macro parameters:** Warn when a `%MACRO` declares parameters that are never referenced with `&paramname` inside the macro body.
  - **Unmatched DO/END:** Detect DO blocks without matching END (and vice versa) within a single file.
- **D-11:** Best-effort scope resolution with depth limit. Track `%LET` and macro parameters in scope, but do NOT attempt macro expansion. Treat unresolved references as opaque — emit Warning (not Error) since the variable may be defined at runtime or in a `%INCLUDE` file.
- **D-12:** All linter diagnostics use Warning severity (not Error). Semantic analysis is best-effort for SAS — false positives are more damaging than missed warnings.

### Code Actions (DIAG-03)
- **D-13:** Implement quick fixes tied to specific diagnostic codes:
  - **Add missing semicolon:** Insert `;` at the detected position when a MISSING `;` is found.
  - **Close unclosed construct:** Add missing `RUN;`, `QUIT;`, `END;`, or `%END;` based on the unclosed block context.
  - **Fix %MEND label:** Replace `%MEND;` or `%MEND wrongname;` with `%MEND macroname;` to match the enclosing `%MACRO` definition.
- **D-14:** Each code action is a `CodeAction` with `kind: quickfix`, linked to its triggering diagnostic via `diagnostics` field. Uses `WorkspaceEdit` with `TextDocumentEdit` for the fix.

### Diagnostic Delivery Strategy
- **D-15:** Use push diagnostics (`textDocument/publishDiagnostics`) — simpler to implement, well-supported by Zed, and sufficient for SAS file sizes (10-100 files, not enterprise scale).
- **D-16:** Debounce diagnostics: recompute 500ms after the last document change. Prevents excessive recomputation during rapid typing while keeping feedback responsive.
- **D-17:** Track document version from `textDocument/didChange` notifications. Discard diagnostic results for stale versions to prevent stale error markers (PITFALLS.md Pitfall 8).

### Rust Extension Integration
- **D-18:** Update `src/lib.rs` `language_server_command()` to point to the bundled LSP server entry point. The Rust extension remains a thin orchestrator — no LSP logic in the WASM sandbox.
- **D-19:** Negotiate position encoding during LSP `initialize`. Prefer UTF-8 if Zed supports it; fall back to UTF-16. Implement a position conversion utility (PITFALLS.md Pitfall 5).

### Claude's Discretion
- Exact file organization within lsp-server/src/
- Error message wording details
- Linter rule implementation order within the phase
- TypeScript type hierarchy for AST node mapping
- esbuild configuration specifics
- Whether to use tree-sitter query language or direct node walking for error detection
- Test structure and test framework choice (vitest, jest, or node:test)
- Exact debounce timing (500ms is a starting point)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Architecture & Design
- `.planning/research/ARCHITECTURE.md` — Three-layer architecture, dual-parse pattern (Pattern 4), LSP over stdio (Pattern 3), recommended project structure with lsp-server/ directory, anti-patterns to avoid
- `.planning/research/STACK.md` — Verified technology versions (vscode-languageserver 9.0.1, tree-sitter npm 0.26.x, TypeScript 5.9.x, Node.js 20 LTS), installation commands, version compatibility matrix
- `.planning/research/PITFALLS.md` — Critical: Content-Length byte counting (Pitfall 4), position encoding mismatch (Pitfall 5), diagnostic staleness (Pitfall 8), macro Turing-completeness (Pitfall 7), Windows stdio issues (Pitfall 4 mod)

### Project Context
- `.planning/PROJECT.md` — Project vision, Node.js/TypeScript LSP constraint, best-effort macro handling, scale target (10-100 files)
- `.planning/REQUIREMENTS.md` — Requirements DIAG-01, DIAG-02, DIAG-03 (this phase's deliverables)
- `.planning/ROADMAP.md` — Phase structure, Phase 3 success criteria

### Grammar Reference
- `tree-sitter-sas/grammar.js` — Grammar definition with all rules; researcher must understand node types for error detection
- `tree-sitter-sas/src/node-types.json` — Complete list of named node types; used for AST traversal in diagnostics and linting

### Prior Phase Context
- `.planning/phases/01-grammar-foundation/01-CONTEXT.md` — Phase 1 decisions (monorepo, macro language scope)
- `.planning/phases/02-editor-integration/02-CONTEXT.md` — Phase 2 decisions (extension skeleton, LSP command stub, query files)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib.rs` — Extension wrapper with `language_server_command()` stub. Currently returns error "SAS LSP server not yet available". Update to return the Node.js LSP server command.
- `tree-sitter-sas/` — Complete grammar with 135 tests, 100+ named node types. The LSP server will use tree-sitter npm bindings to parse with this same grammar.
- `tree-sitter-sas/src/node-types.json` — Machine-readable node type list for building TypeScript AST type mappings.
- `tree-sitter-sas/bindings/node/` — Node.js bindings configuration. May need adaptation for tree-sitter npm package loading.
- `extension.toml` — Already declares language server configuration. Grammar rev pin already set.
- `languages/sas/config.toml` — Language configuration with comment delimiters, bracket pairs, etc.

### Established Patterns
- Monorepo structure (Phase 1 D-04)
- Dual-parse architecture: Zed uses C-compiled grammar for editor features; LSP server uses tree-sitter npm bindings for semantic analysis (ARCHITECTURE.md Pattern 4)
- Tree-sitter error recovery produces ERROR and MISSING nodes that can be traversed for diagnostics
- Case-insensitive keyword handling via `word` token in grammar
- Best-effort macro handling — complex macros treated as opaque boundaries

### Integration Points
- `src/lib.rs` → `language_server_command()` must return path to bundled LSP server entry point
- `tree-sitter-sas/` → LSP server loads grammar via tree-sitter npm package for AST parsing
- `extension.toml` → May need `[language_servers.sas-language-server]` section for LSP declaration
- LSP stdio → Zed manages LSP process lifecycle; JSON-RPC message framing handled by vscode-languageserver
- Document sync → LSP receives `textDocument/didOpen`, `didChange`, `didClose` from Zed

</code_context>

<specifics>
## Specific Ideas

- The SAS VS Code extension (sassoftware/vscode-sas-extension) has diagnostic rules that can inform our linter implementation — examine its language server for rule patterns
- Tree-sitter error messages should be SAS-programmer-friendly, not parser-developer-oriented. "Missing semicolon after SET statement" is better than "UNEXPECTED 'set'"
- Diagnostic codes should follow a naming convention (e.g., `sas.syntax.missing-semicolon`, `sas.semantic.undeclared-variable`) for code action linkage
- The 500ms debounce is a starting point — may need tuning based on actual parse performance with real CRO SAS files

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 03-lsp-core-diagnostics*
*Context gathered: 2026-04-25*
