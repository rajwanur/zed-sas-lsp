import type {
  SelectionRange,
  SelectionRangeParams,
} from "vscode-languageserver/node.js";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { getAncestorsAtPosition } from "./analysis/ast-helpers.js";
import { lspPosToTsPoint, nodeToRange } from "./utils/position.js";
import { withDocTree, type ParseSource } from "./document-store.js";

function sameRange(
  a: SelectionRange["range"],
  b: SelectionRange["range"],
): boolean {
  return (
    a.start.line === b.start.line &&
    a.start.character === b.start.character &&
    a.end.line === b.end.line &&
    a.end.character === b.end.character
  );
}

/**
 * Build nested LSP SelectionRange chains from the deepest AST node up to `source_file`.
 */
export function handleSelectionRanges(
  params: SelectionRangeParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): SelectionRange[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  return withDocTree(doc, parseSource, (tree) => {
    const out: SelectionRange[] = [];
    for (const pos of params.positions) {
      const pt = lspPosToTsPoint(pos, text);
      const ancestors = getAncestorsAtPosition(tree.rootNode, pt.row, pt.column);
      let current: SelectionRange | undefined;
      for (let i = ancestors.length - 1; i >= 0; i--) {
        const range = nodeToRange(ancestors[i], text);
        if (current && sameRange(current.range, range)) continue;
        current = current ? { range, parent: current } : { range };
      }
      out.push(
        current ?? {
          range: { start: pos, end: pos },
        },
      );
    }
    return out;
  });
}
