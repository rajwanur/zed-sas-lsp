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
 * Walk `root` and its descendants in pre-order, WITHOUT descending into any
 * nested `macro_definition` child subtrees (nodes where `node !== root &&
 * node.type === NODE_TYPES.macro_definition`).
 */
export function walkExcludingNestedMacros(
  root: SyntaxNode,
  visitor: (node: SyntaxNode) => void,
): void {
  function walk(node: SyntaxNode): void {
    if (node !== root && node.type === NODE_TYPES.macro_definition) {
      return;
    }
    visitor(node);
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(root);
}

const NON_RESOLVING_QUOTE_FUNCS = new Set(["%nrstr", "%nrquote", "%nrbquote"]);

/**
 * True if `node` sits inside a non-resolving macro quoting call such as
 * `%nrstr(...)`, `%nrquote(...)`, or `%nrbquote(...)`.
 */
export function isInsideNonResolvingQuote(node: SyntaxNode): boolean {
  let cur: SyntaxNode | null = node.parent;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_quoting_function) {
      const nameNode = cur.childForFieldName("name");
      const name = (nameNode?.text ?? "").trim().toLowerCase();
      if (NON_RESOLVING_QUOTE_FUNCS.has(name)) {
        return true;
      }
    }
    cur = cur.parent;
  }
  return false;
}

/**
 * Extract parameter names from a macro_parameters node.
 * Returns an array of parameter name strings.
 */
export function extractParamNames(paramsNode: SyntaxNode | null): string[] {
  if (!paramsNode) return [];
  const names: string[] = [];
  for (const child of paramsNode.children) {
    if (child.type === NODE_TYPES.macro_parameter) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) names.push(nameNode.text);
    }
  }
  return names;
}

/**
 * Find all macro variable references (&var) in a set of AST nodes (excluding
 * nested macro definitions and non-resolving quoting functions). Also scans
 * double-quoted strings and macro text tokens where SAS resolves `&var`.
 * Returns a set of lowercase variable names for case-insensitive comparison.
 */
export function findReferencedVars(bodyNodes: SyntaxNode[]): Set<string> {
  const vars = new Set<string>();
  for (const root of bodyNodes) {
    if (root.type === NODE_TYPES.macro_definition) continue;
    walkExcludingNestedMacros(root, (node) => {
      if (isInsideNonResolvingQuote(node)) return;
      if (node.type === NODE_TYPES.macro_variable_reference) {
        const trimmed = node.text.trim();
        if (!/^&+[a-zA-Z_]/.test(trimmed)) return;
        const nameNode = node.childForFieldName("name");
        if (nameNode) vars.add(nameNode.text.toLowerCase());
        return;
      }
      if (
        node.type === NODE_TYPES.double_quoted_string ||
        node.type === NODE_TYPES.macro_text_token ||
        node.type === NODE_TYPES.macro_quoted_text_token ||
        node.type === NODE_TYPES.x_statement
      ) {
        const re = /&+([a-zA-Z_][a-zA-Z0-9_]*)/g;
        let m: RegExpExecArray | null;
        while ((m = re.exec(node.text)) !== null) {
          vars.add(m[1].toLowerCase());
        }
      }
    });
  }
  return vars;
}

/**
 * Find the deepest node at a given position (row, column).
 * Walks down the tree using half-open `[start, end)` containment first so
 * punctuation tokens never shadow the first character of the following token,
 * falling back to exclusive-end boundary matching only for word-like tokens.
 */
export function findNodeAtPosition(rootNode: SyntaxNode, row: number, column: number): SyntaxNode | null {
  let node: SyntaxNode | null = rootNode;

  while (node) {
    const startRow = node.startPosition.row;
    const startCol = node.startPosition.column;
    const endRow = node.endPosition.row;
    const endCol = node.endPosition.column;

    if (row < startRow || row > endRow) return null;
    if (row === startRow && column < startCol) return null;
    if (row === endRow && column > endCol) return null;

    let nextChild: SyntaxNode | null = null;

    // Pass 1: strict half-open [start, end) match.
    for (const child of node.children) {
      const childStartRow = child.startPosition.row;
      const childStartCol = child.startPosition.column;
      const childEndRow = child.endPosition.row;
      const childEndCol = child.endPosition.column;

      if (row < childStartRow || row > childEndRow) continue;
      if (row === childStartRow && column < childStartCol) continue;
      if (row === childEndRow && column >= childEndCol) continue;

      nextChild = child;
      break;
    }

    // Pass 2: trailing-edge fallback only when no half-open child matched and
    // the child contains word/macro characters (never bare punctuation like `(` or `,`).
    if (!nextChild) {
      for (const child of node.children) {
        const childStartRow = child.startPosition.row;
        const childStartCol = child.startPosition.column;
        const childEndRow = child.endPosition.row;
        const childEndCol = child.endPosition.column;

        if (childStartRow === childEndRow && childStartCol === childEndCol) continue;
        if (row === childEndRow && column === childEndCol && /[a-zA-Z0-9_%&]/.test(child.text)) {
          nextChild = child;
          break;
        }
      }
    }

    if (!nextChild) return node;
    node = nextChild;
  }

  return null;
}

/**
 * Return the ancestor chain of the deepest node at (row, column), ordered
 * nearest-first: `[deepestNode, parent, grandparent, ... root]`.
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
