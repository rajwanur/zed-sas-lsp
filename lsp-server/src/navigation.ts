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
  Location,
  WorkspaceEdit,
  Range,
  TextEdit,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode, Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import fs from "node:fs";
import { URI } from "vscode-uri";
import { SymbolIndex } from "./symbol-index.js";
import { NODE_TYPES, SYMBOL_KINDS } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";
import { nodeToRange } from "./utils/position.js";
import { identifyNavigationSymbol } from "./analysis/cursor-symbol.js";

/**
 * Read a document's text from open TextDocuments first, falling back to disk
 * for unopened workspace files indexed during initial scan.
 */
function readDocumentText(
  uri: string,
  documents: TextDocuments<TextDocument>,
): string | undefined {
  const open = documents.get(uri);
  if (open) return open.getText();
  if (!uri.startsWith("file:")) return undefined;
  try {
    const fsPath = URI.parse(uri).fsPath;
    return fs.readFileSync(fsPath, "utf8");
  } catch {
    return undefined;
  }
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

/**
 * Per D-08/D-09: textDocument/definition handler.
 */
export function handleDefinition(
  params: DefinitionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): Location[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  const definitions = symbolIndex.lookup(cursor.name).filter(
    e => e.kind === cursor.kind,
  );

  if (definitions.length === 0) return null;
  return definitions.map(d => ({ uri: d.uri, range: d.range }));
}

/**
 * Per D-11/D-12/D-13: textDocument/references handler across workspace files.
 */
export function handleReferences(
  params: ReferenceParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): Location[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  const getText = (uri: string) => readDocumentText(uri, documents);
  const parseText = (text: string) => parser.parse(text)?.rootNode ?? null;

  return symbolIndex.findReferences(cursor.name, cursor.kind, getText, parseText);
}

/**
 * Per D-14..D-17: textDocument/rename handler across all workspace files.
 */
export function handleRename(
  params: RenameParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): WorkspaceEdit | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  const newName = params.newName;
  const changesByUri: Record<string, TextEdit[]> = {};
  const seenEdits = new Set<string>();

  const pushEdit = (uri: string, edit: TextEdit): void => {
    const key = `${uri}:${edit.range.start.line}:${edit.range.start.character}:${edit.range.end.line}:${edit.range.end.character}`;
    if (seenEdits.has(key)) return;
    seenEdits.add(key);
    if (!changesByUri[uri]) changesByUri[uri] = [];
    changesByUri[uri].push(edit);
  };

  const getText = (uri: string) => readDocumentText(uri, documents);
  const parseText = (text: string) => parser.parse(text)?.rootNode ?? null;
  const locations = symbolIndex.findReferences(cursor.name, cursor.kind, getText, parseText);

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
      const defTree = parser.parse(defText);
      if (!defTree) continue;

      const macros = findNodesByType(defTree.rootNode, NODE_TYPES.macro_definition);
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
    }
  }

  return { changes: changesByUri };
}

/**
 * Per D-18/D-20: textDocument/prepareRename handler.
 */
export function handlePrepareRename(
  params: PrepareRenameParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): { range: Range; placeholder: string } | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const tree = parser.parse(text);
  if (!tree) return null;

  const cursor = identifyNavigationSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  if (cursor.name.toLowerCase().startsWith("sys")) {
    const entries = symbolIndex.lookup(cursor.name);
    const isAuto = entries.length === 0 || entries.every(e => e.scope === "builtin");
    if (isAuto) return null;
  }

  return {
    range: stripSigilsFromRange(cursor.range, text),
    placeholder: cursor.name,
  };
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
      const dataNameNode = child.childForFieldName("name");
      if (dataNameNode) {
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
  parser: Parser,
): DocumentSymbol[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const tree = parser.parse(text);
  if (!tree) return null;

  return collectDocumentSymbols(tree.rootNode, text, false);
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
    if (entry.kind === SYMBOL_KINDS.MACRO) kind = LspSymbolKind.Function;
    else if (entry.kind === SYMBOL_KINDS.DATASET) kind = LspSymbolKind.Struct;
    else if (entry.kind === SYMBOL_KINDS.LIBRARY) kind = LspSymbolKind.Namespace;

    results.push({
      name: entry.name,
      kind,
      location: { uri: entry.uri, range: entry.range },
      ...(entry.scope ? { containerName: entry.scope } : {}),
    });
  }

  return results;
}
