import type { Node as SyntaxNode } from "web-tree-sitter";
import { NODE_TYPES } from "./node-types.js";

/**
 * Walk the tree and collect all nodes matching the given type.
 */
export function findNodesByType(rootNode: SyntaxNode, type: string): SyntaxNode[] {
  const results: SyntaxNode[] = [];
  function walk(node: SyntaxNode): void {
    if (node.type === type) {
      results.push(node);
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(rootNode);
  return results;
}

/**
 * Extract parameter names from a macro_parameters node.
 * Returns an array of parameter name strings.
 */
export function extractParamNames(paramsNode: SyntaxNode | null): string[] {
  if (!paramsNode) return [];
  const names: string[] = [];
  // paramsNode is macro_parameters containing macro_parameter children
  for (const child of paramsNode.children) {
    if (child.type === NODE_TYPES.macro_parameter) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) names.push(nameNode.text);
    }
  }
  return names;
}

/**
 * Find all macro variable references (&var) in a set of AST nodes.
 * Returns a set of lowercase variable names for case-insensitive comparison.
 */
export function findReferencedVars(bodyNodes: SyntaxNode[]): Set<string> {
  const vars = new Set<string>();
  for (const node of bodyNodes) {
    const refs = findNodesByType(node, NODE_TYPES.macro_variable_reference);
    for (const ref of refs) {
      const nameNode = ref.childForFieldName("name");
      if (nameNode) vars.add(nameNode.text.toLowerCase());
    }
  }
  return vars;
}

/**
 * Find the deepest node at a given position (row, column).
 * Walks down the tree, descending into the child that contains the position,
 * until reaching a leaf node.
 */
export function findNodeAtPosition(rootNode: SyntaxNode, row: number, column: number): SyntaxNode | null {
  let node: SyntaxNode | null = rootNode;

  while (node) {
    // Check if this node contains the position
    const startRow = node.startPosition.row;
    const startCol = node.startPosition.column;
    const endRow = node.endPosition.row;
    const endCol = node.endPosition.column;

    // Position is before or after this node
    if (row < startRow || row > endRow) return null;
    if (row === startRow && column < startCol) return null;
    if (row === endRow && column > endCol) return null;

    // Try to descend into a child that contains the position
    let foundChild = false;
    for (const child of node.children) {
      const childStartRow = child.startPosition.row;
      const childStartCol = child.startPosition.column;
      const childEndRow = child.endPosition.row;
      const childEndCol = child.endPosition.column;

      if (row < childStartRow || row > childEndRow) continue;
      if (row === childStartRow && column < childStartCol) continue;
      if (row === childEndRow && column > childEndCol) continue;

      node = child;
      foundChild = true;
      break;
    }

    if (!foundChild) return node;
  }

  return null;
}

/**
 * Return the ancestor chain of the deepest node at (row, column), ordered
 * nearest-first: `[deepestNode, parent, grandparent, ... root]`.
 *
 * Phase 2 (2B zone classification) walks this chain to find the nearest
 * zone-defining ancestor (data_step / proc_step / macro_definition / etc.).
 * Uses `findNodeAtPosition` then walks `.parent`.
 */
export function getAncestorsAtPosition(
  rootNode: SyntaxNode,
  row: number,
  column: number,
): SyntaxNode[] {
  const deepest = findNodeAtPosition(rootNode, row, column);
  if (!deepest) return [];
  const chain: SyntaxNode[] = [deepest];
  let current: SyntaxNode | null = deepest.parent;
  while (current) {
    chain.push(current);
    current = current.parent;
  }
  return chain;
}
