import type { Diagnostic, DiagnosticSeverity } from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { nodeToRange } from "./utils/position.js";
import { DIAGNOSTIC_CODES } from "./analysis/node-types.js";

/**
 * Derive a user-friendly error message from a tree-sitter node.
 * Per D-08: MISSING nodes get specific messages based on expected symbol.
 * ERROR nodes get a generic fallback message.
 */
function deriveErrorMessage(node: SyntaxNode): string {
  if (node.isMissing) {
    const type = node.type;
    if (type === ";") return "Missing semicolon";
    if (type === "run") return "Missing RUN statement";
    if (type === "quit") return "Missing QUIT statement";
    if (type === "end") return "Missing END";
    if (type === "%end") return "Missing %END";
    if (type === "%mend") return "Missing %MEND";
    if (type === "identifier") return "Missing identifier";
    return `Missing ${type}`;
  }
  // Per D-08: Generic ERROR fallback
  return "Syntax error: unexpected construct";
}

/**
 * Derive a diagnostic code from a tree-sitter node.
 * Maps specific MISSING node types to targeted codes,
 * falls back to generic codes for unknown types.
 */
function deriveDiagnosticCode(node: SyntaxNode): string {
  if (node.isMissing) {
    if (node.type === ";") return DIAGNOSTIC_CODES.MISSING_SEMICOLON;
    if (node.type === "end") return DIAGNOSTIC_CODES.MISSING_END;
    if (node.type === "run") return DIAGNOSTIC_CODES.MISSING_RUN;
    if (node.type === "quit") return DIAGNOSTIC_CODES.MISSING_QUIT;
    return DIAGNOSTIC_CODES.UNCLOSED_CONSTRUCT;
  }
  return DIAGNOSTIC_CODES.SYNTAX_ERROR;
}

/**
 * Collect syntax error diagnostics from a tree-sitter parse tree.
 *
 * Per D-06: Walks the tree to find ERROR and MISSING nodes, mapping each
 * to an LSP Diagnostic with Error severity and a user-friendly message.
 *
 * Per D-07: Suppresses cascading errors -- when an ERROR node is found,
 * its children are NOT walked. Only the outermost error per subtree is reported.
 */
/**
 * Detect whether an ERROR node is the result of a keyword-prefix mis-tokenization
 * rather than a genuine syntax error.
 *
 * The SAS grammar does not use tree-sitter's `word` reserved-word mechanism, so
 * keyword regexes prefix-match: an assignment like `dow = dayofweek;` lexes as
 * `do` (keyword) + `w` (identifier), and the parser, committing to a DO block,
 * collapses the statement into an ERROR node whose leading child is the bare
 * keyword token. The signature is: the ERROR's first child is an anonymous
 * statement/control keyword (do/if/set/...) that is immediately adjacent (no
 * whitespace gap) to a following identifier-like token -- i.e. the two were one
 * identifier that got split. Such ERROR nodes are false positives (the source is
 * valid SAS) and should not be reported as syntax errors.
 */
const PREFIX_SPLIT_KEYWORDS = new Set([
  "do", "if", "set", "merge", "input", "array", "output", "length", "format",
  "keep", "drop", "retain", "by", "run", "label", "attrib", "call", "return",
  "goto", "select", "else", "end", "then", "while", "until", "to",
]);

function isPrefixSplitError(node: SyntaxNode): boolean {
  const children = node.children;
  if (children.length < 2) return false;
  const first = children[0];
  const second = children[1];
  // The leading keyword is an anonymous (non-named) token whose text is a known
  // statement/control keyword.
  if (first.isNamed) return false;
  const kw = first.text.toLowerCase();
  if (!PREFIX_SPLIT_KEYWORDS.has(kw)) return false;
  // Immediately adjacent (same row, zero column gap) to the next token. When a
  // keyword like `if` is split off the front of `iff`, the next token (`f`,
  // `binary_expression "f = 2"`, etc.) starts at the keyword's end column with
  // no whitespace between them -- the two were one identifier. A real keyword
  // statement is always followed by whitespace (or `;`) before its next token.
  const sameRow = first.endPosition.row === second.startPosition.row;
  const adjacent = first.endPosition.column === second.startPosition.column;
  if (!sameRow || !adjacent) return false;
  // Confirm the next token begins with an identifier character (the tail of the
  // split identifier). The next token may itself be a named node (identifier,
  // binary_expression, expression) whose text starts with the continuation.
  const nextStart = second.text.charAt(0);
  return /[a-zA-Z0-9_]/.test(nextStart);
}

export function collectErrors(rootNode: SyntaxNode): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  function walk(node: SyntaxNode): void {
    if (node.isError) {
      // Suppress false-positive syntax errors caused by keyword-prefix
      // mis-tokenization (e.g. `dow = 1;` lexing as `do` + `w`). The source is
      // valid SAS; only the lexer/parser mis-split the identifier.
      if (isPrefixSplitError(node)) {
        return;
      }
      diagnostics.push({
        severity: 1 as DiagnosticSeverity, // Error = 1
        range: nodeToRange(node),
        message: deriveErrorMessage(node),
        source: "sas",
        code: deriveDiagnosticCode(node),
      });
      // Per D-07: Suppress cascading -- do NOT walk children of error nodes
      return;
    }
    if (node.isMissing) {
      diagnostics.push({
        severity: 1 as DiagnosticSeverity,
        range: nodeToRange(node),
        message: deriveErrorMessage(node),
        source: "sas",
        code: deriveDiagnosticCode(node),
      });
      return;
    }
    for (const child of node.children) {
      walk(child);
    }
  }

  walk(rootNode);
  return diagnostics;
}
