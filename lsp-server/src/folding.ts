import {
  FoldingRange,
  FoldingRangeKind,
  type FoldingRangeParams,
  type TextDocuments,
  type TextDocument,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { NODE_TYPES } from "./analysis/node-types.js";
import { withDocTree, type ParseSource } from "./document-store.js";

const FOLDABLE_BLOCK_TYPES: ReadonlySet<string> = new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.do_block,
  NODE_TYPES.macro_do_block,
  NODE_TYPES.select_statement,
  NODE_TYPES.fcmp_function_block,
  NODE_TYPES.fcmp_subroutine_block,
  NODE_TYPES.gtl_define_block,
  NODE_TYPES.gtl_begingraph_block,
  NODE_TYPES.gtl_layout_block,
  NODE_TYPES.gtl_attrmap_block,
  NODE_TYPES.gtl_container_block,
  NODE_TYPES.template_define_block,
  NODE_TYPES.report_compute_statement,
  NODE_TYPES.ds2_block,
  NODE_TYPES.submit_block,
  NODE_TYPES.rsubmit_block,
  NODE_TYPES.iml_module_block,
]);

const FOLDABLE_COMMENT_TYPES: ReadonlySet<string> = new Set([
  NODE_TYPES.block_comment,
  NODE_TYPES.macro_comment,
]);

const REGION_START_RE = /^\s*(?:\/\*|%\*|\*)\s*#?region\b/i;
const REGION_END_RE = /^\s*(?:\/\*|%\*|\*)\s*#?endregion\b/i;

/**
 * Compute LSP FoldingRanges from AST structural blocks, multi-line comments,
 * and custom `#region` / `#endregion` comment markers.
 */
export function computeFoldingRanges(rootNode: SyntaxNode, text: string): FoldingRange[] {
  const ranges: FoldingRange[] = [];
  const seen = new Set<string>();

  const pushRange = (startLine: number, endLine: number, kind?: FoldingRangeKind): void => {
    if (endLine <= startLine) return;
    const key = `${startLine}:${endLine}:${kind ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    ranges.push(kind ? { startLine, endLine, kind } : { startLine, endLine });
  };

  function walk(node: SyntaxNode): void {
    if (FOLDABLE_BLOCK_TYPES.has(node.type)) {
      pushRange(node.startPosition.row, node.endPosition.row);
    } else if (FOLDABLE_COMMENT_TYPES.has(node.type)) {
      pushRange(node.startPosition.row, node.endPosition.row, FoldingRangeKind.Comment);
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(rootNode);

  // Custom #region / #endregion comment folding (matches upstream vscode-sas-extension)
  const lines = text.split(/\r?\n/);
  const regionStack: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (REGION_START_RE.test(line)) {
      regionStack.push(i);
    } else if (REGION_END_RE.test(line) && regionStack.length > 0) {
      const start = regionStack.pop()!;
      pushRange(start, i, FoldingRangeKind.Region);
    }
  }

  ranges.sort((a, b) => a.startLine - b.startLine || a.endLine - b.endLine);
  return ranges;
}

export function handleFoldingRanges(
  params: FoldingRangeParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): FoldingRange[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  return withDocTree(doc, parseSource, (tree) =>
    computeFoldingRanges(tree.rootNode, text),
  );
}
