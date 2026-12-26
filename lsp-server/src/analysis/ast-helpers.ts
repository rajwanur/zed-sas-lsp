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

const STEP_CONTAINER_TYPES: ReadonlySet<string> = new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_generic_step,
  NODE_TYPES.proc_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.rsubmit_block,
]);

function isClosedStepContainer(node: SyntaxNode): boolean {
  if (node.type === NODE_TYPES.data_step) {
    return node.children.some(c => !c.isNamed && c.type === "run");
  }
  if (node.type === NODE_TYPES.proc_generic_step) {
    return node.children.some(c => !c.isNamed && (c.type === "run" || c.type === "quit"));
  }
  if (node.type === NODE_TYPES.proc_step) {
    const inner = node.children.find(c => c.type === NODE_TYPES.proc_generic_step);
    return inner ? isClosedStepContainer(inner) : false;
  }
  if (node.type === NODE_TYPES.macro_definition) {
    return node.children.some(c => !c.isNamed && c.type === "%mend");
  }
  if (node.type === NODE_TYPES.rsubmit_block) {
    return node.children.some(c => !c.isNamed && c.type === "endrsubmit");
  }
  return false;
}

/**
 * Recover completion ancestors when the cursor sits after trailing whitespace
 * or at EOF outside the parsed AST range of an unterminated statement/step.
 */
export function getAncestorsForCompletion(
  rootNode: SyntaxNode,
  row: number,
  column: number,
  docText: string,
): SyntaxNode[] {
  const direct = getAncestorsAtPosition(rootNode, row, column);
  if (direct.length > 0 && direct[0].type !== NODE_TYPES.source_file && !direct[0].isMissing) {
    return direct;
  }

  const lines = docText.split(/\r?\n/);
  if (row < 0 || row >= lines.length) return direct;

  let probeRow = row;
  let probeCol = Math.min(column, lines[row].length) - 1;

  // Walk backward to the nearest non-whitespace character before the cursor.
  while (probeRow >= 0) {
    const line = lines[probeRow] ?? "";
    while (probeCol >= 0 && /\s/.test(line[probeCol])) {
      probeCol--;
    }
    if (probeCol >= 0) break;
    probeRow--;
    if (probeRow >= 0) {
      probeCol = (lines[probeRow] ?? "").length - 1;
    }
  }

  if (probeRow < 0 || probeCol < 0) return direct;

  const recovered = getAncestorsAtPosition(rootNode, probeRow, probeCol);
  if (recovered.length === 0) return direct;

  // If the previous token belonged to a standalone run;/quit; or a closed step,
  // filter up to any still-open outer macro/rsubmit container (or global root).
  if (recovered.some(n => n.type === "run_statement" || n.type === "quit_statement")) {
    const outerIdx = recovered.findIndex(
      n => (n.type === NODE_TYPES.macro_definition || n.type === NODE_TYPES.rsubmit_block) && !isClosedStepContainer(n),
    );
    return outerIdx >= 0 ? recovered.slice(outerIdx) : [rootNode];
  }

  for (let i = 0; i < recovered.length; i++) {
    const n = recovered[i];
    if (STEP_CONTAINER_TYPES.has(n.type) && isClosedStepContainer(n)) {
      // Previous step is finished; keep only an enclosing unclosed container if one exists.
      const outerIdx = recovered.findIndex(
        (anc, idx) =>
          idx > i &&
          (anc.type === NODE_TYPES.macro_definition || anc.type === NODE_TYPES.rsubmit_block) &&
          !isClosedStepContainer(anc),
      );
      return outerIdx >= 0 ? recovered.slice(outerIdx) : [rootNode];
    }
  }

  return recovered;
}
