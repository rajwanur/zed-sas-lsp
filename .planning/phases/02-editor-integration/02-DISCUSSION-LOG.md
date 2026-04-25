# Phase 2: Editor Integration - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-25
**Phase:** 02-editor-integration
**Areas discussed:** Highlighting granularity, Extension wrapper design, SQL injection scope, Text objects & folding

---

## Highlighting Granularity

| Option | Description | Selected |
|--------|-------------|----------|
| Standard captures | Basic @keyword, @function, @string, @comment, @variable, @preproc — consistent with other Zed languages | |
| Extended standard captures | More built-in captures: @type, @constructor, @constant, @attribute, @label, @number for richer SAS visual distinction | ✓ |
| Standard now, extensible later | Basic captures for v1, query file structured for future granularity | |

**User's choice:** Extended standard captures
**Notes:** User wanted richer visual output without custom tokens.

| Option | Description | Selected |
|--------|-------------|----------|
| All control flow as @keyword | DATA/PROC/RUN/END/DO and %IF/%DO/%LET all same color | |
| Macro flow as @preproc | Base SAS as @keyword, macro constructs as @preproc — separates sub-languages | ✓ |

**User's choice:** Macro flow as @preproc
**Notes:** Visually separates base SAS from macro language — useful for macro-heavy code.

| Option | Description | Selected |
|--------|-------------|----------|
| PROC/DATA names as @constructor | Section headers stand out visually | ✓ |
| PROC/DATA as plain @keyword | Blends with other keywords | |

**User's choice:** PROC/DATA names as @constructor

---

## Extension Wrapper Design

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal skeleton | Grammar registration + LSP startup only. Zero custom Rust logic | ✓ |
| Skeleton + completion labels | Adds label_for_completion() for custom completion rendering | |
| Skeleton + semantic token rules | Includes semantic_token_rules.json for future LSP semantic highlighting | |

**User's choice:** Minimal skeleton
**Notes:** All intelligence in query files and LSP server (Phase 3+).

| Option | Description | Selected |
|--------|-------------|----------|
| Recommended structure | ARCHITECTURE.md layout: extension.toml at root, languages/sas/ for config + queries | ✓ |
| Custom structure | Different layout preferences | |

**User's choice:** Recommended structure from ARCHITECTURE.md

| Option | Description | Selected |
|--------|-------------|----------|
| Both comment styles | Block /* */ and line * ; in config.toml | ✓ |
| Block comments only | Skip unusual * ; line comment | |

**User's choice:** Both comment styles in config.toml
**Notes:** SAS line comment (* ;) is semicolon-terminated, not prefix-based — needs research for Zed compatibility.

---

## SQL Injection Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Full SQL grammar injection | Inject tree-sitter-sql inside PROC SQL blocks | |
| SAS grammar SQL nodes only | Reuse grammar's sql_* node types, no external dependency | ✓ |
| Defer SQL injection | Skip for now, add later | |

**User's choice:** SAS grammar SQL nodes only
**Notes:** No external tree-sitter-sql dependency needed. Grammar already has dedicated SQL nodes.

| Option | Description | Selected |
|--------|-------------|----------|
| SQL same as SAS keywords | SELECT, FROM, WHERE colored like SAS keywords | |
| SQL as @type (visually distinct) | SQL clauses mapped to @type capture for subtle distinction | ✓ |

**User's choice:** SQL as @type
**Notes:** SAS programmers can visually distinguish DATA step context from PROC SQL context.

---

## Text Objects & Folding

| Option | Description | Selected |
|--------|-------------|----------|
| Full nesting | DATA, PROC, macros, DO blocks, %DO blocks all foldable | ✓ |
| Top-level sections only | Only DATA, PROC, macro definitions foldable | |
| Skip macro %DO folding | Top-level + DO blocks, but not %DO | |

**User's choice:** Full nesting

| Option | Description | Selected |
|--------|-------------|----------|
| Standard Vim mappings | Macros=@function, DATA=@class, DO=@block | ✓ |
| DATA as @function | DATA steps as @function instead of @class | |
| Defer text objects | Skip textobjects.scm for now | |

**User's choice:** Standard Vim mappings

| Option | Description | Selected |
|--------|-------------|----------|
| Steps + macros | DATA steps, PROC steps, macro definitions only | |
| Steps + macros + globals | Also include LIBNAME, FILENAME, OPTIONS, TITLE, FOOTNOTE | ✓ |
| Everything including DO blocks | All of above plus nested DO blocks | |

**User's choice:** Steps + macros + globals
**Notes:** LIBNAME/FILENAME declarations are frequently referenced by SAS programmers.

---

## Claude's Discretion

- Exact highlight capture assignments for individual node types
- indents.scm indentation increment size
- Bracket pair definitions beyond obvious ones
- Query file organization within languages/sas/
- Whether separate fold.scm or Zed's built-in AST folding

## Deferred Ideas

None — discussion stayed within phase scope.
