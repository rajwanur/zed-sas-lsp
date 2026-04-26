/**
 * Formatting engine for SAS documents.
 * Per FMT-01: AST-based indentation and equals-sign alignment.
 */
import type {
  DocumentFormattingParams,
  TextEdit,
  Range,
  Position,
  TextDocuments,
  TextDocument,
} from "vscode-languageserver/node.js";
import type { Parser, Node as SyntaxNode } from "web-tree-sitter";
import { NODE_TYPES } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";

/** Node types that trigger indentation (per D-01, matching indents.scm) */
const INDENT_NODE_TYPES = new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.do_block,
  NODE_TYPES.macro_do_block,
]);

/** Maximum nesting depth to prevent stack overflow (T-06-02) */
const MAX_DEPTH = 50;

/**
 * Per D-12, D-07, D-10, D-11: Main formatting handler.
 */
export function handleFormat(
  params: DocumentFormattingParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): TextEdit[] | null {
  // Stub: not yet implemented
  return null;
}

/**
 * Compute indentation TextEdits from AST walk.
 */
export function computeIndentEdits(
  rootNode: SyntaxNode,
  text: string,
  tabSize: number
): TextEdit[] {
  // Stub: not yet implemented
  return [];
}

/**
 * Compute equals-sign alignment edits, merged with indentation edits.
 */
export function computeAlignmentEdits(
  rootNode: SyntaxNode,
  text: string,
  indentEdits: TextEdit[],
  tabSize: number
): TextEdit[] {
  // Stub: not yet implemented
  return [];
}

/**
 * Collect line ranges inside CARDS/DATALINES blocks (per D-13).
 */
export function collectVerbatimRanges(rootNode: SyntaxNode): Set<number> {
  // Stub: not yet implemented
  return new Set();
}
