import {
  DefinitionParams,
  ReferenceParams,
  RenameParams,
  PrepareRenameParams,
  DocumentSymbolParams,
  WorkspaceSymbolParams,
  DocumentSymbol,
  SymbolInformation,
  SymbolKind as LspSymbolKind,
  DocumentHighlight,
  DocumentHighlightKind,
  DocumentHighlightParams,
  Location,
  WorkspaceEdit,
  Range,
  TextEdit,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import fs from "node:fs";
import { SymbolIndex } from "./symbol-index.js";
import { NODE_TYPES, SYMBOL_KINDS } from "./analysis/node-types.js";
import { findNodesByType, findNodeAtPosition } from "./analysis/ast-helpers.js";
import { nodeToRange, lspPosToTsPoint } from "./utils/position.js";
import { normalizeUri, uriToFsPath } from "./utils/uri.js";
import { identifyNavigationSymbol } from "./analysis/cursor-symbol.js";
import {
  resolveMacroVarInScope,
  findMacroVarOccurrencesInScope,
} from "./analysis/local-symbols.js";
import {
  isDocumentStore,
  withDocTree,
  type ParseSource,
} from "./document-store.js";
import type { DatasetSchemaIndex } from "./analysis/dataset-schema.js";

/**
 * Read a document's text from open TextDocuments first, falling back to disk
 * for unopened workspace files indexed during initial scan.
 */
function readDocumentText(
  uri: string,
  documents: TextDocuments<TextDocument>,
  parseSource?: ParseSource,
): string | undefined {
  const key = normalizeUri(uri);
  const open = documents.get(uri) ?? documents.get(key);
  if (open) return open.getText();
  if (parseSource && isDocumentStore(parseSource)) {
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

/** Build a `withTree` callback backed by `DocumentStore` (cached/disposed) or raw `Parser` (disposed). */
function makeWithTree(
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): (uri: string, text: string, fn: (root: SyntaxNode) => void) => void {
  return (uri: string, text: string, fn: (root: SyntaxNode) => void) => {
    const key = normalizeUri(uri);
    if (isDocumentStore(parseSource)) {
      const openDoc = documents.get(uri) ?? documents.get(key);
      if (openDoc) {
        const tree = parseSource.getTree(key, openDoc);
        if (tree) fn(tree.rootNode);
        return;
      }
      const disk = parseSource.getDiskTree(key);
      if (disk && disk.text === text) {
        fn(disk.tree.rootNode);
        return;
      }
      parseSource.withTempTree(text, (tree) => {
        fn(tree.rootNode);
      });
      return;
    }
    const tree = parseSource.parse(text);
    if (!tree) return;
    try {
      fn(tree.rootNode);
    } finally {
      tree.delete();
    }
  };
}

/**
 * Slice the text covered by `range` inside `text` (handles both LF and CRLF).
 */
function sliceRangeText(text: string, range: Range): string {
  const lines = text.split(/\r?\n/);
  const startLine = range.start.line;
  const endLine = range.end.line;
  if (startLine < 0 || startLine >= lines.length) return "";
  if (startLine === endLine) {
    return lines[startLine].slice(range.start.character, range.end.character);
  }
  const parts: string[] = [lines[startLine].slice(range.start.character)];
  for (let l = startLine + 1; l < endLine && l < lines.length; l++) {
    parts.push(lines[l]);
  }
  if (endLine < lines.length) {
    parts.push(lines[endLine].slice(0, range.end.character));
  }
  return parts.join("\n");
}

/**
 * Narrow an identifier occurrence range to exclude leading `%` / `&+` sigils
 * and trailing `.` macro-variable delimiters so replacing with `newName`
 * preserves valid SAS syntax (`%newname`, `&newvar.`).
 */
function stripSigilsFromRange(range: Range, text: string | undefined): Range {
  if (!text) return range;
  const raw = sliceRangeText(text, range);
  let startOffset = 0;
  while (startOffset < raw.length && (raw[startOffset] === "%" || raw[startOffset] === "&" || /\s/.test(raw[startOffset]))) {
    startOffset++;
  }
  let endTrim = 0;
  if (raw.endsWith(".") && raw.length - startOffset > 1) {
    endTrim = 1;
  }
  if (startOffset === 0 && endTrim === 0) return range;
  return {
    start: { line: range.start.line, character: range.start.character + startOffset },
    end: { line: range.end.line, character: range.end.character - endTrim },
  };
}

const BUILTIN_LIBRARIES = new Set([
  "WORK",
  "SASHELP",
  "SASUSER",
  "MAPS",
  "MAPSSAS",
  "MAPSGFK",
]);

function findEnclosingDataOrFcmpStep(node: SyntaxNode | null): SyntaxNode | null {
  let cur: SyntaxNode | null = node;
  while (cur) {
    if (
      cur.type === NODE_TYPES.data_step ||
      cur.type === NODE_TYPES.fcmp_function_block ||
      cur.type === NODE_TYPES.fcmp_subroutine_block
    ) {
      return cur;
    }
    cur = cur.parent;
  }
  return null;
}

function sameRange(a: Range, b: Range): boolean {
  return (
    a.start.line === b.start.line &&
    a.start.character === b.start.character &&
    a.end.line === b.end.line &&
    a.end.character === b.end.character
  );
}

interface DataVarOccurrence {
  range: Range;
  isWrite: boolean;
}

function findDataVariableOccurrencesInStep(
  stepNode: SyntaxNode,
  varName: string,
  sourceText: string,
): DataVarOccurrence[] {
  const targetLower = varName.toLowerCase();
  const out: DataVarOccurrence[] = [];

  function walk(node: SyntaxNode): void {
    if (node !== stepNode) {
      if (
        node.type === NODE_TYPES.macro_definition ||
        node.type === NODE_TYPES.proc_step ||
        node.type === NODE_TYPES.data_step ||
        node.type === NODE_TYPES.data_name ||
        node.type === NODE_TYPES.data_reference ||
        node.type === NODE_TYPES.proc_option_key ||
        node.type === NODE_TYPES.data_set_option_key ||
        node.type === NODE_TYPES.macro_variable_reference
      ) {
        return;
      }
    }

    if (node.type === NODE_TYPES.identifier && node.text.toLowerCase() === targetLower) {
      const parent = node.parent;
      if (
        (parent?.type === NODE_TYPES.function_call || parent?.type === NODE_TYPES.call_statement) &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return;
      }
      if (parent?.type === "method_call" && parent.childForFieldName("method")?.startIndex === node.startIndex) {
        return;
      }
      if (parent?.type === NODE_TYPES.attrib_statement && node.previousSibling?.type === "=") {
        return;
      }

      let isWrite = false;
      if (
        (parent?.type === NODE_TYPES.assignment_statement || parent?.type === "sum_statement") &&
        (parent.childForFieldName("target")?.startIndex === node.startIndex ||
          parent.children[0]?.startIndex === node.startIndex)
      ) {
        isWrite = true;
      } else if (
        parent?.type === NODE_TYPES.do_block &&
        parent.children[1]?.startIndex === node.startIndex &&
        parent.children[2]?.type === "="
      ) {
        isWrite = true;
      } else if (
        parent?.type === NODE_TYPES.length_statement ||
        parent?.type === NODE_TYPES.format_statement ||
        parent?.type === NODE_TYPES.informat_statement ||
        parent?.type === NODE_TYPES.retain_statement ||
        parent?.type === "input_statement"
      ) {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.label_statement && node.nextSibling?.type === "=") {
        isWrite = true;
      } else if (parent?.type === NODE_TYPES.attrib_statement && node.previousSibling?.type !== "=") {
        isWrite = true;
      } else if (
        parent?.type === NODE_TYPES.array_statement &&
        parent.children.find(c => c.type === NODE_TYPES.identifier)?.startIndex === node.startIndex
      ) {
        isWrite = true;
      } else if (
        parent?.type === NODE_TYPES.fcmp_function_block ||
        parent?.type === NODE_TYPES.fcmp_subroutine_block
      ) {
        isWrite = true;
      }

      out.push({ range: nodeToRange(node, sourceText), isWrite });
      return;
    }

    for (const child of node.children) {
      walk(child);
    }
  }

  walk(stepNode);
  return out;
}

/**
 * Per D-08/D-09: textDocument/definition handler.
 */
export function handleDefinition(
  params: DefinitionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  datasetSchemaIndex?: DatasetSchemaIndex,
): Location[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  return withDocTree(doc, parseSource, (tree) => {
    const cursor = identifyNavigationSymbol(
      params.position,
      doc,
      tree.rootNode,
      symbolIndex,
      datasetSchemaIndex,
    );
    if (!cursor) return null;

    if (cursor.kind === SYMBOL_KINDS.VARIABLE || cursor.kind === SYMBOL_KINDS.PARAMETER) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const resolved = resolveMacroVarInScope(tree.rootNode, node, cursor.name, text);
      if (resolved && (resolved.scopeType === "local" || resolved.scopeType === "parameter")) {
        if (sameRange(resolved.range, cursor.range)) return null;
        return [{ uri: normalizeUri(params.textDocument.uri), range: resolved.range }];
      }
      const defs = symbolIndex.lookup(cursor.name).filter(
        e => e.kind === SYMBOL_KINDS.VARIABLE && e.scope === "global",
      );
      if (defs.length > 0) return defs.map(d => ({ uri: d.uri, range: d.range }));
      if (resolved && !sameRange(resolved.range, cursor.range)) {
        return [{ uri: normalizeUri(params.textDocument.uri), range: resolved.range }];
      }
      return null;
    }

    if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const step = findEnclosingDataOrFcmpStep(node);
      if (step) {
        const occs = findDataVariableOccurrencesInStep(step, cursor.name, text);
        const defOcc = occs.find(o => o.isWrite);
        if (defOcc && !sameRange(defOcc.range, cursor.range)) {
          return [{ uri: normalizeUri(params.textDocument.uri), range: defOcc.range }];
        }
      }
      // Fall back to DatasetSchemaIndex (inherited via SET/MERGE or used in PROC step).
      if (datasetSchemaIndex) {
        const activeDs = datasetSchemaIndex.resolveActiveDatasetForNode(tree.rootNode, node);
        if (activeDs) {
          const col = datasetSchemaIndex.getColumn(activeDs.dataset, cursor.name, activeDs.library);
          if (col && !sameRange(col.range, cursor.range)) {
            return [{ uri: col.uri, range: col.range }];
          }
        }
      }
      if (step) {
        const occs = findDataVariableOccurrencesInStep(step, cursor.name, text);
        const first = occs[0];
        if (first && !sameRange(first.range, cursor.range)) {
          return [{ uri: normalizeUri(params.textDocument.uri), range: first.range }];
        }
      }
      return null;
    }

    const definitions = symbolIndex.lookup(cursor.name).filter(
      e => e.kind === cursor.kind,
    );

    if (definitions.length === 0) return null;
    return definitions.map(d => ({ uri: d.uri, range: d.range }));
  });
}

/**
 * Per D-11/D-12/D-13: textDocument/references handler across workspace files.
 */
export function handleReferences(
  params: ReferenceParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  datasetSchemaIndex?: DatasetSchemaIndex,
): Location[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const docUri = normalizeUri(params.textDocument.uri);
  return withDocTree(doc, parseSource, (tree) => {
    const cursor = identifyNavigationSymbol(
      params.position,
      doc,
      tree.rootNode,
      symbolIndex,
      datasetSchemaIndex,
    );
    if (!cursor) return null;

    if (cursor.kind === SYMBOL_KINDS.VARIABLE || cursor.kind === SYMBOL_KINDS.PARAMETER) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const resolved = resolveMacroVarInScope(tree.rootNode, node, cursor.name, text);
      if (resolved && (resolved.scopeType === "local" || resolved.scopeType === "parameter")) {
        const occs = findMacroVarOccurrencesInScope(resolved.scopeNode, cursor.name, text, true);
        const filtered = params.context.includeDeclaration ? occs : occs.filter(o => !o.isWrite);
        return filtered.length > 0 ? filtered.map(o => ({ uri: docUri, range: o.range })) : null;
      }
    }

    if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const step = findEnclosingDataOrFcmpStep(node);
      if (!step) return null;
      const occs = findDataVariableOccurrencesInStep(step, cursor.name, text);
      const filtered = params.context.includeDeclaration ? occs : occs.filter(o => !o.isWrite);
      return filtered.length > 0
        ? filtered.map(o => ({ uri: docUri, range: o.range }))
        : null;
    }

    const getText = (uri: string) => readDocumentText(uri, documents, parseSource);
    const withTree = makeWithTree(documents, parseSource);
    const parseText = () => null;

    const refs = symbolIndex.findReferences(cursor.name, cursor.kind, getText, parseText, withTree);
    return refs.length > 0 ? refs : null;
  });
}

/**
 * Per D-14..D-17: textDocument/rename handler across all workspace files.
 */
export function handleRename(
  params: RenameParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  datasetSchemaIndex?: DatasetSchemaIndex,
): WorkspaceEdit | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const docUri = normalizeUri(params.textDocument.uri);
  return withDocTree(doc, parseSource, (tree) => {
    const cursor = identifyNavigationSymbol(
      params.position,
      doc,
      tree.rootNode,
      symbolIndex,
      datasetSchemaIndex,
    );
    if (!cursor) return null;

    const newName = params.newName;
    const changesByUri: Record<string, TextEdit[]> = {};
    const seenEdits = new Set<string>();

    const pushEdit = (uri: string, edit: TextEdit): void => {
      const norm = normalizeUri(uri);
      const key = `${norm}:${edit.range.start.line}:${edit.range.start.character}:${edit.range.end.line}:${edit.range.end.character}`;
      if (seenEdits.has(key)) return;
      seenEdits.add(key);
      if (!changesByUri[norm]) changesByUri[norm] = [];
      changesByUri[norm].push(edit);
    };

    if (cursor.kind === SYMBOL_KINDS.VARIABLE || cursor.kind === SYMBOL_KINDS.PARAMETER) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const resolved = resolveMacroVarInScope(tree.rootNode, node, cursor.name, text);
      if (resolved && (resolved.scopeType === "local" || resolved.scopeType === "parameter")) {
        for (const occ of findMacroVarOccurrencesInScope(resolved.scopeNode, cursor.name, text, true)) {
          pushEdit(docUri, { range: stripSigilsFromRange(occ.range, text), newText: newName });
        }
        return Object.keys(changesByUri).length > 0 ? { changes: changesByUri } : null;
      }
    }

    if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const step = findEnclosingDataOrFcmpStep(node);
      if (!step) return null;
      for (const occ of findDataVariableOccurrencesInStep(step, cursor.name, text)) {
        pushEdit(docUri, { range: occ.range, newText: newName });
      }
      return Object.keys(changesByUri).length > 0 ? { changes: changesByUri } : null;
    }

    const getText = (uri: string) => readDocumentText(uri, documents, parseSource);
    const withTree = makeWithTree(documents, parseSource);
    const locations = symbolIndex.findReferences(cursor.name, cursor.kind, getText, () => null, withTree);

    for (const loc of locations) {
      const targetText = getText(loc.uri);
      const cleanRange = stripSigilsFromRange(loc.range, targetText);
      pushEdit(loc.uri, {
        range: cleanRange,
        newText: newName,
      });
    }

    // For macros, also rename the closing %MEND <label> identifier
    if (cursor.kind === SYMBOL_KINDS.MACRO) {
      const definitions = symbolIndex.lookup(cursor.name).filter(e => e.kind === SYMBOL_KINDS.MACRO);
      for (const def of definitions) {
        const defText = getText(def.uri);
        if (defText === undefined) continue;
        withTree(def.uri, defText, (defRoot) => {
          const macros = findNodesByType(defRoot, NODE_TYPES.macro_definition);
          for (const macro of macros) {
            const nameNode = macro.childForFieldName("name");
            if (nameNode && nameNode.text.toLowerCase() === cursor.name.toLowerCase()) {
              for (let i = 0; i < macro.childCount; i++) {
                const child = macro.child(i);
                if (child?.type === "%mend") {
                  for (let j = i + 1; j < macro.childCount; j++) {
                    const sibling = macro.child(j);
                    if (sibling?.type === NODE_TYPES.identifier) {
                      pushEdit(def.uri, {
                        range: nodeToRange(sibling, defText),
                        newText: newName,
                      });
                    }
                    if (sibling?.type === ";") break;
                  }
                  break;
                }
              }
            }
          }
        });
      }
    }

    return Object.keys(changesByUri).length > 0 ? { changes: changesByUri } : null;
  });
}

/**
 * Per D-18/D-20: textDocument/prepareRename handler.
 */
export function handlePrepareRename(
  params: PrepareRenameParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  datasetSchemaIndex?: DatasetSchemaIndex,
): { range: Range; placeholder: string } | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  return withDocTree(doc, parseSource, (tree) => {
    const cursor = identifyNavigationSymbol(
      params.position,
      doc,
      tree.rootNode,
      symbolIndex,
      datasetSchemaIndex,
    );
    if (!cursor) return null;

    if (cursor.name.toLowerCase().startsWith("sys")) {
      const entries = symbolIndex.lookup(cursor.name);
      const isAuto = entries.length === 0 || entries.every(e => e.scope === "builtin");
      if (isAuto) return null;
    }

    if (cursor.kind === SYMBOL_KINDS.LIBRARY && BUILTIN_LIBRARIES.has(cursor.name.toUpperCase())) {
      return null;
    }

    return {
      range: stripSigilsFromRange(cursor.range, text),
      placeholder: cursor.name,
    };
  });
}

/**
 * textDocument/documentHighlight handler: highlights all in-file occurrences
 * of the navigable symbol under the cursor (Read vs Write).
 */
export function handleDocumentHighlight(
  params: DocumentHighlightParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  datasetSchemaIndex?: DatasetSchemaIndex,
): DocumentHighlight[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const uri = normalizeUri(params.textDocument.uri);
  return withDocTree(doc, parseSource, (tree) => {
    const cursor = identifyNavigationSymbol(
      params.position,
      doc,
      tree.rootNode,
      symbolIndex,
      datasetSchemaIndex,
    );
    if (!cursor) return null;

    if (cursor.kind === SYMBOL_KINDS.VARIABLE || cursor.kind === SYMBOL_KINDS.PARAMETER) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const resolved = resolveMacroVarInScope(tree.rootNode, node, cursor.name, text);
      if (resolved && (resolved.scopeType === "local" || resolved.scopeType === "parameter")) {
        const occs = findMacroVarOccurrencesInScope(resolved.scopeNode, cursor.name, text, true);
        return occs.length > 0
          ? occs.map(o => ({
              range: o.range,
              kind: o.isWrite ? DocumentHighlightKind.Write : DocumentHighlightKind.Read,
            }))
          : null;
      }
    }

    if (cursor.kind === SYMBOL_KINDS.DATA_VARIABLE) {
      const pt = lspPosToTsPoint(params.position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      const step = findEnclosingDataOrFcmpStep(node);
      if (!step) return null;
      const occs = findDataVariableOccurrencesInStep(step, cursor.name, text);
      return occs.length > 0
        ? occs.map(o => ({
            range: o.range,
            kind: o.isWrite ? DocumentHighlightKind.Write : DocumentHighlightKind.Read,
          }))
        : null;
    }

    const defs = symbolIndex
      .lookup(cursor.name)
      .filter(e => e.kind === cursor.kind && e.uri === uri);
    const refs = symbolIndex.findReferences(
      cursor.name,
      cursor.kind,
      u => (normalizeUri(u) === uri ? text : undefined),
      () => null,
      (_u, _t, fn) => fn(tree.rootNode),
    );
    const inFile = refs.filter(r => normalizeUri(r.uri) === uri);
    if (inFile.length === 0) return null;

    return inFile.map(loc => {
      const isDef = defs.some(d => sameRange(d.range, loc.range));
      return {
        range: loc.range,
        kind: isDef ? DocumentHighlightKind.Write : DocumentHighlightKind.Read,
      };
    });
  });
}

/**
 * Extract hierarchical DocumentSymbol entries from an AST container node.
 */
function collectDocumentSymbols(
  container: SyntaxNode,
  sourceText: string,
  insideMacro: boolean,
): DocumentSymbol[] {
  const symbols: DocumentSymbol[] = [];

  for (const child of container.children) {
    if (child.type === NODE_TYPES.macro_definition) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        const paramsNode = child.childForFieldName("params");
        const paramParts: string[] = [];
        if (paramsNode) {
          for (const pc of paramsNode.children) {
            if (pc.type === NODE_TYPES.macro_parameter) {
              paramParts.push(pc.text);
            }
          }
        }
        const children = collectDocumentSymbols(child, sourceText, true);
        symbols.push({
          name: `%macro ${nameNode.text}`,
          ...(paramParts.length > 0 ? { detail: `(${paramParts.join(", ")})` } : {}),
          kind: LspSymbolKind.Function,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
          ...(children.length > 0 ? { children } : {}),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.data_step) {
      for (const dataNameNode of child.childrenForFieldName("name")) {
        symbols.push({
          name: `DATA ${dataNameNode.text}`,
          kind: LspSymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(dataNameNode, sourceText),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.proc_step) {
      const inner = child.children.find(c => /^proc_.+_step$/.test(c.type)) ?? child;
      const nameNode = inner.childForFieldName("name");
      const procLabel = nameNode ? nameNode.text.toUpperCase() : "STEP";
      const children = collectDocumentSymbols(inner, sourceText, insideMacro);
      symbols.push({
        name: `PROC ${procLabel}`,
        kind: LspSymbolKind.Class,
        range: nodeToRange(child, sourceText),
        selectionRange: nameNode ? nodeToRange(nameNode, sourceText) : nodeToRange(child, sourceText),
        ...(children.length > 0 ? { children } : {}),
      });
      continue;
    }

    if (child.type === NODE_TYPES.fcmp_function_block || child.type === NODE_TYPES.fcmp_subroutine_block) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: nameNode.text,
          detail: child.type === NODE_TYPES.fcmp_function_block ? "FCMP function" : "FCMP subroutine",
          kind: LspSymbolKind.Function,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.gtl_define_block) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: nameNode.text,
          detail: "GTL template",
          kind: LspSymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.template_define_block) {
      const kindNode = child.childForFieldName("kind");
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        const kindStr = kindNode ? kindNode.text.toUpperCase() : "TEMPLATE";
        const children = collectDocumentSymbols(child, sourceText, insideMacro);
        symbols.push({
          name: `DEFINE ${kindStr} ${nameNode.text}`,
          kind: LspSymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
          ...(children.length > 0 ? { children } : {}),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.ds2_block) {
      const kwTok = child.children[0]?.text?.toUpperCase() ?? "DS2";
      const nameNode = child.childForFieldName("name") ?? child.children.find(c => c.type === NODE_TYPES.data_name);
      const children = collectDocumentSymbols(child, sourceText, insideMacro);
      if (nameNode) {
        symbols.push({
          name: `${kwTok} ${nameNode.text}`,
          kind: kwTok === "METHOD" ? LspSymbolKind.Method : LspSymbolKind.Struct,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
          ...(children.length > 0 ? { children } : {}),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.rsubmit_block) {
      const children = collectDocumentSymbols(child, sourceText, insideMacro);
      symbols.push({
        name: "RSUBMIT",
        kind: LspSymbolKind.Module,
        range: nodeToRange(child, sourceText),
        selectionRange: nodeToRange(child.children[0] ?? child, sourceText),
        ...(children.length > 0 ? { children } : {}),
      });
      continue;
    }

    if (child.type === NODE_TYPES.iml_module_block) {
      const nameNode = child.children.find(c => c.type === NODE_TYPES.identifier);
      if (nameNode) {
        symbols.push({
          name: `START ${nameNode.text}`,
          detail: "IML module",
          kind: LspSymbolKind.Function,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
        });
      }
      continue;
    }

    if (child.type === "format_value_statement") {
      const kwText = child.children[0]?.text?.toUpperCase() ?? "VALUE";
      let isChar = false;
      for (let i = 1; i < child.children.length; i++) {
        const ch = child.children[i];
        if (ch.type === "$") {
          isChar = true;
          continue;
        }
        if (ch.type === NODE_TYPES.identifier) {
          symbols.push({
            name: `${kwText} ${isChar ? `$${ch.text}` : ch.text}`,
            detail: "custom format",
            kind: LspSymbolKind.TypeParameter,
            range: nodeToRange(child, sourceText),
            selectionRange: nodeToRange(ch, sourceText),
          });
          break;
        }
      }
      continue;
    }

    if (child.type === NODE_TYPES.libname_statement) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: `LIBNAME ${nameNode.text}`,
          kind: LspSymbolKind.Namespace,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.filename_statement) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: `FILENAME ${nameNode.text}`,
          kind: LspSymbolKind.File,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
        });
      }
      continue;
    }

    if (child.type === NODE_TYPES.macro_let_statement && !insideMacro) {
      const nameNode = child.childForFieldName("name");
      if (nameNode) {
        symbols.push({
          name: `%LET ${nameNode.text}`,
          kind: LspSymbolKind.Variable,
          range: nodeToRange(child, sourceText),
          selectionRange: nodeToRange(nameNode, sourceText),
        });
      }
      continue;
    }

    // Unwrap structural/control containers (global_statement, proc_body, macro_statement, macro_do_block, etc.)
    if (child.childCount > 0) {
      symbols.push(...collectDocumentSymbols(child, sourceText, insideMacro));
    }
  }

  return symbols;
}

/**
 * textDocument/documentSymbol handler for outline & breadcrumbs.
 */
export function handleDocumentSymbols(
  params: DocumentSymbolParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): DocumentSymbol[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  return withDocTree(doc, parseSource, (tree) =>
    collectDocumentSymbols(tree.rootNode, text, false),
  );
}

/**
 * workspace/symbol handler for Ctrl+T / workspace symbol search.
 */
export function handleWorkspaceSymbols(
  params: WorkspaceSymbolParams,
  symbolIndex: SymbolIndex,
): SymbolInformation[] {
  const query = (params.query ?? "").trim().toLowerCase();
  const all = symbolIndex.getAllSymbols();
  const results: SymbolInformation[] = [];

  for (const entry of all) {
    if (query && !entry.name.toLowerCase().includes(query)) continue;
    let kind: LspSymbolKind = LspSymbolKind.Variable;
    switch (entry.kind) {
      case SYMBOL_KINDS.MACRO:
      case SYMBOL_KINDS.FCMP_FUNCTION:
        kind = LspSymbolKind.Function;
        break;
      case SYMBOL_KINDS.DATASET:
      case SYMBOL_KINDS.TEMPLATE:
        kind = LspSymbolKind.Struct;
        break;
      case SYMBOL_KINDS.LIBRARY:
        kind = LspSymbolKind.Namespace;
        break;
      case SYMBOL_KINDS.FILENAME:
        kind = LspSymbolKind.File;
        break;
      case SYMBOL_KINDS.FORMAT:
        kind = LspSymbolKind.TypeParameter;
        break;
      case SYMBOL_KINDS.IML_MODULE:
        kind = LspSymbolKind.Method;
        break;
      default:
        kind = LspSymbolKind.Variable;
        break;
    }

    results.push({
      name: entry.name,
      kind,
      location: { uri: entry.uri, range: entry.range },
      ...(entry.scope ? { containerName: entry.scope } : {}),
    });
  }

  return results;
}
