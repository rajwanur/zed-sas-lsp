---
phase: 05-completion-assistance
plan: 03
subsystem: lsp
tags: [sas, server-wiring, completion, signature-help, integration-tests]

# Dependency graph
requires:
  - phase: 05-completion-assistance
    provides: completion.ts (handleCompletion, handleResolve), signature-help.ts (handleSignatureHelp)
provides:
  - "Server capabilities: completionProvider (triggerCharacters: &, (, ., resolveProvider: true)"
  - "Server capabilities: signatureHelpProvider (triggerCharacters: ()"
  - "Handler registration: onCompletion, onCompletionResolve, onSignatureHelp"
  - "Integration tests for completion and signature help"
affects: []

key-files:
  created: []
  modified:
    - path: "lsp-server/src/server.ts"
      description: "Added imports, completionProvider/signatureHelpProvider capabilities, handler registrations"
    - path: "lsp-server/tests/integration.test.ts"
      description: "Added Completion Integration (3 tests) and Signature Help Integration (2 tests)"

# Self-Check
## Self-Check: PASSED
- TypeScript compiles without errors
- 113 tests pass across 9 files (5 new integration tests)
- No regressions in existing tests
- Server declares completionProvider with triggerCharacters [&,(,.] and resolveProvider=true
- Server declares signatureHelpProvider with triggerCharacters [(]
- All three handlers registered (onCompletion, onCompletionResolve, onSignatureHelp)

deviations: []
