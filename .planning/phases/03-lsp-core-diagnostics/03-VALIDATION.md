---
phase: 3
slug: lsp-core-diagnostics
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-25
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (Node.js/TypeScript) |
| **Config file** | lsp-server/vitest.config.ts |
| **Quick run command** | `cd lsp-server && npx vitest run --reporter=verbose` |
| **Full suite command** | `cd lsp-server && npx vitest run --coverage` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd lsp-server && npx vitest run --reporter=verbose`
- **After every plan wave:** Run `cd lsp-server && npx vitest run --coverage`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 0 | — | — | N/A | unit | `cd lsp-server && npx vitest run` | ⬜ W0 | ⬜ pending |
| 03-01-02 | 01 | 0 | DIAG-01 | — | N/A | integration | `cd lsp-server && npx vitest run src/test/grammar-loading.test.ts` | ⬜ W0 | ⬜ pending |
| 03-02-01 | 02 | 1 | DIAG-01 | — | N/A | unit | `cd lsp-server && npx vitest run src/test/diagnostics.test.ts` | ⬜ W0 | ⬜ pending |
| 03-02-02 | 02 | 1 | DIAG-01 | — | N/A | unit | `cd lsp-server && npx vitest run src/test/error-messages.test.ts` | ⬜ W0 | ⬜ pending |
| 03-03-01 | 03 | 1 | DIAG-02 | — | N/A | unit | `cd lsp-server && npx vitest run src/test/linter.test.ts` | ⬜ W0 | ⬜ pending |
| 03-03-02 | 03 | 1 | DIAG-02 | — | N/A | unit | `cd lsp-server && npx vitest run src/test/scope-resolution.test.ts` | ⬜ W0 | ⬜ pending |
| 03-04-01 | 04 | 2 | DIAG-03 | — | N/A | unit | `cd lsp-server && npx vitest run src/test/code-actions.test.ts` | ⬜ W0 | ⬜ pending |
| 03-05-01 | 05 | 2 | DIAG-01,DIAG-02,DIAG-03 | — | N/A | integration | `cd lsp-server && npx vitest run src/test/integration.test.ts` | ⬜ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `lsp-server/vitest.config.ts` — test framework configuration
- [ ] `lsp-server/src/test/grammar-loading.test.ts` — stubs for grammar loading validation
- [ ] `lsp-server/src/test/diagnostics.test.ts` — stubs for DIAG-01
- [ ] `lsp-server/src/test/linter.test.ts` — stubs for DIAG-02
- [ ] `lsp-server/src/test/code-actions.test.ts` — stubs for DIAG-03
- [ ] `npm install -D vitest` — install vitest in lsp-server/

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Diagnostics appear in Zed editor | DIAG-01 | Requires Zed IDE with extension loaded | Open .sas file with syntax errors, verify red squiggly underlines appear |
| Code actions trigger from diagnostic | DIAG-03 | Requires Zed UI interaction | Hover diagnostic, verify quick fix appears in lightbulb menu |
| LSP server starts via extension | — | Requires Zed process spawning | Open .sas file, check Zed log for LSP initialization |

---

*Phase: 03-lsp-core-diagnostics*
*Validation strategy created: 2026-04-25*
