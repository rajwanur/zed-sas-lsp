# Research Summary: Zed IDE SAS Extension

**Domain:** IDE language extension (syntax + LSP)
**Researched:** 2026-04-24
**Overall confidence:** MEDIUM

## Executive Summary

The Zed IDE SAS extension is a three-layer system: a Rust/WASM extension wrapper for Zed, a custom Tree-sitter grammar for SAS (which does not exist anywhere publicly), and a Node.js/TypeScript LSP server for semantic intelligence. The SAS language has unique characteristics that make this both harder and more targeted than typical language extensions: macro language is Turing-complete (making full static analysis impossible), the primary users work with existing codebases rather than writing from scratch (making navigation more important than completion), and the target scale is 10-100 files (eliminating enterprise-scale optimization concerns).

The most significant finding is that no public tree-sitter grammar for SAS exists. This is the foundational dependency for all Tree-sitter-based features (highlighting, brackets, outline, indentation, folding, text objects). Building this grammar from scratch is the single highest-risk, highest-complexity task in the entire project. The grammar must handle SAS-specific constructs: DATA steps, PROC steps, macro language (`%MACRO`/`%MEND`, `&var` references), semicolon-terminated statements, quoted strings with special escaping, and `CARDS`/`DATALINES` blocks that contain freeform data.

The competitive landscape is anchored by the official SAS VS Code extension (sassoftware/vscode-sas-extension, v1.19.1, Apache-2.0). It provides syntax highlighting, code completion, hover help, code folding, outline, code snippets, and SAS connection profiles for executing code. However, the SAS VS Code extension is deeply integrated with SAS Institute's proprietary infrastructure (Viya, SAS 9.4 connections, IOM/COM protocols). Our extension deliberately does not compete on execution/connectivity -- we focus on code intelligence for offline editing of SAS source files.

Zed's extension model constrains the architecture significantly. Tree-sitter is mandatory for all syntax-level features. The extension wrapper must be Rust (compiled to WASM for Zed's sandbox). Language servers communicate via JSON-RPC over stdio. This is a well-documented, stable pattern. Zed supports semantic tokens (combined/full/off modes) and allows extensions to ship default semantic token rules via `semantic_token_rules.json`, which is critical for SAS-specific token types like macro references, PROC names, and format literals.

## Key Findings

**Stack:** Rust/WASM extension wrapper + custom tree-sitter-sas grammar (built from scratch) + Node.js/TypeScript LSP server communicating over stdio JSON-RPC, targeting LSP 3.17.

**Architecture:** Three decoupled layers with clear boundaries. The Tree-sitter grammar is the foundation layer (all syntax features depend on it). The LSP server is the intelligence layer (completion, navigation, diagnostics). The Rust extension is the glue layer (bridges Zed's extension API to the LSP process).

**Critical pitfall:** Building the tree-sitter-sas grammar from scratch is the highest-risk undertaking. SAS is a complex language with multiple sub-languages (base SAS, macro language, PROC-specific syntax, SQL pass-through). An incomplete grammar will cascade failures into highlighting, folding, outline, indentation, and diagnostics. Grammar development should use an iterative approach, starting with base SAS (DATA/PROC steps) before tackling macro language.

## Implications for Roadmap

Based on research, suggested phase structure:

1. **Grammar Foundation** - Build tree-sitter-sas grammar for base SAS
   - Addresses: All Tree-sitter query features (highlights, brackets, outline, indents)
   - Avoids: Building LSP features on top of a non-existent grammar
   - Risk: Highest complexity phase; grammar quality determines everything downstream

2. **Editor Integration** - Rust extension wrapper + Tree-sitter query files
   - Addresses: Syntax highlighting, bracket matching, code folding, document outline
   - Depends on: Phase 1 grammar
   - Risk: Well-documented Zed extension patterns; lower risk

3. **LSP Core** - Node.js/TypeScript LSP server with diagnostics
   - Addresses: Parse error diagnostics, basic semantic validation
   - Depends on: Phase 1 grammar (for parse tree consumption)
   - Risk: Standard LSP implementation; moderate risk from SAS language complexity

4. **Navigation Intelligence** - Symbol index, go-to-definition, find references
   - Addresses: Workspace symbol index, definition/reference tracking
   - Depends on: Phase 3 LSP core
   - Risk: Aligns with primary user need (navigating existing codebases)

5. **Completion and Assistance** - Auto-completion, signature help, code actions
   - Addresses: Context-aware completion, macro variable suggestions, quick fixes
   - Depends on: Phase 4 symbol index (for workspace-aware completion)
   - Risk: SAS macro language makes some completion inherently best-effort

6. **Polish** - Formatting, advanced linting, rename refactoring
   - Addresses: Statement alignment, semantic warnings, rename across workspace
   - Depends on: All previous phases
   - Risk: Low-to-moderate; formatting is well-understood, rename requires symbol index

**Phase ordering rationale:**
- Grammar first because every other feature depends on it
- Editor integration second because it provides immediate visual value with zero LSP dependency
- LSP third because diagnostics are the minimum viable semantic feature
- Navigation fourth because it is the primary use case for target users
- Completion fifth because it is the secondary use case
- Polish last because it is refinement, not core value

**Research flags for phases:**
- Phase 1 (Grammar): Needs deeper research into SAS language specification and PROC-specific syntax coverage
- Phase 2 (Editor Integration): Unlikely to need research; Zed docs are comprehensive and stable
- Phase 3 (LSP Core): May need research on consuming tree-sitter parse trees from Node.js LSP servers
- Phase 4 (Navigation): May need research on efficient symbol indexing strategies for 10-100 file projects
- Phase 5 (Completion): Needs research on SAS built-in function/procedure catalog completeness

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Zed extension model is well-documented; Rust + Tree-sitter + Node.js LSP is standard |
| Features | HIGH | SAS VS Code extension provides clear benchmark; Zed's Tree-sitter query capabilities are documented |
| Architecture | HIGH | Three-layer decoupled architecture follows standard language extension patterns |
| Pitfalls | MEDIUM | Grammar complexity risk is well-understood; SAS macro edge cases may reveal unknown unknowns |

## Gaps to Address

- **SAS language specification access:** Need to determine if a formal grammar specification exists for SAS, or if the grammar must be reverse-engineered from documentation and example code
- **PROC-specific syntax scope:** Need to decide how many PROC statements get dedicated grammar rules vs. falling back to generic statement parsing (SAS has hundreds of PROCs)
- **Tree-sitter grammar consumption from LSP:** Need to verify how the Node.js LSP server will consume the tree-sitter parse tree -- whether via a WASM build of the grammar, a native Node binding, or re-parsing independently
- **Macro language parsing strategy:** Need to decide whether macro language is a separate grammar with injection, or handled within the base SAS grammar
