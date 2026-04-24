# Phase 1: Grammar Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-24
**Phase:** 1-Grammar Foundation
**Areas discussed:** PROC Syntax Depth, Macro Language Scope, Test Corpus, Project Structure

---

## PROC Syntax Depth

| Option | Description | Selected |
|--------|-------------|----------|
| Top 20 PROCs with dedicated rules | Specific grammar rules for SQL, MEANS, FREQ, PRINT, SORT, etc. | ✓ |
| Generic catch-all for all PROCs | Single generic PROC body parser, no PROC-specific rules | |

**User's choice:** Dedicated grammar rules for the top 20 PROCs
**Notes:** Remaining PROCs use generic catch-all body parser

---

## Macro Language Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Full macro language | %DO/%IF/%THEN/%ELSE/%SCAN/%SYSFUNC nesting, complete syntax | ✓ |
| Structural parsing only | %MACRO/%MEND, &variable refs, %let/%global/%local only | |

**User's choice:** Full macro language support
**Notes:** Complete macro syntax including nested control flow

---

## Test Corpus

| Option | Description | Selected |
|--------|-------------|----------|
| Real CRO code + synthetic | User has sample clinical trials SAS code | ✓ |
| Synthetic test cases only | Manually crafted test files | |

**User's choice:** Real CRO code available for validation
**Notes:** User has sample CRO SAS files that can be used for grammar testing

---

## Project Structure

| Option | Description | Selected |
|--------|-------------|----------|
| Monorepo | Grammar + LSP + extension wrapper in one repository | ✓ |
| Separate repos | Independent repos with shared grammar submodule | |

**User's choice:** Monorepo
**Notes:** All components in single repository for simpler versioning and coordination

---

## Additional References

- User noted that the official VS Code SAS plugin (sassoftware/vscode-sas-extension) may have complete grammar rules worth studying as reference

## Claude's Discretion

- Exact monorepo directory layout
- Tree-sitter CLI version pinning
- Grammar grammar.js organization
- Error recovery granularity
- CI/testing pipeline setup

## Deferred Ideas

None — discussion stayed within phase scope.
