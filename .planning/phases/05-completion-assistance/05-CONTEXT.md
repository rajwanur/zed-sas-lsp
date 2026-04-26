# Phase 5: Completion & Assistance - Context

**Gathered:** 2026-04-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Build context-aware auto-completion, macro variable suggestions, function signature help, and dataset name completion for SAS code. Users get intelligent suggestions as they type — keywords, PROCs, functions, macro variables, and dataset names — without leaving the editor.

</domain>

<decisions>
## Implementation Decisions

### Completion Triggers
- **D-01:** Trigger completion on typing for keywords/PROCs/functions (standard LSP completion). Trigger on `&` for macro variable suggestions. Trigger on `(` after function name for signature help. Trigger on `.` after library reference for dataset names.
- **D-02:** Use LSP `completionItem/resolve` for lazy documentation loading — initial completion returns label+kind, resolve adds detail+documentation on demand.

### Static Catalogs
- **D-03:** Hardcode SAS keyword catalog (~100 keywords), top 20 PROC names, and built-in function catalog (~80 functions with parameter signatures) as TypeScript constant maps. No external data files or API calls.
- **D-04:** Function catalog entries include: name, parameter list (name + type), return type hint, and one-line description. This data feeds both completion items and signature help.
- **D-05:** PROC catalog entries include: name, required/optional statements, and one-line description.

### Macro Variable Completion
- **D-06:** Reuse SymbolIndex from Phase 4 for workspace macro variables (%LET-defined). Merge with automatic &SYS* variable catalog (hardcoded list of ~30 common automatic variables).
- **D-07:** Completion items for macro variables show the variable name (without &), kind set to `Variable`, and detail showing the definition location or "(automatic)".

### Signature Help
- **D-08:** Implement `textDocument/signatureHelp` handler. When cursor is inside function call parentheses, show parameter list with active parameter highlighted.
- **D-09:** Signature information comes from the built-in function catalog. Only built-in functions get signature help — user-defined macros do not in v1.

### Dataset Name Completion
- **D-10:** Extend SymbolIndex to extract DATA step names and LIBNAME declarations. When user types `libraryref.`, suggest known dataset names from that library.
- **D-11:** If no library-specific datasets are known, show all DATA step names from the workspace as fallback suggestions.

### Server Capabilities
- **D-12:** Declare `completionProvider: { triggerCharacters: ["&", "(", "."] }` and `signatureHelpProvider: { triggerCharacters: ["("] }` in InitializeResult capabilities.

### Claude's Discretion
- Exact file structure for catalog modules (single file vs split by category)
- Internal data structures for catalog lookups
- Test organization and naming conventions
- Whether to use CompletionItemKind.Function or .Method for PROCs

</decisions>

<canonical_refs>
## Canonical References

### Grammar and AST
- `tree-sitter-sas/grammar.js` — Grammar rules for macro_variable_reference, function calls, DATA step names
- `tree-sitter-sas/src/node-types.json` — Complete node type catalog for AST traversal

### Existing LSP Infrastructure
- `lsp-server/src/server.ts` — LSP server entry point, capability registration pattern
- `lsp-server/src/documents.ts` — Document manager with debounce pipeline
- `lsp-server/src/symbol-index.ts` — SymbolIndex class (reuse for variable/dataset completion)
- `lsp-server/src/navigation.ts` — Handler module pattern (follow for completion handlers)
- `lsp-server/src/analysis/ast-helpers.ts` — findNodesByType, findNodeAtPosition (reuse)

### Requirements
- `.planning/REQUIREMENTS.md` — COMP-01, COMP-02, COMP-03, COMP-04 acceptance criteria
- `.planning/ROADMAP.md` — Phase 5 goal and success criteria

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `symbol-index.ts:SymbolIndex` — Already extracts %LET variables; extend for DATA step names and LIBNAME
- `symbol-index.ts:lookup()` — Case-insensitive symbol lookup, directly usable for variable completion
- `ast-helpers.ts:findNodesByType()` — Scan for macro_variable_reference nodes for &-triggered completion
- `navigation.ts:identifyCursorSymbol()` — Pattern for resolving cursor position to symbol type

### Established Patterns
- Module-per-feature: completion.ts follows navigation.ts pattern
- LSP handler registration: `connection.onCompletion()`, `connection.onSignatureHelp()`
- Static catalog pattern: NODE_TYPES and DIAGNOSTIC_CODES in node-types.ts
- Test setup: web-tree-sitter WASM loaded in beforeAll, inline SAS code parsed

### Integration Points
- `server.ts` — Add completionProvider and signatureHelpProvider capabilities; register handlers
- `symbol-index.ts` — Extend extractSymbols to also index DATA step names and LIBNAME refs

</code_context>

<specifics>
## Specific Ideas

No specific requirements — standard LSP completion/signature patterns. Follow vscode-languageserver API conventions.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 05-completion-assistance*
*Context gathered: 2026-04-26 via --auto mode*
