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
 * Convert a UTF-16 code-unit offset within a line (as reported by
 * `web-tree-sitter` on JavaScript strings) to a UTF-8 byte offset (used when a
 * client negotiates `utf-8` position encoding).
 */
export function utf16ColToUtf8(lineText: string, utf16Col: number): number {
  if (utf16Col <= 0) return 0;
  const clamped = Math.min(utf16Col, lineText.length);

  let isAscii = true;
  for (let i = 0; i < clamped; i++) {
    if (lineText.charCodeAt(i) >= 0x80) {
      isAscii = false;
      break;
    }
  }
  if (isAscii) return clamped;

  return Buffer.byteLength(lineText.slice(0, clamped), "utf8");
}

/**
 * Convert a tree-sitter SyntaxNode to an LSP Range.
 * `web-tree-sitter` natively reports columns in UTF-16 code units; when the
 * client negotiated `utf-8` and `sourceText` is supplied, columns are converted
 * to UTF-8 byte offsets.
 */
export function nodeToRange(node: SyntaxNode, sourceText?: string): LspRange {
  const lines = sourceText !== undefined && negotiatedEncoding === "utf-8"
    ? sourceText.split(/\r?\n/)
    : undefined;
  return {
    start: tsPointToLsp(node.startPosition, lines),
    end: tsPointToLsp(node.endPosition, lines),
  };
}

export function tsPointToLsp(
  point: { row: number; column: number },
  linesOrText?: string[] | string,
): LspPosition {
  if (negotiatedEncoding === "utf-8" && linesOrText !== undefined) {
    const lineText = Array.isArray(linesOrText)
      ? linesOrText[point.row]
      : linesOrText.split(/\r?\n/)[point.row];
    if (lineText !== undefined) {
      return {
        line: point.row,
        character: utf16ColToUtf8(lineText, point.column),
      };
    }
  }
  return {
    line: point.row,
    character: point.column,
  };
}
