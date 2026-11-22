import type { Diagnostic, DiagnosticSeverity } from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { nodeToRange } from "./utils/position.js";
import { DIAGNOSTIC_CODES } from "./analysis/node-types.js";

/**
 * Derive a user-friendly error message from a tree-sitter node.
 * Per D-08: MISSING nodes get specific messages based on expected symbol.
 * ERROR nodes include a concise token snippet when available.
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

  const rawSource = node.children.find(c => c.text.trim().length > 0)?.text ?? node.text;
  const collapsed = rawSource.replace(/\s+/g, " ").trim();
  const snippet = collapsed.slice(0, 24);
  if (snippet && !snippet.includes("UNEXPECTED")) {
    return `Syntax error: unexpected '${snippet}'`;
  }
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
    if (node.type === "%end" || node.type === "%mend") return DIAGNOSTIC_CODES.MISSING_MACRO_END;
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
export function collectErrors(rootNode: SyntaxNode, sourceText?: string): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  function walk(node: SyntaxNode): void {
    if (node.isError) {
      diagnostics.push({
        severity: 1 as DiagnosticSeverity, // Error = 1
        range: nodeToRange(node, sourceText),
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
        range: nodeToRange(node, sourceText),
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
