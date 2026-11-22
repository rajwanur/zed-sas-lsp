/**
 * Cursor-symbol identification — shared by navigation, hover (2A), and zone
 * completion (2B).
 */

import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocument } from "vscode-languageserver/node.js";
import type { Range } from "vscode-languageserver/node.js";
import type { SymbolIndex } from "../symbol-index.js";
import {
  NODE_TYPES,
  SYMBOL_KINDS,
  type SymbolKind,
} from "./node-types.js";
import { findNodeAtPosition } from "./ast-helpers.js";
import { nodeToRange } from "../utils/position.js";
import {
  SAS_KEYWORDS,
  PROC_CATALOG,
  FUNCTION_CATALOG,
} from "../catalogs.js";
import { loadCatalogData, type PubsdataStatement } from "../catalog-provider.js";

const OPTION_CONTEXT_TYPES = new Set<string>([
  NODE_TYPES.proc_options,
  NODE_TYPES.proc_option,
  NODE_TYPES.proc_option_key,
  NODE_TYPES.proc_option_flag,
  NODE_TYPES.data_set_option,
  NODE_TYPES.data_set_option_key,
]);

function ancestorTypes(node: SyntaxNode | null): string[] {
  const types: string[] = [];
  let cur: SyntaxNode | null = node;
  while (cur) {
    types.push(cur.type);
    cur = cur.parent;
  }
  return types;
}

function isInOptionContext(node: SyntaxNode | null): boolean {
  return ancestorTypes(node).some(t => OPTION_CONTEXT_TYPES.has(t));
}

function nearestStatementAncestor(node: SyntaxNode | null): SyntaxNode | null {
  let cur: SyntaxNode | null = node;
  while (cur) {
    if (cur.isNamed && cur.type.endsWith("_statement")) return cur;
    cur = cur.parent;
  }
  return null;
}

/**
 * Find the enclosing PROC name (e.g. "MEANS", "REPORT") if `node` sits
 * inside a `proc_generic_step`.
 */
export function enclosingProcName(node: SyntaxNode | null): string | undefined {
  let cur: SyntaxNode | null = node;
  while (cur) {
    if (cur.type === NODE_TYPES.proc_generic_step) {
      const nameNode = cur.childForFieldName("name");
      if (nameNode) return nameNode.text;
    }
    cur = cur.parent;
  }
  return undefined;
}

export interface CursorSymbol {
  name: string;
  kind: SymbolKind;
  range: Range;
  /** Enclosing PROC name when inside a `proc_generic_step` (for per-PROC docs). */
  contextProc?: string;
}

function cleanNodeRange(node: SyntaxNode, docText?: string): Range {
  const range = nodeToRange(node, docText);
  const leadingWs = node.text.length - node.text.trimStart().length;
  if (leadingWs > 0) {
    range.start.character += leadingWs;
  }
  return range;
}

export function identifyCursorSymbol(
  position: { line: number; character: number },
  document: TextDocument,
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
): CursorSymbol | null {
  const row = position.line;
  const col = position.character;
  const docText = document.getText();

  const rawNode = findNodeAtPosition(rootNode, row, col);
  if (rawNode) {
    // 0. Named / anonymous nodes that map directly
    if (rawNode.type === NODE_TYPES.format_specifier) {
      return {
        name: rawNode.text.trim(),
        kind: SYMBOL_KINDS.FORMAT,
        range: cleanNodeRange(rawNode, docText),
      };
    }

    if (rawNode.type === NODE_TYPES.macro_call_name) {
      const raw = rawNode.text.trim();
      const name = raw.startsWith("%") ? raw.slice(1) : raw;
      if (name) {
        const hasMacroDef = symbolIndex.lookup(name).some(e => e.kind === SYMBOL_KINDS.MACRO);
        return {
          name,
          kind: hasMacroDef ? SYMBOL_KINDS.MACRO : SYMBOL_KINDS.MACRO_FUNCTION,
          range: cleanNodeRange(rawNode, docText),
        };
      }
    }

    if (rawNode.type === NODE_TYPES.macro_function_name) {
      const raw = rawNode.text.trim();
      const name = raw.startsWith("%") ? raw.slice(1) : raw;
      if (name) {
        return {
          name,
          kind: SYMBOL_KINDS.MACRO_FUNCTION,
          range: cleanNodeRange(rawNode, docText),
        };
      }
    }

    if (rawNode.type === NODE_TYPES.proc_statement_keyword) {
      return {
        name: rawNode.text.trim(),
        kind: SYMBOL_KINDS.STATEMENT,
        range: cleanNodeRange(rawNode, docText),
        contextProc: enclosingProcName(rawNode),
      };
    }

    // Anonymous keyword tokens (proc, data, run, set, if, do, end, ...)
    if (!rawNode.isNamed) {
      const text = rawNode.text;
      if (text && /^[a-zA-Z_]+$/.test(text)) {
        const upper = text.toUpperCase();
        const procCtx = enclosingProcName(rawNode);

        if (isInOptionContext(rawNode)) {
          return {
            name: text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx,
          };
        }

        const stmtAncestor = nearestStatementAncestor(rawNode);
        if (stmtAncestor) {
          if (procCtx || loadCatalogDataStmt(upper)) {
            return {
              name: text,
              kind: SYMBOL_KINDS.STATEMENT,
              range: nodeToRange(rawNode, docText),
              contextProc: procCtx,
            };
          }
        }

        if (PROC_CATALOG[upper]) {
          return {
            name: text,
            kind: SYMBOL_KINDS.PROC,
            range: nodeToRange(rawNode, docText),
          };
        }

        if (FUNCTION_CATALOG[upper] && !stmtAncestor) {
          return {
            name: text,
            kind: SYMBOL_KINDS.FUNCTION,
            range: nodeToRange(rawNode, docText),
          };
        }

        if (isKeyword(text)) {
          return {
            name: text,
            kind: SYMBOL_KINDS.KEYWORD,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx,
          };
        }

        const stmt2 = loadCatalogDataStmt(upper);
        if (stmt2) {
          return {
            name: text,
            kind: SYMBOL_KINDS.STATEMENT,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx,
          };
        }
      }
    }

    // Walk up from punctuation tokens ('&', '%', '(') to first named ancestor
    const node = rawNode.isNamed ? rawNode : rawNode.parent;
    if (!node) return null;

    // Case 1: macro_variable_reference (whether cursor is on `&` or on the identifier)
    const macroVarNode =
      node.type === NODE_TYPES.macro_variable_reference
        ? node
        : node.parent?.type === NODE_TYPES.macro_variable_reference
          ? node.parent
          : null;
    if (macroVarNode) {
      const nameNode = macroVarNode.childForFieldName("name");
      if (nameNode) {
        const name = nameNode.text;
        const entries = symbolIndex.lookup(name);
        const varEntry = entries.find(
          e => e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER,
        );
        return {
          name,
          kind: varEntry?.kind ?? SYMBOL_KINDS.VARIABLE,
          range: cleanNodeRange(macroVarNode, docText),
        };
      }
    }

    // Case 2: identifier in macro, call, option, proc, statement, or function contexts
    if (node.type === NODE_TYPES.identifier) {
      const parent = node.parent;
      const procCtx = enclosingProcName(node);

      if (parent?.type === NODE_TYPES.macro_definition) {
        return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node, docText) };
      }
      if (parent?.type === NODE_TYPES.macro_parameter) {
        return { name: node.text, kind: SYMBOL_KINDS.PARAMETER, range: nodeToRange(node, docText) };
      }
      if (parent?.type === NODE_TYPES.macro_let_statement) {
        return { name: node.text, kind: SYMBOL_KINDS.VARIABLE, range: nodeToRange(node, docText) };
      }
      if (
        parent?.type === NODE_TYPES.call_statement &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }

      const entries = symbolIndex.lookup(node.text);
      const macroEntry = entries.find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node, docText) };
      }

      if (isInOptionContext(node)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.OPTION,
          range: nodeToRange(node, docText),
          contextProc: procCtx,
        };
      }

      if (ancestorTypes(node).includes(NODE_TYPES.function_call)) {
        const fnNameNode = parent?.type === NODE_TYPES.function_call ? parent.childForFieldName("name") : null;
        if (!fnNameNode || fnNameNode.startIndex === node.startIndex) {
          if (FUNCTION_CATALOG[node.text.toUpperCase()]) {
            return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
          }
        }
      }

      const stmtAncestor = nearestStatementAncestor(node);
      if (stmtAncestor) {
        if (loadCatalogDataStmt(node.text.toUpperCase())) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.STATEMENT,
            range: nodeToRange(node, docText),
            contextProc: procCtx,
          };
        }
      }

      if (PROC_CATALOG[node.text.toUpperCase()]) {
        return { name: node.text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node, docText) };
      }

      if (FUNCTION_CATALOG[node.text.toUpperCase()] && !stmtAncestor) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }

      if (isKeyword(node.text)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.KEYWORD,
          range: nodeToRange(node, docText),
          contextProc: procCtx,
        };
      }
    }

    // Case 3: proc_name node -> PROC
    if (node.type === NODE_TYPES.proc_name) {
      return { name: node.text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node, docText) };
    }

    // Case 4: function_call node -> FUNCTION
    if (node.type === NODE_TYPES.function_call) {
      const nameNode = node.childForFieldName("name") ?? node.children.find(c => c.isNamed);
      const name = nameNode?.text ?? "";
      if (name) {
        return { name, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }
    }

    // Case 5: macro_function_call or macro_quoting_function -> MACRO_FUNCTION
    if (
      node.type === NODE_TYPES.macro_function_call ||
      node.type === NODE_TYPES.macro_quoting_function
    ) {
      const nameNode = node.childForFieldName("name") ?? node.children.find(c => c.isNamed);
      const rawName = (nameNode?.text ?? "").trim();
      const name = rawName.startsWith("%") ? rawName.slice(1) : rawName;
      if (name) {
        return { name, kind: SYMBOL_KINDS.MACRO_FUNCTION, range: cleanNodeRange(node, docText) };
      }
    }
  }

  // Case 6: text-based macro call detection inside macro_text/strings
  const lineText = document.getText({
    start: { line: row, character: 0 },
    end: { line: row, character: col + 100 },
  });
  const macroPattern = /%([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let match: RegExpExecArray | null;
  while ((match = macroPattern.exec(lineText)) !== null) {
    const matchStart = match.index;
    const matchEnd = match.index + match[0].length;
    const nameStart = matchStart + 1;
    if (col >= nameStart && col < matchEnd) {
      const macroName = match[1];
      const entries = symbolIndex.lookup(macroName);
      const macroEntry = entries.find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return {
          name: macroName,
          kind: SYMBOL_KINDS.MACRO,
          range: { start: { line: row, character: matchStart }, end: { line: row, character: matchEnd } },
        };
      }
    }
  }

  return null;
}

function isKeyword(text: string): boolean {
  const upper = text.toUpperCase();
  return SAS_KEYWORDS.some(kw => kw.toUpperCase() === upper);
}

function loadCatalogDataStmt(upperName: string): PubsdataStatement | undefined {
  return loadCatalogData().pubsdataStatements.get(upperName);
}

const NAVIGABLE_KINDS: ReadonlySet<SymbolKind> = new Set<SymbolKind>([
  SYMBOL_KINDS.MACRO,
  SYMBOL_KINDS.VARIABLE,
  SYMBOL_KINDS.PARAMETER,
]);

export function identifyNavigationSymbol(
  position: { line: number; character: number },
  document: TextDocument,
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
): CursorSymbol | null {
  const symbol = identifyCursorSymbol(position, document, rootNode, symbolIndex);
  if (!symbol) return null;
  return NAVIGABLE_KINDS.has(symbol.kind) ? symbol : null;
}

// ---------------------------------------------------------------------------
// Zone classification (2B).
// ---------------------------------------------------------------------------

export type Zone = "global" | "data" | "proc" | "macro";

const ZONE_NODE_TYPES: Record<string, Zone> = {
  [NODE_TYPES.data_step]: "data",
  [NODE_TYPES.fcmp_function_block]: "data",
  [NODE_TYPES.fcmp_subroutine_block]: "data",
  [NODE_TYPES.proc_step]: "proc",
  [NODE_TYPES.gtl_define_block]: "proc",
  [NODE_TYPES.macro_definition]: "macro",
  [NODE_TYPES.macro_do_block]: "macro",
};

export function classifyZone(ancestors: SyntaxNode[]): Zone {
  for (const node of ancestors) {
    const zone = ZONE_NODE_TYPES[node.type];
    if (zone) return zone;
  }
  return "global";
}
