---
phase: 4
slug: navigation-intelligence
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-26
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 3.1.0 |
| **Config file** | vitest.config.ts |
| **Quick run command** | `cd lsp-server && npx vitest run --reporter=verbose` |
| **Full suite command** | `cd lsp-server && npx vitest run` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd lsp-server && npx vitest run --reporter=verbose`
- **After every plan wave:** Run `cd lsp-server && npx vitest run`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | NAV-01 | — | N/A | unit | `npx vitest run tests/symbol-index.test.ts` | Wave 0 | pending |
| 04-01-02 | 01 | 1 | NAV-01 | — | N/A | unit | `npx vitest run tests/symbol-index.test.ts` | Wave 0 | pending |
| 04-01-03 | 01 | 1 | NAV-01 | — | N/A | unit | `npx vitest run tests/symbol-index.test.ts` | Wave 0 | pending |
| 04-02-01 | 02 | 1 | NAV-01 | — | N/A | unit | `npx vitest run tests/navigation.test.ts -t "definition"` | Wave 0 | pending |
| 04-02-02 | 02 | 1 | NAV-02 | — | N/A | unit | `npx vitest run tests/navigation.test.ts -t "references"` | Wave 0 | pending |
| 04-02-03 | 02 | 1 | NAV-03 | — | N/A | unit | `npx vitest run tests/navigation.test.ts -t "rename"` | Wave 0 | pending |
| 04-03-01 | 03 | 2 | NAV-01, NAV-02, NAV-03 | T-4-01 | Validate URIs within workspace root | unit | `npx vitest run tests/navigation.test.ts` | Wave 0 | pending |
| 04-03-02 | 03 | 2 | NAV-03 | T-4-02 | Escape regex special chars in user-provided names | unit | `npx vitest run tests/navigation.test.ts -t "rename"` | Wave 0 | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

- [ ] `tests/navigation.test.ts` -- stubs for NAV-01, NAV-02, NAV-03
- [ ] `tests/symbol-index.test.ts` -- stubs for symbol extraction and lookup logic

*Existing infrastructure covers all phase requirements (vitest + web-tree-sitter WASM loading already established from Phase 3 tests).*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| None | — | — | — |

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 5s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
