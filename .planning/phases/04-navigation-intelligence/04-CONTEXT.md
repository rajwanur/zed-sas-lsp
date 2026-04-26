# Phase 4: Navigation Intelligence - Context

**Gathered:** 2026-04-26
**Status:** Ready for planning

<domain>
## Phase Boundary

Build workspace symbol navigation for SAS code: go-to-definition, find-all-references, and rename refactoring for macros and global variables. Users working with existing clinical trials codebases (10-100 files) can jump to where symbols are defined and find every place they're used.

</domain>

<decisions>
## Implementation Decisions

### Symbol Index
- **D-01:** Index %MACRO definitions (name + location), %LET global variable declarations (name + location), and macro parameters (name + parent macro + location). These are the primary navigation targets for SAS programmers.
- **D-02:** DATA step names, PROC step names, and dataset references are NOT indexed in v1. They are less useful for cross-file navigation and add complexity. Deferred to future enhancement.
- **D-03:** Symbol index is an in-memory Map keyed by symbol name (lowercase for case-insensitive lookup). Each entry stores: name, kind (macro/variable/parameter), URI, range, and enclosing scope. No disk persistence for v1.
- **D-04:** Case-insensitive symbol resolution — SAS is case-insensitive, so `&MyVar` and `&myvar` reference the same symbol.

### Workspace Scanning
- **D-05:** On initialization (LSP `initialized` notification), scan all .sas files in the workspace root to build the initial symbol index. Use the connection's workspace root URI to find files.
- **D-06:** Incrementally update the index on document events: add symbols on didOpen, re-parse on didChange (within existing debounce pipeline), remove symbols on didClose.
- **D-07:** No file system watcher for v1. New files added outside the editor require LSP restart. Acceptable for 10-100 file workspaces where files are typically opened in the editor.

### Go-to-Definition (NAV-01)
- **D-08:** Implement `textDocument/definition` handler. When cursor is on a macro variable reference (`&varname`), resolve to the %LET or parameter declaration. When on a macro call (`%macroname`), resolve to the `%MACRO` definition.
- **D-09:** Return all matching definitions as Location[] (not single Location). LSP clients like Zed show a picker when multiple results exist. This handles duplicate macro names across files correctly.
- **D-10:** Use tree-sitter AST to identify what's under the cursor: check node type (macro_variable_reference, identifier in macro call position) and resolve against the symbol index.

### Find All References (NAV-02)
- **D-11:** Implement `textDocument/references` handler. Search all indexed documents for references to the selected symbol. Return Location[] with URI + range for each match.
- **D-12:** Reference detection uses AST-aware matching — only find macro_variable_reference nodes (for variables) and identifier nodes in macro call positions (for macros). No plain text search.
- **D-13:** Include the definition site itself in reference results (standard LSP behavior).

### Rename (NAV-03)
- **D-14:** Implement `textDocument/rename` handler. AST-aware rename — only rename identifier nodes that match the symbol. Avoids false positives in comments, strings, or unrelated identifiers.
- **D-15:** Rename scope is workspace-wide. Return a WorkspaceEdit with changes grouped by URI.
- **D-16:** Macro rename: rename the `%MACRO` name, the `%MEND` label, and all call sites (`%macroname`).
- **D-17:** Variable rename: rename the `%LET` name (or parameter name) and all `&varname` references.
- **D-18:** Prepare rename handler (`textDocument/prepareRename`) validates cursor is on a renameable symbol before showing the rename UI.

### Server Capabilities
- **D-19:** Declare `definitionProvider: true`, `referencesProvider: true`, `renameProvider: { prepareProvider: true }` in InitializeResult capabilities.
- **D-20:** Rename validation: only allow renaming user-defined symbols (not built-in keywords or automatic &SYS* variables).

### Claude's Discretion
- Exact file structure for symbol index module (e.g., `symbol-index.ts` vs splitting into multiple files)
- Internal data structures for the index (Map vs custom class)
- Error handling for edge cases (circular references, very large workspaces)
- Test organization and naming conventions

</decisions>

<canonical_refs>
## Canonical References

### Grammar and AST
- `tree-sitter-sas/grammar.js` — Grammar rules for macro_definition, macro_let_statement, macro_variable_reference, macro_parameters
- `tree-sitter-sas/src/node-types.json` — Complete node type catalog for AST traversal
- `lsp-server/src/analysis/node-types.ts` — NODE_TYPES and DIAGNOSTIC_CODES constants

### Existing LSP Infrastructure
- `lsp-server/src/server.ts` — LSP server entry point, capability registration pattern
- `lsp-server/src/documents.ts` — Document manager with debounce pipeline
- `lsp-server/src/analysis/ast-helpers.ts` — findNodesByType, extractParamNames, findReferencedVars (reusable)
- `lsp-server/src/analysis/scope-tracker.ts` — Case-insensitive scope tracking pattern (reusable)

### Requirements
- `.planning/REQUIREMENTS.md` — NAV-01, NAV-02, NAV-03 acceptance criteria
- `.planning/ROADMAP.md` — Phase 4 goal and success criteria

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ast-helpers.ts:findNodesByType()` — Can scan parse trees for macro_definition, macro_let_statement nodes to build symbol index
- `ast-helpers.ts:findReferencedVars()` — Already finds all macro_variable_reference nodes in a subtree
- `node-types.ts:NODE_TYPES` — Centralized node type constants for grammar node names
- `scope-tracker.ts` — Case-insensitive lookup pattern to follow
- `documents.ts` — Document lifecycle management (didOpen/didChange/didClose hooks already exist)

### Established Patterns
- web-tree-sitter WASM for parsing (not native tree-sitter)
- Module-per-feature pattern: diagnostics.ts, semantic-linter.ts, code-actions.ts
- LSP handler registration in server.ts: connection.onXxx() pattern
- Position conversion via nodeToRange() from utils/position.ts

### Integration Points
- `server.ts` — Add definitionProvider, referencesProvider, renameProvider capabilities; register handlers
- `documents.ts` — Hook into existing didOpen/didChange/didClose events to update symbol index incrementally
- `ast-helpers.ts` — Extend with workspace scanning helpers

</code_context>

<specifics>
## Specific Ideas

No specific requirements — standard LSP navigation patterns. Follow vscode-languageserver API conventions for definition/references/rename.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 04-navigation-intelligence*
*Context gathered: 2026-04-26*
