import { type DocumentLink, type DocumentLinkParams } from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { URI } from "vscode-uri";
import path from "node:path";
import fs from "node:fs";
import { NODE_TYPES } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";
import { nodeToRange } from "./utils/position.js";

function unquote(raw: string): string {
  const t = raw.trim();
  if (
    t.length >= 2 &&
    ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"')))
  ) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}

/**
 * Resolve `%INCLUDE "<path>"` directives into clickable LSP DocumentLinks.
 * Checks relative to the current document directory first, then the workspace root.
 */
export function handleDocumentLinks(
  params: DocumentLinkParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
  rootUri: string,
): DocumentLink[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const tree = parser.parse(text);
  if (!tree) return null;

  const docDir = (() => {
    try {
      return path.dirname(URI.parse(params.textDocument.uri).fsPath);
    } catch {
      return "";
    }
  })();

  const rootDir = (() => {
    if (!rootUri) return "";
    try {
      return URI.parse(rootUri).fsPath;
    } catch {
      return "";
    }
  })();

  const links: DocumentLink[] = [];
  for (const inc of findNodesByType(tree.rootNode, NODE_TYPES.include_statement)) {
    for (const strNode of findNodesByType(inc, NODE_TYPES.quoted_string)) {
      const rawPath = unquote(strNode.text);
      if (!rawPath || /[&%]/.test(rawPath)) continue;

      const candidates: string[] = [];
      if (path.isAbsolute(rawPath)) {
        candidates.push(rawPath);
      } else {
        if (docDir) candidates.push(path.resolve(docDir, rawPath));
        if (rootDir && rootDir !== docDir) candidates.push(path.resolve(rootDir, rawPath));
      }

      const resolved = candidates.find(c => fs.existsSync(c)) ?? candidates[0];
      if (!resolved) continue;

      const fullRange = nodeToRange(strNode, text);
      // Highlight the inner path (excluding quotes)
      const innerRange = {
        start: { line: fullRange.start.line, character: fullRange.start.character + 1 },
        end: { line: fullRange.end.line, character: Math.max(fullRange.start.character + 1, fullRange.end.character - 1) },
      };

      links.push({
        range: innerRange,
        target: URI.file(resolved).toString(),
        tooltip: `Open ${rawPath}`,
      });
    }
  }

  return links;
}
