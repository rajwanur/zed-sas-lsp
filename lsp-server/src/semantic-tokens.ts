import {
  SemanticTokensBuilder,
  type Range,
  type SemanticTokens,
  type SemanticTokensDelta,
  type SemanticTokensDeltaParams,
  type SemanticTokensLegend,
  type SemanticTokensParams,
  type SemanticTokensRangeParams,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { NODE_TYPES, SYMBOL_KINDS } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";
import { resolveMacroVarInScope } from "./analysis/local-symbols.js";
import { AUTO_MACRO_VARS } from "./catalogs.js";
import type { SymbolIndex } from "./symbol-index.js";
import { withDocTree, type ParseSource } from "./document-store.js";
import { normalizeUri } from "./utils/uri.js";

export const SEMANTIC_TOKEN_TYPES = [
  "macro",
  "variable",
  "parameter",
  "function",
  "type",
  "namespace",
  "class",
] as const;

export const SEMANTIC_TOKEN_MODIFIERS = [
  "declaration",
  "readonly",
  "defaultLibrary",
  "static",
  "deprecated",
] as const;

export const SEMANTIC_TOKENS_LEGEND: SemanticTokensLegend = {
  tokenTypes: [...SEMANTIC_TOKEN_TYPES],
  tokenModifiers: [...SEMANTIC_TOKEN_MODIFIERS],
};

const TYPE_IDX = {
  macro: 0,
  variable: 1,
  parameter: 2,
  function: 3,
  type: 4,
  namespace: 5,
  class: 6,
} as const;

const MOD_BIT = {
  declaration: 1 << 0,
  readonly: 1 << 1,
  defaultLibrary: 1 << 2,
  static: 1 << 3,
  deprecated: 1 << 4,
} as const;

const AUTO_VAR_SET = new Set(AUTO_MACRO_VARS.map(v => v.name.toUpperCase()));
const BUILTIN_LIB_SET = new Set(["WORK", "SASHELP", "SASUSER", "MAPS", "MAPSSAS", "MAPSGFK"]);

interface RawToken {
  line: number;
  startChar: number;
  length: number;
  tokenType: number;
  tokenModifiers: number;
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

function collectRawSemanticTokens(
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
  filterRange?: Range,
): RawToken[] {
  const tokens: RawToken[] = [];

  const inFilter = (line: number): boolean => {
    if (!filterRange) return true;
    return line >= filterRange.start.line && line <= filterRange.end.line;
  };

  const pushTok = (
    line: number,
    startChar: number,
    length: number,
    tokenType: number,
    tokenModifiers = 0,
  ): void => {
    if (length <= 0 || !inFilter(line)) return;
    tokens.push({ line, startChar, length, tokenType, tokenModifiers });
  };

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

  // Helper to classify a macro variable reference by scope/automatic status
  const classifyMacroVar = (
    anchorNode: SyntaxNode,
    name: string,
  ): { tokenType: number; mods: number } => {
    if (AUTO_VAR_SET.has(name.toUpperCase())) {
      return { tokenType: TYPE_IDX.variable, mods: MOD_BIT.readonly | MOD_BIT.defaultLibrary };
    }
    const res = resolveMacroVarInScope(rootNode, anchorNode, name);
    if (res?.scopeType === "parameter") {
      return { tokenType: TYPE_IDX.parameter, mods: 0 };
    }
    if (res?.scopeType === "global") {
      return { tokenType: TYPE_IDX.variable, mods: MOD_BIT.static };
    }
    return { tokenType: TYPE_IDX.variable, mods: 0 };
  };

  // 1. Macro definitions & parameter declarations
  for (const mac of findNodesByType(rootNode, NODE_TYPES.macro_definition)) {
    const nameNode = mac.childForFieldName("name");
    if (nameNode) {
      pushTok(
        nameNode.startPosition.row,
        nameNode.startPosition.column,
        nameNode.endPosition.column - nameNode.startPosition.column,
        TYPE_IDX.macro,
        MOD_BIT.declaration,
      );
    }
    const paramsNode = mac.childForFieldName("params");
    if (paramsNode) {
      for (const ch of paramsNode.children) {
        if (ch.type !== NODE_TYPES.macro_parameter) continue;
        const pn = ch.childForFieldName("name");
        if (pn) {
          pushTok(
            pn.startPosition.row,
            pn.startPosition.column,
            pn.endPosition.column - pn.startPosition.column,
            TYPE_IDX.parameter,
            MOD_BIT.declaration,
          );
        }
      }
    }
  }

  // 2. Macro variable declarations (%LET, %LOCAL, %GLOBAL) and references (&var)
  for (const letStmt of findNodesByType(rootNode, NODE_TYPES.macro_let_statement)) {
    const nameNode = letStmt.childForFieldName("name");
    if (!nameNode || nameNode.type !== NODE_TYPES.identifier) continue;
    let isInsideMac = false;
    let p = letStmt.parent;
    while (p) {
      if (p.type === NODE_TYPES.macro_definition) { isInsideMac = true; break; }
      p = p.parent;
    }
    pushTok(
      nameNode.startPosition.row,
      nameNode.startPosition.column,
      nameNode.endPosition.column - nameNode.startPosition.column,
      TYPE_IDX.variable,
      isInsideMac ? MOD_BIT.declaration : MOD_BIT.declaration | MOD_BIT.static,
    );
  }
  for (const gStmt of findNodesByType(rootNode, NODE_TYPES.macro_global_statement)) {
    for (const ch of gStmt.children) {
      if (ch.type === NODE_TYPES.identifier) {
        pushTok(
          ch.startPosition.row,
          ch.startPosition.column,
          ch.endPosition.column - ch.startPosition.column,
          TYPE_IDX.variable,
          MOD_BIT.declaration | MOD_BIT.static,
        );
      }
    }
  }
  for (const ref of findNodesByType(rootNode, NODE_TYPES.macro_variable_reference)) {
    if (isInsideNonResolvingQuote(ref)) continue;
    const nameNode = ref.childForFieldName("name");
    if (!nameNode) continue;
    if (ref.startPosition.row !== ref.endPosition.row) continue;
    const { tokenType, mods } = classifyMacroVar(ref, nameNode.text);
    pushTok(
      ref.startPosition.row,
      ref.startPosition.column,
      ref.endPosition.column - ref.startPosition.column,
      tokenType,
      mods,
    );
  }

  // 3. Macro variable references inside double-quoted strings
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
      const { tokenType, mods } = classifyMacroVar(dqs, m[1]);
      pushTok(line, startChar, m[0].length, tokenType, mods);
    }
  }

  // 4. User-defined %macro calls
  for (const call of findNodesByType(rootNode, NODE_TYPES.macro_call_statement)) {
    const nameNode = call.childForFieldName("name");
    if (!nameNode) continue;
    const bare = nameNode.text.trim().replace(/^%+/, "").toLowerCase();
    if (userMacros.has(bare)) {
      pushTok(
        nameNode.startPosition.row,
        nameNode.startPosition.column,
        nameNode.endPosition.column - nameNode.startPosition.column,
        TYPE_IDX.macro,
        0,
      );
    }
  }

  // 5. User-defined PROC FCMP declarations & calls
  for (const blockType of [NODE_TYPES.fcmp_function_block, NODE_TYPES.fcmp_subroutine_block]) {
    for (const blk of findNodesByType(rootNode, blockType)) {
      const nameNode = blk.childForFieldName("name");
      if (nameNode) {
        pushTok(
          nameNode.startPosition.row,
          nameNode.startPosition.column,
          nameNode.endPosition.column - nameNode.startPosition.column,
          TYPE_IDX.function,
          MOD_BIT.declaration,
        );
      }
    }
  }
  for (const fc of [
    ...findNodesByType(rootNode, NODE_TYPES.function_call),
    ...findNodesByType(rootNode, NODE_TYPES.call_statement),
  ]) {
    const nameNode = fc.childForFieldName("name");
    if (!nameNode) continue;
    if (userFcmp.has(nameNode.text.toLowerCase())) {
      pushTok(
        nameNode.startPosition.row,
        nameNode.startPosition.column,
        nameNode.endPosition.column - nameNode.startPosition.column,
        TYPE_IDX.function,
        0,
      );
    }
  }

  // 6. Custom PROC FORMAT definitions & format specifiers
  for (const stmt of findNodesByType(rootNode, "format_value_statement")) {
    for (let i = 1; i < stmt.children.length; i++) {
      const ch = stmt.children[i];
      if (ch.type === "$") continue;
      if (ch.type === NODE_TYPES.identifier) {
        pushTok(
          ch.startPosition.row,
          ch.startPosition.column,
          ch.endPosition.column - ch.startPosition.column,
          TYPE_IDX.type,
          MOD_BIT.declaration,
        );
        break;
      }
    }
  }
  for (const fmt of findNodesByType(rootNode, NODE_TYPES.format_specifier)) {
    const stem = fmt.text.trim().toLowerCase().replace(/\d*(?:\.\d*)?\.?$/, "");
    if (userFormats.has(stem)) {
      pushTok(
        fmt.startPosition.row,
        fmt.startPosition.column,
        fmt.endPosition.column - fmt.startPosition.column,
        TYPE_IDX.type,
        0,
      );
    }
  }

  // 7. LIBNAME declarations, libraries, and dataset references
  for (const libStmt of findNodesByType(rootNode, NODE_TYPES.libname_statement)) {
    const nameNode = libStmt.childForFieldName("name");
    if (nameNode) {
      pushTok(
        nameNode.startPosition.row,
        nameNode.startPosition.column,
        nameNode.endPosition.column - nameNode.startPosition.column,
        TYPE_IDX.namespace,
        MOD_BIT.declaration,
      );
    }
  }
  for (const dn of findNodesByType(rootNode, NODE_TYPES.data_name)) {
    const lib = dn.childForFieldName("library");
    const ds = dn.childForFieldName("dataset");
    if (lib) {
      const upper = lib.text.toUpperCase();
      if (BUILTIN_LIB_SET.has(upper)) {
        pushTok(
          lib.startPosition.row,
          lib.startPosition.column,
          lib.endPosition.column - lib.startPosition.column,
          TYPE_IDX.namespace,
          MOD_BIT.defaultLibrary,
        );
      } else if (userLibs.has(lib.text.toLowerCase())) {
        pushTok(
          lib.startPosition.row,
          lib.startPosition.column,
          lib.endPosition.column - lib.startPosition.column,
          TYPE_IDX.namespace,
          0,
        );
      }
    }
    if (ds && ds.startPosition.row === ds.endPosition.row) {
      pushTok(
        ds.startPosition.row,
        ds.startPosition.column,
        ds.endPosition.column - ds.startPosition.column,
        TYPE_IDX.class,
        0,
      );
    }
  }

  tokens.sort(
    (a, b) => a.line - b.line || a.startChar - b.startChar || a.tokenType - b.tokenType,
  );
  return tokens;
}

function pushTokensToBuilder(builder: SemanticTokensBuilder, tokens: RawToken[]): void {
  let lastLine = -1;
  let lastEnd = -1;
  for (const t of tokens) {
    if (t.length <= 0) continue;
    if (t.line === lastLine && t.startChar < lastEnd) continue;
    builder.push(t.line, t.startChar, t.length, t.tokenType, t.tokenModifiers);
    lastLine = t.line;
    lastEnd = t.startChar + t.length;
  }
}

/** Per-URI cache enabling LSP 3.17 incremental `semanticTokens/full/delta`. */
export class SemanticTokensCache {
  private builders = new Map<string, SemanticTokensBuilder>();

  buildFull(uri: string, tokens: RawToken[]): SemanticTokens {
    const key = normalizeUri(uri);
    const builder = new SemanticTokensBuilder();
    pushTokensToBuilder(builder, tokens);
    this.builders.set(key, builder);
    return builder.build();
  }

  buildDelta(uri: string, previousResultId: string, tokens: RawToken[]): SemanticTokens | SemanticTokensDelta {
    const key = normalizeUri(uri);
    const builder = this.builders.get(key) ?? new SemanticTokensBuilder();
    builder.previousResult(previousResultId);
    pushTokensToBuilder(builder, tokens);
    this.builders.set(key, builder);
    return builder.buildEdits();
  }

  clearUri(uri: string): void {
    this.builders.delete(normalizeUri(uri));
  }
}

export const semanticTokensCache = new SemanticTokensCache();

/**
 * Compute full-document semantic tokens (stateless helper retained for tests).
 */
export function computeSemanticTokens(
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
  filterRange?: Range,
): SemanticTokens {
  const tokens = collectRawSemanticTokens(rootNode, symbolIndex, filterRange);
  const builder = new SemanticTokensBuilder();
  pushTokensToBuilder(builder, tokens);
  return builder.build();
}

export function handleSemanticTokensFull(
  params: SemanticTokensParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  symbolIndex: SymbolIndex,
  cache: SemanticTokensCache = semanticTokensCache,
): SemanticTokens {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return { data: [] };
  return (
    withDocTree(doc, parseSource, (tree) => {
      const tokens = collectRawSemanticTokens(tree.rootNode, symbolIndex);
      return cache.buildFull(params.textDocument.uri, tokens);
    }) ?? { data: [] }
  );
}

export function handleSemanticTokensDelta(
  params: SemanticTokensDeltaParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  symbolIndex: SymbolIndex,
  cache: SemanticTokensCache = semanticTokensCache,
): SemanticTokens | SemanticTokensDelta {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return { edits: [] };
  return (
    withDocTree(doc, parseSource, (tree) => {
      const tokens = collectRawSemanticTokens(tree.rootNode, symbolIndex);
      return cache.buildDelta(
        params.textDocument.uri,
        params.previousResultId,
        tokens,
      );
    }) ?? { edits: [] }
  );
}

export function handleSemanticTokensRange(
  params: SemanticTokensRangeParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  symbolIndex: SymbolIndex,
): SemanticTokens {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return { data: [] };
  return (
    withDocTree(doc, parseSource, (tree) =>
      computeSemanticTokens(tree.rootNode, symbolIndex, params.range),
    ) ?? { data: [] }
  );
}
