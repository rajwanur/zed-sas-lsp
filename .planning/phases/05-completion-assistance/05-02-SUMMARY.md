---
phase: 05-completion-assistance
plan: 02
subsystem: lsp
tags: [sas, completion, signature-help, trigger-routing, resolve, catalog-lookup]

# Dependency graph
requires:
  - phase: 05-completion-assistance
    provides: catalogs.ts (SAS_KEYWORDS, PROC_CATALOG, FUNCTION_CATALOG, AUTO_MACRO_VARS), extended SymbolIndex
provides:
  - "handleCompletion: trigger-routed completion for keywords, PROCs, functions, macro vars, datasets"
  - "handleResolve: on-demand documentation enrichment from catalogs"
  - "handleSignatureHelp: parameter hints with active parameter tracking"
affects: [05-03]

key-files:
  created:
    - path: "lsp-server/src/completion.ts"
      description: "Completion handler with trigger routing (COMP-01, COMP-02, COMP-04) and resolve"
    - path: "lsp-server/src/signature-help.ts"
      description: "Signature help handler with active parameter computation (COMP-03)"
    - path: "lsp-server/tests/completion.test.ts"
      description: "13 tests covering all trigger characters, resolve, and round-trip data"
    - path: "lsp-server/tests/signature-help.test.ts"
      description: "7 tests covering signature lookup, active parameter, nested parens, case-insensitivity"

# Self-Check
## Self-Check: PASSED
- TypeScript compiles without errors
- 20 new tests pass (13 completion + 7 signature-help)
- Full suite: 108 tests pass across 9 files, no regressions
- Trigger routing: & -> macro vars, . -> datasets, ( -> null, default -> keywords/PROCs/functions
- Resolve adds detail+documentation from catalogs
- Signature help computes activeParameter respecting nested parentheses

deviations: []
