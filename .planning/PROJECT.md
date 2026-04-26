# Zed IDE SAS Extension

## What This Is

A Zed IDE extension providing first-class SAS language support, including syntax highlighting, code navigation, diagnostics, and intelligent code completion. Built as three decoupled layers: a Rust/WASM editor integration, a Node.js/TypeScript LSP server, and a C-based Tree-sitter grammar. Targeted at SAS programmers at CROs (Contract Research Organizations) working with clinical trials codebases of 10-100 files.

## Core Value

SAS programmers can open an existing project in Zed and immediately navigate, understand, and edit their code with real-time syntax highlighting and semantic intelligence.

## Requirements

### Validated

- [x] Incremental SAS parsing via custom Tree-sitter grammar with error recovery — Validated in Phase 1: 135 tests pass, 436 node types, all base SAS + macro + 20 PROCs parsed
- [x] Syntax highlighting, bracket matching, code folding, document outline, auto-indentation, SQL highlighting, vim text objects — Validated in Phase 2: 6 query files, extension skeleton, all 8 PARSE requirements met
- [x] Tree-sitter parse errors translated to LSP diagnostics — Validated in Phase 3: collectErrors() with ERROR/MISSING node walking, cascading suppression, 45 tests pass
- [x] Rule-based linter for semantic warnings (undeclared variables, macro issues, styling) — Validated in Phase 3: 4 rules (undeclared vars, %MEND labels, unused params, unmatched DO/END), Warning severity
- [x] Code Actions (quick fixes) for common syntax errors — Validated in Phase 3: 7 quick fix mappings (semicolon, constructs, %MEND label), codeActionProvider wired

### Active

- [ ] Basic document formatting (statement alignment, DO/END block indentation)

### Validated

- [x] Workspace-wide symbol index for user-defined macros, dataset names, and labels — Validated in Phase 4: SymbolIndex class with case-insensitive Map, workspace scanning, incremental updates
- [x] Go to Definition and Find References for indexed symbols — Validated in Phase 4: handleDefinition, handleReferences with AST+text hybrid approach
- [x] Rename Symbol across workspace — Validated in Phase 4: handleRename with WorkspaceEdit, handlePrepareRename with &SYS* rejection
- [x] Context-aware auto-completion for SAS keywords, built-in functions, and common PROC arguments — Validated in Phase 5: 116 keywords, 20 PROCs, 98 functions from static catalogs
- [x] Macro variable suggestions (triggered by &) and library/dataset name suggestions — Validated in Phase 5: & trigger merges SymbolIndex vars with 31 AUTO_MACRO_VARS, . trigger shows library-scoped datasets
- [x] Signature help for built-in functions and procedures — Validated in Phase 5: active parameter tracking with nested parentheses support, 113 tests total

### Out of Scope

- Full SAS macro expansion / static analysis of dynamic macro code — Turing-complete preprocessing makes 100% accuracy impossible; best-effort with opaque fallback
- ANTLR or custom PEG parsers — Zed mandates Tree-sitter for editor-native syntax features
- Telemetry with user-identifiable data — strictly opt-in, privacy-compliant only
- Projects beyond 100+ files scale — v1 targets CRO-sized workloads (10-100 files)

## Context

- **Target users:** SAS programmers at Contract Research Organizations (CROs) doing clinical trials work
- **Primary use case:** Opening and navigating existing SAS projects (10-100 files of .sas programs, macros, and included files)
- **Secondary use case:** Writing new SAS code with completion and signature help
- **SAS language characteristics:** DATA steps, PROC steps, macro language (`%MACRO`/`%MEND`, `&var` references), semicolon-terminated statements, quoted strings with special escaping
- **Zed extension model:** Rust/WASM extension wrapper communicating with external LSP process over stdio JSON-RPC
- **LSP version:** 3.17
- **Packaging:** Zed extension registry format with `extension.toml` manifest, Apache-2.0 or MIT license

## Constraints

- **Tech Stack:** Extension wrapper must be Rust (compiles to WASM for Zed's sandboxed execution)
- **Parser:** Must use Tree-sitter (Zed requirement; no alternatives for editor-native features)
- **LSP Runtime:** Node.js/TypeScript (v14/16/18+), cross-platform (Linux, macOS, Windows)
- **Communication:** JSON-RPC over stdio between Zed and LSP process
- **SAS Macro Limitation:** Macros are Turing-complete preprocessors — static analysis is best-effort only
- **Scale:** v1 targets 10-100 file projects; no enterprise-scale optimization needed

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Node.js/TypeScript for LSP | Rich LSP SDK ecosystem, cross-platform, easier to maintain than native | — Pending |
| Tree-sitter for parsing | Zed mandates Tree-sitter; also provides incremental parsing and error recovery | — Validated Phase 1 |
| Best-effort macro handling | Full macro expansion is undecidable; treat dynamic generations as opaque text | — Pending |
| Prioritize navigation over completion | Primary users work with existing projects, not writing from scratch | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-26 after Phase 5 completion*
