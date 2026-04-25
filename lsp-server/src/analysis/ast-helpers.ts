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
