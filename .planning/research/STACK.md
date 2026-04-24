# Technology Stack

**Project:** Zed IDE SAS Extension
**Researched:** 2026-04-24

## Recommended Stack

### Core Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Rust | 1.77+ (edition 2021 or 2024) | Extension wrapper (compiles to WASM) | Zed requires Rust for extensions; compiles to WASM for sandboxed execution. MSRV 1.77 per tree-sitter 0.26.x and zed-extension-api 0.7.0. |
| tree-sitter (Rust crate) | 0.26.5 | SAS grammar runtime bindings | Latest stable (2026-02-01). MIT license. Edition 2021. MSRV 1.77. Zed embeds tree-sitter and loads grammar C code at runtime. |
| tree-sitter-cli | 0.26.8 | Grammar development, testing, codegen | CLI for `tree-sitter generate`, `tree-sitter test`, `tree-sitter parse`. npm package. Must match crate ABI version (0.26.x). |
| Node.js | 20 LTS | LSP server runtime | LTS through 2026. Cross-platform (Linux, macOS, Windows). Required for vscode-languageserver. PROJECT.md mandates Node.js. |
| TypeScript | 5.x (5.9.x) | LSP server language | Type safety for complex LSP protocol handling. Use 5.x, NOT 6.0 (v6.0.3 released April 2026 is too new for production). 5.9.3 is the last stable 5.x release. |
| vscode-languageserver | 9.0.1 | LSP server framework | De facto standard for Node.js LSP servers. 7.7M weekly downloads. Implements LSP 3.17. MIT license. Published March 2026. |

### Grammar Toolchain

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| tree-sitter-cli | 0.26.8 | Grammar development, testing, codegen | Generates C parser from grammar.js. Must match runtime ABI (0.26.x). |
| grammar.js (tree-sitter DSL) | N/A | SAS grammar definition | Tree-sitter uses JavaScript DSL for grammar definitions. All existing grammars follow this pattern. |

### LSP Libraries

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| vscode-languageserver | 9.0.1 | LSP server framework | Full LSP 3.17 implementation. Handles JSON-RPC framing, document sync, capability negotiation. |
| vscode-languageserver-textdocument | 9.x | Text document management | Handles incremental document updates. Pairs with vscode-languageserver. |
| vscode-uri | 3.x | URI handling | Standard URI parsing for file:// and custom schemes. Critical for cross-platform path handling. |

### Zed Extension API

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| zed-extension-api | 0.7.0 | Rust extension trait | Official Zed extension API (Apache-2.0). Rust edition 2024. Published 2025-09-12. Provides `language_server_command`, `label_for_completion`, and other hooks. |
| extension.toml | N/A | Extension manifest | Zed's required manifest format. Defines language servers, grammars, and language configurations. |
| config.toml | N/A | Language configuration | Per-language settings: file associations, comment toggles, tab size, word characters, bracket definitions. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| web-tree-sitter / tree-sitter (npm) | 0.26.x | Tree-sitter WASM bindings for Node.js | If the LSP server needs to consume the same tree-sitter grammar for semantic analysis. Recommended for consistent AST between editor and LSP. |
| fast-glob | 3.x | File pattern matching | Workspace file discovery for symbol indexing (10-100 files). |
| esbuild | latest | JS/TS bundler | Bundle LSP server into single file to reduce startup time and avoid shipping node_modules. |

### Build and Packaging

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| cargo | latest (Rust toolchain) | Rust build system | Required for compiling extension wrapper to WASM. |
| npm | 10+ | Node.js package management | LSP server dependency management. |
| just | latest | Task runner | Used by Zed extension ecosystem for build tasks. Simpler than make. |

### Tree-sitter Query Files

| File | Purpose | Priority |
|------|---------|----------|
| highlights.scm | Syntax highlighting token definitions | Required (Phase 1) |
| brackets.scm | Bracket matching pairs | Required (Phase 1) |
| fold.scm | Code folding ranges | Required (Phase 1) |
| indents.scm | Auto-indentation rules | Required (Phase 1) |
| outline.scm | Document outline (DATA/PROC steps, macros) | Required (Phase 1) |
| injections.scm | Language injection (SQL within PROC SQL) | Nice-to-have (Phase 2+) |
| textobjects.scm | Vim text object selection | Nice-to-have (defer) |
| overrides.scm | Scope-specific editor behavior | Nice-to-have (defer) |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Extension language | Rust | Python, TypeScript | Zed requires Rust (WASM compilation); no alternative. |
| Parser | Tree-sitter | ANTLR, PEG, hand-written | Zed mandates Tree-sitter; provides incremental parsing, error recovery, and editor integration for free. |
| LSP runtime | Node.js/TypeScript | Rust (tower-lsp), Go, Python | PROJECT.md specifies Node.js/TypeScript. Better LSP SDK support than alternatives. Cross-platform. |
| LSP SDK | vscode-languageserver 9.x | Raw JSON-RPC implementation | vscode-languageserver handles framing, document sync, capability negotiation. Implementing JSON-RPC from scratch introduces bugs (Content-Length byte counting, position encoding, etc.). |
| Grammar reuse | Build from scratch | Fork/adapt existing | No tree-sitter-sas grammar exists anywhere (confirmed via exhaustive search: GitHub, npm, crates.io all return 0 results). |
| TypeScript | 5.9.x | 6.0.x | TypeScript 6.0.3 released April 2026 is too new. Ecosystem tooling may not support it. 5.x has proven support. Upgrade path later. |
| Task runner | just | make | just is simpler, used by Zed extension examples (see Java extension). make is overkill. |

## Version Compatibility Matrix

Critical version alignment for the project:

| Component | Version | Verified Source | Notes |
|-----------|---------|----------------|-------|
| tree-sitter crate (Rust) | 0.26.5 | crates.io API (2026-04-24) | Latest stable. MSRV 1.77. Edition 2021. |
| tree-sitter-cli | 0.26.8 | npm (2026-04-24) | Grammar codegen. Must be 0.26.x for ABI compat. |
| zed-extension-api | 0.7.0 | crates.io API (2026-04-24) | Edition 2024. Apache-2.0. Published 2025-09-12. |
| vscode-languageserver | 9.0.1 | npm (2026-04-24) | LSP 3.17. 7.7M weekly downloads. |
| Node.js | 20 LTS | Node.js release schedule | LTS through 2026-10. |
| TypeScript | 5.9.x | npm (2026-04-24) | Last 5.x stable. Do NOT use 6.0 yet. |

**ABI compatibility rule:** The tree-sitter grammar generated by CLI 0.26.x is ABI-compatible with the tree-sitter Rust crate 0.26.x. The CLI version can be slightly ahead of the crate version without issues. Do NOT mix 0.24.x CLI with 0.26.x runtime or vice versa.

## Installation

```bash
# Grammar development
npm install -g tree-sitter-cli@0.26.8

# LSP server dependencies (in lsp-server/ directory)
npm init -y
npm install vscode-languageserver@9.0.1
npm install vscode-languageserver-textdocument
npm install vscode-uri
npm install -D typescript@5 @types/node

# Extension wrapper (in extension root, Rust toolchain required)
# Cargo.toml: zed-extension-api = "0.7"
cargo build --target wasm32-wasip1

# Task runner
cargo install just
```

## Grammar Development Setup

```bash
# Initialize tree-sitter grammar
tree-sitter init --name sas

# Creates:
# - grammar.js (the grammar definition)
# - src/ (generated C parser code)
# - test/corpus/ (test files)
# - queries/ (highlights.scm, etc.)

# Development workflow
tree-sitter generate    # Generate parser from grammar.js
tree-sitter test        # Run test corpus
tree-sitter parse file.sas  # Parse a SAS file
tree-sitter debug       # Interactive parse tree explorer
```

## Key Architecture Note

The tree-sitter grammar serves dual purposes:
1. **Zed editor features** (via query files: highlights.scm, brackets.scm, outline.scm, indents.scm, injections.scm, textobjects.scm) -- loaded by Zed directly from the compiled C grammar
2. **LSP semantic features** (via parse tree consumption for diagnostics, symbol extraction, completion context) -- loaded by the Node.js LSP server via the tree-sitter npm package

Both consumers must use the same grammar. The LSP server should re-parse independently using the tree-sitter npm package with the same grammar. This keeps the LSP server self-contained and testable outside Zed.

## Confidence Assessment

| Component | Confidence | Source | Notes |
|-----------|------------|--------|-------|
| tree-sitter 0.26.5 | HIGH | crates.io API verified 2026-04-24 | Latest stable, 12.9M total downloads, MSRV 1.77 |
| tree-sitter-cli 0.26.8 | HIGH | npm verified 2026-04-24 | Current CLI version, 181 versions published |
| vscode-languageserver 9.0.1 | HIGH | npm verified 2026-04-24 | 7.7M weekly downloads, MIT license |
| zed-extension-api 0.7.0 | HIGH | crates.io API verified 2026-04-24 | Apache-2.0, 13 versions total, edition 2024 |
| TypeScript 5.9.x | MEDIUM | npm verified 2026-04-24 | 6.0.3 is newest but unproven; 5.9.3 is safe |
| No existing SAS grammar | HIGH | Exhaustive search confirmed | 0 results on GitHub, npm, crates.io |

## Sources

- tree-sitter crate: https://crates.io/api/v1/crates/tree-sitter (verified 2026-04-24)
- tree-sitter npm: https://www.npmjs.com/package/tree-sitter (verified 2026-04-24)
- vscode-languageserver npm: https://www.npmjs.com/package/vscode-languageserver (verified 2026-04-24)
- zed-extension-api crate: https://crates.io/api/v1/crates/zed-extension-api (verified 2026-04-24)
- Zed Java extension (reference implementation): https://github.com/zed-extensions/java
- Zed Language Extension docs: https://zed.dev/docs/extensions/languages
- Tree-sitter documentation: https://tree-sitter.github.io/tree-sitter
- SAS VS Code extension: https://github.com/sassoftware/vscode-sas-extension
