# Phase 3: LSP Core & Diagnostics - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-25
**Phase:** 03-lsp-core-diagnostics
**Areas discussed:** LSP Server Setup, Syntax Error Diagnostics, Semantic Linter Rules, Code Actions, Diagnostic Delivery Strategy
**Mode:** Auto (--auto --chain flags)

---

## LSP Server Setup

| Option | Description | Selected |
|--------|-------------|----------|
| lsp-server/ directory | Per ARCHITECTURE.md recommended structure | ✓ |
| server/ directory | Alternative flat naming | |
| src/server/ directory | colocated with Rust extension | |

**User's choice:** lsp-server/ (auto-selected — recommended)
**Notes:** Aligns with ARCHITECTURE.md recommended project structure. Tree-sitter npm bindings chosen for dual-parse consistency.

## Syntax Error Diagnostics

| Option | Description | Selected |
|--------|-------------|----------|
| Walk ERROR/MISSING nodes | Standard tree-sitter error detection, map to user-friendly messages | ✓ |
| Tree-sitter query approach | Use .scm queries to find error patterns | |
| Custom error node visitor | Dedicated visitor pattern for error traversal | |

**User's choice:** Walk ERROR/MISSING nodes (auto-selected — recommended)
**Notes:** Cascading error suppression enabled. User-friendly messages derived from MISSING node expected symbols.

## Semantic Linter Rules

| Option | Description | Selected |
|--------|-------------|----------|
| Core rules set | Undeclared vars, missing %MEND labels, unused params, unmatched DO/END | ✓ |
| Minimal set | Only undeclared vars and missing %MEND | |
| Comprehensive set | Core + style rules, naming conventions, complexity metrics | |

**User's choice:** Core rules set (auto-selected — recommended)
**Notes:** Best-effort scope resolution with depth limit. All semantic diagnostics as Warning severity.

## Code Actions

| Option | Description | Selected |
|--------|-------------|----------|
| Core fixes | Add semicolon, close construct, fix %MEND label | ✓ |
| Minimal fixes | Only add semicolon | |
| Extended fixes | Core + auto-import, surround with DO/END | |

**User's choice:** Core fixes (auto-selected — recommended)
**Notes:** Each action tied to diagnostic code via quickfix kind.

## Diagnostic Delivery Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Push diagnostics | textDocument/publishDiagnostics — simpler, well-supported | ✓ |
| Pull diagnostics | textDocument/diagnostic — more control, newer API | |
| Both | Support both methods | |

**User's choice:** Push diagnostics (auto-selected — recommended)
**Notes:** 500ms debounce, document version tracking for staleness prevention.

## Claude's Discretion

- Exact file organization within lsp-server/src/
- Error message wording details
- Linter rule implementation order
- TypeScript type hierarchy for AST node mapping
- esbuild configuration specifics
- Tree-sitter query vs direct node walking for error detection
- Test framework choice

## Deferred Ideas

None — discussion stayed within phase scope.
