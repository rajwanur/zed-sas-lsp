import {
  DefinitionParams,
  ReferenceParams,
  RenameParams,
  PrepareRenameParams,
  Location,
  WorkspaceEdit,
  Range,
  TextEdit,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode, Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { SymbolIndex, type SymbolEntry } from "./symbol-index.js";
import { NODE_TYPES, SYMBOL_KINDS, type SymbolKind } from "./analysis/node-types.js";
import { findNodeAtPosition, findNodesByType } from "./analysis/ast-helpers.js";
import { nodeToRange } from "./utils/position.js";

/**
 * Represents the symbol identified under the cursor position.
 */
interface CursorSymbol {
  name: string;       // the symbol name (without & or %)
  kind: SymbolKind;   // macro, variable, or parameter
  range: Range;       // range of the symbol at cursor
}

/**
 * Identify what symbol is under the cursor position.
 *
 * Strategy (D-10):
 * 1. Parse the document at cursor position
 * 2. Find the deepest AST node at that position
 * 3. Check node type:
 *    - macro_variable_reference: the &varname under cursor -> variable or parameter
 *    - identifier in various contexts -> macro name
 * 4. For macro calls (%mymacro), the text parses as ERROR nodes,
 *    so fall back to text-based detection: check if the character
 *    before the cursor is '%' and the following text matches a known macro name.
 */
function identifyCursorSymbol(
  position: { line: number; character: number },
  document: TextDocument,
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex
): CursorSymbol | null {
  const row = position.line;
  const col = position.character;

  // Try AST-based identification first
  let node = findNodeAtPosition(rootNode, row, col);
  if (node) {
    // If we landed on an anonymous node (e.g., '&'), walk up to the first named ancestor
    if (!node.isNamed && node.parent) {
      node = node.parent;
    }
    // Case 1: macro_variable_reference node (well-formed &varname)
    if (node.type === NODE_TYPES.macro_variable_reference) {
      const nameNode = node.childForFieldName("name");
      if (nameNode) {
        const name = nameNode.text;
        // Check if it's a known variable or parameter
        const entries = symbolIndex.lookup(name);
        const varEntry = entries.find(e => e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER);
        if (varEntry) {
          return {
            name,
            kind: varEntry.kind,
            range: nodeToRange(node),
          };
        }
        // Unknown variable -- still navigable if we can find it
        return {
          name,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node),
        };
      }
    }

    // Case 2: identifier inside macro_parameters -> parameter
    if (node.type === NODE_TYPES.identifier) {
      const parent = node.parent;

      // identifier in macro_definition name field -> macro definition
      if (parent?.type === NODE_TYPES.macro_definition) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.MACRO,
          range: nodeToRange(node),
        };
      }

      // identifier in macro_parameter name field -> parameter
      if (parent?.type === NODE_TYPES.macro_parameter) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.PARAMETER,
          range: nodeToRange(node),
        };
      }

      // identifier in macro_let_statement name field -> variable definition
      if (parent?.type === NODE_TYPES.macro_let_statement) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node),
        };
      }

      // identifier that is a macro call site (check against index)
      const entries = symbolIndex.lookup(node.text);
      const macroEntry = entries.find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.MACRO,
          range: nodeToRange(node),
        };
      }
    }
  }

  // Case 3: Text-based macro call detection (ERROR node workaround)
  // Check if cursor is on a %macroname pattern in the text
  const lineText = document.getText({
    start: { line: row, character: 0 },
    end: { line: row, character: col + 100 }, // look ahead
  });

  // Find %name pattern that includes the cursor position
  const macroPattern = /%([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let match;
  while ((match = macroPattern.exec(lineText)) !== null) {
    const matchStart = match.index;
    const matchEnd = match.index + match[0].length;
    // The '%' is at matchStart, name starts at matchStart+1
    const nameStart = matchStart + 1;
    if (col >= nameStart && col < matchEnd) {
      const macroName = match[1];
      const entries = symbolIndex.lookup(macroName);
      const macroEntry = entries.find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return {
          name: macroName,
          kind: SYMBOL_KINDS.MACRO,
          range: {
            start: { line: row, character: matchStart },
            end: { line: row, character: matchEnd },
          },
        };
      }
    }
  }

  return null;
}

/**
 * Per D-08: textDocument/definition handler.
 * Resolves &varname to %LET/parameter, %macroname to %MACRO definition.
 * Per D-09: Returns all matching definitions as Location[] (not single Location).
 */
export function handleDefinition(
  params: DefinitionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): Location[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyCursorSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  // Find matching definitions
  const definitions = symbolIndex.lookup(cursor.name).filter(
    e => e.kind === cursor.kind
  );

  if (definitions.length === 0) return null;

  return definitions.map(d => ({ uri: d.uri, range: d.range }));
}

/**
 * Per D-11: textDocument/references handler.
 * Search all indexed documents for references to the selected symbol.
 * Per D-12: AST-aware matching -- only macro_variable_reference nodes and macro call sites.
 * Per D-13: Include the definition site itself.
 */
export function handleReferences(
  params: ReferenceParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): Location[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyCursorSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  const getText = (uri: string) => {
    const d = documents.get(uri);
    return d?.getText();
  };

  const parseText = (text: string) => {
    const t = parser.parse(text);
    return t?.rootNode ?? null;
  };

  return symbolIndex.findReferences(cursor.name, cursor.kind, getText, parseText);
}

/**
 * Per D-14: textDocument/rename handler.
 * AST-aware rename -- only rename matching identifier nodes.
 * Per D-15: Workspace-wide rename, WorkspaceEdit grouped by URI.
 * Per D-16: Macro rename: %MACRO name, %MEND label, all call sites.
 * Per D-17: Variable rename: %LET name (or param name), all &varname references.
 */
export function handleRename(
  params: RenameParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): WorkspaceEdit | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyCursorSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  const newName = params.newName;
  const changesByUri: Record<string, TextEdit[]> = {};

  // Get all reference locations
  const getText = (uri: string) => documents.get(uri)?.getText();
  const parseText = (text: string) => parser.parse(text)?.rootNode ?? null;
  const locations = symbolIndex.findReferences(cursor.name, cursor.kind, getText, parseText);

  // Add rename edits for all reference locations
  for (const loc of locations) {
    if (!changesByUri[loc.uri]) changesByUri[loc.uri] = [];
    changesByUri[loc.uri].push({
      range: loc.range,
      newText: newName,
    });
  }

  // For macros, also rename the %MEND label
  if (cursor.kind === SYMBOL_KINDS.MACRO) {
    const definitions = symbolIndex.lookup(cursor.name).filter(e => e.kind === SYMBOL_KINDS.MACRO);
    for (const def of definitions) {
      const defDoc = documents.get(def.uri);
      if (!defDoc) continue;
      const defTree = parser.parse(defDoc.getText());
      if (!defTree) continue;

      // Find the %MEND label for this macro
      const macros = findNodesByType(defTree.rootNode, NODE_TYPES.macro_definition);
      for (const macro of macros) {
        const nameNode = macro.childForFieldName("name");
        if (nameNode && nameNode.text.toLowerCase() === cursor.name.toLowerCase()) {
          // Find %mend keyword and the identifier after it
          for (let i = 0; i < macro.childCount; i++) {
            const child = macro.child(i);
            if (child?.type === "%mend") {
              for (let j = i + 1; j < macro.childCount; j++) {
                const sibling = macro.child(j);
                if (sibling?.type === NODE_TYPES.identifier) {
                  if (!changesByUri[def.uri]) changesByUri[def.uri] = [];
                  changesByUri[def.uri].push({
                    range: nodeToRange(sibling),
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
 * Per D-18: textDocument/prepareRename handler.
 * Validates cursor is on a renameable symbol before showing rename UI.
 * Per D-20: Only allow renaming user-defined symbols (not &SYS* or keywords).
 */
export function handlePrepareRename(
  params: PrepareRenameParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): { range: Range; placeholder: string } | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyCursorSymbol(params.position, doc, tree.rootNode, symbolIndex);
  if (!cursor) return null;

  // Per D-20: Reject automatic &SYS* variables
  if (cursor.name.toLowerCase().startsWith("sys")) {
    const entries = symbolIndex.lookup(cursor.name);
    const isAuto = entries.length === 0 || entries.every(e => e.scope === "builtin");
    if (isAuto) return null;
  }

  return {
    range: cursor.range,
    placeholder: cursor.name,
  };
}
