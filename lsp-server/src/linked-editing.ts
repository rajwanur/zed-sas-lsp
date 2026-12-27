import type {
  LinkedEditingRangeParams,
  LinkedEditingRanges,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { NODE_TYPES } from "./analysis/node-types.js";
import { findNodeAtPosition } from "./analysis/ast-helpers.js";
import { lspPosToTsPoint, nodeToRange } from "./utils/position.js";
import { withDocTree, type ParseSource } from "./document-store.js";

const SAS_WORD_PATTERN = "[a-zA-Z_][a-zA-Z0-9_]*";

/**
 * Synchronized editing ranges for paired SAS identifiers:
 *  - `%macro <name>` <-> `%mend <name>`
 *  - `START <mod>` <-> `FINISH <mod>` inside `PROC IML`
 */
export function computeLinkedEditingRanges(
  rootNode: SyntaxNode,
  position: { line: number; character: number },
  sourceText: string,
): LinkedEditingRanges | null {
  const pt = lspPosToTsPoint(position, sourceText);
  const node = findNodeAtPosition(rootNode, pt.row, pt.column);
  if (!node || node.type !== NODE_TYPES.identifier) return null;

  const parent = node.parent;
  if (!parent) return null;

  if (parent.type === NODE_TYPES.macro_definition) {
    const openName = parent.childForFieldName("name");
    let closeName: SyntaxNode | null = null;
    for (let i = 0; i < parent.childCount; i++) {
      const ch = parent.child(i);
      if (ch?.type === "%mend") {
        for (let j = i + 1; j < parent.childCount; j++) {
          const sib = parent.child(j);
          if (sib?.type === ";") break;
          if (sib?.type === NODE_TYPES.identifier) {
            closeName = sib;
            break;
          }
        }
        break;
      }
    }
    if (
      openName &&
      closeName &&
      openName.text.toLowerCase() === closeName.text.toLowerCase() &&
      (node.startIndex === openName.startIndex || node.startIndex === closeName.startIndex)
    ) {
      return {
        ranges: [nodeToRange(openName, sourceText), nodeToRange(closeName, sourceText)],
        wordPattern: SAS_WORD_PATTERN,
      };
    }
  }

  if (parent.type === NODE_TYPES.iml_module_block) {
    const startId = parent.children.find(c => c.type === NODE_TYPES.identifier) ?? null;
    let finishId: SyntaxNode | null = null;
    for (let i = 0; i < parent.children.length - 1; i++) {
      if (
        parent.children[i].type.toLowerCase() === "finish" &&
        parent.children[i + 1].type === NODE_TYPES.identifier
      ) {
        finishId = parent.children[i + 1];
        break;
      }
    }
    if (
      startId &&
      finishId &&
      startId.text.toLowerCase() === finishId.text.toLowerCase() &&
      (node.startIndex === startId.startIndex || node.startIndex === finishId.startIndex)
    ) {
      return {
        ranges: [nodeToRange(startId, sourceText), nodeToRange(finishId, sourceText)],
        wordPattern: SAS_WORD_PATTERN,
      };
    }
  }

  return null;
}

export function handleLinkedEditingRange(
  params: LinkedEditingRangeParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): LinkedEditingRanges | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  return withDocTree(doc, parseSource, (tree) =>
    computeLinkedEditingRanges(tree.rootNode, params.position, text),
  );
}
