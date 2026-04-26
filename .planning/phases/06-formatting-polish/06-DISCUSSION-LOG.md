# Phase 6: Formatting & Polish - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-26
**Phase:** 06-formatting-polish
**Areas discussed:** Indentation strategy, Statement alignment, Formatting scope, Configuration, CARDS/DATALINES handling
**Mode:** --auto (recommended defaults selected for all decisions)

---

## Indentation Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Tree-sitter AST-based | Walk parse tree for nesting depth, compute indent from AST structure | ✓ |
| Regex/heuristic-based | Pattern-match DO/END keywords for indentation levels | |
| Hybrid (AST + regex) | AST for block detection, regex for fine-tuning | |

**User's choice:** Tree-sitter AST-based (recommended default)
**Notes:** LSP server already has web-tree-sitter with SAS grammar loaded. Same node types as indents.scm.

---

## Statement Alignment

| Option | Description | Selected |
|--------|-------------|----------|
| Equals-sign alignment only | Align `=` in contiguous DATA step assignment groups | ✓ |
| Full keyword alignment | Align keywords across PROC/DATA/WHERE clauses | |
| No alignment | Indentation only, no horizontal alignment | |

**User's choice:** Equals-sign alignment only (recommended default)
**Notes:** Most impactful SAS-specific alignment. Keyword alignment varies by team preference. Skip inside macro definitions.

---

## Formatting Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Full document only | `textDocument/formatting` only | ✓ |
| Full + range formatting | Both `textDocument/formatting` and `textDocument/rangeFormatting` | |
| Full + format on save | Document formatting with save trigger | |

**User's choice:** Full document only (recommended default)
**Notes:** Range formatting adds complexity with partial AST. Users format whole files. Preserve blank lines between sections.

---

## Configuration

| Option | Description | Selected |
|--------|-------------|----------|
| Editor tabSize via FormattingOptions | Read indent size from LSP FormattingOptions parameter | ✓ |
| Hardcoded 2 spaces | Fixed indent, no configuration | |
| Extension settings | Custom configuration via extension.toml | |

**User's choice:** Editor tabSize via FormattingOptions (recommended default)
**Notes:** Default fallback 2 spaces. Spaces only (no tabs). Standard LSP FormattingOptions.

---

## CARDS/DATALINES Handling

| Option | Description | Selected |
|--------|-------------|----------|
| Verbatim preservation | Skip CARDS/DATALINES blocks entirely, no reformatting | ✓ |
| Reformat inside blocks | Apply indentation to data lines too | |

**User's choice:** Verbatim preservation (recommended default)
**Notes:** Freeform data where whitespace is significant. Reformatting would corrupt input data.

---

## Claude's Discretion

- Exact AST walking algorithm (recursive descent vs node-type list)
- Internal data structures for tracking indentation levels
- Whether to use tree-sitter queries or direct node walking
- Test organization and naming conventions
- Edge case handling for ERROR nodes

## Deferred Ideas

None — discussion stayed within phase scope.
