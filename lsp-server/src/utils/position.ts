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
 * Convert a UTF-8 byte offset within a line (sent by a client that negotiated
 * `utf-8` position encoding, such as Zed) to a UTF-16 code-unit column for
 * querying `web-tree-sitter` positions.
 */
export function utf8ColToUtf16(lineText: string, utf8Col: number): number {
  if (utf8Col <= 0) return 0;
  let bytes = 0;
  let i = 0;
  while (i < lineText.length && bytes < utf8Col) {
    const cp = lineText.codePointAt(i)!;
    const charBytes = cp <= 0x7f ? 1 : cp <= 0x7ff ? 2 : cp <= 0xffff ? 3 : 4;
    const charUnits = cp > 0xffff ? 2 : 1;
    if (bytes + charBytes > utf8Col) break;
    bytes += charBytes;
    i += charUnits;
  }
  return i;
}

/**
 * Convert an incoming LSP Position to a `web-tree-sitter` `{ row, column }`
 * point (UTF-16 code units). Converts from UTF-8 bytes when the negotiated
 * encoding is `utf-8`.
 */
export function lspPosToTsPoint(
  position: LspPosition,
  sourceText?: string,
): { row: number; column: number } {
  if (negotiatedEncoding === "utf-8" && sourceText !== undefined) {
    const lineText = sourceText.split(/\r?\n/)[position.line];
    if (lineText !== undefined) {
      return {
        row: position.line,
        column: utf8ColToUtf16(lineText, position.character),
      };
    }
  }
  return {
    row: position.line,
    column: position.character,
  };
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
