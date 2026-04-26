import type { Node as SyntaxNode } from "web-tree-sitter";
import type { Range, Location } from "vscode-languageserver/node.js";
import { nodeToRange } from "./utils/position.js";
import { NODE_TYPES, SYMBOL_KINDS, type SymbolKind } from "./analysis/node-types.js";
import { findNodesByType, extractParamNames } from "./analysis/ast-helpers.js";

export interface SymbolEntry {
  name: string;           // original case for display
  kind: SymbolKind;       // "macro" | "variable" | "parameter" | "dataset" | "library"
  uri: string;            // file URI
  range: Range;           // definition location (just the name node)
  scope: string;          // "global" | "macro:<name>" for parameters | library name for datasets | "work" for unqualified datasets
}

export class SymbolIndex {
  // Map<lowercase_name, SymbolEntry[]>
  private symbols = new Map<string, SymbolEntry[]>();
  // Track which URIs have which symbols (for removal)
  private uriSymbols = new Map<string, SymbolEntry[]>();

  updateFile(uri: string, rootNode: SyntaxNode): void {
    // Remove old symbols for this URI
    this.removeFile(uri);
    // Extract new symbols
    const entries = extractSymbols(rootNode, uri);
    this.uriSymbols.set(uri, entries);
    for (const entry of entries) {
      const key = entry.name.toLowerCase();
      const existing = this.symbols.get(key) || [];
      existing.push(entry);
      this.symbols.set(key, existing);
    }
  }

  removeFile(uri: string): void {
    const entries = this.uriSymbols.get(uri);
    if (!entries) return;
    for (const entry of entries) {
      const key = entry.name.toLowerCase();
      const list = this.symbols.get(key);
      if (list) {
        const filtered = list.filter(e => e !== entry);
        if (filtered.length === 0) {
          this.symbols.delete(key);
        } else {
          this.symbols.set(key, filtered);
        }
      }
    }
    this.uriSymbols.delete(uri);
  }

  lookup(name: string): SymbolEntry[] {
    return this.symbols.get(name.toLowerCase()) || [];
  }

  /**
   * Find all references to a symbol across all indexed files.
   * For variables: scans macro_variable_reference nodes in the AST.
   * For macros: uses text-based regex scanning for %name patterns
   *   (because user macro calls parse as ERROR nodes).
   * For parameters: scans macro_variable_reference nodes.
   *
   * Per D-13: Includes the definition site in results.
   */
  findReferences(
    name: string,
    kind: SymbolKind,
    getDocumentText: (uri: string) => string | undefined,
    parseText: (text: string) => SyntaxNode | null
  ): Location[] {
    const locations: Location[] = [];
    const lowerName = name.toLowerCase();

    // Always include definition site (D-13)
    const definitions = this.lookup(name).filter(e => e.kind === kind);
    for (const def of definitions) {
      locations.push({ uri: def.uri, range: def.range });
    }

    // Scan all indexed files for references
    for (const [uri] of this.uriSymbols) {
      const text = getDocumentText(uri);
      if (text === undefined) continue;

      if (kind === SYMBOL_KINDS.MACRO) {
        // Text-based macro call scanning (ERROR node workaround)
        locations.push(...findMacroCallSites(text, name, uri));
      } else if (kind === SYMBOL_KINDS.DATASET || kind === SYMBOL_KINDS.LIBRARY) {
        // AST-based scanning for dataset/library references in data_name nodes
        const root = parseText(text);
        if (!root) continue;
        const dataNameNodes = findNodesByType(root, NODE_TYPES.data_name);
        for (const dn of dataNameNodes) {
          // Check qualified name: library.dataset
          const libraryField = dn.childForFieldName("library");
          const datasetField = dn.childForFieldName("dataset");
          if (datasetField && datasetField.text.toLowerCase() === lowerName) {
            locations.push({ uri, range: nodeToRange(datasetField) });
          } else if (libraryField && libraryField.text.toLowerCase() === lowerName) {
            locations.push({ uri, range: nodeToRange(libraryField) });
          } else {
            // Simple identifier in data_name
            const firstChild = dn.children[0];
            if (firstChild && firstChild.type === NODE_TYPES.identifier
                && firstChild.text.toLowerCase() === lowerName) {
              locations.push({ uri, range: nodeToRange(firstChild) });
            }
          }
        }
      } else {
        // AST-based scanning for variables and parameters
        const root = parseText(text);
        if (!root) continue;
        const refs = findNodesByType(root, NODE_TYPES.macro_variable_reference);
        for (const ref of refs) {
          const nameNode = ref.childForFieldName("name");
          if (nameNode && nameNode.text.toLowerCase() === lowerName) {
            locations.push({ uri, range: nodeToRange(ref) });
          }
        }
      }
    }

    return locations;
  }

  /**
   * Scan workspace files to build initial index.
   * Per D-05: Called from onInitialized callback.
   * NOTE: Full implementation in Plan 03 (server wiring).
   */
  async scanWorkspace(_rootUri: string): Promise<void> {
    // Placeholder -- Plan 03 will implement with fs.readFile
  }
}

/**
 * Extract symbol entries from a tree-sitter AST.
 */
function extractSymbols(rootNode: SyntaxNode, uri: string): SymbolEntry[] {
  const entries: SymbolEntry[] = [];

  // 1. Extract macro definitions (D-01)
  const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
  for (const macro of macros) {
    const nameNode = macro.childForFieldName("name");
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.MACRO,
        uri,
        range: nodeToRange(nameNode),
        scope: "global",
      });
    }

    // 1b. Extract macro parameters (D-01)
    const paramsNode = macro.childForFieldName("params");
    if (paramsNode) {
      for (const child of paramsNode.children) {
        if (child.type === NODE_TYPES.macro_parameter) {
          const pn = child.childForFieldName("name");
          if (pn) {
            entries.push({
              name: pn.text,
              kind: SYMBOL_KINDS.PARAMETER,
              uri,
              range: nodeToRange(pn),
              scope: nameNode ? nameNode.text : "global",
            });
          }
        }
      }
    }
  }

  // 2. Extract top-level %LET declarations (not inside macros) (D-01)
  const letStmts = findNodesByType(rootNode, NODE_TYPES.macro_let_statement);
  for (const stmt of letStmts) {
    let parent = stmt.parent;
    let insideMacro = false;
    while (parent) {
      if (parent.type === NODE_TYPES.macro_definition) { insideMacro = true; break; }
      parent = parent.parent;
    }
    if (!insideMacro) {
      const nameNode = stmt.childForFieldName("name");
      if (nameNode) {
        entries.push({
          name: nameNode.text,
          kind: SYMBOL_KINDS.VARIABLE,
          uri,
          range: nodeToRange(nameNode),
          scope: "global",
        });
      }
    }
  }

  // 3. Extract DATA step names (DATASET kind)
  const dataSteps = findNodesByType(rootNode, NODE_TYPES.data_step);
  for (const ds of dataSteps) {
    const dataNameNode = ds.childForFieldName("name");
    if (!dataNameNode) continue;

    // Check for qualified name: library.dataset
    const libraryField = dataNameNode.childForFieldName("library");
    const datasetField = dataNameNode.childForFieldName("dataset");

    if (libraryField && datasetField) {
      // Qualified: libref.datasetname
      entries.push({
        name: datasetField.text,
        kind: SYMBOL_KINDS.DATASET,
        uri,
        range: nodeToRange(datasetField),
        scope: libraryField.text.toLowerCase(),
      });
    } else {
      // Simple identifier or _NULL_: get first child
      const firstChild = dataNameNode.children[0];
      if (firstChild && firstChild.type === NODE_TYPES.identifier) {
        const nameText = firstChild.text;
        // Skip _NULL_ data steps
        if (nameText.toUpperCase() !== "_NULL_") {
          entries.push({
            name: nameText,
            kind: SYMBOL_KINDS.DATASET,
            uri,
            range: nodeToRange(firstChild),
            scope: "work",
          });
        }
      }
    }
  }

  // 4. Extract LIBNAME declarations (LIBRARY kind)
  const libnameStmts = findNodesByType(rootNode, NODE_TYPES.libname_statement);
  for (const stmt of libnameStmts) {
    const nameNode = stmt.childForFieldName("name");
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.LIBRARY,
        uri,
        range: nodeToRange(nameNode),
        scope: "global",
      });
    }
  }

  return entries;
}

/**
 * Built-in SAS macro keywords that should not be treated as user-defined macro calls.
 */
const MACRO_KEYWORDS = new Set([
  "macro", "mend", "let", "do", "end", "if", "then", "else",
  "global", "local", "put", "sysevalf", "sysfunc", "eval",
  "scan", "substr", "upcase", "lowcase", "length", "index",
  "quote", "nrquote", "str", "nrstr", "bquote", "nrbquote",
  "cmpres", "qcmpres", "left", "qleft", "trim", "qtrim", "verify",
]);

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Find macro call sites via text scanning.
 * User macro calls (%mymacro;) parse as ERROR nodes, so AST-based
 * detection is impossible. Use regex instead.
 *
 * Excludes built-in macro keywords from matching.
 */
function findMacroCallSites(text: string, macroName: string, uri: string): Location[] {
  // Skip if the name matches a built-in keyword
  if (MACRO_KEYWORDS.has(macroName.toLowerCase())) return [];

  const results: Location[] = [];
  const pattern = new RegExp(`%${escapeRegex(macroName)}\\b`, "gi");
  let match;
  while ((match = pattern.exec(text)) !== null) {
    // Calculate line and character from match index
    const before = text.substring(0, match.index);
    const lines = before.split("\n");
    const line = lines.length - 1;
    const character = lines[lines.length - 1].length;

    results.push({
      uri,
      range: {
        start: { line, character },
        end: { line, character: character + match[0].length },
      },
    });
  }
  return results;
}
