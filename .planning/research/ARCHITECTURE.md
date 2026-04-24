# Architecture Patterns

**Domain:** Zed IDE SAS Language Extension
**Researched:** 2026-04-24

## System Overview

The SAS extension for Zed is a three-layer system where each layer has a distinct responsibility, runtime, and communication mechanism. The layers are built and tested independently but deployed as a single extension package.

```
+------------------------------------------------------------------+
|                        Zed Editor Process                         |
|                                                                    |
|  +------------------+    JSON-RPC over stdio    +----------------+ |
|  |  Rust/WASM       | <-----------------------> | Node.js/TS     | |
|  |  Extension       |                           | LSP Server     | |
|  |  Wrapper         |                           |                | |
|  +--------+---------+                           +----------------+ |
|           |                                           |            |
|           | registers grammar & queries               | workspace  |
|           |                                           | indexing   |
|           v                                           v            |
|  +------------------+                    +------------------------+ |
|  |  Tree-sitter     |                    | File System Watcher    | |
|  |  SAS Grammar (C) |                    | (chokidar/fs.watch)    | |
|  +------------------+                    +------------------------+ |
+------------------------------------------------------------------+

Data Flow Legend:
  --- Sync boundary (JSON-RPC over stdio)
  |   Registration (extension.toml config)
```

### How Zed Loads the Extension

1. Zed reads `extension.toml` for metadata, grammar references, and language server declarations.
2. Zed loads the WASM-compiled Rust extension binary.
3. On opening a `.sas` file, Zed activates the grammar (Tree-sitter C parser compiled into Zed's runtime) and applies query files (highlights, brackets, outline, indents, etc.).
4. When language features are needed, Zed calls `language_server_command()` on the extension trait, which returns the command to start the Node.js LSP process.
5. Zed manages the LSP process lifecycle and routes LSP requests/responses over stdio.

## Component Responsibilities

| Component | Language | Runtime | Responsibility |
|-----------|----------|---------|----------------|
| `extension.toml` | TOML config | Static | Manifest: extension ID, name, version, grammar references, language server declarations |
| `languages/sas/config.toml` | TOML config | Static | Language metadata: name, grammar binding, file suffixes, comment delimiters, tab size, word characters, bracket definitions, overrides |
| Rust Extension (`src/lib.rs`) | Rust | WASM (Zed sandbox) | Implements `zed::Extension` trait; provides LSP startup command, optionally customizes completion labels and semantic token handling |
| Tree-sitter Grammar | C | Native (Zed runtime) | Incremental SAS parser producing a concrete syntax tree; defines node types for DATA steps, PROC steps, macro definitions, statements, expressions |
| `highlights.scm` | Tree-sitter query | Zed runtime | Maps AST nodes to highlight capture names (`@keyword`, `@string`, `@comment`, etc.) |
| `brackets.scm` | Tree-sitter query | Zed runtime | Defines bracket pair matching (parentheses, DO/END blocks) |
| `outline.scm` | Tree-sitter query | Zed runtime | Extracts document structure (DATA steps, PROC steps, macro definitions) for the outline panel |
| `indents.scm` | Tree-sitter query | Zed runtime | Defines indentation rules for DO blocks, DATA/PROC steps |
| `injections.scm` | Tree-sitter query | Zed runtime | (Optional) Embeds SQL within PROC SQL, macro language within SAS |
| `textobjects.scm` | Tree-sitter query | Zed runtime | (Optional) Defines function/class-like text objects for Vim mode navigation |
| `overrides.scm` + `config.toml [overrides]` | Query + config | Zed runtime | Scope-specific editor behavior (e.g., different word characters inside macro strings) |
| Node.js LSP Server | TypeScript | Node.js process | Full Language Server Protocol implementation: diagnostics, completion, hover, signature help, go-to-definition, find-references, rename, formatting, code actions |
| `semantic_token_rules.json` | JSON | Static (loaded by Zed) | Maps custom LSP semantic token types from the SAS LSP to Zed theme styles |

## Recommended Project Structure

```
zed-sas/
  extension.toml                  # Extension manifest
  Cargo.toml                      # Rust crate config (cdylib, zed_extension_api dep)
  LICENSE                         # Required: Apache-2.0 or MIT
  src/
    lib.rs                        # Rust extension: impl zed::Extension
  languages/
    sas/
      config.toml                 # Language config (name, grammar, suffixes, comments)
      highlights.scm              # Syntax highlighting queries
      brackets.scm                # Bracket matching
      outline.scm                 # Document outline
      indents.scm                 # Auto-indentation
      injections.scm              # Language embedding (SQL in PROC SQL)
      overrides.scm               # Scope-specific overrides
      textobjects.scm             # Vim-mode text objects
      semantic_token_rules.json   # Custom semantic token styling
  tree-sitter-sas/                # Git subtree or separate repo
    grammar.js                    # Tree-sitter grammar definition
    src/
      parser.c                    # Generated parser (tree-sitter generate)
      scanner.c                   # Hand-written external scanner (for complex lexing)
    bindings/
      node/                       # Node.js bindings for LSP server use
      rust/                       # Rust bindings (not needed for Zed; Zed compiles grammar directly)
    test/
      corpus/                     # Tree-sitter parse tests
  lsp-server/                     # Node.js/TypeScript LSP server
    package.json
    tsconfig.json
    src/
      server.ts                   # LSP server entry point
      connection.ts               # JSON-RPC connection setup (vscode-languageserver)
      documents.ts                # Document synchronization manager
      completion.ts               # Completion provider
      hover.ts                    # Hover provider
      diagnostics.ts              # Diagnostic provider (from parse errors + linter)
      signature.ts                # Signature help provider
      navigation.ts               # Go-to-definition, find-references, rename
      formatting.ts               # Document formatting
      code-actions.ts             # Quick fixes
      index/                      # Workspace symbol index
        symbol-index.ts           # Symbol table builder
        file-watcher.ts           # File system watcher
      analysis/
        sas-ast.ts                # AST types (mirrors tree-sitter nodes)
        sas-linter.ts             # Rule-based linter
        macro-resolver.ts         # Best-effort macro variable resolution
      data/
        keywords.ts               # SAS keyword list
        functions.ts              # Built-in function signatures
        procs.ts                  # PROC statement schemas
    tests/
  .github/
    workflows/
      ci.yml                      # CI: grammar tests, LSP tests, extension build
```

## Architectural Patterns

### Pattern 1: Extension Trait Implementation

**What:** The Rust extension struct implements `zed::Extension`, providing the LSP startup command and optional customization hooks.

**When:** Always -- this is the mandatory entry point for any Zed extension with a language server.

**Example:**

```rust
use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

struct SasExtension;

impl zed::Extension for SasExtension {
    fn language_server_command(
        &mut self,
        language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        // Locate the Node.js LSP server bundled with or downloaded by the extension
        let path = self.get_lsp_path(worktree)?;
        Ok(zed::Command {
            command: path,
            args: vec!["--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
```

**Key constraint:** The extension runs in a WASM sandbox. It cannot directly spawn processes or access the filesystem through standard Rust APIs. It uses the `zed_extension_api` crate's provided methods for filesystem access and process management. The `language_server_command` method returns a `Command` struct that Zed itself executes.

### Pattern 2: Grammar-as-Dependency

**What:** The Tree-sitter grammar is a separate Git repository referenced by commit SHA in `extension.toml`. Zed compiles the C grammar at extension build time.

**When:** Always for language extensions -- Zed mandates Tree-sitter for all editor-native syntax features.

**Configuration:**

```toml
# extension.toml
[grammars.sas]
repository = "https://github.com/<org>/tree-sitter-sas"
rev = "<full-commit-sha>"

# During local development, use file:// URL:
# repository = "file:///path/to/tree-sitter-sas"
```

**Implication:** The grammar repo must be versioned and tagged. Changing the grammar requires bumping the rev in `extension.toml` and republishing the extension. The grammar and the extension are coupled through this commit pin.

### Pattern 3: LSP over Stdio

**What:** The Node.js LSP server communicates with Zed exclusively through JSON-RPC messages on stdin/stdout. Zed manages the process lifecycle (start, stop, restart on crash).

**When:** All language intelligence features beyond what Tree-sitter queries provide.

**Communication flow:**

```
Zed Editor                   Node.js LSP Process
    |                               |
    |---- initialize --------------->|    (capabilities negotiation)
    |<--- InitializeResult ----------|
    |                               |
    |---- textDocument/didOpen ----->|    (document content + version)
    |                               |
    |---- textDocument/completion -->|    (request at cursor position)
    |<--- CompletionList ------------|
    |                               |
    |---- textDocument/publishDiagnostics (notification from server)
    |<-------------------------------|
```

**Server setup (TypeScript):**

```typescript
import {
    createConnection,
    TextDocuments,
    Diagnostic,
    ProposedFeatures,
    InitializeParams,
    TextDocumentSyncKind,
} from "vscode-languageserver/node.js";

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);

connection.onInitialize((params: InitializeParams) => {
    return {
        capabilities: {
            textDocumentSync: TextDocumentSyncKind.Incremental,
            completionProvider: {
                triggerCharacters: ["&", "%", "."],
            },
            hoverProvider: true,
            signatureHelpProvider: {
                triggerCharacters: ["("],
            },
            definitionProvider: true,
            referencesProvider: true,
            renameProvider: true,
            documentFormattingProvider: true,
            codeActionProvider: true,
        },
    };
});

documents.listen(connection);
connection.listen();
```

### Pattern 4: Dual-Parse Architecture

**What:** SAS code is parsed twice -- once by Tree-sitter in Zed's process for editor features (highlighting, folding, outline), and independently by the LSP server for semantic analysis (diagnostics, completion, navigation).

**When:** Always for extensions that need both syntax features and semantic intelligence.

**Why necessary:** Zed's Tree-sitter integration operates in its own runtime and is not directly accessible from the LSP server process. The LSP server must maintain its own understanding of the code, either by using the Tree-sitter Node.js bindings or by building a simpler parser for semantic analysis.

**For this project:** The LSP server should use the same Tree-sitter grammar via the Node.js bindings (`tree-sitter` npm package) for consistency. This ensures the LSP server's understanding of SAS syntax matches what Zed sees in the editor.

```
                    +-------- Tree-sitter Grammar (grammar.js) --------+
                    |                                                  |
          +---------v---------+                          +--------------v---------------+
          |   Zed Runtime     |                          |   Node.js LSP Server         |
          |   (C compiled)    |                          |   (tree-sitter npm bindings)  |
          |                    |                          |                               |
          |  highlights.scm   |                          |  Semantic analysis            |
          |  brackets.scm     |                          |  Diagnostics                  |
          |  outline.scm      |                          |  Completion                   |
          |  indents.scm      |                          |  Navigation                   |
          +--------------------+                          +-------------------------------+
```

### Pattern 5: Workspace Symbol Index

**What:** The LSP server maintains an in-memory index of symbols across all open workspace files, built by parsing each file's AST.

**When:** Needed for go-to-definition, find-references, and workspace/symbol search.

**Design:**

```typescript
interface SymbolIndex {
    // Macro definitions: %MACRO name ... %MEND
    macros: Map<string, { uri: string; range: Range; params: string[] }>;
    // Dataset names from DATA steps
    datasets: Map<string, { uri: string; range: Range }>;
    // Global macro variables: %LET var = ...
    macroVars: Map<string, { uri: string; range: Range; value?: string }>;
    // LIBNAME declarations
    libnames: Map<string, { uri: string; range: Range; path?: string }>;
}
```

**Scale consideration:** For 10-100 files, a flat Map-based index is sufficient. No need for incremental indexing or persistence. Full re-index on workspace open is acceptable.

### Pattern 6: Query-File Feature Matrix

Tree-sitter query files are the primary mechanism for editor-native features. Each file maps to a specific editor capability:

| Query File | Editor Feature | SAS-Specific Captures |
|------------|---------------|----------------------|
| `highlights.scm` | Syntax coloring | `@keyword` for DATA/PROC/RUN, `@function` for SAS functions, `@variable` for macro vars, `@preproc` for `%MACRO/%MEND` |
| `brackets.scm` | Bracket matching, rainbow brackets | Parentheses `()`, DO/END pairs, `%DO/%END` pairs |
| `outline.scm` | Document outline panel, breadcrumbs | DATA step names, PROC step types, macro definitions |
| `indents.scm` | Auto-indentation | DO blocks, DATA/PROC bodies, macro bodies |
| `injections.scm` | Embedded language support | SQL inside PROC SQL blocks |
| `textobjects.scm` | Vim-mode navigation | DATA steps as "classes", PROC steps as "functions" |
| `overrides.scm` | Scope-specific behavior | Different completion triggers inside macro strings |
| `redactions.scm` | Collaborative redaction | (Optional) Redact sensitive data references |

## Data Flow

### Flow 1: Opening a SAS File

```
User opens .sas file
    |
    v
Zed reads extension.toml -> matches .sas path_suffix -> activates "SAS" language
    |
    v
Zed loads Tree-sitter SAS grammar (C, compiled into Zed binary from grammar repo)
    |
    v
Zed parses file -> produces AST
    |
    +---> Applies highlights.scm -> colored tokens
    +---> Applies brackets.scm -> bracket pair highlights
    +---> Applies outline.scm -> outline panel items
    +---> Applies indents.scm -> indentation guide lines
    +---> Applies injections.scm -> embedded language highlighting
    |
    v
Zed calls language_server_command() -> starts Node.js LSP process
    |
    v
Zed sends textDocument/didOpen to LSP -> LSP parses document for semantic features
    |
    v
LSP sends textDocument/publishDiagnostics -> Zed displays errors/warnings
```

### Flow 2: Auto-Completion

```
User types '&' (macro variable trigger) or '.' (dataset member access)
    |
    v
Zed sends textDocument/completion to LSP
    |   (includes: URI, position, trigger character, context)
    v
LSP receives request
    |
    +---> If '&' trigger: lookup macro variables in symbol index
    +---> If '.' trigger: lookup dataset members based on libname prefix
    +---> If '(' trigger: provide signature help context
    +---> Otherwise: general keyword/proc/function completion
    |
    v
LSP returns CompletionList with items
    |
    v
Zed displays completion popup
    |
    v
(Extension's label_for_completion can optionally customize display)
```

### Flow 3: Go-to-Definition

```
User triggers Go to Definition on a macro call %MyMacro
    |
    v
Zed sends textDocument/definition to LSP
    |
    v
LSP looks up "MyMacro" in symbol index.macros
    |
    +---> Found: Return Location { uri, range }
    +---> Not found: Return null
    |
    v
Zed navigates to the location (opens file, moves cursor)
```

### Flow 4: Grammar Change Propagation

```
Developer modifies tree-sitter-sas/grammar.js
    |
    v
Run `tree-sitter generate` -> produces src/parser.c, src/scanner.c
    |
    v
Run `tree-sitter test` -> validates parse correctness against test/corpus/*
    |
    v
Commit and push tree-sitter-sas repo
    |
    v
Update extension.toml grammar rev to new commit SHA
    |
    v
Rebuild Zed extension -> grammar changes take effect
    |
    v
Update .scm query files if new node types were added
```

## Build Order and Dependencies

The three layers have a strict build order driven by dependencies:

```
1. Tree-sitter Grammar (build first)
   |-- grammar.js -> tree-sitter generate -> parser.c + scanner.c
   |-- tree-sitter test (validate)
   |-- tree-sitter parse (spot-check)
   |-- git tag + push
   |
2. LSP Server (build second, depends on grammar)
   |-- npm install (includes tree-sitter npm binding)
   |-- npm run build (TypeScript -> JavaScript)
   |-- npm test (unit tests for completion, diagnostics, navigation)
   |-- npm run integration-test (end-to-end LSP protocol tests)
   |
3. Rust Extension Wrapper (build last, depends on grammar rev pin)
   |-- Update extension.toml grammar rev
   |-- cargo build --target wasm32-wasip1 (or Zed's build target)
   |-- zed --install-dev-extension (local testing)
   |-- Full manual test cycle in Zed
```

**Rationale for this order:**
- The grammar defines the canonical SAS syntax tree. Both the query files and the LSP server depend on its node types.
- The LSP server needs the grammar's Node.js bindings to parse SAS code.
- The Rust wrapper is the thinnest layer and depends on the other two being stable.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Embedding LSP Logic in the Rust Extension

**What:** Putting completion logic, diagnostic rules, or symbol indexing in the Rust/WASM extension code.
**Why bad:** The WASM sandbox restricts filesystem and network access. The extension runs in a constrained environment not designed for heavy computation. Debugging is painful (only stdout/stderr to Zed.log).
**Instead:** Keep the Rust extension as a thin orchestrator. It should only provide the LSP startup command and optional display customization. All language intelligence lives in the Node.js LSP server.

### Anti-Pattern 2: Skipping Tree-sitter Query Files

**What:** Relying entirely on LSP semantic tokens for highlighting, or not providing outline.scm/indents.scm.
**Why bad:** Tree-sitter query files provide instant, zero-latency feedback (they run synchronously in Zed's process). LSP responses have network overhead (even over stdio). Features like highlighting and folding feel sluggish without query files.
**Instead:** Use query files for all structural editor features. Reserve the LSP for semantic features that require cross-file analysis or deeper understanding.

### Anti-Pattern 3: Parsing SAS with Regex in the LSP

**What:** Using regular expressions to extract SAS structure in the LSP server instead of using Tree-sitter Node.js bindings.
**Why bad:** SAS syntax is complex (macro language, quoted strings with embedded semicolons, multi-line statements). Regex parsing produces fragile, inconsistent results that diverge from what Tree-sitter produces for Zed's editor features.
**Instead:** Use the `tree-sitter` npm package with the same grammar to parse code in the LSP server. This guarantees consistency with Zed's view of the syntax.

### Anti-Pattern 4: Tight Coupling Between Grammar Node Types and LSP

**What:** Hardcoding Tree-sitter node type strings (like `"data_step"`, `"proc_statement"`) throughout LSP server code.
**Why bad:** When the grammar changes node type names (which happens during grammar development), the LSP server breaks silently.
**Instead:** Define an AST abstraction layer in the LSP server that maps Tree-sitter node types to domain types. Centralize the mapping in one file so grammar changes require updating only one location.

### Anti-Pattern 5: Attempting Full Macro Expansion

**What:** Trying to resolve all macro variables and macro calls before analyzing SAS code.
**Why bad:** SAS macros are Turing-complete. Full static expansion is undecidable. Attempting it leads to infinite loops, incorrect results, and fragile code.
**Instead:** Use best-effort resolution for simple cases (`%LET`, `&var` in simple contexts) and treat unresolvable macros as opaque. Report macro-related issues as warnings, not errors.

## Integration Points

### Zed <-> Rust Extension

| Direction | Mechanism | Data |
|-----------|-----------|------|
| Zed -> Extension | Trait method calls on `zed::Extension` | `language_server_command()`, `label_for_completion()`, etc. |
| Extension -> Zed | Return values from trait methods | `Command` structs, `CodeLabel` structs |
| Extension -> Zed | `zed::` API functions | Settings, worktree info, language server IDs |

### Rust Extension <-> Node.js LSP

| Direction | Mechanism | Data |
|-----------|-----------|------|
| Extension -> Zed -> LSP | Process spawn via `Command` | LSP process startup arguments |
| Zed <-> LSP | JSON-RPC over stdio | All LSP messages (LSP 3.17 spec) |

### Tree-sitter Grammar <-> Zed

| Direction | Mechanism | Data |
|-----------|-----------|------|
| Grammar -> Zed | Compiled C parser | Concrete syntax tree for every opened document |
| Query files -> Zed | `.scm` files loaded at language activation | Highlight tokens, bracket pairs, outline items, indent guides |

### Tree-sitter Grammar <-> LSP Server

| Direction | Mechanism | Data |
|-----------|-----------|------|
| Grammar -> LSP | `tree-sitter` npm package | Parsed AST for semantic analysis |
| LSP -> Grammar | Indirect (grammar defines node types LSP traverses) | LSP code walks the AST produced by the grammar |

### LSP Server <-> File System

| Direction | Mechanism | Data |
|-----------|-----------|------|
| LSP -> FS | `fs.watch` or `chokidar` | Workspace file changes for index updates |
| FS -> LSP | File read events | File contents for indexing on workspace open |

## Scalability Considerations

| Concern | At 10 files | At 100 files (v1 target) | At 1000+ files (out of scope) |
|---------|-------------|--------------------------|-------------------------------|
| Parse latency | Negligible | Negligible (Tree-sitter is incremental) | Still fast; Tree-sitter handles large files well |
| Symbol index size | ~100 symbols | ~1,000 symbols | ~10,000+ symbols; would need incremental indexing |
| Workspace indexing | <100ms | <1s (full re-index on open) | >10s; needs incremental/lazy indexing |
| LSP memory | ~20MB | ~50-100MB | ~500MB+; needs optimization |
| Completion latency | <50ms | <100ms | May need caching or async index queries |
| File watcher events | Minimal | Manageable | High volume; needs debouncing and selective re-indexing |

For the v1 target of 10-100 files, all concerns are trivially manageable with straightforward implementations. No premature optimization needed.

## SAS-Specific Architecture Decisions

### SAS Macro Handling

SAS macros (`%MACRO`/`%MEND`, `&var` references, `%INCLUDE`) create a unique challenge because they form a Turing-complete preprocessor layered on top of the base SAS language. The grammar must handle this at two levels:

1. **Grammar level:** Parse macro syntax as first-class AST nodes. `%MACRO ... %MEND` becomes a `macro_definition` node. `&varname` becomes a `macro_variable_reference` node. `%DO ... %END` becomes a `macro_do_block` node. This enables highlighting, folding, and outline for macro constructs.

2. **LSP level:** Provide best-effort macro variable resolution for common patterns (`%LET`, macro parameters) but treat complex macro invocations as opaque. Never attempt full macro expansion.

### SAS Statement Termination

SAS uses semicolons as statement terminators, but statement boundaries can be ambiguous (e.g., `DATA a; SET b; RUN;` vs. multi-line WHERE clauses). The grammar must handle:
- Semicolon-terminated statements
- Statements spanning multiple lines
- Quoted strings containing semicolons
- Comments containing semicolons

### SAS Code Sections

A SAS program consists of:
- DATA steps (data manipulation)
- PROC steps (procedural analysis)
- Macro definitions (reusable code generation)
- Global statements (OPTIONS, TITLE, FOOTNOTE, LIBNAME, FILENAME)
- ODS statements (output delivery)

The outline.scm should expose these as top-level document sections. The LSP server should index each section type separately for navigation.

## Sources

- Zed Language Extensions documentation: https://zed.dev/docs/extensions/languages (HIGH confidence -- official docs, fetched 2026-04-24)
- Zed Developing Extensions documentation: https://zed.dev/docs/extensions/developing-extensions (HIGH confidence -- official docs, fetched 2026-04-24)
- Tree-sitter grammar development patterns: https://tree-sitter.github.io/tree-sitter/creating-parsers (MEDIUM confidence -- from training data, not freshly verified)
- LSP Specification 3.17: https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/ (MEDIUM confidence -- known stable spec, not freshly fetched)
- vscode-languageserver Node.js module: https://github.com/microsoft/vscode-languageserver-node (MEDIUM confidence -- from training data, standard LSP implementation)
- zed_extension_api Rust crate: https://crates.io/crates/zed_extension_api (LOW confidence -- crate page fetched but content not rendered due to JavaScript requirement)

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Extension structure (manifest, config, directory layout) | HIGH | Verified against official Zed docs |
| Tree-sitter integration (query files, grammar registration) | HIGH | Verified against official Zed docs |
| LSP communication pattern (JSON-RPC over stdio) | HIGH | Standard LSP pattern, confirmed by Zed docs |
| Rust Extension trait API surface | MEDIUM | Official docs show primary methods; full API not verified (could not access crates.io rendered content or source) |
| Grammar build process (tree-sitter generate workflow) | MEDIUM | Standard Tree-sitter workflow from training data; not freshly verified |
| SAS-specific parsing challenges | MEDIUM | Based on SAS language knowledge; no existing SAS Tree-sitter grammar found to reference |
| Real-world extension examples | LOW | Could not access GitHub extension repos due to rate limiting; patterns based on official docs only |

## Gaps Requiring Phase-Specific Research

1. **zed_extension_api full API surface:** The complete set of methods on the Extension trait (beyond `language_server_command` and `label_for_completion`) needs verification during Phase 1. Check the crate source at `https://github.com/zed-industries/zed/blob/main/crates/extension_api/`.
2. **WASM compilation target:** The exact `--target` flag and WASM runtime constraints need verification. Zed's build tooling handles this, but understanding the sandbox limitations is important for Phase 1.
3. **Existing SAS Tree-sitter grammars:** No known production-quality SAS Tree-sitter grammar exists. This means building one from scratch. Verify via `https://github.com/topics/tree-sitter-sas` during grammar development.
4. **Tree-sitter Node.js bindings compatibility:** Verify that the `tree-sitter` npm package can load a custom grammar (not just pre-built grammars) during LSP server development.
5. **LSP server distribution model:** How to bundle or download the Node.js LSP server alongside the extension. Zed extensions that need external tools must either download them or check for system availability. The `zed_extension_api` likely provides methods for this, but the exact mechanism needs verification.
