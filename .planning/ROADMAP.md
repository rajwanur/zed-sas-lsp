# Roadmap: Zed IDE SAS Extension

## Overview

Build a Zed IDE extension providing first-class SAS language support by constructing three decoupled layers: a custom Tree-sitter grammar (which does not exist publicly and is the foundational dependency for everything), a Rust/WASM editor integration with Tree-sitter query files, and a Node.js/TypeScript LSP server for semantic intelligence. The journey starts with the grammar, delivers immediate visual value through syntax highlighting and editor features, then layers on semantic intelligence (diagnostics, navigation, completion), and finishes with formatting polish.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Grammar Foundation** - Build tree-sitter-sas grammar for base SAS (DATA/PROC steps, macro language, statements, comments, strings)
- [x] **Phase 2: Editor Integration** - Rust extension wrapper and all Tree-sitter query files for syntax highlighting, brackets, folding, outline, indentation, injections, and text objects
- [x] **Phase 3: LSP Core & Diagnostics** - Node.js/TypeScript LSP server scaffolding with syntax error diagnostics, semantic linter, and code actions
- [ ] **Phase 4: Navigation Intelligence** - Workspace symbol index, go-to-definition, find references, and rename refactoring
- [ ] **Phase 5: Completion & Assistance** - Auto-completion for keywords/PROCs/functions, macro variable suggestions, signature help, and dataset name completion
- [x] **Phase 6: Formatting & Polish** - Document formatting with DO/END indentation and statement alignment

## Phase Details

### Phase 1: Grammar Foundation
**Goal**: A complete Tree-sitter grammar for SAS that produces valid parse trees for base SAS (DATA steps, PROC steps, macro language, statements, comments, strings, CARDS/DATALINES blocks), enabling all downstream Tree-sitter query features
**Depends on**: Nothing (first phase)
**Requirements**: (Infrastructure -- no direct user-facing requirements; enables PARSE-01 through PARSE-08, DIAG-01)
**Success Criteria** (what must be TRUE):
  1. Grammar parses base SAS files (DATA steps, PROC steps, global statements) without error nodes on valid code
  2. Grammar parses SAS macro language constructs (%MACRO/%MEND, &variable references, %IF/%THEN/%ELSE) correctly
  3. Grammar handles SAS-specific edge cases: semicolon-terminated statements, quoted strings with special escaping, CARDS/DATALINES freeform data blocks, and case-insensitive keywords
  4. Grammar produces meaningful error nodes on invalid syntax (missing semicolons, unclosed constructs) that can drive diagnostics
**Plans**: 4 plans

Plans:
- [x] 01-01-PLAN.md -- Scaffold tree-sitter-sas project, tokenizer with case-insensitive keywords, comments, strings
- [x] 01-02-PLAN.md -- Base SAS grammar: DATA steps, PROC steps, statements, expressions, global statements
- [x] 01-03-PLAN.md -- External scanner for CARDS/DATALINES, macro language grammar, edge cases
- [x] 01-04-PLAN.md -- Dedicated PROC bodies (20 PROCs), real-world test corpus, validation

### Phase 2: Editor Integration
**Goal**: Users see rich syntax highlighting, bracket matching, code folding, document outline, auto-indentation, SQL injection highlighting, and vim text-object motions when opening SAS files in Zed
**Depends on**: Phase 1
**Requirements**: PARSE-01, PARSE-02, PARSE-03, PARSE-04, PARSE-05, PARSE-06, PARSE-07, PARSE-08
**Success Criteria** (what must be TRUE):
  1. User sees syntax highlighting for SAS keywords, strings, comments, DATA/PROC steps, and macro calls (PARSE-01)
  2. User gets bracket matching and rainbow brackets for parentheses, brackets, and quoted strings (PARSE-02)
  3. User can fold DATA/PROC steps, macro definitions, and DO blocks (PARSE-03)
  4. User can toggle block comments and line comments via editor commands (PARSE-04)
  5. User sees auto-indentation for DO/END and DATA/PROC blocks (PARSE-05)
  6. User sees document outline listing DATA/PROC steps and macro definitions (PARSE-06)
  7. User sees distinct SQL syntax highlighting inside PROC SQL blocks (PARSE-07)
  8. Vim-mode users can navigate SAS constructs with text object motions (PARSE-08)
**Plans**: 3 plans

Plans:
- [x] 02-01-PLAN.md -- Extension skeleton (extension.toml, Cargo.toml, src/lib.rs, config.toml), comment toggle, bracket config
- [x] 02-02-PLAN.md -- Query files: highlights.scm, brackets.scm, outline.scm
- [x] 02-03-PLAN.md -- Query files: indents.scm, injections.scm, textobjects.scm

### Phase 3: LSP Core & Diagnostics
**Goal**: Users see real-time diagnostics (syntax errors and semantic warnings) and can apply quick fixes for common mistakes
**Depends on**: Phase 1
**Requirements**: DIAG-01, DIAG-02, DIAG-03
**Success Criteria** (what must be TRUE):
  1. User sees red squiggly underlines for syntax errors (missing semicolons, unclosed constructs) derived from Tree-sitter error nodes (DIAG-01)
  2. User sees semantic warnings for undeclared variables, macro parameter issues, and missing %MEND labels via rule-based linter (DIAG-02)
  3. User can apply quick fixes for common syntax errors via LSP Code Actions (DIAG-03)
**Plans**: 4 plans

Plans:
- [x] 03-01-PLAN.md -- Scaffold lsp-server project, validate grammar loading, implement syntax error diagnostics (DIAG-01)
- [x] 03-02-PLAN.md -- Semantic linter with scope tracking: undeclared variables, missing %MEND labels, unused params, unmatched DO/END (DIAG-02)
- [x] 03-03-PLAN.md -- Quick fix code actions for missing semicolons, unclosed constructs, %MEND labels (DIAG-03)
- [x] 03-04-PLAN.md -- Rust extension update, esbuild bundling, integration tests (DIAG-01, DIAG-02, DIAG-03)

### Phase 4: Navigation Intelligence
**Goal**: Users can navigate to definitions, find all references, and rename symbols across their workspace -- the primary use case for SAS programmers working with existing codebases
**Depends on**: Phase 3
**Requirements**: NAV-01, NAV-02, NAV-03
**Success Criteria** (what must be TRUE):
  1. User can navigate to definition of macros (%MACRO) and global variables (%LET) across the workspace (NAV-01)
  2. User can find all references to a macro or variable across the workspace (NAV-02)
  3. User can rename a macro or variable symbol across the entire workspace (NAV-03)
**Plans**: 3 plans

Plans:
- [x] 04-01-PLAN.md -- SymbolIndex class with extraction, lookup, and reference scanning; extend node-types.ts and ast-helpers.ts
- [x] 04-02-PLAN.md -- Navigation handlers (definition, references, rename, prepareRename) and comprehensive tests
- [x] 04-03-PLAN.md -- Server wiring: capabilities, handler registration, workspace scanning, document lifecycle integration

### Phase 5: Completion & Assistance
**Goal**: Users get context-aware auto-completion, macro variable suggestions, function signature help, and dataset name suggestions while writing SAS code
**Depends on**: Phase 4
**Requirements**: COMP-01, COMP-02, COMP-03, COMP-04
**Success Criteria** (what must be TRUE):
  1. User gets auto-completion for SAS keywords, top 20 PROC names, and built-in functions from static catalogs (COMP-01)
  2. User sees workspace macro variable suggestions when typing & (both %LET-defined and automatic &SYS* variables) (COMP-02)
  3. User sees parameter hints (signature help) for built-in functions when typing ( (COMP-03)
  4. User sees known dataset name suggestions when typing . after a library reference (COMP-04)
**Plans**: 3 plans

Plans:
- [x] 05-01-PLAN.md -- Static SAS catalogs (keywords, PROCs, functions, auto vars) and SymbolIndex extension for datasets/libraries
- [x] 05-02-PLAN.md -- Completion handler (trigger routing + resolve) and signature help handler with tests
- [x] 05-03-PLAN.md -- Server wiring: capabilities declaration, handler registration, integration tests

### Phase 6: Formatting & Polish
**Goal**: Users can format SAS documents with proper DO/END indentation and statement alignment
**Depends on**: Phase 3
**Requirements**: FMT-01
**Success Criteria** (what must be TRUE):
  1. User can format a SAS document with proper DO/END indentation and statement alignment (FMT-01)
**Plans**: 2 plans

Plans:
- [x] 06-01-PLAN.md -- Core formatting engine: AST-based indentation, equals-sign alignment, CARDS protection, comprehensive tests
- [x] 06-02-PLAN.md -- Server wiring: documentFormattingProvider capability, handler registration, integration tests

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6
(Phase 2 and Phase 3 both depend only on Phase 1; Phase 3 can begin once grammar is stable)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Grammar Foundation | 4/4 | Complete | 2026-04-25 |
| 2. Editor Integration | 3/3 | Complete | 2026-04-25 |
| 3. LSP Core & Diagnostics | 4/4 | Complete | 2026-04-26 |
| 4. Navigation Intelligence | 3/3 | Complete | 2026-04-26 |
| 5. Completion & Assistance | 3/3 | Complete | 2026-04-26 |
| 6. Formatting & Polish | 2/2 | Complete | 2026-04-26 |
