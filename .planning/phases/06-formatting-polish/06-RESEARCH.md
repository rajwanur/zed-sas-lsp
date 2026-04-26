# Phase 6: Formatting & Polish - Research

**Researched:** 2026-04-26
**Domain:** LSP document formatting via AST-based indentation and equals-sign alignment
**Confidence:** HIGH

## Summary

Phase 6 implements `textDocument/formatting` for SAS documents. The formatter walks the tree-sitter parse tree to determine correct indentation depth per line, then applies all changes as a single batch of `TextEdit` operations. The two formatting transformations are: (1) AST-based DO/END indentation using the same node types already identified in `indents.scm` (data_step, proc_step, macro_definition, do_block, macro_do_block), and (2) equals-sign alignment within contiguous assignment_statement groups inside DATA step bodies.

The implementation follows the established module-per-feature pattern (formatting.ts alongside completion.ts, navigation.ts). The LSP `connection.onDocumentFormatting()` handler receives `DocumentFormattingParams` containing `FormattingOptions` with `tabSize` and `insertSpaces`. CARDS/DATALINES blocks (cards_statement, cards4_statement nodes) must be detected and their content preserved verbatim -- the grammar's external scanner consumes these as opaque blocks.

**Primary recommendation:** Implement a two-pass formatter: first pass computes per-line indentation from the AST, second pass scans for contiguous assignment_statement groups and aligns equals signs. Both passes produce TextEdit arrays merged into a single response.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Tree-sitter AST-based indentation. Walk the parse tree to determine nesting depth -- increment indent for data_step, proc_step, macro_definition, do_block, macro_do_block nodes (same nodes already identified in indents.scm).
- **D-02:** Indent increment: 2 spaces per nesting level.
- **D-03:** Handle mixed indentation in one pass -- compute correct indent for every line from the AST, then apply all changes as a single batch of TextEdits.
- **D-04:** Align equals signs within DATA step statements.
- **D-05:** Do NOT attempt keyword alignment in v1.
- **D-06:** Skip alignment inside macro definitions entirely.
- **D-07:** Support full document formatting (`textDocument/formatting`) only. No range formatting.
- **D-08:** Preserve blank lines between logical sections.
- **D-09:** Do not change line endings, trailing whitespace inside strings/comments, or comment formatting.
- **D-10:** Read `tabSize` from LSP `FormattingOptions` parameter. Default fallback: 2 spaces.
- **D-11:** Use spaces only for indentation (not tabs).
- **D-12:** Declare `documentFormattingProvider: true` in server capabilities.
- **D-13:** Detect CARDS/DATALINES blocks and preserve their content verbatim.

### Claude's Discretion
- Exact AST walking algorithm (recursive descent vs node-type list)
- Internal data structures for tracking indentation levels
- Whether to use tree-sitter queries or direct node walking for block detection
- Test organization and naming conventions
- Edge case handling for ERROR nodes (format only valid subtrees)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FMT-01 | User can format a SAS document with proper DO/END indentation and statement alignment | AST-based indentation (D-01) uses tree-sitter parse tree with indents.scm node types. Equals-sign alignment (D-04) scans assignment_statement nodes. CARDS/DATALINES verbatim (D-13) detects cards_statement/cards4_statement nodes. |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Parse tree traversal for indentation | API / Backend | -- | Tree-sitter WASM runs server-side in LSP process |
| Equals-sign alignment | API / Backend | -- | Requires AST inspection to find assignment_statement groups |
| CARDS/DATALINES detection | API / Backend | -- | Parse tree nodes cards_statement/cards4_statement are server-side |
| LSP formatting handler | API / Backend | -- | `connection.onDocumentFormatting()` is a server-side handler |
| Formatting capability declaration | API / Backend | -- | ServerCapabilities set during onInitialize |
| FormattingOptions consumption | API / Backend | -- | Editor sends tabSize/insertSpaces via LSP protocol |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vscode-languageserver | 9.0.1 | LSP protocol (DocumentFormattingParams, TextEdit, FormattingOptions) | Already in package.json, provides connection.onDocumentFormatting() [VERIFIED: node_modules] |
| web-tree-sitter | 0.26.8 | Parse tree access for AST-based indentation | Already in package.json, parser instance at module scope [VERIFIED: node_modules] |
| vscode-languageserver-textdocument | 1.0.12 | Document text access (getText, position math) | Already in package.json, TextDocuments manager [VERIFIED: node_modules] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | 3.1.0 | Test framework for formatting unit tests | Already in package.json, tests/**/*.test.ts pattern [VERIFIED: package.json] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom AST walker | tree-sitter query API | Queries have overhead for this use case; direct recursive descent is simpler for "count nesting depth at each line". [ASSUMED] |

**Installation:**
No new packages required -- all dependencies already in package.json.

**Version verification:** All versions confirmed from `D:/Work/MIC/lsp-server/package.json`.

## Architecture Patterns

### System Architecture Diagram

```
Editor (Zed)
    |
    | textDocument/formatting request
    | (DocumentFormattingParams: textDocument.uri + FormattingOptions: tabSize, insertSpaces)
    v
connection.onDocumentFormatting()
    |
    v
handleFormat(params, documents, parser)
    |
    +-- documents.get(uri).getText() --> raw SAS text
    +-- parser.parse(text) --> tree.rootNode
    |
    +-- Pass 1: computeIndentEdits(tree, text, tabSize)
    |       Walk AST to build line->indent map
    |       Detect CARDS/DATALINES ranges (skip them)
    |       Build TextEdit[] for indentation changes
    |
    +-- Pass 2: computeAlignmentEdits(tree, text, tabSize)
    |       Find contiguous assignment_statement groups
    |       Skip groups inside macro_definition
    |       Build TextEdit[] for equals-sign alignment
    |
    +-- Merge edits (indent first, then alignment adjusts positions)
    v
TextEdit[] response --> Editor applies all edits
```

### Recommended Project Structure
```
lsp-server/src/
    formatting.ts          # handleFormat + indent/alignment logic
    server.ts              # Add documentFormattingProvider + handler wiring
    analysis/
        ast-helpers.ts     # Existing -- reuse findNodesByType for CARDS detection
        node-types.ts      # Existing -- add cards_statement, cards4_statement, assignment_statement if missing
lsp-server/tests/
    formatting.test.ts     # Unit tests for formatting
```

### Pattern 1: Module-per-Feature Handler
**What:** Each LSP feature gets its own module with an exported handler function, registered in server.ts.
**When to use:** Every LSP feature in this project follows this pattern.
**Example:**
```typescript
// formatting.ts (follows completion.ts / navigation.ts pattern)
import { DocumentFormattingParams, TextEdit, FormattingOptions } from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";

export function handleFormat(
  params: DocumentFormattingParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): TextEdit[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const tree = parser.parse(text);
  if (!tree) return null;

  const tabSize = params.options.tabSize ?? 2;
  const edits = computeIndentEdits(tree.rootNode, text, tabSize);
  return edits;
}
```

### Pattern 2: Line-Level Indent Computation
**What:** Build a Map<number, number> mapping each 0-based line number to its target indent level, then generate TextEdits for lines that differ.
**When to use:** AST-based full-document formatting.
**Example:**
```typescript
// Pseudocode for the indent walker
const INDENT_NODES = new Set([
  "data_step", "proc_step", "macro_definition",
  "do_block", "macro_do_block"
]);

function computeIndentMap(root: SyntaxNode): Map<number, number> {
  const indentMap = new Map<number, number>();
  // Walk tree, for each INDENT_NODE, compute which lines are inside it
  // and should be indented relative to the node's opening line
  walkForIndent(root, 0, indentMap);
  return indentMap;
}
```

### Pattern 3: CARDS/DATALINES Range Protection
**What:** Before applying indentation, collect the line ranges of all cards_statement and cards4_statement nodes and exclude them from formatting.
**When to use:** Any formatter that must not corrupt freeform data blocks.
**Example:**
```typescript
function collectVerbatimRanges(root: SyntaxNode): Set<number> {
  const ranges = new Set<number>();
  const cardsNodes = findNodesByType(root, "cards_statement");
  const cards4Nodes = findNodesByType(root, "cards4_statement");
  for (const node of [...cardsNodes, ...cards4Nodes]) {
    for (let line = node.startPosition.row; line <= node.endPosition.row; line++) {
      ranges.add(line);
    }
  }
  return ranges;
}
```

### Anti-Patterns to Avoid
- **Regex-based indentation:** SAS has nested DO blocks, macro definitions containing DO blocks, and multi-line statements. Regex cannot reliably determine nesting depth. Always use the AST.
- **Applying edits sequentially:** Each TextEdit shifts subsequent line positions. Compute all edits against the ORIGINAL document positions, then return them as a batch. The LSP client handles applying them.
- **Forgetting to handle multi-line statements:** A statement that spans multiple lines (e.g., a long IF/THEN) should have continuation lines indented beyond the base level, but in v1, only the statement-start lines need AST-correct indentation.
- **Modifying text inside strings/comments:** Even when fixing indentation, the content inside quoted strings and block comments must not be altered.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Position/Range construction | Manual line/character math | nodeToRange() from position.ts + LSP Range/Position types | Established utility, handles encoding |
| AST node type identification | String comparisons scattered in code | NODE_TYPES constants from node-types.ts | Anti-pattern 4 from codebase: ALL node type strings referenced from centralized constants |
| Node traversal | Custom tree walker for every feature | findNodesByType() from ast-helpers.ts | Existing utility, handles recursive walk |
| Document text access | File system reads | documents.get(uri).getText() | TextDocuments manager tracks live document state |

**Key insight:** The formatter is a pure function (rootNode + text + FormattingOptions) => TextEdit[]. No side effects, no state mutation, easily testable with inline SAS code strings -- same pattern as diagnostics and code-actions.

## Common Pitfalls

### Pitfall 1: CARDS/DATALINES Data Corruption
**What goes wrong:** Formatting inside CARDS/DATALINES blocks changes whitespace in data rows, corrupting CSV-style or fixed-width data.
**Why it happens:** The formatter sees text inside data_step and tries to indent it like code.
**How to avoid:** Detect cards_statement and cards4_statement nodes by their AST type. Collect their line ranges into a "verbatim lines" set and skip those lines during both indentation and alignment passes.
**Warning signs:** Any test case involving CARDS or DATALINES where formatted output differs from input inside the data block.

### Pitfall 2: Equals-Sign Alignment Breaking Inside Macros
**What goes wrong:** Aligning `=` signs inside macro bodies produces misleading alignment when `%IF/%THEN` conditionally executes assignment groups.
**Why it happens:** Macro bodies can contain conditional logic where the alignment of assignments on different branches is semantically misleading.
**How to avoid:** D-06 explicitly skips alignment inside macro_definition nodes. Check parent chain before aligning.
**Warning signs:** Assignment groups inside `%MACRO ... %MEND` blocks getting reformatted.

### Pitfall 3: Multi-Statement Line Indentation
**What goes wrong:** SAS allows multiple statements on one line (`x=1; y=2;`). The formatter tries to apply different indentation to different parts of the same line.
**Why it happens:** Line-level indentation model assumes one statement per line.
**How to avoid:** Compute indent based on the first statement on each line. If a line has multiple statements, apply the indent of the first one. In v1, this is acceptable because the formatter targets whole-line indentation.
**Warning signs:** Lines with multiple semicolons getting split or mangled.

### Pitfall 4: ERROR Node Handling
**What goes wrong:** The parse tree contains ERROR nodes for malformed code. The formatter crashes or produces nonsensical indentation when walking ERROR subtrees.
**Why it happens:** Syntax errors cause tree-sitter to produce ERROR nodes that may not have the expected child structure.
**How to avoid:** When walking the tree for indentation, skip ERROR nodes and their children. Only indent based on valid block nodes. If the root has ERROR children, still process the valid siblings.
**Warning signs:** Formatter throwing exceptions on files with syntax errors.

### Pitfall 5: TextEdit Ordering and Overlap
**What goes wrong:** Two TextEdits overlap (indentation edit and alignment edit affect the same line), causing undefined behavior in the editor.
**Why it happens:** The equals-sign alignment pass adds padding spaces, while the indent pass changes leading spaces.
**How to avoid:** Apply indentation edits first to compute the "post-indent" text, then compute alignment against the post-indent text. Alternatively, merge the two operations: compute target indent for each line AND alignment offset, producing a single replacement for each changed line.
**Warning signs:** Edits that start at the same position but have different replacement text.

### Pitfall 6: proc_step Closing Delimiter Ambiguity
**What goes wrong:** PROC steps end with either `run;` or `quit;`. The formatter incorrectly handles `quit;` as not closing the step.
**Why it happens:** Some formatters hard-code "run" as the closing keyword.
**How to avoid:** The grammar handles this -- proc_step's rule accepts `choice(run, quit)`. The AST node boundary (endPosition) already accounts for both. Walk the AST, not the keywords.
**Warning signs:** Code after `quit;` being over-indented inside a PROC SQL block.

## Code Examples

### LSP Formatting Handler Registration
```typescript
// In server.ts capabilities object (D-12):
const result: InitializeResult = {
  capabilities: {
    // ... existing capabilities ...
    documentFormattingProvider: true,
  },
};

// Handler registration (follows existing pattern):
connection.onDocumentFormatting((params) =>
  handleFormat(params, documents, parser!)
);
```

### FormattingOptions Interface (verified from vscode-languageserver-types)
```typescript
// Source: vscode-languageserver-types/lib/esm/main.d.ts lines 2310-2341
interface FormattingOptions {
  tabSize: uinteger;       // D-10: use this for indent width, fallback 2
  insertSpaces: boolean;   // D-11: should always be true for SAS, but respect it
  trimTrailingWhitespace?: boolean;
  insertFinalNewline?: boolean;
  trimFinalNewlines?: boolean;
}
```

### DocumentFormattingParams (verified from vscode-languageserver-protocol)
```typescript
// Source: vscode-languageserver-protocol/lib/common/protocol.d.ts lines 2833-2842
interface DocumentFormattingParams extends WorkDoneProgressParams {
  textDocument: TextDocumentIdentifier;  // has .uri
  options: FormattingOptions;            // has .tabSize, .insertSpaces
}
// Handler signature: returns TextEdit[] | null
```

### Indentation Node Detection (same as indents.scm)
```typescript
// These are the EXACT node types from indents.scm and D-01:
const INDENT_NODE_TYPES = new Set([
  NODE_TYPES.data_step,       // data_step
  NODE_TYPES.proc_step,       // proc_step
  NODE_TYPES.macro_definition, // macro_definition
  NODE_TYPES.do_block,        // do_block
  NODE_TYPES.macro_do_block,  // macro_do_block
]);
```

### Assignment Statement Structure (from node-types.json)
```typescript
// Source: tree-sitter-sas/src/node-types.json
// assignment_statement has fields:
//   target: identifier (the variable being assigned)
//   value: expression (the right-hand side)
// The '=' operator is an anonymous node between target and value.
// To align equals signs: find the column position of the '=' token
// between target and value for each assignment_statement in a contiguous group.
```

### CARDS/DATALINES Node Structure (from grammar.js)
```typescript
// cards_statement: seq('cards'|'datalines', ';', _cards_block)
// cards4_statement: seq('cards4'|'datalines4', ';', _cards4_block)
// The _cards_block/_cards4_block are external scanner tokens --
// they are anonymous (named: false) but their PARENT cards_statement/cards4_statement
// are named nodes with startPosition/endPosition that cover the entire block.
// Detection: findNodesByType(root, "cards_statement") and
//            findNodesByType(root, "cards4_statement")
// [VERIFIED: grammar.js lines 749-760, node-types.json cards_statement/cards4_statement]
```

### Existing Test Pattern (from diagnostics.test.ts)
```typescript
// Source: lsp-server/tests/diagnostics.test.ts
import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Formatting tests (FMT-01)", () => {
  let parser: Parser;
  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });
  // Tests follow: parse inline SAS, call formatter, assert TextEdit output
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| LSP v3.0 formatting | LSP v3.15+ FormattingOptions with trimTrailingWhitespace, insertFinalNewline, trimFinalNewlines | LSP 3.15.0 | D-09 says do NOT use these extras in v1; only tabSize and insertSpaces |
| Server-side formatting only | Server-side + client-side formatting (Zed can do both) | Ongoing | D-12 uses server-side (LSP provider). Zed invokes it via textDocument/formatting |

**Deprecated/outdated:**
- None relevant -- formatting API has been stable since LSP 3.0.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Direct recursive descent is simpler than tree-sitter queries for "count nesting depth at each line" | Architecture Patterns | Low -- both approaches work; queries would be slightly more complex to set up but equivalent |
| A2 | The grammar does not produce anonymous `_cards_block`/`_cards4_block` nodes that would need separate detection (they are external scanner internals) | Code Examples | Low -- the parent cards_statement/cards4_statement nodes have clear boundaries |
| A3 | SAS statements are always semicolon-terminated, meaning "lines with a statement" can be reliably identified by finding statement nodes in the AST | Architecture Patterns | Low -- confirmed by grammar structure; all statement rules end with `;` |
| A4 | The `assignment_statement` node's anonymous `=` token position can be found by iterating children between the `target` field child and the `value` field child | Code Examples | Medium -- need to verify the exact child structure; the `=` may be childForFieldName("operator") in a binary_expression, or it may be a literal between target and value in assignment_statement |

## Open Questions

1. **Assignment statement `=` token location**
   - What we know: assignment_statement has `target` (identifier) and `value` (expression) fields. The `=` is an anonymous node between them.
   - What's unclear: The exact child index of `=` in the assignment_statement node's children array -- it may be at a predictable position or require iteration.
   - Recommendation: During implementation, parse a simple assignment (`x = 1;`) and inspect the node's children array to find the `=` token position. Log the result.

2. **How to handle the `proc_step` body boundary for indentation**
   - What we know: `proc_step` contains `proc_body` as a field, and proc_body contains all the statements. The `proc` keyword line and the `run;`/`quit;` line should NOT be indented, but everything between them should.
   - What's unclear: Whether the `proc_body` node's start line is on the same line as `proc` (it likely starts on the next line after the `;`).
   - Recommendation: Parse a PROC step and inspect node positions. The proc_body node's start position should be after the opening `;`.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | LSP server runtime | Yes | -- | -- |
| web-tree-sitter WASM | Parse tree access | Yes | 0.26.8 | -- |
| vitest | Test runner | Yes | 3.1.0 | -- |
| tree-sitter-sas.wasm | Grammar | Yes (in lsp-server/grammars/) | Built in Phase 1 | -- |

**Missing dependencies with no fallback:** None.

**Missing dependencies with fallback:** None.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 3.1.0 |
| Config file | lsp-server/vitest.config.ts |
| Quick run command | `cd lsp-server && npx vitest run tests/formatting.test.ts --reporter=verbose` |
| Full suite command | `cd lsp-server && npx vitest run --reporter=verbose` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FMT-01 | DATA step indentation (nested DO/END) | unit | `npx vitest run tests/formatting.test.ts -t "DATA step"` | Wave 0 |
| FMT-01 | PROC step indentation | unit | `npx vitest run tests/formatting.test.ts -t "PROC step"` | Wave 0 |
| FMT-01 | Macro definition indentation | unit | `npx vitest run tests/formatting.test.ts -t "macro"` | Wave 0 |
| FMT-01 | Nested DATA + DO indentation | unit | `npx vitest run tests/formatting.test.ts -t "nested"` | Wave 0 |
| FMT-01 | Equals-sign alignment in DATA step | unit | `npx vitest run tests/formatting.test.ts -t "alignment"` | Wave 0 |
| FMT-01 | CARDS/DATALINES content preserved verbatim | unit | `npx vitest run tests/formatting.test.ts -t "CARDS"` | Wave 0 |
| FMT-01 | Blank line preservation | unit | `npx vitest run tests/formatting.test.ts -t "blank"` | Wave 0 |
| FMT-01 | tabSize from FormattingOptions respected | unit | `npx vitest run tests/formatting.test.ts -t "tabSize"` | Wave 0 |
| FMT-01 | ERROR nodes do not crash formatter | unit | `npx vitest run tests/formatting.test.ts -t "ERROR"` | Wave 0 |
| FMT-01 | No alignment inside macro definitions | unit | `npx vitest run tests/formatting.test.ts -t "macro alignment"` | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd lsp-server && npx vitest run tests/formatting.test.ts --reporter=verbose`
- **Per wave merge:** `cd lsp-server && npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `lsp-server/tests/formatting.test.ts` -- covers all FMT-01 behaviors listed above

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | LSP server has no authentication |
| V3 Session Management | no | No sessions |
| V4 Access Control | no | No user-scoped data access |
| V5 Input Validation | yes | FormattingOptions.tabSize must be validated (positive integer, reasonable upper bound) |
| V6 Cryptography | no | No crypto |

### Known Threat Patterns for SAS LSP Formatting

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Malicious FormattingOptions (tabSize = 999999) | Denial of Service | Clamp tabSize to reasonable range (1-8), fall back to 2 |
| Deeply nested AST causing stack overflow | Denial of Service | Recursive descent with depth limit, or iterative stack-based walker |

## Sources

### Primary (HIGH confidence)
- `D:/Work/MIC/lsp-server/node_modules/vscode-languageserver/lib/common/server.d.ts` -- onDocumentFormatting handler signature
- `D:/Work/MIC/lsp-server/node_modules/vscode-languageserver-protocol/lib/common/protocol.d.ts` -- DocumentFormattingParams interface (lines 2833-2859)
- `D:/Work/MIC/lsp-server/node_modules/vscode-languageserver-types/lib/esm/main.d.ts` -- FormattingOptions interface (lines 2310-2341)
- `D:/Work/MIC/lsp-server/src/server.ts` -- Server capability registration pattern, parser instance
- `D:/Work/MIC/lsp-server/src/documents.ts` -- TextDocuments manager, document text access
- `D:/Work/MIC/lsp-server/src/analysis/ast-helpers.ts` -- findNodesByType utility
- `D:/Work/MIC/lsp-server/src/analysis/node-types.ts` -- Centralized NODE_TYPES constants
- `D:/Work/MIC/tree-sitter-sas/src/node-types.json` -- Complete AST node catalog
- `D:/Work/MIC/tree-sitter-sas/grammar.js` -- Grammar rules (data_step, proc_step, do_block, cards_statement)
- `D:/Work/MIC/languages/sas/indents.scm` -- Indentation node definitions
- Context7: /microsoft/vscode-languageserver-node -- server initialization with documentFormattingProvider

### Secondary (MEDIUM confidence)
- `D:/Work/MIC/lsp-server/tests/diagnostics.test.ts` -- Established test pattern (vitest + web-tree-sitter WASM)
- `D:/Work/MIC/lsp-server/package.json` -- Dependency versions confirmed

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in package.json, verified via node_modules type definitions
- Architecture: HIGH - Follows established module-per-feature pattern; LSP formatting API verified from type definitions
- Pitfalls: HIGH - Derived from grammar analysis (CARDS/DATALINES external scanner), node-types.json (assignment_statement fields), and SAS language knowledge
- Equals-sign alignment: MEDIUM - Node structure verified from node-types.json but exact `=` token position in children array needs runtime verification

**Research date:** 2026-04-26
**Valid until:** 2026-05-26 (stable -- no new dependencies, LSP protocol is mature)
