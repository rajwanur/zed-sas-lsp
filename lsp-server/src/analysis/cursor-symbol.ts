/**
 * Cursor-symbol identification — shared by navigation, hover (2A), and zone
 * completion (2B).
 */

import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocument, Range } from "vscode-languageserver/node.js";
import type { SymbolIndex } from "../symbol-index.js";
import {
  NODE_TYPES,
  SYMBOL_KINDS,
  type SymbolKind,
} from "./node-types.js";
import { findNodeAtPosition } from "./ast-helpers.js";
import { nodeToRange, lspPosToTsPoint, tsPointToLsp } from "../utils/position.js";
import {
  SAS_KEYWORDS,
  PROC_CATALOG,
  FUNCTION_CATALOG,
} from "../catalogs.js";
import {
  loadCatalogData,
  normalizeNumberedStatement,
  getProcStatementOptions,
  type PubsdataStatement,
} from "../catalog-provider.js";
import type { DatasetSchemaIndex } from "./dataset-schema.js";

/**
 * True only when `node` sits inside a PROC or dataset option KEY (`proc_option_key`,
 * `data_set_option_key`, or `proc_option_flag` key), never when it is the option
 * value on the RHS of `=`.
 */
function isOptionKeyContext(node: SyntaxNode | null): boolean {
  let cur: SyntaxNode | null = node;
  while (cur) {
    if (
      cur.type === NODE_TYPES.proc_option_key ||
      cur.type === NODE_TYPES.data_set_option_key
    ) {
      return true;
    }
    if (
      cur.type === NODE_TYPES.proc_option ||
      cur.type === NODE_TYPES.data_set_option ||
      cur.type === NODE_TYPES.proc_options ||
      cur.type === NODE_TYPES.statement
    ) {
      break;
    }
    cur = cur.parent;
  }
  return false;
}

const DATA_REF_OPTION_KEYS = new Set([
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

function isDottedDataSetRefContext(dotted: SyntaxNode): boolean {
  const parent = dotted.parent;
  if (!parent) return false;
  if (parent.type === NODE_TYPES.proc_option) {
    const key = parent.children[0]?.text?.toLowerCase() ?? "";
    return DATA_REF_OPTION_KEYS.has(key);
  }
  if (parent.type === NODE_TYPES.ods_option) {
    const key = parent.children[0]?.text?.toLowerCase() ?? "";
    return key === "out" || key === "data";
  }
  return false;
}

function isSqlTableRefNode(node: SyntaxNode | null): boolean {
  if (!node) return false;
  return (
    node.type === "sql_table_ref" ||
    node.type === NODE_TYPES.sql_create_table ||
    node.type === NODE_TYPES.sql_create_view ||
    node.type === "sql_drop_statement" ||
    node.type === "sql_insert_into" ||
    node.type === "sql_delete_statement" ||
    node.type === "sql_update_statement" ||
    node.type === "sql_alter_table" ||
    node.type === "sql_describe_statement"
  );
}

function isInDataSetRef(node: SyntaxNode | null): boolean {
  let cur: SyntaxNode | null = node;
  while (cur) {
    if (
      cur.type === NODE_TYPES.data_name ||
      cur.type === NODE_TYPES.data_reference
    ) {
      return true;
    }
    if (
      cur.type === NODE_TYPES.data_step ||
      cur.type === NODE_TYPES.proc_step ||
      cur.type === NODE_TYPES.macro_definition
    ) {
      break;
    }
    cur = cur.parent;
  }
  return false;
}

function isInsideDataOrFcmpStep(node: SyntaxNode | null): boolean {
  let cur: SyntaxNode | null = node;
  while (cur) {
    if (
      cur.type === NODE_TYPES.data_step ||
      cur.type === NODE_TYPES.fcmp_function_block ||
      cur.type === NODE_TYPES.fcmp_subroutine_block
    ) {
      return true;
    }
    if (
      cur.type === NODE_TYPES.proc_step ||
      cur.type === NODE_TYPES.macro_definition
    ) {
      return false;
    }
    cur = cur.parent;
  }
  return false;
}

function isMacroDoLoopVar(node: SyntaxNode): boolean {
  const parent = node.parent;
  if (!parent || parent.type !== NODE_TYPES.macro_do_block) return false;
  const children = parent.children;
  return (
    children.length >= 3 &&
    children[0].text.toLowerCase() === "%do" &&
    children[1].startIndex === node.startIndex &&
    children[2].type === "="
  );
}

function isSqlIntoVar(node: SyntaxNode): boolean {
  const parent = node.parent;
  if (!parent || parent.type !== NODE_TYPES.sql_into_clause) return false;
  const prev = node.previousSibling;
  return prev !== null && prev.type === ":";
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
    if (cur.type === NODE_TYPES.gtl_define_block) {
      return "STATGRAPH";
    }
    if (cur.type === NODE_TYPES.template_define_block) {
      const kind = cur.childForFieldName("kind")?.text?.toUpperCase();
      if (kind === "TAGSET") return "DEFINE_TAGSET";
      if (kind === "EVENT") return "DEFINE_EVENT";
    }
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
  /** Enclosing statement name when inside a statement (e.g. "OPTIONS", "TABLES"). */
  contextStmt?: string;
  /** Enclosing library ref when hovering a dotted `lib.dataset` reference. */
  contextLibrary?: string;
  /** True when the cursor is on an explicit `&var` macro variable reference. */
  isExplicitMacroRef?: boolean;
}

function cleanNodeRange(node: SyntaxNode, docText?: string): Range {
  const range = nodeToRange(node, docText);
  const leadingWs = node.text.length - node.text.trimStart().length;
  if (leadingWs > 0) {
    range.start.character += leadingWs;
  }
  return range;
}

function detectMacroRefInToken(
  tokenNode: SyntaxNode,
  tsRow: number,
  tsCol: number,
  docText: string,
  symbolIndex: SymbolIndex,
): CursorSymbol | null {
  const startRow = tokenNode.startPosition.row;
  const startCol = tokenNode.startPosition.column;
  const rawLines = tokenNode.text.split("\n");
  const lineOffset = tsRow - startRow;
  if (lineOffset < 0 || lineOffset >= rawLines.length) return null;

  const lineSlice = rawLines[lineOffset];
  const lineStartCol = lineOffset === 0 ? startCol : 0;
  const colInSlice = tsCol - lineStartCol;
  if (colInSlice < 0 || colInSlice > lineSlice.length) return null;

  const re = /&+([a-zA-Z_][a-zA-Z0-9_]*)\.?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(lineSlice)) !== null) {
    const mStart = match.index;
    const mEnd = match.index + match[0].length;
    if (colInSlice >= mStart && colInSlice < mEnd) {
      const name = match[1];
      const varEntry = symbolIndex
        .lookup(name)
        .find(e => e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER);
      return {
        name,
        kind: varEntry?.kind ?? SYMBOL_KINDS.VARIABLE,
        range: {
          start: tsPointToLsp({ row: tsRow, column: lineStartCol + mStart }, docText),
          end: tsPointToLsp({ row: tsRow, column: lineStartCol + mEnd }, docText),
        },
        isExplicitMacroRef: true,
      };
    }
  }
  return null;
}

export function identifyCursorSymbol(
  position: { line: number; character: number },
  document: TextDocument,
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
  datasetSchemaIndex?: DatasetSchemaIndex,
): CursorSymbol | null {
  const docText = document.getText();
  const { row, column: col } = lspPosToTsPoint(position, docText);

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

    if (
      rawNode.type === NODE_TYPES.double_quoted_string ||
      rawNode.type === NODE_TYPES.macro_text_token ||
      rawNode.type === NODE_TYPES.macro_quoted_text_token
    ) {
      const inlineVar = detectMacroRefInToken(rawNode, row, col, docText, symbolIndex);
      if (inlineVar) return inlineVar;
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
      if (text && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(text)) {
        const upper = normalizeNumberedStatement(text);
        const procCtx = enclosingProcName(rawNode);

        if (isOptionKeyContext(rawNode)) {
          return {
            name: text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx,
          };
        }

        const stmtAncestor = nearestStatementAncestor(rawNode);
        const insideFunctionArgs = rawNode.parent?.type === NODE_TYPES.function_call;
        const catalogData = loadCatalogData();
        if (
          stmtAncestor &&
          !insideFunctionArgs &&
          (stmtAncestor.startIndex === rawNode.startIndex || Boolean(procCtx)) &&
          (procCtx ||
            loadCatalogDataStmt(upper) ||
            catalogData.globalStatements.has(upper) ||
            catalogData.statementOptions.has(upper))
        ) {
          return {
            name: text,
            kind: SYMBOL_KINDS.STATEMENT,
            range: nodeToRange(rawNode, docText),
            contextProc: procCtx,
          };
        }

        if (PROC_CATALOG[upper] && rawNode.parent?.type === NODE_TYPES.proc_name) {
          return {
            name: text,
            kind: SYMBOL_KINDS.PROC,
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

    if (node.type === NODE_TYPES.graph_option_key || node.parent?.type === NODE_TYPES.graph_option_key) {
      const keyNode =
        node.type === NODE_TYPES.graph_option_key ? node : node.parent!;
      const stmtAnc = nearestStatementAncestor(keyNode);
      const rawStmt = stmtAnc?.children[0]?.text ?? "";
      return {
        name: keyNode.text,
        kind: SYMBOL_KINDS.OPTION,
        range: cleanNodeRange(keyNode, docText),
        contextProc: enclosingProcName(keyNode),
        contextStmt: rawStmt ? normalizeNumberedStatement(rawStmt) : undefined,
      };
    }
    if (node.type === NODE_TYPES.ods_destination || node.parent?.type === NODE_TYPES.ods_destination) {
      const destNode =
        node.type === NODE_TYPES.ods_destination ? node : node.parent!;
      return {
        name: destNode.text,
        kind: SYMBOL_KINDS.STATEMENT,
        range: cleanNodeRange(destNode, docText),
        contextStmt: "ODS",
      };
    }
    if (node.type === NODE_TYPES.ods_option_key || node.parent?.type === NODE_TYPES.ods_option_key) {
      const keyNode =
        node.type === NODE_TYPES.ods_option_key ? node : node.parent!;
      let odsStmt: SyntaxNode | null = keyNode;
      while (odsStmt && odsStmt.type !== NODE_TYPES.ods_statement) {
        odsStmt = odsStmt.parent;
      }
      const dest = odsStmt?.childForFieldName("destination")?.text ?? "";
      return {
        name: keyNode.text,
        kind: SYMBOL_KINDS.OPTION,
        range: cleanNodeRange(keyNode, docText),
        contextStmt: dest ? `ODS ${dest.toUpperCase()}` : "ODS",
      };
    }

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
          isExplicitMacroRef: true,
        };
      }
    }

    // Case 2: identifier ordered from tightest syntactic role to broadest fallback
    if (node.type === NODE_TYPES.identifier) {
      const parent = node.parent;
      const procCtx = enclosingProcName(node);

      if (parent?.type === NODE_TYPES.macro_definition) {
        const macroNameNode = parent.childForFieldName("name");
        const prev = node.previousSibling;
        // Check if this identifier is the macro name (or %mend label) vs a `/ option`
        if (
          macroNameNode?.startIndex === node.startIndex ||
          prev?.type === "%macro" ||
          prev?.type === "%mend"
        ) {
          return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node, docText) };
        }
        if (!prev || prev.type !== "=") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(node, docText),
            contextStmt: "%MACRO",
          };
        }
      }
      if (parent?.type === NODE_TYPES.macro_parameter) {
        return { name: node.text, kind: SYMBOL_KINDS.PARAMETER, range: nodeToRange(node, docText) };
      }
      if (
        parent?.type === NODE_TYPES.macro_let_statement &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node, docText),
          isExplicitMacroRef: true,
        };
      }
      if (
        parent?.type === NODE_TYPES.macro_local_statement ||
        parent?.type === NODE_TYPES.macro_global_statement
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node, docText),
          isExplicitMacroRef: true,
        };
      }
      if (isMacroDoLoopVar(node) || isSqlIntoVar(node)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.VARIABLE,
          range: nodeToRange(node, docText),
          isExplicitMacroRef: true,
        };
      }
      if (
        (parent?.type === NODE_TYPES.fcmp_function_block ||
          parent?.type === NODE_TYPES.fcmp_subroutine_block) &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.FCMP_FUNCTION,
          range: nodeToRange(node, docText),
        };
      }
      if (
        parent?.type === NODE_TYPES.call_statement &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        if (
          procCtx?.toUpperCase() === "IML" &&
          symbolIndex.lookup(node.text).some(e => e.kind === SYMBOL_KINDS.IML_MODULE)
        ) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.IML_MODULE,
            range: nodeToRange(node, docText),
            contextProc: "IML",
          };
        }
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }
      if (
        parent?.type === NODE_TYPES.proc_name ||
        (parent?.type === NODE_TYPES.proc_generic_step &&
          parent.childForFieldName("name")?.startIndex === node.startIndex)
      ) {
        return { name: node.text, kind: SYMBOL_KINDS.PROC, range: nodeToRange(node, docText) };
      }
      if (
        parent?.type === NODE_TYPES.function_call &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }
      if (
        parent?.type === NODE_TYPES.iml_expression &&
        node.nextSibling?.type === "("
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.FUNCTION,
          range: nodeToRange(node, docText),
          contextProc: procCtx ?? "IML",
        };
      }
      if (
        parent?.type === "method_call" &&
        parent.childForFieldName("method")?.startIndex === node.startIndex
      ) {
        return { name: node.text, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(node, docText) };
      }

      if (isOptionKeyContext(node)) {
        const stmtAnc = nearestStatementAncestor(node);
        let contextStmt: string | undefined;
        if (stmtAnc) {
          const kwNode = stmtAnc.childForFieldName("keyword") ?? stmtAnc.children[0];
          if (kwNode) contextStmt = kwNode.text;
        }
        return {
          name: node.text,
          kind: SYMBOL_KINDS.OPTION,
          range: nodeToRange(node, docText),
          contextProc: procCtx,
          contextStmt,
        };
      }

      if (parent?.type === NODE_TYPES.style_override_block && node.nextSibling?.type === "=") {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.OPTION,
          range: nodeToRange(node, docText),
          contextProc: procCtx,
          contextStmt: "STYLE",
        };
      }

      if (
        parent?.type === NODE_TYPES.libname_statement &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.LIBRARY,
          range: nodeToRange(node, docText),
        };
      }

      if (
        parent?.type === NODE_TYPES.filename_statement &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.FILENAME,
          range: nodeToRange(node, docText),
        };
      }

      if (
        (parent?.type === "infile_statement" ||
          parent?.type === "file_statement" ||
          parent?.type === NODE_TYPES.include_statement) &&
        node.previousSibling?.type !== "/" &&
        node.startIndex > (parent.children[0]?.startIndex ?? 0)
      ) {
        const hasFileref = symbolIndex
          .lookup(node.text)
          .some(e => e.kind === SYMBOL_KINDS.FILENAME);
        if (hasFileref) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.FILENAME,
            range: nodeToRange(node, docText),
          };
        }
      }

      if (
        parent?.type === NODE_TYPES.proc_option &&
        node.previousSibling?.type === "=" &&
        /^(?:datafile|outfile|file|in|out)$/i.test(parent.children[0]?.text ?? "") &&
        symbolIndex.lookup(node.text).some(e => e.kind === SYMBOL_KINDS.FILENAME)
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.FILENAME,
          range: nodeToRange(node, docText),
        };
      }

      if (
        (parent?.type === NODE_TYPES.gtl_define_block ||
          parent?.type === NODE_TYPES.template_define_block) &&
        parent.childForFieldName("name")?.startIndex === node.startIndex
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          range: nodeToRange(node, docText),
        };
      }
      if (
        parent?.type === "dotted_identifier" &&
        (parent.parent?.type === NODE_TYPES.gtl_define_block ||
          parent.parent?.type === NODE_TYPES.template_define_block) &&
        parent.childForFieldName("member")?.startIndex === node.startIndex
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          range: nodeToRange(node, docText),
        };
      }
      if (
        (parent?.type === NODE_TYPES.proc_option || parent?.type === NODE_TYPES.ods_option) &&
        /^(?:template|style)$/i.test(parent.children[0]?.text ?? "") &&
        symbolIndex.lookup(node.text).some(e => e.kind === SYMBOL_KINDS.TEMPLATE)
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          range: nodeToRange(node, docText),
        };
      }
      if (
        parent?.type === "dotted_identifier" &&
        (parent.parent?.type === NODE_TYPES.proc_option || parent.parent?.type === NODE_TYPES.ods_option) &&
        /^(?:template|style)$/i.test(parent.parent.children[0]?.text ?? "") &&
        parent.childForFieldName("member")?.startIndex === node.startIndex &&
        symbolIndex.lookup(node.text).some(e => e.kind === SYMBOL_KINDS.TEMPLATE)
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.TEMPLATE,
          range: nodeToRange(node, docText),
        };
      }

      if (
        parent?.type === NODE_TYPES.iml_module_block &&
        (parent.children.find(c => c.type === NODE_TYPES.identifier)?.startIndex === node.startIndex ||
          node.previousSibling?.type.toLowerCase() === "finish")
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.IML_MODULE,
          range: nodeToRange(node, docText),
          contextProc: "IML",
        };
      }
      if (parent?.type === "format_value_statement") {
        let isChar = false;
        for (let i = 1; i < parent.children.length; i++) {
          const ch = parent.children[i];
          if (ch.type === "$") {
            isChar = true;
            continue;
          }
          if (ch.type === NODE_TYPES.identifier) {
            if (ch.startIndex === node.startIndex) {
              return {
                name: isChar ? `$${node.text}` : node.text,
                kind: SYMBOL_KINDS.FORMAT,
                range: nodeToRange(node, docText),
              };
            }
            break;
          }
        }
      }
      if (
        procCtx?.toUpperCase() === "IML" &&
        symbolIndex.lookup(node.text).some(e => e.kind === SYMBOL_KINDS.IML_MODULE)
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.IML_MODULE,
          range: nodeToRange(node, docText),
          contextProc: "IML",
        };
      }

      if (parent?.type === NODE_TYPES.data_name) {
        const libField = parent.childForFieldName("library");
        if (libField?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.LIBRARY,
            range: nodeToRange(node, docText),
          };
        }
        return {
          name: node.text,
          kind: SYMBOL_KINDS.DATASET,
          range: nodeToRange(node, docText),
          ...(libField ? { contextLibrary: libField.text } : {}),
        };
      }

      if (parent?.type === NODE_TYPES.data_reference) {
        const children = parent.children;
        if (children.length >= 3 && children[1].type === ".") {
          if (children[0].startIndex === node.startIndex) {
            return {
              name: node.text,
              kind: SYMBOL_KINDS.LIBRARY,
              range: nodeToRange(node, docText),
            };
          }
          if (children[2].startIndex === node.startIndex) {
            return {
              name: node.text,
              kind: SYMBOL_KINDS.DATASET,
              range: nodeToRange(node, docText),
              contextLibrary: children[0].text,
            };
          }
        } else if (children[0]?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.DATASET,
            range: nodeToRange(node, docText),
          };
        }
      }

      if (parent?.type === "dotted_identifier" && isDottedDataSetRefContext(parent)) {
        const baseField = parent.childForFieldName("base");
        const memberField = parent.childForFieldName("member");
        if (baseField?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.LIBRARY,
            range: nodeToRange(node, docText),
          };
        }
        if (memberField?.startIndex === node.startIndex) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.DATASET,
            range: nodeToRange(node, docText),
            ...(baseField ? { contextLibrary: baseField.text } : {}),
          };
        }
      }

      if (isSqlTableRefNode(parent)) {
        const prev = node.previousSibling;
        const next = node.nextSibling;
        if (next?.type === ".") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.LIBRARY,
            range: nodeToRange(node, docText),
          };
        }
        if (prev?.type === ".") {
          const libNode = prev.previousSibling;
          return {
            name: node.text,
            kind: SYMBOL_KINDS.DATASET,
            range: nodeToRange(node, docText),
            ...(libNode?.type === NODE_TYPES.identifier ? { contextLibrary: libNode.text } : {}),
          };
        }
      }
      if (isColorValueAtNode(node)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.COLOR,
          range: nodeToRange(node, docText),
        };
      }

      if (
        parent?.type === NODE_TYPES.options_statement ||
        ((parent?.type === NODE_TYPES.libname_statement ||
          parent?.type === NODE_TYPES.filename_statement) &&
          parent.childForFieldName("name")?.startIndex !== node.startIndex)
      ) {
        const kwNode = parent.children[0];
        // Only treat as option key when it's at statement level or LHS of '=' (not RHS value of '=')
        const prev = node.previousSibling;
        if (!prev || prev.type !== "=") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(node, docText),
            contextProc: procCtx,
            contextStmt: kwNode?.text,
          };
        }
      }

      const stmtAncestor = nearestStatementAncestor(node);
      if (
        stmtAncestor &&
        stmtAncestor.type !== NODE_TYPES.assignment_statement &&
        stmtAncestor.type !== "sum_statement" &&
        stmtAncestor.type !== "expression_statement" &&
        stmtAncestor.startIndex === node.startIndex &&
        loadCatalogDataStmt(node.text.toUpperCase())
      ) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.STATEMENT,
          range: nodeToRange(node, docText),
          contextProc: procCtx,
        };
      }

      // Options inside generic PROC statements (e.g. `scatter x=h y=w / group=sex;`, `plot y*x / overlay;`)
      if (stmtAncestor && isProcOptionBearingStatement(stmtAncestor) && node.startIndex > stmtAncestor.startIndex) {
        const stmtKw = getProcStatementKeywordName(stmtAncestor);
        if (node.nextSibling?.type === "=" && node.previousSibling?.type !== "=") {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.OPTION,
            range: nodeToRange(node, docText),
            contextProc: procCtx,
            contextStmt: stmtKw,
          };
        }
        if (
          procCtx &&
          stmtKw &&
          node.previousSibling?.type !== "=" &&
          hasSlashBeforeNode(stmtAncestor, node)
        ) {
          const data = loadCatalogData();
          const upper = node.text.toUpperCase();
          const opts = getProcStatementOptions(procCtx, stmtKw, data);
          const isProcOpt =
            opts.some(o => o.name.replace(/=+$/, "").toUpperCase() === upper) ||
            data.statisticsKeywords.has(upper);
          if (isProcOpt) {
            return {
              name: node.text,
              kind: SYMBOL_KINDS.OPTION,
              range: nodeToRange(node, docText),
              contextProc: procCtx,
              contextStmt: stmtKw,
            };
          }
        }
      }

      if (isInsideDataOrFcmpStep(node) && !isInDataSetRef(node)) {
        return {
          name: node.text,
          kind: SYMBOL_KINDS.DATA_VARIABLE,
          range: nodeToRange(node, docText),
        };
      }

      if (procCtx && datasetSchemaIndex && !isInDataSetRef(node)) {
        const activeDs = datasetSchemaIndex.resolveActiveDatasetForNode(rootNode, node);
        if (activeDs && datasetSchemaIndex.getColumn(activeDs.dataset, node.text, activeDs.library)) {
          return {
            name: node.text,
            kind: SYMBOL_KINDS.DATA_VARIABLE,
            range: nodeToRange(node, docText),
            contextProc: procCtx,
          };
        }
      }

      const macroEntry = symbolIndex
        .lookup(node.text)
        .find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        return { name: node.text, kind: SYMBOL_KINDS.MACRO, range: nodeToRange(node, docText) };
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

    // Case 4: function_call node -> FUNCTION (only when cursor is directly on call or its name)
    if (node.type === NODE_TYPES.function_call) {
      const nameNode = node.childForFieldName("name") ?? node.children.find(c => c.isNamed);
      const name = nameNode?.text ?? "";
      if (name && (rawNode === node || rawNode.startIndex === nameNode?.startIndex)) {
        return { name, kind: SYMBOL_KINDS.FUNCTION, range: nodeToRange(nameNode ?? node, docText) };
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
      if (name && (rawNode === node || rawNode.startIndex === nameNode?.startIndex)) {
        return { name, kind: SYMBOL_KINDS.MACRO_FUNCTION, range: cleanNodeRange(node, docText) };
      }
    }
  }

  // Case 6: text-based macro call detection inside macro_text/strings (using UTF-16 tsCol)
  const docLines = docText.split(/\r?\n/);
  const lineText = docLines[row] ?? "";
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
          range: {
            start: tsPointToLsp({ row, column: matchStart }, docText),
            end: tsPointToLsp({ row, column: matchEnd }, docText),
          },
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

const COLOR_OPTION_KEY_RE =
  /^(?:c|color|bcolor|cback|ctext|cframe|coutline|cfill|cbypass|caxis|cby|cfreq|chigh|clow|cpattern|csymbol|cborder|ci|cv|ca|cb|cf|ch|co|cp|cs|ct|foreground|background|backgroundcolor|bordercolor|linecolor|fillcolor|textcolor|markercolor|datacolors|datacontrastcolors|colormodel)$/i;

let sasColorNameSetCache: Set<string> | null = null;
function getSasColorNameSet(): Set<string> {
  if (!sasColorNameSetCache) {
    sasColorNameSetCache = new Set(
      loadCatalogData().sasColors.map(c => c.name.toUpperCase()),
    );
  }
  return sasColorNameSetCache;
}

function isColorValueAtNode(node: SyntaxNode): boolean {
  if (node.nextSibling?.type === "=") return false;
  if (isInsideDataOrFcmpStep(node) && node.parent?.type === NODE_TYPES.assignment_statement) {
    return false;
  }

  const text = node.text;
  const isKnownColor =
    /^cx[0-9a-f]{6}$/i.test(text) || getSasColorNameSet().has(text.toUpperCase());
  if (!isKnownColor) return false;

  if (/^cx[0-9a-f]{6}$/i.test(text)) return true;

  // Direct `colorOpt = value`
  if (node.previousSibling?.type === "=") {
    const keyNode = node.previousSibling.previousSibling;
    if (keyNode && COLOR_OPTION_KEY_RE.test(keyNode.text)) return true;
  }

  // Parenthesized list `colorOpt = (val1 val2)`
  let prev = node.previousSibling;
  let depth = 0;
  while (prev) {
    if (prev.type === ")") depth++;
    else if (prev.type === "(") {
      if (depth === 0) {
        if (prev.previousSibling?.type === "=") {
          const keyNode = prev.previousSibling.previousSibling;
          if (keyNode && COLOR_OPTION_KEY_RE.test(keyNode.text)) return true;
        }
        break;
      }
      depth--;
    }
    prev = prev.previousSibling;
  }

  return false;
}

const PROC_OPT_BEARING_STATEMENTS: ReadonlySet<string> = new Set([
  NODE_TYPES.proc_statement,
  "model_statement",
  NODE_TYPES.proc_output_statement,
  "freq_tables_statement",
  "report_define_statement",
  "report_break_statement",
  "report_rbreak_statement",
  NODE_TYPES.cas_statement,
  NODE_TYPES.caslib_statement,
]);

function isProcOptionBearingStatement(stmt: SyntaxNode): boolean {
  return PROC_OPT_BEARING_STATEMENTS.has(stmt.type);
}

function getProcStatementKeywordName(stmt: SyntaxNode): string | undefined {
  const kwNode = stmt.childForFieldName("keyword");
  if (kwNode) return kwNode.text;
  if (stmt.type === "model_statement") return "MODEL";
  if (stmt.type === NODE_TYPES.proc_output_statement) return "OUTPUT";
  if (stmt.type === "freq_tables_statement") return "TABLES";
  if (stmt.type === "report_define_statement") return "DEFINE";
  if (stmt.type === "report_break_statement") return "BREAK";
  if (stmt.type === "report_rbreak_statement") return "RBREAK";
  return stmt.children[0]?.text;
}

function hasSlashBeforeNode(stmt: SyntaxNode, target: SyntaxNode): boolean {
  for (const ch of stmt.children) {
    if (ch.startIndex >= target.startIndex) break;
    if (ch.type === "/") return true;
  }
  return false;
}

function loadCatalogDataStmt(upperName: string): PubsdataStatement | undefined {
  return loadCatalogData().pubsdataStatements.get(upperName);
}

const NAVIGABLE_KINDS: ReadonlySet<SymbolKind> = new Set<SymbolKind>([
  SYMBOL_KINDS.MACRO,
  SYMBOL_KINDS.VARIABLE,
  SYMBOL_KINDS.PARAMETER,
  SYMBOL_KINDS.DATASET,
  SYMBOL_KINDS.LIBRARY,
  SYMBOL_KINDS.FCMP_FUNCTION,
  SYMBOL_KINDS.DATA_VARIABLE,
  SYMBOL_KINDS.TEMPLATE,
  SYMBOL_KINDS.FILENAME,
  SYMBOL_KINDS.FORMAT,
  SYMBOL_KINDS.IML_MODULE,
]);

export function identifyNavigationSymbol(
  position: { line: number; character: number },
  document: TextDocument,
  rootNode: SyntaxNode,
  symbolIndex: SymbolIndex,
  datasetSchemaIndex?: DatasetSchemaIndex,
): CursorSymbol | null {
  const symbol = identifyCursorSymbol(position, document, rootNode, symbolIndex, datasetSchemaIndex);
  if (!symbol) return null;
  if (
    symbol.kind === SYMBOL_KINDS.FUNCTION &&
    symbolIndex.lookup(symbol.name).some(e => e.kind === SYMBOL_KINDS.FCMP_FUNCTION)
  ) {
    return { ...symbol, kind: SYMBOL_KINDS.FCMP_FUNCTION };
  }
  if (symbol.kind === SYMBOL_KINDS.FORMAT) {
    const stem = symbol.name.trim().toLowerCase().replace(/\d*(?:\.\d*)?\.?$/, "");
    const hasUserFmt = symbolIndex
      .lookup(stem)
      .some(e => e.kind === SYMBOL_KINDS.FORMAT);
    return hasUserFmt ? { ...symbol, name: stem } : null;
  }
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
  [NODE_TYPES.template_define_block]: "proc",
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

export interface EnclosingStatementInfo {
  stmtName?: string;
  afterSlash: boolean;
  currentOption?: string;
  afterEquals: boolean;
  insideParensOfOption?: string;
}

/**
 * Inspect the enclosing statement around `position` to extract the statement
 * keyword, whether the cursor is past `/`, and any active `opt=` or `opt=(...)`.
 */
export function enclosingStatementInfo(
  ancestors: SyntaxNode[],
  docText: string,
  position: { line: number; character: number },
): EnclosingStatementInfo {
  let stmtNode: SyntaxNode | undefined;
  for (const a of ancestors) {
    if (a.isNamed && a.type.endsWith("_statement")) {
      stmtNode = a;
      break;
    }
  }
  if (!stmtNode) {
    return { afterSlash: false, afterEquals: false };
  }

  let stmtName: string | undefined;
  const kwNode = stmtNode.childForFieldName("keyword");
  if (kwNode) {
    stmtName = normalizeNumberedStatement(kwNode.text);
  } else {
    const first = stmtNode.children[0];
    if (first && /^[a-zA-Z_%][a-zA-Z0-9_]*$/.test(first.text)) {
      stmtName = normalizeNumberedStatement(first.text);
    }
  }

  const lines = docText.split(/\r?\n/);
  const startRow = stmtNode.startPosition.row;
  const startCol = stmtNode.startPosition.column;
  const curRow = position.line;
  const curCol = position.character;

  let slice = "";
  for (let r = startRow; r <= curRow && r < lines.length; r++) {
    const line = lines[r] ?? "";
    const from = r === startRow ? startCol : 0;
    const to = r === curRow ? curCol : line.length;
    slice += line.slice(from, to) + (r < curRow ? "\n" : "");
  }

  // Strip quoted strings so '/' or '=' inside literals don't confuse detection.
  const cleaned = slice.replace(/'([^']|'')*'/g, "''").replace(/"([^"]|"")*"/g, '""');
  const afterSlash = cleaned.includes("/");

  // Check if cursor is inside `option=(...)`
  let insideParensOfOption: string | undefined;
  let depth = 0;
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const ch = cleaned[i];
    if (ch === ")") depth++;
    else if (ch === "(") {
      if (depth === 0) {
        const before = cleaned.slice(0, i);
        const m = before.match(/([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*$/);
        if (m) insideParensOfOption = m[1].toUpperCase();
        break;
      }
      depth--;
    }
  }

  // Check if cursor is right after `option=` (outside parens)
  const eqMatch = cleaned.match(/([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([a-zA-Z0-9_]*)$/);
  const afterEquals = Boolean(eqMatch);
  const currentOption = eqMatch ? eqMatch[1].toUpperCase() : insideParensOfOption;

  return {
    stmtName,
    afterSlash,
    currentOption,
    afterEquals,
    insideParensOfOption,
  };
}
