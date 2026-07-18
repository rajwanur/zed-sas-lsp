/**
 * Cursor-symbol identification — shared by navigation, hover (2A), and zone
 * completion (2B).
 *
 * Phase 2: extracted from `navigation.ts` (which previously held a private
 * `identifyCursorSymbol`). The original logic covered macro/variable/parameter
 * classification for go-to-definition; this module extends it to also classify
 * PROC names, function calls, macro function calls, keywords, and statements
 * — the additional token kinds hover documentation targets.
 *
 * Design notes:
 * - Pure consumers: nothing here touches LSP connection state. Given a parsed
 *   root node + position + (optionally) the symbol index, returns a
 *   `CursorSymbol` or null.
 * - The extended kinds (PROC/FUNCTION/MACRO_FUNCTION/KEYWORD/STATEMENT/FORMAT)
 *   are looked up against the merged catalogs (`catalogs.ts`) rather than the
 *   `SymbolIndex`, because catalog entries carry documentation while the index
 *   only carries navigation locations.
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

/**
 * Represents the symbol identified under the cursor position.
 * `kind` discriminates which lookup path consumers should use.
 */
export interface CursorSymbol {
  name: string; // the symbol name (without & or %)
  kind: SymbolKind; // macro, variable, parameter, proc, function, ...
  range: Range; // range of the symbol at cursor
}

/**
 * Identify what symbol is under the cursor position.
 *
 * Strategy (extends D-10):
 * 1. Find the deepest AST node at the cursor.
 * 2. Branch on node type + parent context:
 *    - macro_variable_reference -> variable or parameter
 *    - identifier in macro contexts -> macro / parameter / variable
 *    - proc_name / identifier under proc_step -> PROC
 *    - function_call name / identifier in call position -> FUNCTION
 *    - macro_function_call -> MACRO_FUNCTION
 * 3. Fall back to catalog-text lookup (keyword / statement) and text-based
 *    `%macroname` detection (ERROR-node workaround from navigation).
 */
export function identifyCursorSymbol(
  position: { line: number; character: number },
  document: TextDocument,
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
): CursorSymbol | null {
  const row = position.line;
  const col = position.character;

  // --- AST-based identification ---
  const rawNode = findNodeAtPosition(rootNode, row, col);
  if (rawNode) {
    // If we landed on an anonymous keyword token (proc, data, run, set, if,
    // do, end, ...), classify it directly for hover. These tokens are
    // anonymous grammar nodes (isNamed=false) — walking up to the parent
    // would lose the actual keyword the cursor is on. This is the case that
    // previously made hover silently fail on every SAS keyword.
    if (!rawNode.isNamed) {
      const text = rawNode.text;
      if (text && /^[a-zA-Z_]+$/.test(text)) {
        const upper = text.toUpperCase();
        if (PROC_CATALOG[upper]) {
          return { name: text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(rawNode) };
        }
        if (FUNCTION_CATALOG[upper]) {
          return { name: text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(rawNode) };
        }
        if (isKeyword(text)) {
          return { name: text, kind: SYMBOL_KINDS.KEYWORD, range: nodeToRange(rawNode) };
        }
        // Also try pubsdata statements (DATA-step/global/macro statements like
        // SET, MERGE, KEEP that may not be in SAS_KEYWORDS).
        const stmt = loadCatalogDataStmt(upper);
        if (stmt) {
          return { name: text, kind: SYMBOL_KINDS.STATEMENT, range: nodeToRange(rawNode) };
        }
      }
    }

    // For other anonymous nodes (e.g., '&', '%', '('), walk up to the first
    // named ancestor so the type checks below are meaningful.
    let node = rawNode.isNamed ? rawNode : rawNode.parent;
    if (!node) return null;

    // Case 1: macro_variable_reference (well-formed &varname)
    if (node.type === NODE_TYPES.macro_variable_reference) {
      const nameNode = node.childForFieldName("name");
      if (nameNode) {
        const name = nameNode.text;
        const entries = symbolIndex.lookup(name);
        const varEntry = entries.find(
          e =>
            e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER,
        );
        return {
          name,
          kind: varEntry?.kind ?? SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node),
        };
      }
    }

    // Case 2: identifier in various macro contexts (preserved verbatim from
    // the original navigation logic — go-to-definition depends on it).
    if (node.type === NODE_TYPES.identifier) {
      const parent = node.parent;

      if (parent?.type === NODE_TYPES.macro_definition) {
        return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node) };
      }
      if (parent?.type === NODE_TYPES.macro_parameter) {
        return { name: node.text, kind: SYMBOL_KINDS.PARAMETER, range: nodeToRange(node) };
      }
      if (parent?.type === NODE_TYPES.macro_let_statement) {
        return { name: node.text, kind: SYMBOL_KINDS.VARIABLE, range: nodeToRange(node) };
      }

      // Macro call site recorded in the index (navigation behavior preserved).
      const entries = symbolIndex.lookup(node.text);
      const macroEntry = entries.find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node) };
      }

      // --- Phase 2 additions: classify by catalog content ---
      // Identifier whose text matches a known PROC name.
      if (PROC_CATALOG[node.text.toUpperCase()]) {
        return { name: node.text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node) };
      }
      // Identifier whose text matches a known built-in function.
      if (FUNCTION_CATALOG[node.text.toUpperCase()]) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node) };
      }
      // Identifier that is a recognized keyword (DATA, RUN, SET, ...).
      if (isKeyword(node.text)) {
        return { name: node.text, kind: SYMBOL_KINDS.KEYWORD, range: nodeToRange(node) };
      }
    }

    // Case 3: proc_name node -> PROC
    if (node.type === NODE_TYPES.proc_name) {
      const name = node.text;
      return { name, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node) };
    }

    // Case 4: function_call node -> FUNCTION (name is the identifier child)
    if (node.type === NODE_TYPES.function_call) {
      const nameNode = node.childForFieldName("name") ?? node.children.find(c => c.isNamed);
      const name = nameNode?.text ?? "";
      if (name) {
        return { name, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node) };
      }
    }

    // Case 5: macro_function_call node -> MACRO_FUNCTION (e.g. %sysfunc)
    if (node.type === NODE_TYPES.macro_function_call) {
      const nameNode = node.childForFieldName("name") ?? node.children.find(c => c.isNamed);
      const rawName = nameNode?.text ?? "";
      // Macro function calls include the leading '%'; strip it for lookup.
      const name = rawName.startsWith("%") ? rawName.slice(1) : rawName;
      if (name) {
        return { name, kind: SYMBOL_KINDS.MACRO_FUNCTION, range: nodeToRange(node) };
      }
    }
  }

  // Case 6: text-based macro call detection (ERROR-node workaround).
  // Preserved verbatim from navigation — user macro calls (%mymacro) parse as
  // ERROR nodes in this grammar, so we regex the line for %name patterns.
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

/**
 * Case-insensitive keyword membership check against the merged SAS_KEYWORDS.
 */
function isKeyword(text: string): boolean {
  const upper = text.toUpperCase();
  return SAS_KEYWORDS.some(kw => kw.toUpperCase() === upper);
}

/**
 * Look up a statement in the adopted pubsdata statements index
 * (DATA-step/global/macro/standalone statements). Returns the doc or undefined.
 * Used to classify anonymous statement-keyword tokens (SET, MERGE, KEEP, ...).
 */
function loadCatalogDataStmt(upperName: string): PubsdataStatement | undefined {
  return loadCatalogData().pubsdataStatements.get(upperName);
}

/**
 * The symbol kinds that represent user-defined, navigable symbols (the kinds
 * stored in `SymbolIndex`): macros, variables, and parameters. PROC/function/
 * keyword/statement kinds are catalog lookups (for hover), not things
 * you can go-to-definition on within a workspace.
 */
const NAVIGABLE_KINDS: ReadonlySet<SymbolKind> = new Set<SymbolKind>([
  SYMBOL_KINDS.MACRO,
  SYMBOL_KINDS.VARIABLE,
  SYMBOL_KINDS.PARAMETER,
]);

/**
 * Identify a *navigable* symbol under the cursor — the original (pre-Phase-2)
 * navigation semantics. Returns null for PROC/function/keyword/statement kinds
 * that hover (2A) cares about but go-to-definition/references/rename do not.
 *
 * This preserves navigation's behavior exactly now that `identifyCursorSymbol`
 * has been extended to classify more token kinds for hover.
 */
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
//
// Zones are derived from CST containment: walking the ancestor chain from the
// cursor, the nearest zone-defining node determines the zone. This mirrors
// `INDENT_NODE_TYPES` in formatting.ts (the de-facto zone set) and is the
// tree-sitter-native alternative to the official extension's lexer state
// machine (which we deliberately do not port — different parser).
// ---------------------------------------------------------------------------

/** The completion/edit zone the cursor is in. */
export type Zone =
  | "global" // top-level (libname, options, %macro ...)
  | "data" // inside a DATA step
  | "proc" // inside a PROC step
  | "macro"; // inside a macro definition / macro DO block

/** Node types that open a zone (mirrors formatting.ts INDENT_NODE_TYPES). */
const ZONE_NODE_TYPES: Record<string, Zone> = {
  [NODE_TYPES.data_step]: "data",
  [NODE_TYPES.proc_step]: "proc",
  [NODE_TYPES.macro_definition]: "macro",
  [NODE_TYPES.macro_do_block]: "macro",
};

/**
 * Classify the zone at a position by walking the ancestor chain and returning
 * the nearest zone-defining node's zone. Defaults to "global" when no zone
 * ancestor is found (cursor at top level).
 */
export function classifyZone(ancestors: SyntaxNode[]): Zone {
  for (const node of ancestors) {
    const zone = ZONE_NODE_TYPES[node.type];
    if (zone) return zone;
  }
  return "global";
}
