---
phase: 2
slug: editor-integration
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-25
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | tree-sitter CLI (query testing) + cargo (Rust compilation) |
| **Config file** | tree-sitter-sas/tree-sitter.json (grammar) |
| **Quick run command** | `cd tree-sitter-sas && tree-sitter test` |
| **Full suite command** | `cd tree-sitter-sas && tree-sitter test && cargo check` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd tree-sitter-sas && tree-sitter test`
- **After every plan wave:** Run `cd tree-sitter-sas && tree-sitter test && cargo check`
- **Before `/gsd-verify-work`:** Full grammar test suite green + cargo build succeeds
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | PARSE-03, PARSE-04 | — | N/A | file+grep | `test -f extension.toml && grep -q grammars.sas extension.toml` | Wave 0 | pending |
| 02-02-01 | 02 | 1 | PARSE-01 | — | N/A | query test | `tree-sitter query languages/sas/highlights.scm <file>` | Wave 0 | pending |
| 02-02-02 | 02 | 1 | PARSE-02 | — | N/A | query test | `tree-sitter query languages/sas/brackets.scm <file>` | Wave 0 | pending |
| 02-02-03 | 02 | 1 | PARSE-06 | — | N/A | query test | `tree-sitter query languages/sas/outline.scm <file>` | Wave 0 | pending |
| 02-03-01 | 03 | 1 | PARSE-05 | — | N/A | query test | `tree-sitter query languages/sas/indents.scm <file>` | Wave 0 | pending |
| 02-03-02 | 03 | 1 | PARSE-07 | — | N/A | query test | `tree-sitter query languages/sas/injections.scm <file>` | Wave 0 | pending |
| 02-03-03 | 03 | 1 | PARSE-08 | — | N/A | query test | `tree-sitter query languages/sas/textobjects.scm <file>` | Wave 0 | pending |

*Status: pending / green / red / flaky*

---

## Wave 0 Requirements

- [ ] `languages/sas/highlights.scm` — covers PARSE-01
- [ ] `languages/sas/brackets.scm` — covers PARSE-02
- [ ] `languages/sas/outline.scm` — covers PARSE-06
- [ ] `languages/sas/indents.scm` — covers PARSE-05
- [ ] `languages/sas/injections.scm` — covers PARSE-07
- [ ] `languages/sas/textobjects.scm` — covers PARSE-08
- [ ] `languages/sas/config.toml` — language configuration
- [ ] `extension.toml` — extension manifest
- [ ] `Cargo.toml` — Rust crate config
- [ ] `src/lib.rs` — extension trait implementation

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Code fold markers appear on DATA/PROC/macro/DO blocks | PARSE-03 | Requires Zed editor runtime | Open .sas file in Zed, verify fold chevrons on DATA steps, PROC steps, macro definitions, DO blocks |
| Block comment toggle works | PARSE-04 | Requires Zed editor commands | Select SAS code, toggle comment via editor command, verify /* */ wrapping |
| Line comment toggle works (if supported) | PARSE-04 | Zed may not support semicolon-terminated comments | Select line, toggle comment, check if *text; works or falls back to block |
| Vim text object motions work | PARSE-08 | Requires Zed vim mode | Open .sas in vim mode, test da% (delete around macro), diD (delete inside DATA), etc. |
| Syntax highlighting renders in editor | PARSE-01 | Visual verification | Open .sas in Zed, verify keywords, strings, comments, macro vars colored |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
