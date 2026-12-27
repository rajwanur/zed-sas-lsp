import type { Node as SyntaxNode } from "web-tree-sitter";
import type { Range, Location } from "vscode-languageserver/node.js";
import { nodeToRange } from "./utils/position.js";
import { normalizeUri } from "./utils/uri.js";
import { NODE_TYPES, SYMBOL_KINDS, type SymbolKind } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";
import { findMacroVarOccurrencesInScope } from "./analysis/local-symbols.js";

export interface MacroParamSignature {
  name: string;
  defaultValue?: string;
}

export interface SymbolEntry {
  name: string;           // original case for display
  kind: SymbolKind;       // "macro" | "variable" | "parameter" | "dataset" | "library"
  uri: string;            // file URI
  range: Range;           // definition location (just the name node)
  scope: string;          // "global" | macro name for parameters | library name / "work" for datasets
  params?: MacroParamSignature[];
}

export class SymbolIndex {
  private symbols = new Map<string, SymbolEntry[]>();
  private uriSymbols = new Map<string, SymbolEntry[]>();
  private epoch = 0;

  getEpoch(): number {
    return this.epoch;
  }

  getIndexedUris(): string[] {
    return Array.from(this.uriSymbols.keys());
  }

  /**
   * Re-index symbols for `uri`. Returns `true` when the file's global symbol
   * signature changed (used to trigger cross-file diagnostic revalidation).
   */
  updateFile(uri: string, rootNode: SyntaxNode, sourceText?: string): boolean {
    const keyUri = normalizeUri(uri);
    const prevGlobalSig = computeGlobalSignature(this.uriSymbols.get(keyUri) ?? []);
    this.removeFileInternal(keyUri);
    const entries = extractSymbols(rootNode, keyUri, sourceText);
    this.uriSymbols.set(keyUri, entries);
    for (const entry of entries) {
      const key = entry.name.toLowerCase();
      const existing = this.symbols.get(key) || [];
      existing.push(entry);
      this.symbols.set(key, existing);
    }
    this.epoch++;
    const nextGlobalSig = computeGlobalSignature(entries);
    return prevGlobalSig !== nextGlobalSig;
  }

  removeFile(uri: string): boolean {
    const keyUri = normalizeUri(uri);
    const existed = this.uriSymbols.has(keyUri);
    if (!existed) return false;
    this.removeFileInternal(keyUri);
    this.epoch++;
    return true;
  }

  private removeFileInternal(uri: string): void {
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

  getAllSymbols(): SymbolEntry[] {
    const out: SymbolEntry[] = [];
    for (const entries of this.uriSymbols.values()) {
      out.push(...entries);
    }
    return out;
  }

  getFileSymbols(uri: string): SymbolEntry[] {
    return [...(this.uriSymbols.get(normalizeUri(uri)) || [])];
  }

  getSymbolsByKind(kind: SymbolKind): SymbolEntry[] {
    const out: SymbolEntry[] = [];
    for (const entries of this.uriSymbols.values()) {
      for (const entry of entries) {
        if (entry.kind === kind) out.push(entry);
      }
    }
    return out;
  }

  getGlobalVariables(): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const entry of this.getSymbolsByKind(SYMBOL_KINDS.VARIABLE)) {
      if (entry.scope === "global") {
        const lower = entry.name.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          out.push(entry.name);
        }
      }
    }
    return out;
  }

  /**
   * Find all references to a symbol across all indexed files.
   * Per D-13: Includes the definition site in results, deduplicated.
   *
   * Callers may pass `withTree` (preferred) to ensure WASM parse trees are
   * cached or deterministically deleted after inspecting each file.
   */
  findReferences(
    name: string,
    kind: SymbolKind,
    getDocumentText: (uri: string) => string | undefined,
    parseText: (text: string) => SyntaxNode | null,
    withTree?: (uri: string, text: string, fn: (root: SyntaxNode) => void) => void,
  ): Location[] {
    const locations: Location[] = [];
    const seen = new Set<string>();
    const lowerName = name.toLowerCase();

    const addLocation = (loc: Location): void => {
      const norm = normalizeUri(loc.uri);
      const key = `${norm}:${loc.range.start.line}:${loc.range.start.character}:${loc.range.end.line}:${loc.range.end.character}`;
      if (!seen.has(key)) {
        seen.add(key);
        locations.push({ uri: norm, range: loc.range });
      }
    };

    const runOnFile = (uri: string, text: string, fn: (root: SyntaxNode) => void): void => {
      if (withTree) {
        withTree(uri, text, fn);
      } else {
        const root = parseText(text);
        if (root) fn(root);
      }
    };

    const definitions = this.lookup(name).filter(e => e.kind === kind);
    for (const def of definitions) {
      addLocation({ uri: def.uri, range: def.range });
    }

    for (const [uri] of this.uriSymbols) {
      const text = getDocumentText(uri);
      if (text === undefined) continue;

      switch (kind) {
        case SYMBOL_KINDS.MACRO: {
          if (MACRO_KEYWORDS.has(lowerName)) break;

          runOnFile(uri, text, (root) => {
            const callStmts = findNodesByType(root, NODE_TYPES.macro_call_statement);
            for (const stmt of callStmts) {
              const nameNode = stmt.childForFieldName("name");
              if (!nameNode) continue;
              const stripped = nameNode.text.trim().replace(/^%+/, "");
              if (stripped.toLowerCase() === lowerName) {
                const range = nodeToRange(nameNode, text);
                const trimmedLeading = nameNode.text.length - nameNode.text.trimStart().length;
                if (trimmedLeading > 0) {
                  range.start.character += trimmedLeading;
                }
                addLocation({ uri, range });
              }
            }

            // Collect macro call tokens inside macro text / double-quoted strings (skip comments & single-quoted strings).
            const macroCallRe = new RegExp(`%${escapeRegex(name)}\\b`, "gi");
            for (const nodeType of [
              NODE_TYPES.macro_text_token,
              NODE_TYPES.macro_quoted_text_token,
              NODE_TYPES.double_quoted_string,
            ]) {
              for (const tok of findNodesByType(root, nodeType)) {
                if (isInsideNonResolvingMacroQuote(tok)) continue;
                const tokText = tok.text;
                const baseRow = tok.startPosition.row;
                const baseCol = tok.startPosition.column;
                macroCallRe.lastIndex = 0;
                let m: RegExpExecArray | null;
                while ((m = macroCallRe.exec(tokText)) !== null) {
                  const before = tokText.slice(0, m.index);
                  const parts = before.split("\n");
                  const line = baseRow + parts.length - 1;
                  const charStart =
                    parts.length === 1 ? baseCol + parts[0].length : parts[parts.length - 1].length;
                  addLocation({
                    uri,
                    range: {
                      start: { line, character: charStart },
                      end: { line, character: charStart + m[0].length },
                    },
                  });
                }
              }
            }
          });
          break;
        }

        case SYMBOL_KINDS.DATASET:
        case SYMBOL_KINDS.LIBRARY: {
          runOnFile(uri, text, (root) => {
            if (kind === SYMBOL_KINDS.LIBRARY) {
              for (const stmt of findNodesByType(root, NODE_TYPES.libname_statement)) {
                const nameNode = stmt.childForFieldName("name");
                if (nameNode && nameNode.text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(nameNode, text) });
                }
              }
            }

            for (const dn of findNodesByType(root, NODE_TYPES.data_name)) {
              const libraryField = dn.childForFieldName("library");
              const datasetField = dn.childForFieldName("dataset");
              if (kind === SYMBOL_KINDS.DATASET && datasetField && datasetField.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(datasetField, text) });
              } else if (kind === SYMBOL_KINDS.LIBRARY && libraryField && libraryField.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(libraryField, text) });
              } else if (kind === SYMBOL_KINDS.DATASET && !datasetField && !libraryField) {
                const firstChild = dn.children[0];
                if (
                  firstChild &&
                  firstChild.type === NODE_TYPES.identifier &&
                  firstChild.text.toLowerCase() === lowerName
                ) {
                  addLocation({ uri, range: nodeToRange(firstChild, text) });
                }
              }
            }

            for (const dr of findNodesByType(root, NODE_TYPES.data_reference)) {
              const ch = dr.children;
              if (ch.length >= 3 && ch[1].type === ".") {
                if (kind === SYMBOL_KINDS.LIBRARY && ch[0].text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(ch[0], text) });
                } else if (kind === SYMBOL_KINDS.DATASET && ch[2].text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(ch[2], text) });
                }
              } else if (kind === SYMBOL_KINDS.DATASET && ch[0]?.type === NODE_TYPES.identifier && ch[0].text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(ch[0], text) });
              }
            }

            for (const po of findNodesByType(root, NODE_TYPES.proc_option)) {
              const key = po.children[0]?.text?.toLowerCase() ?? "";
              if (!DATA_REF_KEY_SET.has(key)) continue;
              const dotted = po.children.find(c => c.type === "dotted_identifier");
              if (dotted) {
                const base = dotted.childForFieldName("base");
                const member = dotted.childForFieldName("member");
                if (kind === SYMBOL_KINDS.LIBRARY && base?.text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(base, text) });
                } else if (kind === SYMBOL_KINDS.DATASET && member?.text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(member, text) });
                }
              } else if (kind === SYMBOL_KINDS.DATASET) {
                const eqIdx = po.children.findIndex(c => c.type === "=");
                const val = eqIdx >= 0 ? po.children[eqIdx + 1] : undefined;
                if (val?.type === NODE_TYPES.identifier && val.text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(val, text) });
                }
              }
            }

            for (const sqlType of ["sql_table_ref", NODE_TYPES.sql_create_table, NODE_TYPES.sql_create_view]) {
              for (const node of findNodesByType(root, sqlType)) {
                for (let i = 0; i < node.children.length; i++) {
                  const c = node.children[i];
                  if (c.type !== NODE_TYPES.identifier || c.text.toLowerCase() !== lowerName) continue;
                  const prev = node.children[i - 1];
                  const next = node.children[i + 1];
                  if (kind === SYMBOL_KINDS.LIBRARY && next?.type === ".") {
                    addLocation({ uri, range: nodeToRange(c, text) });
                  } else if (kind === SYMBOL_KINDS.DATASET && prev?.type === ".") {
                    addLocation({ uri, range: nodeToRange(c, text) });
                  }
                }
              }
            }
          });
          break;
        }

        case SYMBOL_KINDS.FCMP_FUNCTION: {
          runOnFile(uri, text, (root) => {
            for (const fc of findNodesByType(root, NODE_TYPES.function_call)) {
              const nameNode = fc.childForFieldName("name");
              if (nameNode && nameNode.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(nameNode, text) });
              }
            }
            for (const cs of findNodesByType(root, NODE_TYPES.call_statement)) {
              const nameNode = cs.childForFieldName("name");
              if (nameNode && nameNode.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(nameNode, text) });
              }
            }
          });
          break;
        }

        case SYMBOL_KINDS.FILENAME: {
          runOnFile(uri, text, (root) => {
            for (const stmt of findNodesByType(root, NODE_TYPES.filename_statement)) {
              const nameNode = stmt.childForFieldName("name");
              if (nameNode && nameNode.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(nameNode, text) });
              }
            }
            for (const stmtType of ["infile_statement", "file_statement", NODE_TYPES.include_statement]) {
              for (const stmt of findNodesByType(root, stmtType)) {
                for (let i = 1; i < stmt.children.length; i++) {
                  const ch = stmt.children[i];
                  if (ch.type === "/") break;
                  if (ch.type === NODE_TYPES.identifier && ch.text.toLowerCase() === lowerName) {
                    addLocation({ uri, range: nodeToRange(ch, text) });
                    break;
                  }
                }
              }
            }
            for (const po of findNodesByType(root, NODE_TYPES.proc_option)) {
              const key = po.children[0]?.text?.toLowerCase() ?? "";
              if (!FILENAME_REF_KEY_SET.has(key)) continue;
              const eqIdx = po.children.findIndex(c => c.type === "=");
              const val = eqIdx >= 0 ? po.children[eqIdx + 1] : undefined;
              if (val?.type === NODE_TYPES.identifier && val.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(val, text) });
              }
            }
          });
          break;
        }

        case SYMBOL_KINDS.FORMAT: {
          const cleanStem = lowerName.replace(/\.$/, "");
          runOnFile(uri, text, (root) => {
            for (const stmt of findNodesByType(root, "format_value_statement")) {
              let isChar = false;
              for (let i = 1; i < stmt.children.length; i++) {
                const ch = stmt.children[i];
                if (ch.type === "$") {
                  isChar = true;
                  continue;
                }
                if (ch.type === NODE_TYPES.identifier) {
                  const fmtKey = (isChar ? `$${ch.text}` : ch.text).toLowerCase();
                  if (fmtKey === cleanStem) {
                    addLocation({ uri, range: nodeToRange(ch, text) });
                  }
                  break;
                }
              }
            }
            for (const fmt of findNodesByType(root, NODE_TYPES.format_specifier)) {
              const stem = fmt.text.trim().toLowerCase().replace(/\d*(?:\.\d*)?\.?$/, "");
              if (stem === cleanStem) {
                addLocation({ uri, range: nodeToRange(fmt, text) });
              }
            }
          });
          break;
        }

        case SYMBOL_KINDS.TEMPLATE: {
          runOnFile(uri, text, (root) => {
            for (const gtl of findNodesByType(root, NODE_TYPES.gtl_define_block)) {
              const nameNode = gtl.childForFieldName("name");
              const member = nameNode?.type === "dotted_identifier" ? nameNode.childForFieldName("member") : nameNode;
              if (member && member.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(member, text) });
              }
            }
            for (const tmpl of findNodesByType(root, NODE_TYPES.template_define_block)) {
              const nameNode = tmpl.childForFieldName("name");
              const member = nameNode?.type === "dotted_identifier" ? nameNode.childForFieldName("member") : nameNode;
              if (member && member.text.toLowerCase() === lowerName) {
                addLocation({ uri, range: nodeToRange(member, text) });
              }
            }
            for (const optType of [NODE_TYPES.proc_option, NODE_TYPES.ods_option]) {
              for (const opt of findNodesByType(root, optType)) {
                const key = opt.children[0]?.text?.toLowerCase() ?? "";
                if (key !== "template" && key !== "style") continue;
                const dotted = opt.children.find(c => c.type === "dotted_identifier");
                if (dotted) {
                  const member = dotted.childForFieldName("member");
                  if (member && member.text.toLowerCase() === lowerName) {
                    addLocation({ uri, range: nodeToRange(member, text) });
                  }
                } else {
                  const eqIdx = opt.children.findIndex(c => c.type === "=");
                  const val = eqIdx >= 0 ? opt.children[eqIdx + 1] : undefined;
                  if (val?.type === NODE_TYPES.identifier && val.text.toLowerCase() === lowerName) {
                    addLocation({ uri, range: nodeToRange(val, text) });
                  }
                }
              }
            }
          });
          break;
        }

        case SYMBOL_KINDS.IML_MODULE: {
          runOnFile(uri, text, (root) => {
            for (const procStep of findNodesByType(root, NODE_TYPES.proc_generic_step)) {
              const procName = procStep.childForFieldName("name")?.text?.toUpperCase() ?? "";
              if (procName !== "IML") continue;
              for (const mod of findNodesByType(procStep, NODE_TYPES.iml_module_block)) {
                const startId = mod.children.find(c => c.type === NODE_TYPES.identifier);
                if (startId && startId.text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(startId, text) });
                }
                for (let i = 0; i < mod.children.length - 1; i++) {
                  if (mod.children[i].type.toLowerCase() === "finish" && mod.children[i + 1].type === NODE_TYPES.identifier) {
                    if (mod.children[i + 1].text.toLowerCase() === lowerName) {
                      addLocation({ uri, range: nodeToRange(mod.children[i + 1], text) });
                    }
                  }
                }
              }
              for (const fc of findNodesByType(procStep, NODE_TYPES.function_call)) {
                const nm = fc.childForFieldName("name");
                if (nm && nm.text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(nm, text) });
                }
              }
              for (const cs of findNodesByType(procStep, NODE_TYPES.call_statement)) {
                const nm = cs.childForFieldName("name");
                if (nm && nm.text.toLowerCase() === lowerName) {
                  addLocation({ uri, range: nodeToRange(nm, text) });
                }
              }
              for (const st of findNodesByType(procStep, NODE_TYPES.proc_statement)) {
                const kw = st.childForFieldName("keyword")?.text?.toLowerCase() ?? st.children[0]?.text?.toLowerCase();
                if (kw === "run") {
                  const modId = st.children.find(c => c.type === NODE_TYPES.identifier);
                  if (modId && modId.text.toLowerCase() === lowerName) {
                    addLocation({ uri, range: nodeToRange(modId, text) });
                  }
                }
              }
            }
          });
          break;
        }

        case SYMBOL_KINDS.VARIABLE:
        case SYMBOL_KINDS.PARAMETER: {
          // Global macro variable references across workspace, skipping nested macros that shadow `name`.
          runOnFile(uri, text, (root) => {
            for (const occ of findMacroVarOccurrencesInScope(root, name, text, true)) {
              addLocation({ uri, range: occ.range });
            }
          });
          break;
        }

        default:
          break;
      }
    }

    return locations;
  }

  async scanWorkspace(_rootUri: string): Promise<void> {
    // Workspace scanning is driven from server.ts via scanWorkspaceFiles.
  }
}

function isInsideMacro(node: SyntaxNode): boolean {
  let parent = node.parent;
  while (parent) {
    if (parent.type === NODE_TYPES.macro_definition) return true;
    parent = parent.parent;
  }
  return false;
}

function stripQuotes(raw: string): string {
  const t = raw.trim();
  if (t.length >= 2 && ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"')))) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}

function extractCallArgs(callNode: SyntaxNode): SyntaxNode[][] {
  const args: SyntaxNode[][] = [];
  let inParens = false;
  let current: SyntaxNode[] = [];
  for (const child of callNode.children) {
    if (child.type === "(") {
      inParens = true;
      continue;
    }
    if (child.type === ")") {
      if (current.length > 0 || args.length > 0) args.push(current);
      break;
    }
    if (!inParens) continue;
    if (child.type === ",") {
      args.push(current);
      current = [];
    } else {
      current.push(child);
    }
  }
  return args;
}

/**
 * Extract symbol entries from a tree-sitter AST.
 */
function extractSymbols(rootNode: SyntaxNode, uri: string, sourceText?: string): SymbolEntry[] {
  const entries: SymbolEntry[] = [];

  // 1. Macro definitions & parameters
  const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
  for (const macro of macros) {
    const nameNode = macro.childForFieldName("name");
    const paramsNode = macro.childForFieldName("params");
    const paramSignatures: MacroParamSignature[] = [];

    if (paramsNode) {
      for (const child of paramsNode.children) {
        if (child.type === NODE_TYPES.macro_parameter) {
          const pn = child.childForFieldName("name");
          if (pn) {
            const defNode = child.childForFieldName("default");
            const defaultText = defNode?.text?.trim();
            paramSignatures.push(
              defaultText ? { name: pn.text, defaultValue: defaultText } : { name: pn.text },
            );
            entries.push({
              name: pn.text,
              kind: SYMBOL_KINDS.PARAMETER,
              uri,
              range: nodeToRange(pn, sourceText),
              scope: nameNode ? nameNode.text : "global",
            });
          }
        }
      }
    }

    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.MACRO,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "global",
        ...(paramSignatures.length > 0 ? { params: paramSignatures } : {}),
      });
    }
  }

  // 2. Top-level %LET declarations (not inside macros)
  const letStmts = findNodesByType(rootNode, NODE_TYPES.macro_let_statement);
  for (const stmt of letStmts) {
    if (!isInsideMacro(stmt)) {
      const nameNode = stmt.childForFieldName("name");
      if (nameNode && nameNode.type === NODE_TYPES.identifier) {
        entries.push({
          name: nameNode.text,
          kind: SYMBOL_KINDS.VARIABLE,
          uri,
          range: nodeToRange(nameNode, sourceText),
          scope: "global",
        });
      }
    }
  }

  // 2b. %GLOBAL declarations anywhere in the file
  const globalStmts = findNodesByType(rootNode, NODE_TYPES.macro_global_statement);
  for (const stmt of globalStmts) {
    for (const child of stmt.children) {
      if (child.type === NODE_TYPES.identifier) {
        entries.push({
          name: child.text,
          kind: SYMBOL_KINDS.VARIABLE,
          uri,
          range: nodeToRange(child, sourceText),
          scope: "global",
        });
      }
    }
  }

  // 2c. Top-level PROC SQL INTO :var declarations
  const intoClauses = findNodesByType(rootNode, NODE_TYPES.sql_into_clause);
  for (const clause of intoClauses) {
    if (isInsideMacro(clause)) continue;
    for (let i = 0; i < clause.children.length - 1; i++) {
      if (clause.children[i].type === ":" && clause.children[i + 1].type === NODE_TYPES.identifier) {
        const idNode = clause.children[i + 1];
        entries.push({
          name: idNode.text,
          kind: SYMBOL_KINDS.VARIABLE,
          uri,
          range: nodeToRange(idNode, sourceText),
          scope: "global",
        });
      }
    }
  }

  // 2d. Top-level (or explicit 'G') CALL SYMPUT/SYMPUTX declarations
  const callStmts = findNodesByType(rootNode, NODE_TYPES.call_statement);
  for (const callStmt of callStmts) {
    const nameNode = callStmt.childForFieldName("name") ?? callStmt.children.find(c => c.type === NODE_TYPES.identifier);
    const routine = (nameNode?.text ?? "").toLowerCase();
    if (routine !== "symput" && routine !== "symputx") continue;
    const args = extractCallArgs(callStmt);
    const firstArg = args[0];
    if (!firstArg || firstArg.length !== 1 || firstArg[0].type !== NODE_TYPES.quoted_string) continue;
    const varName = stripQuotes(firstArg[0].text).trim();
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(varName)) continue;
    const thirdArg = args[2];
    const explicitGlobal =
      thirdArg?.length === 1 &&
      thirdArg[0].type === NODE_TYPES.quoted_string &&
      /^g$/i.test(stripQuotes(thirdArg[0].text).trim());
    if (!isInsideMacro(callStmt) || explicitGlobal) {
      entries.push({
        name: varName,
        kind: SYMBOL_KINDS.VARIABLE,
        uri,
        range: nodeToRange(firstArg[0], sourceText),
        scope: "global",
      });
    }
  }

  // 3. DATA step names (DATASET kind — handles multi-output `data a b;`)
  const dataSteps = findNodesByType(rootNode, NODE_TYPES.data_step);
  for (const ds of dataSteps) {
    for (const dataNameNode of ds.childrenForFieldName("name")) {
      const libraryField = dataNameNode.childForFieldName("library");
      const datasetField = dataNameNode.childForFieldName("dataset");

      if (libraryField && datasetField) {
        entries.push({
          name: datasetField.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(datasetField, sourceText),
          scope: libraryField.text.toLowerCase(),
        });
      } else {
        const firstChild = dataNameNode.children[0];
        if (firstChild && firstChild.type === NODE_TYPES.identifier) {
          const nameText = firstChild.text;
          if (nameText.toUpperCase() !== "_NULL_") {
            entries.push({
              name: nameText,
              kind: SYMBOL_KINDS.DATASET,
              uri,
              range: nodeToRange(firstChild, sourceText),
              scope: "work",
            });
          }
        }
      }
    }
  }

  // 3b. PROC SQL CREATE TABLE / CREATE VIEW & OUTPUT OUT= targets (DATASET kind)
  for (const sqlType of [NODE_TYPES.sql_create_table, NODE_TYPES.sql_create_view]) {
    for (const stmt of findNodesByType(rootNode, sqlType)) {
      const ch = stmt.children;
      // Pattern: create table|view <id1> [. <id2>] ...
      if (ch.length >= 3 && ch[2]?.type === NODE_TYPES.identifier) {
        if (ch[3]?.type === "." && ch[4]?.type === NODE_TYPES.identifier) {
          entries.push({
            name: ch[4].text,
            kind: SYMBOL_KINDS.DATASET,
            uri,
            range: nodeToRange(ch[4], sourceText),
            scope: ch[2].text.toLowerCase(),
          });
        } else {
          entries.push({
            name: ch[2].text,
            kind: SYMBOL_KINDS.DATASET,
            uri,
            range: nodeToRange(ch[2], sourceText),
            scope: "work",
          });
        }
      }
    }
  }
  for (const outStmt of findNodesByType(rootNode, NODE_TYPES.proc_output_statement)) {
    const ref = outStmt.children.find(c => c.type === NODE_TYPES.data_reference);
    if (ref) {
      const ch = ref.children;
      if (ch.length >= 3 && ch[1].type === ".") {
        entries.push({
          name: ch[2].text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(ch[2], sourceText),
          scope: ch[0].text.toLowerCase(),
        });
      } else if (ch[0]?.type === NODE_TYPES.identifier) {
        entries.push({
          name: ch[0].text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(ch[0], sourceText),
          scope: "work",
        });
      }
    }
  }
  for (const po of findNodesByType(rootNode, NODE_TYPES.proc_option)) {
    const key = po.children[0]?.text?.toLowerCase() ?? "";
    if (key !== "out" && key !== "out2" && key !== "dupout") continue;
    const dotted = po.children.find(c => c.type === "dotted_identifier");
    if (dotted) {
      const base = dotted.childForFieldName("base");
      const member = dotted.childForFieldName("member");
      if (base && member) {
        entries.push({
          name: member.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(member, sourceText),
          scope: base.text.toLowerCase(),
        });
      }
    } else {
      const eqIdx = po.children.findIndex(c => c.type === "=");
      const val = eqIdx >= 0 ? po.children[eqIdx + 1] : undefined;
      if (val?.type === NODE_TYPES.identifier) {
        entries.push({
          name: val.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(val, sourceText),
          scope: "work",
        });
      }
    }
  }

  // 4. LIBNAME declarations (LIBRARY kind)
  const libnameStmts = findNodesByType(rootNode, NODE_TYPES.libname_statement);
  for (const stmt of libnameStmts) {
    const nameNode = stmt.childForFieldName("name");
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.LIBRARY,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "global",
      });
    }
  }

  // 5. PROC FCMP user functions and subroutines (FCMP_FUNCTION kind)
  for (const blockType of [NODE_TYPES.fcmp_function_block, NODE_TYPES.fcmp_subroutine_block]) {
    const blocks = findNodesByType(rootNode, blockType);
    const kindLabel = blockType === NODE_TYPES.fcmp_subroutine_block ? "subroutine" : "function";
    for (const block of blocks) {
      const nameNode = block.childForFieldName("name");
      if (!nameNode) continue;
      const params: MacroParamSignature[] = [];
      let inParens = false;
      for (const child of block.children) {
        if (child.type === "(") {
          inParens = true;
          continue;
        }
        if (child.type === ")") break;
        if (inParens && child.type === NODE_TYPES.identifier) {
          params.push({ name: child.text });
        }
      }
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.FCMP_FUNCTION,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: kindLabel,
        ...(params.length > 0 ? { params } : {}),
      });
    }
  }

  // 6. PROC TEMPLATE definitions (STATGRAPH / STYLE / TABLE / TAGSET)
  for (const gtl of findNodesByType(rootNode, NODE_TYPES.gtl_define_block)) {
    const nameNode = gtl.childForFieldName("name");
    if (nameNode) {
      const member = nameNode.type === "dotted_identifier" ? nameNode.childForFieldName("member") : nameNode;
      if (member) {
        entries.push({
          name: member.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          uri,
          range: nodeToRange(member, sourceText),
          scope: "statgraph",
        });
      }
    }
  }
  for (const tmpl of findNodesByType(rootNode, NODE_TYPES.template_define_block)) {
    const kindNode = tmpl.childForFieldName("kind");
    const nameNode = tmpl.childForFieldName("name");
    if (kindNode && nameNode) {
      const member = nameNode.type === "dotted_identifier" ? nameNode.childForFieldName("member") : nameNode;
      if (member) {
        entries.push({
          name: member.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          uri,
          range: nodeToRange(member, sourceText),
          scope: kindNode.text.toLowerCase(),
        });
      }
    }
  }

  // 7. ODS OUTPUT <table=dataset> targets (DATASET kind)
  for (const odsStmt of findNodesByType(rootNode, NODE_TYPES.ods_statement)) {
    const dest = odsStmt.childForFieldName("destination")?.text?.toUpperCase() ?? "";
    if (dest !== "OUTPUT") continue;
    for (const opt of odsStmt.children) {
      if (opt.type !== NODE_TYPES.ods_option) continue;
      const eqIdx = opt.children.findIndex(c => c.type === "=");
      const val = eqIdx >= 0 ? opt.children[eqIdx + 1] : undefined;
      if (!val) continue;
      if (val.type === "dotted_identifier") {
        const base = val.childForFieldName("base");
        const member = val.childForFieldName("member");
        if (base && member) {
          entries.push({
            name: member.text,
            kind: SYMBOL_KINDS.DATASET,
            uri,
            range: nodeToRange(member, sourceText),
            scope: base.text.toLowerCase(),
          });
        }
      } else if (val.type === NODE_TYPES.identifier) {
        entries.push({
          name: val.text,
          kind: SYMBOL_KINDS.DATASET,
          uri,
          range: nodeToRange(val, sourceText),
          scope: "work",
        });
      }
    }
  }

  // 8. FILENAME declarations (FILENAME kind)
  for (const stmt of findNodesByType(rootNode, NODE_TYPES.filename_statement)) {
    const nameNode = stmt.childForFieldName("name");
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.FILENAME,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "global",
      });
    }
  }

  // 9. PROC FORMAT custom formats / informats / pictures (FORMAT kind)
  for (const stmt of findNodesByType(rootNode, "format_value_statement")) {
    const kwText = stmt.children[0]?.text?.toLowerCase() ?? "value";
    let isChar = false;
    for (let i = 1; i < stmt.children.length; i++) {
      const ch = stmt.children[i];
      if (ch.type === "$") {
        isChar = true;
        continue;
      }
      if (ch.type === NODE_TYPES.identifier) {
        entries.push({
          name: isChar ? `$${ch.text}` : ch.text,
          kind: SYMBOL_KINDS.FORMAT,
          uri,
          range: nodeToRange(ch, sourceText),
          scope: kwText,
        });
        break;
      }
    }
  }

  // 10. PROC IML START modules (IML_MODULE kind)
  for (const mod of findNodesByType(rootNode, NODE_TYPES.iml_module_block)) {
    const nameNode = mod.children.find(c => c.type === NODE_TYPES.identifier);
    if (nameNode) {
      entries.push({
        name: nameNode.text,
        kind: SYMBOL_KINDS.IML_MODULE,
        uri,
        range: nodeToRange(nameNode, sourceText),
        scope: "iml",
      });
    }
  }

  return entries;
}

function isInsideNonResolvingMacroQuote(node: SyntaxNode): boolean {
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

const FILENAME_REF_KEY_SET = new Set([
  "datafile",
  "outfile",
  "file",
  "in",
  "out",
]);

function computeGlobalSignature(entries: SymbolEntry[]): string {
  return entries
    .filter(e => e.kind !== SYMBOL_KINDS.PARAMETER)
    .map(e => `${e.kind}:${e.name.toLowerCase()}:${e.scope.toLowerCase()}`)
    .sort()
    .join("|");
}

const DATA_REF_KEY_SET = new Set([
  "data",
  "out",
  "out2",
  "dupout",
  "map",
  "anno",
  "annotate",
  "classdata",
  "base",
  "compare",
]);

const MACRO_KEYWORDS = new Set([
  "macro", "mend", "let", "do", "end", "if", "then", "else",
  "global", "local", "put", "sysevalf", "sysfunc", "qsysfunc", "eval",
  "scan", "qscan", "substr", "qsubstr", "upcase", "qupcase",
  "lowcase", "qlowcase", "length", "index", "symget", "symexist",
  "sysmacexist", "superq", "datatyp", "goto", "return", "abort",
  "symdel", "include", "inc",
  "quote", "nrquote", "str", "nrstr", "bquote", "nrbquote", "unquote",
  "cmpres", "qcmpres", "left", "qleft", "trim", "qtrim", "verify",
]);

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findMacroCallSites(text: string, macroName: string, uri: string): Location[] {
  if (MACRO_KEYWORDS.has(macroName.toLowerCase())) return [];

  const results: Location[] = [];
  const pattern = new RegExp(`%${escapeRegex(macroName)}\\b`, "gi");
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const before = text.substring(0, match.index);
    const lines = before.split("\n");
    const line = lines.length - 1;
    const rawColText = lines[lines.length - 1].replace(/\r$/, "");
    const character = rawColText.length;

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
