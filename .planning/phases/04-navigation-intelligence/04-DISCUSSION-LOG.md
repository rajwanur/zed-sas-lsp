# Phase 4: Navigation Intelligence - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-26
**Phase:** 04-navigation-intelligence
**Areas discussed:** Auto-mode (all areas auto-resolved)

---

## Symbol Index Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Macros + %LET vars + params | Primary SAS navigation targets | ✓ |
| Full (incl. DATA/PROC names) | Broader but less useful for cross-file nav | |
| Macros only | Minimal scope | |

**Auto-selected:** Macros + %LET vars + params (recommended — primary navigation targets for SAS programmers)

---

## Index Storage

| Option | Description | Selected |
|--------|-------------|----------|
| In-memory Map | Simple, fast, rebuilt on restart | ✓ |
| Disk-persisted SQLite | Survives restart, more complex | |
| Hybrid (memory + cache) | Best of both but over-engineered for v1 | |

**Auto-selected:** In-memory Map (recommended for 10-100 file workspaces)

---

## Rename Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| AST-aware rename | Only rename identifier nodes matching symbol | ✓ |
| Plain text search/replace | Simpler but false positives | |

**Auto-selected:** AST-aware rename (recommended — avoids false positives in comments/strings)

---

## Workspace Scanning

| Option | Description | Selected |
|--------|-------------|----------|
| Init scan + incremental updates | Full scan at start, then track changes | ✓ |
| On-demand only | Scan when user requests navigation | |
| Init scan + file watcher | Proactive, requires file system watcher | |

**Auto-selected:** Init scan + incremental updates (recommended — balance of completeness and simplicity)

---

## Multi-Definition Resolution

| Option | Description | Selected |
|--------|-------------|----------|
| Return all (Location[]) | LSP client shows picker | ✓ |
| Return nearest/first | Single result, may miss | |
| Score-based ranking | Complex, over-engineered for v1 | |

**Auto-selected:** Return all as Location[] (recommended — standard LSP behavior)

---

## Claude's Discretion

File structure, data structures, error handling, test organization

---

## Deferred Ideas

None — discussion stayed within phase scope
