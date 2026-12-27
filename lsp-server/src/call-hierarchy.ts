import {
  SymbolKind as LspSymbolKind,
  type CallHierarchyIncomingCall,
  type CallHierarchyIncomingCallsParams,
  type CallHierarchyItem,
  type CallHierarchyOutgoingCall,
  type CallHierarchyOutgoingCallsParams,
  type CallHierarchyPrepareParams,
  type Range,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import path from "node:path";
import fs from "node:fs";
import { NODE_TYPES, SYMBOL_KINDS, type SymbolKind } from "./analysis/node-types.js";
import { findNodeAtPosition, findNodesByType } from "./analysis/ast-helpers.js";
import { identifyNavigationSymbol } from "./analysis/cursor-symbol.js";
import { SymbolIndex } from "./symbol-index.js";
import {
  isDocumentStore,
  withDocTree,
  type ParseSource,
} from "./document-store.js";
import { nodeToRange } from "./utils/position.js";
import { normalizeUri, uriToFsPath } from "./utils/uri.js";

interface CallHierarchyData {
  symbolKind: SymbolKind;
  name: string;
}

function readWorkspaceText(
  uri: string,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): string | undefined {
  const key = normalizeUri(uri);
  const open = documents.get(uri) ?? documents.get(key);
  if (open) return open.getText();
  if (isDocumentStore(parseSource)) {
    const openText = parseSource.getOpenText(key);
    if (openText !== undefined) return openText;
    const disk = parseSource.getDiskTree(key);
    if (disk) return disk.text;
  }
  const fsPath = uriToFsPath(key);
  if (!fsPath) return undefined;
  try {
    return fs.readFileSync(fsPath, "utf8");
  } catch {
    return undefined;
  }
}

function runWithFileTree(
  uri: string,
  text: string,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  fn: (root: SyntaxNode) => void,
): void {
  const key = normalizeUri(uri);
  if (isDocumentStore(parseSource)) {
    const openDoc = documents.get(uri) ?? documents.get(key);
    if (openDoc) {
      const t = parseSource.getTree(key, openDoc);
      if (t) fn(t.rootNode);
      return;
    }
    const disk = parseSource.getDiskTree(key);
    if (disk && disk.text === text) {
      fn(disk.tree.rootNode);
      return;
    }
    parseSource.withTempTree(text, (t) => fn(t.rootNode));
    return;
  }
  const tree = parseSource.parse(text);
  if (!tree) return;
  try {
    fn(tree.rootNode);
  } finally {
    tree.delete();
  }
}

function findEnclosingCallable(
  node: SyntaxNode,
  uri: string,
  text: string,
): CallHierarchyItem {
  let cur: SyntaxNode | null = node.parent;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_definition) {
      const nameNode = cur.childForFieldName("name");
      if (nameNode) {
        return {
          name: `%${nameNode.text}`,
          kind: LspSymbolKind.Function,
          uri,
          range: nodeToRange(cur, text),
          selectionRange: nodeToRange(nameNode, text),
          data: { symbolKind: SYMBOL_KINDS.MACRO, name: nameNode.text } satisfies CallHierarchyData,
        };
      }
    }
    if (cur.type === NODE_TYPES.fcmp_function_block || cur.type === NODE_TYPES.fcmp_subroutine_block) {
      const nameNode = cur.childForFieldName("name");
      if (nameNode) {
        return {
          name: nameNode.text,
          kind: LspSymbolKind.Function,
          detail: "PROC FCMP",
          uri,
          range: nodeToRange(cur, text),
          selectionRange: nodeToRange(nameNode, text),
          data: { symbolKind: SYMBOL_KINDS.FCMP_FUNCTION, name: nameNode.text } satisfies CallHierarchyData,
        };
      }
    }
    if (cur.type === NODE_TYPES.data_step) {
      const nameNode = cur.childForFieldName("name");
      const label = nameNode ? `DATA ${nameNode.text}` : "DATA step";
      return {
        name: label,
        kind: LspSymbolKind.Struct,
        uri,
        range: nodeToRange(cur, text),
        selectionRange: nodeToRange(nameNode ?? cur, text),
      };
    }
    if (cur.type === NODE_TYPES.proc_generic_step) {
      const nameNode = cur.childForFieldName("name");
      const label = nameNode ? `PROC ${nameNode.text.toUpperCase()}` : "PROC step";
      return {
        name: label,
        kind: LspSymbolKind.Class,
        uri,
        range: nodeToRange(cur, text),
        selectionRange: nodeToRange(nameNode ?? cur, text),
      };
    }
    cur = cur.parent;
  }
  const baseName = path.basename(uri) || uri;
  const zeroRange: Range = { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } };
  return {
    name: baseName,
    kind: LspSymbolKind.File,
    uri,
    range: zeroRange,
    selectionRange: zeroRange,
  };
}

export function handlePrepareCallHierarchy(
  params: CallHierarchyPrepareParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): CallHierarchyItem[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  const text = doc.getText();
  return withDocTree(doc, parseSource, (tree) => {
    const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex);
    if (!cursor) return null;
    if (cursor.kind !== SYMBOL_KINDS.MACRO && cursor.kind !== SYMBOL_KINDS.FCMP_FUNCTION) {
      return null;
    }
    const defs = symbolIndex.lookup(cursor.name).filter(e => e.kind === cursor.kind);
    if (defs.length === 0) return null;
    return defs.map(def => ({
      name: cursor.kind === SYMBOL_KINDS.MACRO ? `%${def.name}` : def.name,
      kind: LspSymbolKind.Function,
      detail: cursor.kind === SYMBOL_KINDS.MACRO ? "macro" : `PROC FCMP ${def.scope}`,
      uri: def.uri,
      range: def.range,
      selectionRange: def.range,
      data: { symbolKind: cursor.kind, name: def.name } satisfies CallHierarchyData,
    }));
  });
}

export function handleIncomingCalls(
  params: CallHierarchyIncomingCallsParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): CallHierarchyIncomingCall[] {
  const data = params.item.data as CallHierarchyData | undefined;
  const kind = data?.symbolKind ?? (params.item.name.startsWith("%") ? SYMBOL_KINDS.MACRO : SYMBOL_KINDS.FCMP_FUNCTION);
  const targetName = (data?.name ?? params.item.name.replace(/^%+/, "")).toLowerCase();

  const grouped = new Map<string, CallHierarchyIncomingCall>();
  const addCall = (from: CallHierarchyItem, fromRange: Range) => {
    const key = `${from.uri}:${from.name}:${from.selectionRange.start.line}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.fromRanges.push(fromRange);
    } else {
      grouped.set(key, { from, fromRanges: [fromRange] });
    }
  };

  for (const uri of symbolIndex.getIndexedUris()) {
    const text = readWorkspaceText(uri, documents, parseSource);
    if (text === undefined) continue;
    runWithFileTree(uri, text, documents, parseSource, (root) => {
      if (kind === SYMBOL_KINDS.MACRO) {
        for (const call of findNodesByType(root, NODE_TYPES.macro_call_statement)) {
          const nameNode = call.childForFieldName("name");
          if (!nameNode) continue;
          const bare = nameNode.text.trim().replace(/^%+/, "").toLowerCase();
          if (bare !== targetName) continue;
          const caller = findEnclosingCallable(call, uri, text);
          addCall(caller, nodeToRange(nameNode, text));
        }
      } else if (kind === SYMBOL_KINDS.FCMP_FUNCTION) {
        for (const node of [
          ...findNodesByType(root, NODE_TYPES.function_call),
          ...findNodesByType(root, NODE_TYPES.call_statement),
        ]) {
          const nameNode = node.childForFieldName("name");
          if (!nameNode || nameNode.text.toLowerCase() !== targetName) continue;
          const caller = findEnclosingCallable(node, uri, text);
          addCall(caller, nodeToRange(nameNode, text));
        }
      }
    });
  }

  return Array.from(grouped.values());
}

export function handleOutgoingCalls(
  params: CallHierarchyOutgoingCallsParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): CallHierarchyOutgoingCall[] {
  const data = params.item.data as CallHierarchyData | undefined;
  const kind = data?.symbolKind ?? (params.item.name.startsWith("%") ? SYMBOL_KINDS.MACRO : SYMBOL_KINDS.FCMP_FUNCTION);
  const name = data?.name ?? params.item.name.replace(/^%+/, "");
  const uri = normalizeUri(params.item.uri);
  const text = readWorkspaceText(uri, documents, parseSource);
  if (text === undefined) return [];

  const grouped = new Map<string, CallHierarchyOutgoingCall>();
  const addOutgoing = (to: CallHierarchyItem, fromRange: Range) => {
    const key = `${to.uri}:${to.name}:${to.selectionRange.start.line}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.fromRanges.push(fromRange);
    } else {
      grouped.set(key, { to, fromRanges: [fromRange] });
    }
  };

  runWithFileTree(uri, text, documents, parseSource, (root) => {
    const sel = params.item.selectionRange;
    const targetNode = findNodeAtPosition(root, sel.start.line, sel.start.character);
    let container: SyntaxNode | null = targetNode;
    while (container) {
      if (kind === SYMBOL_KINDS.MACRO && container.type === NODE_TYPES.macro_definition) break;
      if (
        kind === SYMBOL_KINDS.FCMP_FUNCTION &&
        (container.type === NODE_TYPES.fcmp_function_block || container.type === NODE_TYPES.fcmp_subroutine_block)
      ) {
        break;
      }
      container = container.parent;
    }
    if (!container) return;

    // Outgoing %macro calls
    for (const call of findNodesByType(container, NODE_TYPES.macro_call_statement)) {
      const nameNode = call.childForFieldName("name");
      if (!nameNode) continue;
      const bare = nameNode.text.trim().replace(/^%+/, "");
      if (bare.toLowerCase() === name.toLowerCase() && kind === SYMBOL_KINDS.MACRO) continue;
      const targetDef = symbolIndex.lookup(bare).find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (!targetDef) continue;
      addOutgoing(
        {
          name: `%${targetDef.name}`,
          kind: LspSymbolKind.Function,
          detail: "macro",
          uri: targetDef.uri,
          range: targetDef.range,
          selectionRange: targetDef.range,
          data: { symbolKind: SYMBOL_KINDS.MACRO, name: targetDef.name } satisfies CallHierarchyData,
        },
        nodeToRange(nameNode, text),
      );
    }

    // Outgoing PROC FCMP calls
    for (const node of [
      ...findNodesByType(container, NODE_TYPES.function_call),
      ...findNodesByType(container, NODE_TYPES.call_statement),
    ]) {
      const nameNode = node.childForFieldName("name");
      if (!nameNode) continue;
      const targetDef = symbolIndex.lookup(nameNode.text).find(e => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      if (!targetDef) continue;
      addOutgoing(
        {
          name: targetDef.name,
          kind: LspSymbolKind.Function,
          detail: `PROC FCMP ${targetDef.scope}`,
          uri: targetDef.uri,
          range: targetDef.range,
          selectionRange: targetDef.range,
          data: { symbolKind: SYMBOL_KINDS.FCMP_FUNCTION, name: targetDef.name } satisfies CallHierarchyData,
        },
        nodeToRange(nameNode, text),
      );
    }
  });

  return Array.from(grouped.values());
}
