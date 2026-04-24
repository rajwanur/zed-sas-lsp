# Domain Pitfalls

**Domain:** Zed IDE Extension -- SAS Language Support (Tree-sitter grammar + LSP server + Rust/WASM extension)
**Researched:** 2026-04-24

---

## Critical Pitfalls

Mistakes that cause rewrites or major issues.

### Pitfall 1: Tree-sitter Lexical vs Parse Precedence Confusion

**What goes wrong:** Grammar authors use `prec(N, ...)` inside `token()` when they mean parse precedence, or use `prec(N, ...)` outside `token()` when they mean lexical precedence. The two are fundamentally different mechanisms that operate at different stages of the parser.

**Why it happens:** The Tree-sitter DSL uses the same `prec()` function name for both contexts, but the semantics differ entirely. Inside `token()`, `prec()` controls which token wins when multiple token rules match the same input (lexical precedence). Outside `token()`, `prec()` controls which parse rule is chosen when the LR(1) parser encounters an ambiguity (parse precedence). The official documentation explicitly warns: "Most of the time when you really get stuck, you're dealing with a lexical precedence problem."

**Consequences:** Keywords silently parse as identifiers, operators have wrong associativity, certain syntactic constructs always produce ERROR nodes, and the fixes applied (adding more conflicts declarations, adjusting parse precedence) have no effect because the root cause is lexical.

**Prevention:**
- Use `word` token declaration for case-insensitive SAS keywords -- this is the primary mechanism for keyword/identifier disambiguation, not precedence.
- For operator precedence (DATA step expressions, macro expressions), use `prec.left()` and `prec.right()` outside `token()` -- this is parse precedence for the LR(1) parser.
- For cases where two token rules could match the same character sequence (e.g., `&` starting both a macro variable reference and a bitwise AND operator), use `token(prec(N, ...))` -- this is lexical precedence.
- Declare explicit conflicts when two parse rules are genuinely ambiguous and Tree-sitter should explore both via GLR.

**Detection:** Keywords appearing as `identifier` nodes in the parse tree. Operators parsing with wrong nesting. Adding `conflicts` declarations does not resolve the issue. Test corpus shows unexpected parse trees for expressions.

**Phase:** Grammar development (Phase 1-2)

---

### Pitfall 2: External Scanner Infinite Loops

**What goes wrong:** An external scanner in `src/scanner.c` enters an infinite loop during parsing, freezing the editor or consuming 100% CPU.

**Why it happens:** The official Tree-sitter documentation explicitly warns: "External scanners can easily create infinite loops." This happens when the scanner's `scan()` function does not advance the lexer position (`advance()`) in all code paths, or when it loops through characters without checking `eof()`.

**Consequences:** Editor freeze on certain inputs. The only recovery is killing the process. This affects every user who opens a file containing the triggering syntax.

**Prevention:**
- Always call `lexer->advance(lexer, false)` in every branch of the scanner, including error/recovery paths.
- Always check `lexer->eof(lexer)` before accessing `lexer->lookahead` in any loop.
- Never emit a zero-width token (setting `result_symbol` without advancing) unless absolutely necessary -- the official docs warn: "Be extremely careful when emitting zero-width tokens."
- Implement a maximum iteration count as a safety guard in any scanner loop.
- Test with malformed input -- the scanner must handle unexpected characters gracefully.

**Detection:** Editor hangs when opening specific SAS files. CPU spikes to 100% in the tree-sitter process. The hang reproduces consistently with specific input patterns.

**Phase:** Grammar development (Phase 1-2), specifically when implementing external scanners for SAS constructs like quoted strings with embedded macro references or multi-line comments.

---

### Pitfall 3: External Scanner Serialization State Incompleteness

**What goes wrong:** The external scanner's `serialize()` function does not write out all state needed to correctly resume parsing, causing corrupted parse trees after incremental edits.

**Why it happens:** Tree-sitter calls `serialize()` and `deserialize()` to support incremental parsing. If the scanner maintains internal state (e.g., nesting depth for bracket-like constructs, quote type for strings) but `serialize()` only writes partial state, then after an edit, Tree-sitter reuses cached subtrees that were produced by a scanner with different internal state. The serialization buffer is limited by `TREE_SITTER_SERIALIZATION_BUFFER_SIZE`.

**Consequences:** Subtle parse corruption that only appears after editing a previously parsed file. The tree can be wrong in ways that do not produce ERROR nodes but silently misstructure the AST. This is extremely difficult to debug because the issue appears disconnected from the edit that triggered it.

**Prevention:**
- Enumerate every piece of state the scanner tracks. Every field must be serialized.
- Test serialization round-trip: serialize, deserialize, verify scanner produces identical results.
- Use version byte in serialized data so future changes do not break backward compatibility.
- Keep serialized state minimal -- the buffer has a fixed size limit.
- Use `ts_calloc` for zero-initialized state and `ts_malloc`/`ts_free` for allocation -- never use libc `malloc`/`calloc`/`free` directly.

**Detection:** Parse tree differs between a fresh parse and an incremental re-parse of the same content. Adding/removing a character in one part of the file causes incorrect parse results in an unrelated section.

**Phase:** Grammar development (Phase 1-2), specifically when building external scanners.

---

### Pitfall 4: LSP Content-Length Header Measured in Bytes, Not Characters

**What goes wrong:** The LSP server calculates the `Content-Length` header value using string `.length` (character count) instead of byte length, causing message framing errors.

**Why it happens:** JSON-RPC over stdio uses `Content-Length` in bytes with `\r\n` separators (LSP 3.17 specification). In Node.js, `string.length` returns the number of UTF-16 code units, not byte length. For pure ASCII SAS code this works fine, but the moment a file contains any non-BMP character (or the server produces JSON with non-ASCII characters in error messages), the byte count diverges from the character count and the message frame is wrong.

**Consequences:** The client (Zed) reads the wrong number of bytes, leaving leftover data in the stream that corrupts the next message. This manifests as JSON parse errors, malformed requests, and eventual communication breakdown. The issue is intermittent and depends on file content.

**Prevention:**
- Always compute Content-Length as `Buffer.byteLength(jsonString, 'utf-8')`, never as `string.length`.
- Use a proven LSP message reader/writer library (e.g., `vscode-jsonrpc` or `vscode-languageserver-protocol`) that handles framing correctly rather than implementing it manually.
- Include regression tests that send messages containing multi-byte UTF-8 characters (SAS label strings with accented characters are a realistic trigger).

**Detection:** "Invalid header" or "JSON parse error" in Zed's LSP logs, occurring intermittently. Messages appear truncated or concatenated. The issue correlates with files containing non-ASCII text.

**Phase:** LSP server implementation (Phase 2-3)

---

### Pitfall 5: LSP Position Encoding Mismatch

**What goes wrong:** The LSP server and client disagree on how character positions are measured (UTF-8 code units vs UTF-16 code units vs UTF-32/code points), causing all position-based features (diagnostics, go-to-definition, completion) to point to wrong locations.

**Why it happens:** LSP 3.17 supports three position encodings: UTF-8, UTF-16, and UTF-32. The client advertises its preferred encoding via the `general.positionEncodings` capability. If the server does not negotiate this capability and assumes a default (historically UTF-16 from the VS Code era), but the client uses UTF-8 (which Zed does), every position after a multi-byte character will be off. SAS files with international characters in labels, titles, or comments trigger this.

**Consequences:** Squiggly lines appear at wrong columns. Go-to-definition jumps to incorrect positions. Completion inserts text at the wrong offset. Rename modifies wrong text. Every feature that uses positions is broken.

**Prevention:**
- During `initialize`, read `client_capabilities.general.positionEncodings` and respond with the mutually supported encoding in `server_capabilities.positionEncoding`.
- If the client supports UTF-8, use UTF-8 (this is what Zed prefers).
- Implement a position conversion utility that converts between the negotiated encoding and your internal offset-based representation.
- Test with files containing multi-byte characters (SAS labels with accented characters: `label='Donnees du patient'`).

**Detection:** Diagnostic underlines appear shifted from the actual error location. Go-to-definition lands on the wrong line or column. The offset grows larger the further into the file you go, indicating accumulated multi-byte drift.

**Phase:** LSP server implementation (Phase 2-3)

---

### Pitfall 6: SAS Case-Insensitive Keyword Handling Without `word` Token

**What goes wrong:** SAS keywords like `DATA`, `PROC`, `RUN`, `IF`, `THEN`, `DO`, `END` are case-insensitive (`data`, `Data`, `DATA` are all valid), but the Tree-sitter grammar treats them as case-sensitive literals, so `data` parses correctly but `DATA` produces an ERROR node.

**Why it happens:** Tree-sitter's default behavior for string literals in grammar rules is case-sensitive matching. The developer writes `seq('data', ...)` and it only matches lowercase `data`. SAS programmers use ALL CAPS for keywords as a common convention, so this breaks immediately on real code.

**Consequences:** Most real-world SAS files fail to parse. Syntax highlighting breaks. Code navigation does not work. The extension is unusable on existing codebases, which is the primary use case.

**Prevention:**
- Declare a `word` token in the grammar that matches the identifier pattern (`/[a-zA-Z_][a-zA-Z0-9_]*/`).
- Use case-insensitive regex alternatives for keywords: `/[dD][aA][tT][aA]/` or define keywords as rules that use `alias()` with the `word` token.
- Alternatively, use Tree-sitter's `case_insensitive` flag if available in the version being used, or define each keyword rule as a regex that matches all case variants.
- Test the grammar against SAS files using ALL CAPS, all lowercase, and Mixed Case conventions.

**Detection:** Opening a SAS file with ALL CAPS keywords produces ERROR nodes everywhere. Syntax highlighting shows most of the file as plain text. This is immediately visible on first use.

**Phase:** Grammar development (Phase 1), must be addressed from the start.

---

### Pitfall 7: SAS Macro Language Turing-Completeness Breaking Static Analysis

**What goes wrong:** The LSP server attempts to fully expand SAS macros to provide accurate completions, diagnostics, or navigation, but SAS macros are Turing-complete preprocessors -- `%MACRO` can generate arbitrary code, include conditional logic (`%IF/%THEN/%ELSE`), loops (`%DO %WHILE`), and invoke other macros recursively. Full static expansion is undecidable.

**Why it happens:** Developers coming from languages with simpler preprocessing (C `#define`, TypeScript type checking) underestimate the SAS macro language's power. SAS macros are not text substitution -- they are a full programming language that generates SAS code at "compile time."

**Consequences:** The LSP server hangs on complex macro invocations trying to expand them. Results are wrong when macro expansion depends on runtime data (`&SYSDATE`, `&SYSNOBS`). The server crashes on recursive macro calls. Memory usage grows unboundedly. Users lose trust in diagnostics.

**Prevention:**
- Treat macro invocations as opaque boundaries from day one. Do not attempt to expand them.
- Index macro definitions (name, parameters) for completion and navigation, but do not trace through macro bodies to determine what code they generate.
- For macro variable references (`&var`), provide suggestions from declared `%LET` statements and macro parameters in scope, but flag that values may differ at runtime.
- Set a clear boundary in documentation: "Macro expansion is best-effort. Dynamic macro code is treated as opaque."
- This aligns with the project's explicit "Out of Scope" decision in PROJECT.md.

**Detection:** LSP server CPU spikes or hangs when processing files with complex macro invocations. Diagnostics are wrong for code inside macro bodies. Memory usage grows with each macro-heavy file opened.

**Phase:** LSP server design (Phase 2), must be an architectural decision before implementation begins.

---

## Moderate Pitfalls

### Pitfall 1: Tree-sitter `extras` Defined as `inline` Rules

**What goes wrong:** Defining whitespace and comments as `inline` rules instead of `extras` causes the parser size to bloat significantly because inline rules are expanded at every call site.

**Why it happens:** The grammar DSL allows defining whitespace as an inline rule, and it appears to work in testing. The difference only becomes apparent in parser size and compilation time.

**Consequences:** The compiled `.wasm` parser is unnecessarily large, slowing Zed extension load times. Grammar compilation takes much longer. The parser binary may exceed reasonable size limits for a Zed extension.

**Prevention:** Define whitespace and comments as named rules (not inline), then reference those rules in the `extras` array. The official docs state: "Define as rule then reference in extras (NOT inline) to avoid bloated parser size."

**Detection:** The compiled `.wasm` file is significantly larger than comparable grammars. Grammar compilation (`tree-sitter generate`) takes noticeably long.

**Phase:** Grammar development (Phase 1)

---

### Pitfall 2: Tree-sitter Conflict Declarations Masking Real Grammar Issues

**What goes wrong:** Developers add rules to the `conflicts` array to suppress LR(1) conflict warnings without understanding the underlying ambiguity, hiding real grammar bugs.

**Why it happens:** Tree-sitter reports conflicts as warnings, and the natural impulse is to "fix" the warning by declaring the conflict. But `conflicts` tells Tree-sitter to explore both parse paths via GLR, which has a performance cost and may produce unexpected parse trees.

**Consequences:** Ambiguities in the grammar are papered over rather than resolved. The parser produces different trees for the same input depending on internal state. Performance degrades due to GLR exploration. The grammar becomes harder to modify because the conflict is undocumented and its resolution is implicit.

**Prevention:**
- Only declare conflicts for genuine ambiguities where both parses are valid (e.g., dangling else in SAS `IF/THEN/ELSE`).
- Before declaring a conflict, try resolving it with precedence or associativity first.
- Document every conflict declaration with a comment explaining why the ambiguity is genuine and why it cannot be resolved with precedence.
- Review conflict declarations during code review.

**Detection:** The `conflicts` array grows beyond 2-3 entries. Parse trees differ for the same input when surrounding context changes.

**Phase:** Grammar development (Phase 1-2)

---

### Pitfall 3: Tree-sitter ABI Version Incompatibility

**What goes wrong:** The grammar is compiled with one version of Tree-sitter but Zed embeds a different version, and the ABI versions are incompatible, causing the grammar to fail to load.

**Why it happens:** Tree-sitter has an ABI version that changes between major releases. If the grammar is generated with tree-sitter-cli 0.22 but Zed embeds tree-sitter 0.20, the compiled grammar may use features or bytecodes not supported by the runtime.

**Consequences:** The extension silently fails to provide syntax highlighting. No error is shown to the user -- the file just has no highlighting. This is confusing and hard to debug.

**Prevention:**
- Check which Tree-sitter version Zed currently embeds (check Zed's release notes or `Cargo.toml` dependencies).
- Pin the tree-sitter-cli version to match Zed's embedded version.
- Test the grammar with the exact Tree-sitter version Zed uses, not the latest tree-sitter-cli release.
- Pin the `rev` in `extension.toml` `[grammars.sas]` to a specific commit.

**Detection:** Syntax highlighting does not work at all. Zed logs show grammar load failure. The issue appears after a Zed update that bumps its Tree-sitter version.

**Phase:** Grammar setup (Phase 1), extension packaging (Phase 4)

---

### Pitfall 4: LSP Stdio Framing Errors on Windows

**What goes wrong:** The LSP server works on Linux/macOS but fails on Windows due to differences in stdio behavior, path handling, or process spawning.

**Why it happens:** Windows stdio has different line ending conventions, different pipe behavior under load, and different child process lifecycle management. Node.js mitigates some of this but not all. Additionally, Windows file paths use backslashes while LSP uses forward-slash URIs.

**Consequences:** The extension appears to work on developer machines (Linux/macOS) but fails for Windows users. This is a critical issue because many SAS programmers in CROs use Windows workstations.

**Prevention:**
- Use `vscode-jsonrpc` for message framing -- it handles platform differences internally.
- Use `vscode-uri` or equivalent for URI/path conversion rather than manual string manipulation.
- Test on Windows from the beginning, not as an afterthought.
- Ensure `language_server_command()` in the Rust extension returns platform-appropriate paths (use `Path::new()` not string concatenation).
- Handle both `\` and `/` in file path comparisons.

**Detection:** LSP communication fails on Windows but works on Linux/macOS. Path-based features (go-to-definition, find references) point to non-existent files on Windows.

**Phase:** LSP server implementation (Phase 2-3), cross-platform testing (Phase 4)

---

### Pitfall 5: Zed Extension WASM Sandbox Blocking Node.js LSP Spawning

**What goes wrong:** The Rust extension code attempts to spawn the Node.js LSP server process but fails because Zed's WASM sandbox restricts process creation capabilities.

**Why it happens:** Zed extensions run in a WASM sandbox. The `language_server_command()` function must return a `zed::Command` that Zed's runtime executes outside the sandbox. If the extension tries to manage the LSP process lifecycle directly (starting, stopping, sending messages), the sandbox blocks it.

**Consequences:** The LSP server never starts. No language features work. The extension loads but provides no intelligence.

**Prevention:**
- Use the documented pattern: `language_server_command()` returns a `Command` with the binary name and arguments. Zed handles process spawning and stdio plumbing.
- Do not attempt to communicate with the LSP server from the Rust extension code. Zed mediates all JSON-RPC communication.
- The Rust extension's job is purely configuration: tell Zed which binary to run and how.
- Ensure Node.js is in the system PATH or provide an absolute path.

**Detection:** Language server never starts. Zed logs show "failed to start language server." No completion, diagnostics, or navigation features work.

**Phase:** Extension wrapper implementation (Phase 2-3)

---

### Pitfall 6: SAS Semicolon-Delimited Statement Boundary Ambiguity

**What goes wrong:** The grammar struggles with SAS statement boundaries because SAS uses semicolons as terminators, but certain contexts (DATA step declarations, PROC statements) have complex rules about where semicolons are required vs optional.

**Why it happens:** SAS is not a cleanly structured language. Semicolons terminate statements, but some constructs allow omitting them in certain positions. The `datalines`/`cards` block uses a completely different delimiter model (semicolon on its own line). PROC SQL has its own sub-syntax. These edge cases create ambiguity in the grammar.

**Consequences:** The parser produces ERROR nodes at statement boundaries, causing cascading failures in highlighting, folding, and outline generation. The grammar appears to work for simple SAS programs but fails on real-world clinical trials code.

**Prevention:**
- Study real SAS code samples from clinical trials before writing grammar rules for statement boundaries.
- Handle `datalines`/`cards` blocks as a special case with an external scanner, since the content between the keyword and the terminating semicolon-on-own-line is arbitrary text (not SAS code).
- Test with PROC SQL, PROC REPORT, and other common PROCs that have their own sub-syntax.
- Accept that some PROC-specific sub-syntax will need to be added incrementally rather than all at once.

**Detection:** ERROR nodes accumulate at statement boundaries in real-world files. Highlighting breaks at the end of DATA steps. Folding regions are wrong.

**Phase:** Grammar development (Phase 1-2)

---

### Pitfall 7: Zed `extension.toml` Grammar Rev Pointing to Stale Commit

**What goes wrong:** The `extension.toml` specifies a grammar repository and commit hash (`rev`), but that commit is stale -- the grammar has been improved in later commits but the extension does not pick them up.

**Why it happens:** After initial setup, developers iterate on the grammar locally but forget to update the `rev` in `extension.toml` to point to the latest commit. During development, the local grammar works, but the published extension uses the stale `rev`.

**Consequences:** Published extension uses an outdated grammar with known bugs. Users report highlighting issues that were fixed locally weeks ago.

**Prevention:**
- Pin `rev` to a specific commit hash, not a branch name (branches can change unexpectedly).
- As part of the release process, verify the `rev` points to the latest grammar commit.
- Consider a CI check that compares the pinned `rev` with the latest commit on the grammar's main branch.

**Detection:** Syntax highlighting differs between local development and published extension. Users report bugs that the developer cannot reproduce locally.

**Phase:** Extension packaging and publishing (Phase 4)

---

### Pitfall 8: LSP Diagnostic Staleness Without Version Tracking

**What goes wrong:** The LSP server sends diagnostics for an old version of a document after the user has already edited it, causing stale or incorrect error markers.

**Why it happens:** LSP 3.17 supports both push diagnostics (`textDocument/publishDiagnostics`) and pull diagnostics (`textDocument/diagnostic`). The server receives `textDocument/didChange` notifications but may have in-flight diagnostic computation when the next change arrives. Without version tracking, the server applies old diagnostics to the new document state.

**Consequences:** Error markers appear at wrong positions or flag code that the user has already fixed. The experience feels unreliable and annoying.

**Prevention:**
- Track document version (from `textDocument/didChange` notifications).
- Before publishing diagnostics, verify the version matches the current document state. Discard diagnostics for stale versions.
- Cancel in-flight diagnostic computation when a new `didChange` arrives (use `CancellationToken` or equivalent).
- Consider using pull diagnostics (`textDocument/diagnostic`) for more control over freshness.

**Detection:** Error squiggles appear briefly on correct code after typing, then disappear. Diagnostics flash on and off. Diagnostics point to code that no longer exists.

**Phase:** LSP server implementation (Phase 2-3)

---

## Minor Pitfalls

### Pitfall 1: Missing Query File Captures

**What goes wrong:** A Tree-sitter query file (highlights.scm, outline.scm, etc.) uses capture names that Zed does not recognize, so the queries match but Zed ignores the captures.

**Why it happens:** Zed has a specific set of recognized capture names (e.g., `@keyword`, `@function`, `@string` for highlights; `@name`, `@item`, `@context` for outline). Using arbitrary capture names like `@data-step` or `@proc-name` produces no visible effect.

**Consequences:** Syntax highlighting is incomplete. Outline view is empty or partial. The developer assumes the grammar is wrong when the issue is in the query capture names.

**Prevention:**
- Reference the Zed documentation's full list of supported captures before writing query files.
- For highlights: use the standard captures (`@keyword`, `@function`, `@string`, `@comment`, `@number`, etc.).
- For outline: use `@name` (the symbol name), `@item` (the symbol kind, matched to Zed's SymbolKind), `@context` (parent context).
- For brackets: use `@open` and `@close`.
- For indentation: use `@indent` and `@end`.

**Detection:** Query files produce matches in tree-sitter CLI testing but produce no visible effect in Zed. Parts of the highlighting work (captures that happen to use standard names) but custom captures are ignored.

**Phase:** Query file development (Phase 1-2)

---

### Pitfall 2: SAS Quoted String Escaping Edge Cases

**What goes wrong:** The grammar does not correctly handle SAS quoted string edge cases: escaped quotes (`'don''t'` for the string `don't`), hex literals (`'41'x`), date/time/datetime literals (`'01JAN2024'd`, `'12:30:00't`), and named literals (`'My Label'n`).

**Why it happens:** SAS has several special string suffixes that change the interpretation of the quoted content. These are unusual and easy to overlook when building the initial grammar.

**Consequences:** Strings with escaped quotes break highlighting (the quote termination is wrong). Hex literals, date literals, and named literals are not highlighted as strings. The parse tree is wrong for these common SAS constructs.

**Prevention:**
- Define string rules that handle all SAS string variants: plain strings, escaped quote strings, hex strings, date/time/datetime literals, and named literals.
- Use an external scanner if the string rules are too complex for the grammar DSL (likely needed for escaped quotes since Tree-sitter's regex does not support lookahead).
- Test with clinical trials SAS code that uses labels, date literals, and named literals extensively.

**Detection:** Highlighting breaks in the middle of a string containing an escaped quote. Date literals are not highlighted as strings. Named literals produce ERROR nodes.

**Phase:** Grammar development (Phase 1-2)

---

### Pitfall 3: Zed Extension License Incompatibility

**What goes wrong:** The extension uses a license not on Zed's approved list (Apache-2.0, MIT, BSD-2-Clause, BSD-3-Clause, MPL-2.0, ISC, CC0-1.0, OFL-1.1, Ubuntu Font License), and the publish PR is rejected.

**Why it happens:** Zed requires extensions to use one of their approved licenses. Using GPL, proprietary licenses, or custom licenses blocks publishing.

**Consequences:** The extension cannot be published to the Zed extension registry. Users must install it manually via "Install Dev Extension."

**Prevention:** Choose MIT or Apache-2.0 from the start. Both are permissive and approved. Set the license in both `Cargo.toml` and `extension.toml`.

**Detection:** The publish PR is rejected by Zed maintainers citing license incompatibility.

**Phase:** Extension setup (Phase 1), extension publishing (Phase 4)

---

### Pitfall 4: Node.js LSP Server Dependency Bloat

**What goes wrong:** The LSP server has a large `node_modules` directory, making the extension download large and startup slow.

**Why it happens:** Pulling in `vscode-languageserver` pulls in its full dependency tree. Adding utility libraries adds more. The extension must bundle the entire LSP server.

**Consequences:** Extension installation is slow. LSP server startup is slow (Node.js module resolution time). Users experience a noticeable delay between opening a file and getting language features.

**Prevention:**
- Use only the necessary packages: `vscode-languageserver` (or `vscode-jsonrpc` + `vscode-languageserver-protocol` for leaner setup).
- Avoid heavy utility libraries. Use Node.js built-ins where possible.
- Consider using `esbuild` or similar to bundle the LSP server into a single file, reducing module resolution overhead.
- Audit `node_modules` size before each release.

**Detection:** Extension download exceeds 5MB. LSP server takes more than 2 seconds to respond to the first request after startup.

**Phase:** LSP server implementation (Phase 2-3), extension packaging (Phase 4)

---

### Pitfall 5: Fallback Highlight Capture Resolution Order

**What goes wrong:** Highlights are applied in the wrong priority because the developer does not understand Zed's fallback resolution order (right-to-left in the capture list).

**Why it happens:** When multiple captures apply to the same node, Zed resolves them right-to-left in the query match. If `@keyword` and `@function` both match a node, the rightmost capture in the query wins.

**Consequences:** Certain tokens are highlighted with the wrong category. For example, a PROC name might be highlighted as a keyword when it should be highlighted as a function (or vice versa).

**Prevention:**
- Order captures in highlights.scm from lowest priority (left) to highest priority (right).
- Test highlighting on representative SAS code and verify each token type.
- Use the most specific capture for each construct, not the most general.

**Detection:** Certain tokens have unexpected highlight colors. The issue is consistent and does not vary with file content.

**Phase:** Query file development (Phase 1-2)

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Grammar: initial setup | Case-insensitive keywords tokenize as identifiers (Pitfall 6) | Declare `word` token and use case-insensitive patterns from day one |
| Grammar: expression parsing | Lexical vs parse precedence confusion (Pitfall 1) | Use `word` for keywords, `prec.left/right` outside token for operators, `token(prec(N,...))` only for lexer conflicts |
| Grammar: external scanners | Infinite loops in scanner (Pitfall 2) | Always advance, always check eof, set iteration limits |
| Grammar: external scanners | Incomplete serialization state (Pitfall 3) | Enumerate all state, test round-trip, use version byte |
| Grammar: SAS strings | Escaped quotes and special literals (Minor Pitfall 2) | External scanner for strings, test with `don''t` and date literals |
| Grammar: statement boundaries | Semicolon ambiguity and datalines blocks (Pitfall 6) | Study real clinical trials SAS code, handle datalines specially |
| Query files | Using unsupported capture names (Minor Pitfall 1) | Reference Zed's capture list before writing queries |
| LSP: initial setup | Position encoding mismatch (Pitfall 5) | Negotiate encoding during initialize, implement conversion |
| LSP: message framing | Content-Length in bytes not characters (Pitfall 4) | Use `Buffer.byteLength`, prefer `vscode-jsonrpc` |
| LSP: diagnostics | Stale diagnostics without version tracking (Pitfall 8) | Track document versions, cancel stale computations |
| LSP: design | Attempting full macro expansion (Pitfall 7) | Architect as opaque boundaries from the start |
| Extension: Rust wrapper | WASM sandbox blocking process spawn (Pitfall 5) | Use `language_server_command()` pattern, do not manage process directly |
| Extension: packaging | Grammar rev pointing to stale commit (Pitfall 7) | Pin to specific commit, verify before release |
| Extension: cross-platform | Windows stdio and path differences (Pitfall 4) | Test on Windows early, use vscode-uri for paths |
| Extension: publishing | License not on approved list (Minor Pitfall 3) | Use MIT or Apache-2.0 from the start |
| Extension: ABI compatibility | Tree-sitter ABI version mismatch (Pitfall 3) | Pin tree-sitter-cli version to match Zed's embedded version |
| LSP: performance | Node.js dependency bloat (Minor Pitfall 4) | Bundle with esbuild, audit size, avoid heavy deps |

## Sources

- Zed Language Extensions documentation: https://zed.dev/docs/extensions/languages (MEDIUM confidence -- official docs, fetched 2026-04-24)
- Zed Developing Extensions documentation: https://zed.dev/docs/extensions/developing-extensions (MEDIUM confidence -- official docs, fetched 2026-04-24)
- Tree-sitter Creating Parsers: https://tree-sitter.github.io/tree-sitter/creating-parsers (HIGH confidence -- official docs)
- Tree-sitter Grammar DSL: https://tree-sitter.github.io/tree-sitter/creating-parsers/2-the-grammar-dsl.html (HIGH confidence -- official docs)
- Tree-sitter Writing the Grammar: https://tree-sitter.github.io/tree-sitter/creating-parsers/3-writing-the-grammar.html (HIGH confidence -- official docs)
- Tree-sitter External Scanners: https://tree-sitter.github.io/tree-sitter/creating-parsers/4-external-scanners.html (HIGH confidence -- official docs, includes explicit warnings about infinite loops and zero-width tokens)
- Tree-sitter Writing Tests: https://tree-sitter.github.io/tree-sitter/creating-parsers/5-writing-tests.html (HIGH confidence -- official docs)
- LSP Specification 3.17: https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/ (MEDIUM confidence -- not fetched this session, based on specification knowledge)
- SAS language characteristics: based on project requirements in PROJECT.md (HIGH confidence -- project-defined constraints)
