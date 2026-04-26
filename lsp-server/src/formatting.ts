/**
 * Formatting engine for SAS documents.
 * Per FMT-01: AST-based indentation and equals-sign alignment.
 */
import type {
  DocumentFormattingParams,
  TextEdit,
  TextDocuments,
  TextDocument,
} from "vscode-languageserver/node.js";
import type { Parser, Node as SyntaxNode } from "web-tree-sitter";
import { NODE_TYPES } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";

/** Node types that trigger indentation (per D-01, matching indents.scm) */
const INDENT_NODE_TYPES: Set<string> = new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.do_block,
  NODE_TYPES.macro_do_block,
]);

/** Maximum nesting depth to prevent stack overflow (T-06-02) */
const MAX_DEPTH = 50;

/**
 * Clamp tabSize to reasonable range (T-06-01 DoS mitigation).
 * Returns clamped value: 1-8 range, fallback 2 if 0/NaN/missing.
 */
function clampTabSize(tabSize: number | undefined): number {
  if (!tabSize || tabSize <= 0 || !Number.isFinite(tabSize)) return 2;
  return Math.min(Math.max(Math.round(tabSize), 1), 8);
}

/**
 * Count leading spaces in a line string.
 */
function getLeadingSpaces(line: string): number {
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === " ") count++;
    else break;
  }
  return count;
}

/**
 * Per D-12, D-07, D-10, D-11: Main formatting handler.
 */
export function handleFormat(
  params: DocumentFormattingParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): TextEdit[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const tree = parser.parse(text);
  if (!tree) return null;

  const tabSize = clampTabSize(params.options?.tabSize);
  const rootNode = tree.rootNode;

  const indentEdits = computeIndentEdits(rootNode, text, tabSize);
  const allEdits = computeAlignmentEdits(rootNode, text, indentEdits, tabSize);
  return allEdits;
}

/**
 * Collect line ranges inside CARDS/DATALINES blocks (per D-13).
 */
export function collectVerbatimRanges(rootNode: SyntaxNode): Set<number> {
  const ranges = new Set<number>();
  const cardsNodes = findNodesByType(rootNode, NODE_TYPES.cards_statement);
  const cards4Nodes = findNodesByType(rootNode, NODE_TYPES.cards4_statement);
  for (const node of [...cardsNodes, ...cards4Nodes]) {
    for (
      let line = node.startPosition.row;
      line <= node.endPosition.row;
      line++
    ) {
      ranges.add(line);
    }
  }
  return ranges;
}

/**
 * Compute indentation TextEdits from AST walk.
 * Builds a line->indentDepth map by walking the parse tree.
 */
export function computeIndentEdits(
  rootNode: SyntaxNode,
  text: string,
  tabSize: number
): TextEdit[] {
  tabSize = clampTabSize(tabSize);
  const lines = text.split("\n");
  const indentMap = new Map<number, number>(); // line -> depth
  const verbatimRanges = collectVerbatimRanges(rootNode);

  // Walk the AST to build indent map
  walkForIndent(rootNode, 0, indentMap, verbatimRanges);

  // Generate TextEdits for lines whose leading whitespace differs
  const edits: TextEdit[] = [];
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    // Skip verbatim lines (CARDS/DATALINES)
    if (verbatimRanges.has(lineIdx)) continue;

    const depth = indentMap.get(lineIdx) ?? 0;
    const targetSpaces = depth * tabSize;
    const currentSpaces = getLeadingSpaces(lines[lineIdx]);
    const lineContent = lines[lineIdx];

    // Skip blank lines -- preserve them as-is per D-08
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

/**
 * Recursive AST walker to build indent depth map.
 *
 * Strategy: For each INDENT_NODE_TYPE child, determine:
 * - Opening line (keyword + `;`) = current depth
 * - Body lines (between opening and closing) = depth + 1
 * - Closing line (run/quit/end/%mend) = current depth
 */
function walkForIndent(
  node: SyntaxNode,
  depth: number,
  indentMap: Map<number, number>,
  verbatimRanges: Set<number>
): void {
  if (depth > MAX_DEPTH) return; // T-06-02

  for (const child of node.children) {
    if (child.type === "ERROR") {
      // Skip ERROR nodes and their children gracefully
      continue;
    }

    if (INDENT_NODE_TYPES.has(child.type)) {
      processIndentBlock(child, depth, indentMap, verbatimRanges);
    } else {
      // Non-indent node: recurse at same depth for nested structures
      walkForIndent(child, depth, indentMap, verbatimRanges);
    }
  }
}

/**
 * Process a single indent-producing block node (data_step, proc_step, etc.)
 */
function processIndentBlock(
  block: SyntaxNode,
  depth: number,
  indentMap: Map<number, number>,
  verbatimRanges: Set<number>
): void {
  // Opening line = the block's first line = stays at current depth
  // (e.g. "data a;" or "%macro foo;" or "do i=1 to 5;")
  const openLine = block.startPosition.row;
  if (!verbatimRanges.has(openLine)) {
    indentMap.set(openLine, depth);
  }

  // Closing line = the block's last line = stays at current depth
  // (e.g. "run;" or "quit;" or "end;" or "%mend;")
  const closeLine = block.endPosition.row;
  if (closeLine !== openLine && !verbatimRanges.has(closeLine)) {
    indentMap.set(closeLine, depth);
  }

  // Body lines: children between opening and closing get depth+1
  // For each child, if it starts after the opening line and before the closing line, indent it
  for (const child of block.children) {
    if (child.type === "ERROR") continue;

    const childStartLine = child.startPosition.row;
    const childEndLine = child.endPosition.row;

    // Skip the opening keyword line and closing keyword line
    if (childStartLine === openLine && childEndLine === openLine) continue;

    // Determine if this child is on the closing line
    const isClosingChild =
      childEndLine === closeLine &&
      childStartLine === closeLine &&
      (child.type === "run" ||
        child.type === "quit" ||
        child.type === "end" ||
        child.type === "%mend" ||
        child.type === ";");

    if (isClosingChild) continue;

    // For children spanning the opening line but continuing beyond it:
    // The opening line part stays at depth, body lines get depth+1
    if (childStartLine === openLine && childEndLine > openLine) {
      // Mark body lines (after opening) at depth+1
      for (let line = openLine + 1; line <= childEndLine; line++) {
        if (line < closeLine && !verbatimRanges.has(line)) {
          indentMap.set(line, depth + 1);
        }
      }
    } else if (childStartLine > openLine && childStartLine < closeLine) {
      // Pure body child -- indent all its lines
      // But only mark the start line; multi-line content will naturally follow
      if (!verbatimRanges.has(childStartLine)) {
        indentMap.set(childStartLine, depth + 1);
      }
    } else if (childStartLine >= openLine && childEndLine <= closeLine) {
      // Child that overlaps boundaries (e.g., opening child spanning multiple lines)
      for (
        let line = childStartLine;
        line <= Math.min(childEndLine, closeLine);
        line++
      ) {
        if (line === openLine || line === closeLine) continue;
        if (!verbatimRanges.has(line)) {
          indentMap.set(line, depth + 1);
        }
      }
    }

    // If this child is itself an indent block, recurse
    if (INDENT_NODE_TYPES.has(child.type)) {
      processIndentBlock(child, depth + 1, indentMap, verbatimRanges);
    } else {
      walkForIndent(child, depth + 1, indentMap, verbatimRanges);
    }
  }
}

/**
 * Compute equals-sign alignment edits, merged with indentation edits.
 * Per D-04: align equals signs in contiguous assignment_statement groups.
 * Per D-06: skip alignment inside macro_definition bodies.
 */
export function computeAlignmentEdits(
  rootNode: SyntaxNode,
  text: string,
  indentEdits: TextEdit[],
  tabSize: number
): TextEdit[] {
  const lines = text.split("\n");

  // Build a map of line -> new indent from indentEdits
  const indentAdjustments = new Map<number, number>();
  for (const edit of indentEdits) {
    const line = edit.range.start.line;
    indentAdjustments.set(line, edit.newText.length);
  }

  // Find all assignment_statement nodes
  const allAssignments = findNodesByType(
    rootNode,
    NODE_TYPES.assignment_statement
  );

  // Filter: skip assignments inside macro_definition (D-06)
  const dataStepAssignments = allAssignments.filter((node) => {
    return !isInsideMacroDefinition(node);
  });

  // Group contiguous assignments by parent and sequential position
  const groups = groupContiguousAssignments(dataStepAssignments);

  const alignmentEdits: TextEdit[] = [];
  const alignedLines = new Set<number>();

  for (const group of groups) {
    if (group.length < 2) continue;

    // Find the '=' token position for each assignment in the group
    const eqPositions: Array<{
      node: SyntaxNode;
      eqCol: number;
      line: number;
      targetLen: number;
    }> = [];

    for (const node of group) {
      const eqToken = findEqualsToken(node);
      if (!eqToken) continue;

      const line = eqToken.startPosition.row;
      const origEqCol = eqToken.startPosition.column;
      // Adjust column for any indentation change on this line
      const indentAdj = indentAdjustments.get(line);
      let adjustedEqCol = origEqCol;
      if (indentAdj !== undefined) {
        const origIndent = getLeadingSpaces(lines[line]);
        adjustedEqCol = indentAdj + (origEqCol - origIndent);
      }

      // Get target field length (variable name)
      const targetNode = node.childForFieldName("target");
      const targetLen = targetNode ? targetNode.text.length : 0;

      eqPositions.push({ node, eqCol: adjustedEqCol, line, targetLen });
    }

    if (eqPositions.length < 2) continue;

    // Target column = max '=' position across the group
    const targetCol = Math.max(...eqPositions.map((p) => p.eqCol));

    // For each assignment where '=' is before target, add alignment padding
    for (const pos of eqPositions) {
      if (pos.eqCol < targetCol) {
        const paddingNeeded = targetCol - pos.eqCol;
        const eqToken = findEqualsToken(pos.node)!;
        const eqLine = eqToken.startPosition.row;

        // Determine the final indent for this line
        const indentAdj = indentAdjustments.get(eqLine);
        const origIndent = getLeadingSpaces(lines[eqLine]);
        const finalIndent = indentAdj !== undefined ? indentAdj : origIndent;

        // Compute what the line would look like after indent + alignment
        // The total leading space = indent + target variable + alignment padding + "= ..."
        const newLeading = " ".repeat(finalIndent) + " ".repeat(pos.targetLen) + " ".repeat(paddingNeeded);
        // We only replace from start of line through the '=' sign
        const eqCol = eqToken.startPosition.column;

        alignmentEdits.push({
          range: {
            start: { line: eqLine, character: 0 },
            end: { line: eqLine, character: eqCol + 1 }, // include the '='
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

  // Merge: replace indentation edits for aligned lines with the combined indent+alignment edits
  const mergedEdits: TextEdit[] = [];
  for (const edit of indentEdits) {
    if (alignedLines.has(edit.range.start.line)) {
      // Skip the pure indentation edit; the alignment edit already includes indent
      continue;
    }
    mergedEdits.push(edit);
  }
  mergedEdits.push(...alignmentEdits);

  return mergedEdits;
}

/**
 * Find the '=' anonymous token in an assignment_statement node.
 */
function findEqualsToken(node: SyntaxNode): SyntaxNode | null {
  for (const child of node.children) {
    if (child.type === "=") return child;
  }
  return null;
}

/**
 * Check if a node is inside a macro_definition by walking up the parent chain.
 */
function isInsideMacroDefinition(node: SyntaxNode): boolean {
  let current: SyntaxNode | null = node.parent;
  while (current) {
    if (current.type === NODE_TYPES.macro_definition) return true;
    current = current.parent;
  }
  return false;
}

/**
 * Group assignment_statement nodes into contiguous groups.
 * Two assignments are contiguous if they are siblings (same parent)
 * with no non-assignment siblings between them.
 */
function groupContiguousAssignments(
  assignments: SyntaxNode[]
): SyntaxNode[][] {
  if (assignments.length === 0) return [];

  // Group by parent node using parent.id (web-tree-sitter returns different
  // JS objects for the same underlying node, so Map reference equality fails)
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
    // Sort by start position
    nodes.sort((a, b) => a.startIndex - b.startIndex);

    // Find contiguous runs: no non-assignment siblings between them
    let currentGroup: SyntaxNode[] = [nodes[0]];

    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];

      // Check if there are non-assignment siblings between prev and curr
      const isContiguous = !hasNonAssignmentSiblingBetween(
        parent,
        prev,
        curr
      );

      if (isContiguous) {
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

/**
 * Check if there are non-assignment siblings between two nodes.
 */
function hasNonAssignmentSiblingBetween(
  parent: SyntaxNode,
  prev: SyntaxNode,
  curr: SyntaxNode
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
