import {
  SemanticTokensBuilder,
  type SemanticTokens,
  type SemanticTokensLegend,
  type SemanticTokensParams,
} from "vscode-languageserver/node.js";
import type { Parser, Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { NODE_TYPES, SYMBOL_KINDS } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";
import type { SymbolIndex } from "./symbol-index.js";

export const SEMANTIC_TOKEN_TYPES = [
  "macro",
  "variable",
  "function",
  "type",
  "namespace",
  "class",
] as const;

export const SEMANTIC_TOKENS_LEGEND: SemanticTokensLegend = {
  tokenTypes: [...SEMANTIC_TOKEN_TYPES],
  tokenModifiers: [],
};

const TYPE_IDX = {
  macro: 0,
  variable: 1,
  function: 2,
  type: 3,
  namespace: 4,
  class: 5,
} as const;

interface RawToken {
  line: number;
  startChar: number;
  length: number;
  tokenType: number;
}

function isInsideNonResolvingQuote(node: SyntaxNode): boolean {
  let cur: SyntaxNode | null = node.parent;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_quoting_function) {
      const nameNode = cur.childForFieldName("name") ?? cur.children[0];
      const fn = (nameNode?.text ?? "").trim().toLowerCase().replace(/^%+/, "");
      if (fn === "nrstr" || fn === "nrquote" || fn === "nrbquote") return true;
    }
    cur = cur.parent;
  }
  return false;
}

/**
 * Compute full-document semantic tokens for:
 *  - `&var` / `&&var.` macro variable references inside double-quoted strings
 *  - user-defined `%macro` calls
 *  - user-defined `PROC FCMP` function/subroutine calls
 *  - custom `PROC FORMAT` format specifiers
 *  - `LIBNAME` library references and dataset references
 */
export function computeSemanticTokens(
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
): SemanticTokens {
  const tokens: RawToken[] = [];

  const userMacros = new Set(
    symbolIndex.getSymbolsByKind(SYMBOL_KINDS.MACRO).map(s => s.name.toLowerCase()),
  );
  const userFcmp = new Set(
    symbolIndex.getSymbolsByKind(SYMBOL_KINDS.FCMP_FUNCTION).map(s => s.name.toLowerCase()),
  );
  const userFormats = new Set(
    symbolIndex.getSymbolsByKind(SYMBOL_KINDS.FORMAT).map(s => s.name.toLowerCase()),
  );
  const userLibs = new Set(
    symbolIndex.getSymbolsByKind(SYMBOL_KINDS.LIBRARY).map(s => s.name.toLowerCase()),
  );

  // 1. Macro variable references inside double-quoted strings
  const macroRefRe = /&+([a-zA-Z_][a-zA-Z0-9_]*)\.?/g;
  for (const dqs of findNodesByType(rootNode, NODE_TYPES.double_quoted_string)) {
    if (isInsideNonResolvingQuote(dqs)) continue;
    const text = dqs.text;
    const baseLine = dqs.startPosition.row;
    const baseCol = dqs.startPosition.column;
    macroRefRe.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = macroRefRe.exec(text)) !== null) {
      const before = text.slice(0, m.index);
      const parts = before.split("\n");
      const line = baseLine + parts.length - 1;
      const startChar =
        parts.length === 1 ? baseCol + parts[0].length : parts[parts.length - 1].length;
      tokens.push({
        line,
        startChar,
        length: m[0].length,
        tokenType: TYPE_IDX.variable,
      });
    }
  }

  // 2. User-defined %macro calls
  for (const call of findNodesByType(rootNode, NODE_TYPES.macro_call_statement)) {
    const nameNode = call.childForFieldName("name");
    if (!nameNode) continue;
    const bare = nameNode.text.trim().replace(/^%+/, "").toLowerCase();
    if (userMacros.has(bare)) {
      tokens.push({
        line: nameNode.startPosition.row,
        startChar: nameNode.startPosition.column,
        length: nameNode.endPosition.column - nameNode.startPosition.column,
        tokenType: TYPE_IDX.macro,
      });
    }
  }

  // 3. User-defined PROC FCMP calls
  for (const fc of [
    ...findNodesByType(rootNode, NODE_TYPES.function_call),
    ...findNodesByType(rootNode, NODE_TYPES.call_statement),
  ]) {
    const nameNode = fc.childForFieldName("name");
    if (!nameNode) continue;
    if (userFcmp.has(nameNode.text.toLowerCase())) {
      tokens.push({
        line: nameNode.startPosition.row,
        startChar: nameNode.startPosition.column,
        length: nameNode.endPosition.column - nameNode.startPosition.column,
        tokenType: TYPE_IDX.function,
      });
    }
  }

  // 4. Custom PROC FORMAT format specifiers
  for (const fmt of findNodesByType(rootNode, NODE_TYPES.format_specifier)) {
    const stem = fmt.text.trim().toLowerCase().replace(/\d*(?:\.\d*)?\.?$/, "");
    if (userFormats.has(stem)) {
      tokens.push({
        line: fmt.startPosition.row,
        startChar: fmt.startPosition.column,
        length: fmt.endPosition.column - fmt.startPosition.column,
        tokenType: TYPE_IDX.type,
      });
    }
  }

  // 5. LIBNAME libraries and dataset references
  for (const dn of findNodesByType(rootNode, NODE_TYPES.data_name)) {
    const lib = dn.childForFieldName("library");
    const ds = dn.childForFieldName("dataset");
    if (lib && (userLibs.has(lib.text.toLowerCase()) || /^(?:work|sashelp|sasuser)$/i.test(lib.text))) {
      tokens.push({
        line: lib.startPosition.row,
        startChar: lib.startPosition.column,
        length: lib.endPosition.column - lib.startPosition.column,
        tokenType: TYPE_IDX.namespace,
      });
    }
    if (ds && ds.startPosition.row === ds.endPosition.row) {
      tokens.push({
        line: ds.startPosition.row,
        startChar: ds.startPosition.column,
        length: ds.endPosition.column - ds.startPosition.column,
        tokenType: TYPE_IDX.class,
      });
    }
  }

  tokens.sort(
    (a, b) => a.line - b.line || a.startChar - b.startChar || a.tokenType - b.tokenType,
  );

  const builder = new SemanticTokensBuilder();
  let lastLine = -1;
  let lastEnd = -1;
  for (const t of tokens) {
    if (t.length <= 0) continue;
    if (t.line === lastLine && t.startChar < lastEnd) continue;
    builder.push(t.line, t.startChar, t.length, t.tokenType, 0);
    lastLine = t.line;
    lastEnd = t.startChar + t.length;
  }
  return builder.build();
}

export function handleSemanticTokensFull(
  params: SemanticTokensParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
  symbolIndex: SymbolIndex,
): SemanticTokens {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return { data: [] };
  const tree = parser.parse(doc.getText());
  if (!tree) return { data: [] };
  return computeSemanticTokens(tree.rootNode, symbolIndex);
}
