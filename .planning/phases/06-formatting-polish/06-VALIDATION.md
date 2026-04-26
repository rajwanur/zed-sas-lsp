---
phase: 6
slug: formatting-polish
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-26
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 3.1.0 |
| **Config file** | lsp-server/vitest.config.ts |
| **Quick run command** | `cd lsp-server && npx vitest run tests/formatting.test.ts --reporter=verbose` |
| **Full suite command** | `cd lsp-server && npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd lsp-server && npx vitest run tests/formatting.test.ts --reporter=verbose`
- **After every plan wave:** Run `cd lsp-server && npx vitest run --reporter=verbose`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | FMT-01 | T-06-01 | tabSize clamped to 1-8 range | unit | `npx vitest run tests/formatting.test.ts -t "tabSize"` | W0 | pending |
| 06-01-02 | 01 | 1 | FMT-01 | — | DATA step indentation correct | unit | `npx vitest run tests/formatting.test.ts -t "DATA step"` | W0 | pending |
| 06-01-03 | 01 | 1 | FMT-01 | — | PROC step indentation correct | unit | `npx vitest run tests/formatting.test.ts -t "PROC step"` | W0 | pending |
| 06-01-04 | 01 | 1 | FMT-01 | — | Macro definition indentation correct | unit | `npx vitest run tests/formatting.test.ts -t "macro"` | W0 | pending |
| 06-01-05 | 01 | 1 | FMT-01 | — | Nested DATA + DO indentation correct | unit | `npx vitest run tests/formatting.test.ts -t "nested"` | W0 | pending |
| 06-01-06 | 01 | 1 | FMT-01 | — | CARDS/DATALINES content preserved verbatim | unit | `npx vitest run tests/formatting.test.ts -t "CARDS"` | W0 | pending |
| 06-01-07 | 01 | 1 | FMT-01 | — | Blank line preservation | unit | `npx vitest run tests/formatting.test.ts -t "blank"` | W0 | pending |
| 06-01-08 | 01 | 1 | FMT-01 | — | ERROR nodes do not crash formatter | unit | `npx vitest run tests/formatting.test.ts -t "ERROR"` | W0 | pending |
| 06-02-01 | 02 | 1 | FMT-01 | — | Equals-sign alignment in DATA step | unit | `npx vitest run tests/formatting.test.ts -t "alignment"` | W0 | pending |
| 06-02-02 | 02 | 1 | FMT-01 | — | No alignment inside macro definitions | unit | `npx vitest run tests/formatting.test.ts -t "macro alignment"` | W0 | pending |
| 06-03-01 | 03 | 1 | FMT-01 | — | Server wiring + integration test | unit | `cd lsp-server && npx vitest run --reporter=verbose` | W0 | pending |

---

## Wave 0 Requirements

- [ ] `lsp-server/tests/formatting.test.ts` — stubs for FMT-01

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | — | — |

*All verifications are automated via vitest unit tests.*
