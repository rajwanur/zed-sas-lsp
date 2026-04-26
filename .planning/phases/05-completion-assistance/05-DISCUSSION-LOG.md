# Phase 5: Completion & Assistance - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.

**Date:** 2026-04-26
**Phase:** 05-completion-assistance
**Areas discussed:** Completion triggers, Static catalogs, Macro variables, Signature help, Dataset names

---

## Completion Triggers

| Option | Description | Selected |
|--------|-------------|----------|
| Standard LSP triggers | `&`, `(`, `.` as trigger characters + on-type | ✓ |
| Manual only | No trigger characters, user invokes explicitly | |

**Auto-selected:** Standard LSP triggers (recommended default)

## Static Catalog Source

| Option | Description | Selected |
|--------|-------------|----------|
| Hardcoded TypeScript maps | Keywords, PROCs, functions inline in source | ✓ |
| External JSON data files | Separate data files loaded at runtime | |

**Auto-selected:** Hardcoded maps (consistent with project's no-dependency approach)

## Macro Variable Completion

| Option | Description | Selected |
|--------|-------------|----------|
| Merge SymbolIndex + automatics | Workspace %LET vars + &SYS* catalog | ✓ |
| SymbolIndex only | Only user-defined variables | |

**Auto-selected:** Merge approach (provides most complete suggestions)

## Signature Help

| Option | Description | Selected |
|--------|-------------|----------|
| Built-in functions only | Catalog-driven signatures | ✓ |
| All callables | Including user macros | |

**Auto-selected:** Built-in functions only (user macro signatures require grammar support for call sites)

## Dataset Name Completion

| Option | Description | Selected |
|--------|-------------|----------|
| Extend SymbolIndex | Add DATA step names and LIBNAME to existing index | ✓ |
| Separate index | New data structure just for datasets | |

**Auto-selected:** Extend SymbolIndex (consistent with existing architecture)

## Claude's Discretion

- File structure for catalog modules
- Internal data structures
- Test organization
- CompletionItemKind choices for PROCs
