import type { Position as LspPosition, Range as LspRange } from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";

export type PositionEncoding = "utf-8" | "utf-16";

let negotiatedEncoding: PositionEncoding = "utf-16";

export function setEncoding(encoding: PositionEncoding): void {
  negotiatedEncoding = encoding;
}

export function getEncoding(): PositionEncoding {
  return negotiatedEncoding;
}

/**
 * Convert a tree-sitter SyntaxNode to an LSP Range.
 *
 * Tree-sitter positions are 0-indexed (row, column).
 * LSP positions are 0-indexed (line, character).
 * For UTF-8 encoding, tree-sitter column == LSP character.
 * For UTF-16 encoding, column conversion would be needed for non-ASCII.
 */
export function nodeToRange(node: SyntaxNode): LspRange {
  return {
    start: tsPointToLsp(node.startPosition),
    end: tsPointToLsp(node.endPosition),
  };
}

function tsPointToLsp(point: { row: number; column: number }): LspPosition {
  return {
    line: point.row,
    character: point.column,
  };
}
