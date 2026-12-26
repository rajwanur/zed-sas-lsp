/**
 * Formatting engine for SAS documents.
 * Per FMT-01: AST-based indentation and equals-sign alignment.
 */
import type {
  DocumentFormattingParams,
  DocumentRangeFormattingParams,
  TextEdit,
  TextDocuments,
  TextDocument,
} from "vscode-languageserver/node.js";
import type { Parser, Node as SyntaxNode } from "web-tree-sitter";
import { NODE_TYPES } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";

/** Node types that trigger indentation (matching indents.scm). */
const INDENT_NODE_TYPES: Set<string> = new Set([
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
  NODE_TYPES.rsubmit_block,
  NODE_TYPES.submit_block,
  NODE_TYPES.ds2_block,
  NODE_TYPES.iml_module_block,
]);

/** Closing token types whose line aligns with the opening block's depth. */
const CLOSING_TOKENS: Set<string> = new Set([
  "run",
  "quit",
  "end",
  "%end",
  "%mend",
  "endsub",
  "endcomp",
  "endgraph",
  "endlayout",
  "enddiscreteattrmap",
  "endrangeattrmap",
  "endcell",
  "endcellheader",
  "endsidebar",
  "endcolumnaxes",
  "endrowaxes",
  "endinnermargin",
  "endrsubmit",
  "endsubmit",
  "enddata",
  "endpackage",
  "endthread",
  "finish",
  ";",
]);

/** Maximum nesting depth to prevent stack overflow (T-06-02). */
const MAX_DEPTH = 50;

function clampTabSize(tabSize: number | undefined): number {
  if (!tabSize || tabSize <= 0 || !Number.isFinite(tabSize)) return 2;
  return Math.min(Math.max(Math.round(tabSize), 1), 8);
}

function getLeadingSpaces(line: string): number {
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === " ") count++;
    else break;
  }
  return count;
}

/**
 * Compute full-document formatting edits (indentation + alignment).
 */
function formatDocumentAllEdits(
  doc: TextDocument,
  parser: Parser,
  tabSizeOpt?: number,
): TextEdit[] | null {
  const text = doc.getText();
  const tree = parser.parse(text);
  if (!tree) return null;

  const tabSize = clampTabSize(tabSizeOpt);
  const indentEdits = computeIndentEdits(tree.rootNode, text, tabSize);
  return computeAlignmentEdits(tree.rootNode, text, indentEdits, tabSize);
}

/**
 * Per D-12, D-07, D-10, D-11: Main document formatting handler.
 */
export function handleFormat(
  params: DocumentFormattingParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): TextEdit[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  return formatDocumentAllEdits(doc, parser, params.options?.tabSize);
}

/**
 * textDocument/rangeFormatting handler — computes full-document AST formatting
 * and scopes edits to lines within `[params.range.start.line, params.range.end.line]`.
 */
export function handleRangeFormat(
  params: DocumentRangeFormattingParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): TextEdit[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  const allEdits = formatDocumentAllEdits(doc, parser, params.options?.tabSize);
  if (!allEdits) return null;

  const startLine = params.range.start.line;
  const endLine = params.range.end.line;
  return allEdits.filter(
    e => e.range.start.line >= startLine && e.range.start.line <= endLine,
  );
}

/**
 * Collect line ranges inside CARDS/DATALINES blocks (per D-13).
 */
export function collectVerbatimRanges(rootNode: SyntaxNode): Set<number> {
  const ranges = new Set<number>();
  const cardsNodes = findNodesByType(rootNode, NODE_TYPES.cards_statement);
  const cards4Nodes = findNodesByType(rootNode, NODE_TYPES.cards4_statement);
  for (const node of [...cardsNodes, ...cards4Nodes]) {
    for (let line = node.startPosition.row; line <= node.endPosition.row; line++) {
      ranges.add(line);
    }
  }
  const submitBlocks = findNodesByType(rootNode, NODE_TYPES.submit_block);
  for (const sub of submitBlocks) {
    const emb = sub.childForFieldName("body");
    if (!emb) continue;
    const endToken = sub.children.find(c => !c.isNamed && c.type.toLowerCase() === "endsubmit");
    const startLine = emb.startPosition.row === sub.startPosition.row ? emb.startPosition.row + 1 : emb.startPosition.row;
    const endLine = endToken && emb.endPosition.row === endToken.startPosition.row ? emb.endPosition.row - 1 : emb.endPosition.row;
    for (let line = startLine; line <= endLine; line++) {
      ranges.add(line);
    }
  }
  return ranges;
}

/**
 * Compute indentation TextEdits from AST walk.
 */
export function computeIndentEdits(
  rootNode: SyntaxNode,
  text: string,
  tabSize: number,
): TextEdit[] {
  tabSize = clampTabSize(tabSize);
  const lines = text.split(/\r?\n/);
  const indentMap = new Map<number, number>();
  const verbatimRanges = collectVerbatimRanges(rootNode);

  walkForIndent(rootNode, 0, indentMap, verbatimRanges);

  const edits: TextEdit[] = [];
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    if (verbatimRanges.has(lineIdx)) continue;

    const depth = indentMap.get(lineIdx) ?? 0;
    const targetSpaces = depth * tabSize;
    const currentSpaces = getLeadingSpaces(lines[lineIdx]);
    const lineContent = lines[lineIdx];

    if (lineContent.trim().length === 0) continue;

    if (currentSpaces !== targetSpaces) {
      edits.push({
        range: {
          start: { line: lineIdx, character: 0 },
          end: { line: lineIdx, character: currentSpaces },
        },
        newText: " ".repeat(targetSpaces),
      });
    }
  }

  return edits;
}

function walkForIndent(
  node: SyntaxNode,
  depth: number,
  indentMap: Map<number, number>,
  verbatimRanges: Set<number>,
): void {
  if (depth > MAX_DEPTH) return;

  for (const child of node.children) {
    if (child.type === "ERROR") continue;

    if (INDENT_NODE_TYPES.has(child.type)) {
      processIndentBlock(child, depth, indentMap, verbatimRanges);
    } else {
      walkForIndent(child, depth, indentMap, verbatimRanges);
    }
  }
}

function processIndentBlock(
  block: SyntaxNode,
  depth: number,
  indentMap: Map<number, number>,
  verbatimRanges: Set<number>,
): void {
  const openLine = block.startPosition.row;
  if (!verbatimRanges.has(openLine)) {
    indentMap.set(openLine, depth);
  }

  const closeLine = block.endPosition.row;
  if (closeLine !== openLine && !verbatimRanges.has(closeLine)) {
    indentMap.set(closeLine, depth);
  }

  for (const child of block.children) {
    if (child.type === "ERROR") continue;

    const childStartLine = child.startPosition.row;
    const childEndLine = child.endPosition.row;

    if (childStartLine === openLine && childEndLine === openLine) continue;

    const isClosingChild =
      childEndLine === closeLine &&
      childStartLine === closeLine &&
      CLOSING_TOKENS.has(child.type);

    if (isClosingChild) continue;

    if (childStartLine === openLine && childEndLine > openLine) {
      for (let line = openLine + 1; line <= childEndLine; line++) {
        if (line < closeLine && !verbatimRanges.has(line)) {
          indentMap.set(line, depth + 1);
        }
      }
    } else if (childStartLine > openLine && childStartLine < closeLine) {
      if (!verbatimRanges.has(childStartLine)) {
        indentMap.set(childStartLine, depth + 1);
      }
    } else if (childStartLine >= openLine && childEndLine <= closeLine) {
      for (let line = childStartLine; line <= Math.min(childEndLine, closeLine); line++) {
        if (line === openLine || line === closeLine) continue;
        if (!verbatimRanges.has(line)) {
          indentMap.set(line, depth + 1);
        }
      }
    }

    if (INDENT_NODE_TYPES.has(child.type)) {
      processIndentBlock(child, depth + 1, indentMap, verbatimRanges);
    } else {
      walkForIndent(child, depth + 1, indentMap, verbatimRanges);
    }
  }
}

/**
 * Compute equals-sign alignment edits, merged with indentation edits.
 */
export function computeAlignmentEdits(
  rootNode: SyntaxNode,
  text: string,
  indentEdits: TextEdit[],
  _tabSize: number,
): TextEdit[] {
  const lines = text.split(/\r?\n/);

  const indentAdjustments = new Map<number, number>();
  for (const edit of indentEdits) {
    indentAdjustments.set(edit.range.start.line, edit.newText.length);
  }

  const allAssignments = findNodesByType(rootNode, NODE_TYPES.assignment_statement);
  const dataStepAssignments = allAssignments.filter(node => !isInsideMacroDefinition(node));
  const groups = groupContiguousAssignments(dataStepAssignments);

  const alignmentEdits: TextEdit[] = [];
  const alignedLines = new Set<number>();

  for (const group of groups) {
    if (group.length < 2) continue;

    const eqPositions: Array<{
      node: SyntaxNode;
      eqCol: number;
      line: number;
    }> = [];

    for (const node of group) {
      const eqToken = findEqualsToken(node);
      if (!eqToken) continue;

      const line = eqToken.startPosition.row;
      const origEqCol = eqToken.startPosition.column;
      const indentAdj = indentAdjustments.get(line);
      let adjustedEqCol = origEqCol;
      if (indentAdj !== undefined) {
        const origIndent = getLeadingSpaces(lines[line]);
        adjustedEqCol = indentAdj + (origEqCol - origIndent);
      }

      eqPositions.push({ node, eqCol: adjustedEqCol, line });
    }

    if (eqPositions.length < 2) continue;

    const targetCol = Math.max(...eqPositions.map(p => p.eqCol));

    for (const pos of eqPositions) {
      if (pos.eqCol < targetCol) {
        const paddingNeeded = targetCol - pos.eqCol;
        const eqToken = findEqualsToken(pos.node)!;
        const eqLine = eqToken.startPosition.row;

        const indentAdj = indentAdjustments.get(eqLine);
        const origIndent = getLeadingSpaces(lines[eqLine]);
        const finalIndent = indentAdj !== undefined ? indentAdj : origIndent;
        const eqCol = eqToken.startPosition.column;

        alignmentEdits.push({
          range: {
            start: { line: eqLine, character: 0 },
            end: { line: eqLine, character: eqCol + 1 },
          },
          newText:
            " ".repeat(finalIndent) +
            lines[eqLine].substring(origIndent, eqCol) +
            " ".repeat(paddingNeeded) +
            "=",
        });
        alignedLines.add(eqLine);
      }
    }
  }

  const mergedEdits: TextEdit[] = [];
  for (const edit of indentEdits) {
    if (alignedLines.has(edit.range.start.line)) continue;
    mergedEdits.push(edit);
  }
  mergedEdits.push(...alignmentEdits);

  return mergedEdits;
}

function findEqualsToken(node: SyntaxNode): SyntaxNode | null {
  for (const child of node.children) {
    if (child.type === "=") return child;
  }
  return null;
}

function isInsideMacroDefinition(node: SyntaxNode): boolean {
  let current: SyntaxNode | null = node.parent;
  while (current) {
    if (current.type === NODE_TYPES.macro_definition) return true;
    current = current.parent;
  }
  return false;
}

function groupContiguousAssignments(assignments: SyntaxNode[]): SyntaxNode[][] {
  if (assignments.length === 0) return [];

  const parentGroups = new Map<number, { parent: SyntaxNode; nodes: SyntaxNode[] }>();
  for (const node of assignments) {
    const parent = node.parent;
    if (!parent) continue;
    const parentId = parent.id as number;
    if (!parentGroups.has(parentId)) {
      parentGroups.set(parentId, { parent, nodes: [] });
    }
    parentGroups.get(parentId)!.nodes.push(node);
  }

  const result: SyntaxNode[][] = [];

  for (const { parent, nodes } of parentGroups.values()) {
    nodes.sort((a, b) => a.startIndex - b.startIndex);
    let currentGroup: SyntaxNode[] = [nodes[0]];

    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];

      if (!hasNonAssignmentSiblingBetween(parent, prev, curr)) {
        currentGroup.push(curr);
      } else {
        if (currentGroup.length >= 2) result.push(currentGroup);
        currentGroup = [curr];
      }
    }
    if (currentGroup.length >= 2) result.push(currentGroup);
  }

  return result;
}

function hasNonAssignmentSiblingBetween(
  parent: SyntaxNode,
  prev: SyntaxNode,
  curr: SyntaxNode,
): boolean {
  const prevStart = prev.startIndex;
  const currStart = curr.startIndex;

  for (const child of parent.children) {
    if (child.startIndex > prevStart && child.startIndex < currStart) {
      if (child.type !== NODE_TYPES.assignment_statement) {
        return true;
      }
    }
  }
  return false;
}
