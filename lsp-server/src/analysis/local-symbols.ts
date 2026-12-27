/**
 * Context-local symbol resolvers for hover documentation:
 *  - Scope-aware macro variable / parameter resolution inside nested `%MACRO` blocks
 *  - Local DATA step & PROC FCMP variable attribute/assignment resolution
 */

import type { Node as SyntaxNode } from "web-tree-sitter";
import type { Range } from "vscode-languageserver/node.js";
import { NODE_TYPES } from "./node-types.js";
import { walkExcludingNestedMacros, isInsideNonResolvingQuote } from "./ast-helpers.js";
import { nodeToRange } from "../utils/position.js";

export interface MacroVarResolution {
  name: string;
  kind: "parameter" | "variable";
  scopeType: "local" | "parameter" | "global";
  scopeLabel: string;    // e.g. "macro `%calc`", "local to `%calc`", "global"
  declaredVia: string;   // "%macro parameter" | "%let" | "%local" | "%global" | "%do" | "PROC SQL INTO" | "CALL SYMPUT/SYMPUTX"
  line: number;          // 0-based line
  range: Range;          // exact LSP range of declaration identifier
  scopeNode: SyntaxNode; // owning macro_definition or rootNode
  value?: string;        // truncated RHS value for %let (<= 80 chars)
  defaultValue?: string; // default value for macro parameter
}

export interface LocalMacroVarEntry {
  name: string;
  kind: "parameter" | "local";
  scopeName: string;
  line: number;
  defaultValue?: string;
  value?: string;
}

export interface MacroVarOccurrence {
  range: Range;
  isWrite: boolean;
}

export interface DataStepVarInfo {
  name: string;
  stepLabel: string;     // e.g. "DATA out", "FCMP function bmi_calc"
  varType?: "Character" | "Numeric";
  length?: string;       // e.g. "$50" or "8"
  format?: string;       // e.g. "date9."
  informat?: string;     // e.g. "yymmdd10."
  label?: string;        // e.g. "\"Derived Value\""
  retained?: boolean;
  retainInitial?: string;
  isArray?: boolean;
  arrayDecl?: string;
  isFcmpParam?: boolean;
  assignedLine?: number; // 0-based first assignment / DO-loop line
  assignedExpr?: string; // truncated RHS preview (<= 60 chars)
  declaredLine?: number; // 0-based earliest declaration line
}

function truncatePreview(raw: string, maxLen: number): string {
  const collapsed = raw.replace(/\s+/g, " ").trim();
  if (collapsed.length <= maxLen) return collapsed;
  return `${collapsed.slice(0, maxLen - 3)}...`;
}

function stripQuotes(raw: string): string {
  const t = raw.trim();
  if (
    t.length >= 2 &&
    ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"')))
  ) {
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

function matchesVarRange(rangeText: string, targetLower: string): boolean {
  const parts = rangeText.split("-").map(s => s.trim());
  if (parts.length !== 2) return false;
  if (parts[0].toLowerCase() === targetLower || parts[1].toLowerCase() === targetLower) {
    return true;
  }
  const m1 = /^([a-zA-Z_]+?)(\d+)$/.exec(parts[0]);
  const m2 = /^([a-zA-Z_]+?)(\d+)$/.exec(parts[1]);
  const mt = /^([a-zA-Z_]+?)(\d+)$/.exec(targetLower);
  if (!m1 || !m2 || !mt) return false;
  if (m1[1].toLowerCase() !== m2[1].toLowerCase() || m1[1].toLowerCase() !== mt[1].toLowerCase()) {
    return false;
  }
  const n1 = Number(m1[2]);
  const n2 = Number(m2[2]);
  const nt = Number(mt[2]);
  const lo = Math.min(n1, n2);
  const hi = Math.max(n1, n2);
  return nt >= lo && nt <= hi;
}

function collectLetValue(letStmt: SyntaxNode): string | undefined {
  let seenEq = false;
  const parts: string[] = [];
  for (const child of letStmt.children) {
    if (child.type === "=") {
      seenEq = true;
      continue;
    }
    if (!seenEq || child.type === ";") continue;
    parts.push(child.text);
  }
  const joined = truncatePreview(parts.join(" "), 80);
  return joined.length > 0 ? joined : undefined;
}

function collectEnclosingMacros(node: SyntaxNode | null): SyntaxNode[] {
  const macros: SyntaxNode[] = [];
  let cur: SyntaxNode | null = node;
  while (cur) {
    if (cur.type === NODE_TYPES.macro_definition) {
      macros.push(cur);
    }
    cur = cur.parent;
  }
  return macros;
}

function scanSingleScopeForVar(
  scopeRoot: SyntaxNode,
  targetLower: string,
  macroName: string | null,
  sourceText?: string,
): MacroVarResolution | null {
  let paramHit: MacroVarResolution | null = null;
  let localDeclNode: SyntaxNode | null = null;
  let letHit: MacroVarResolution | null = null;
  let doHit: MacroVarResolution | null = null;
  let sqlHit: MacroVarResolution | null = null;
  let symputHit: MacroVarResolution | null = null;
  let globalHit: MacroVarResolution | null = null;

  const isMacroScope = macroName !== null;
  const localScopeLabel = isMacroScope ? `local to \`%${macroName}\`` : "global";
  const localScopeType: "local" | "global" = isMacroScope ? "local" : "global";

  if (isMacroScope) {
    const paramsNode = scopeRoot.childForFieldName("params");
    if (paramsNode) {
      for (const child of paramsNode.children) {
        if (child.type !== NODE_TYPES.macro_parameter) continue;
        const nameNode = child.childForFieldName("name");
        if (nameNode && nameNode.text.toLowerCase() === targetLower) {
          const defNode = child.childForFieldName("default");
          const defaultVal = defNode ? truncatePreview(defNode.text, 80) : undefined;
          paramHit = {
            name: nameNode.text,
            kind: "parameter",
            scopeType: "parameter",
            scopeLabel: `macro \`%${macroName}\``,
            declaredVia: "%macro parameter",
            line: nameNode.startPosition.row,
            range: nodeToRange(nameNode, sourceText),
            scopeNode: scopeRoot,
            ...(defaultVal ? { defaultValue: defaultVal } : {}),
          };
          break;
        }
      }
    }
  }

  walkExcludingNestedMacros(scopeRoot, (node) => {
    if (node.type === NODE_TYPES.macro_local_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
          if (!localDeclNode) {
            localDeclNode = child;
          }
        }
      }
      return;
    }

    if (node.type === NODE_TYPES.macro_let_statement) {
      const nameNode = node.childForFieldName("name");
      if (nameNode && nameNode.text.toLowerCase() === targetLower) {
        const value = collectLetValue(node);
        letHit = {
          name: nameNode.text,
          kind: "variable",
          scopeType: localScopeType,
          scopeLabel: localScopeLabel,
          declaredVia: "%let",
          line: nameNode.startPosition.row,
          range: nodeToRange(nameNode, sourceText),
          scopeNode: scopeRoot,
          ...(value !== undefined ? { value } : {}),
        };
      }
      return;
    }

    if (node.type === NODE_TYPES.macro_do_block) {
      const children = node.children;
      if (
        children.length >= 3 &&
        children[0].text.toLowerCase() === "%do" &&
        children[1].type === NODE_TYPES.identifier &&
        children[2].type === "=" &&
        children[1].text.toLowerCase() === targetLower &&
        !doHit
      ) {
        doHit = {
          name: children[1].text,
          kind: "variable",
          scopeType: localScopeType,
          scopeLabel: localScopeLabel,
          declaredVia: "%do",
          line: children[1].startPosition.row,
          range: nodeToRange(children[1], sourceText),
          scopeNode: scopeRoot,
        };
      }
      return;
    }

    if (node.type === NODE_TYPES.sql_into_clause) {
      for (let i = 0; i < node.children.length - 1; i++) {
        if (
          node.children[i].type === ":" &&
          node.children[i + 1].type === NODE_TYPES.identifier &&
          node.children[i + 1].text.toLowerCase() === targetLower
        ) {
          sqlHit = {
            name: node.children[i + 1].text,
            kind: "variable",
            scopeType: localScopeType,
            scopeLabel: localScopeLabel,
            declaredVia: "PROC SQL INTO",
            line: node.children[i + 1].startPosition.row,
            range: nodeToRange(node.children[i + 1], sourceText),
            scopeNode: scopeRoot,
          };
          break;
        }
      }
      return;
    }

    if (node.type === NODE_TYPES.call_statement) {
      const nameNode =
        node.childForFieldName("name") ??
        node.children.find(c => c.type === NODE_TYPES.identifier);
      const routine = (nameNode?.text ?? "").toLowerCase();
      if (routine !== "symput" && routine !== "symputx") return;
      const args = extractCallArgs(node);
      const firstArg = args[0];
      if (!firstArg || firstArg.length !== 1 || firstArg[0].type !== NODE_TYPES.quoted_string) return;
      const rawVar = stripQuotes(firstArg[0].text).trim();
      if (rawVar.toLowerCase() !== targetLower) return;
      const thirdArg = args[2];
      const explicitGlobal =
        thirdArg?.length === 1 &&
        thirdArg[0].type === NODE_TYPES.quoted_string &&
        /^g$/i.test(stripQuotes(thirdArg[0].text).trim());
      symputHit = {
        name: rawVar,
        kind: "variable",
        scopeType: explicitGlobal ? "global" : localScopeType,
        scopeLabel: explicitGlobal ? "global" : localScopeLabel,
        declaredVia: "CALL SYMPUT/SYMPUTX",
        line: firstArg[0].startPosition.row,
        range: nodeToRange(firstArg[0], sourceText),
        scopeNode: scopeRoot,
      };
      return;
    }

    if (node.type === NODE_TYPES.macro_global_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
          if (!globalHit) {
            globalHit = {
              name: child.text,
              kind: "variable",
              scopeType: "global",
              scopeLabel: "global",
              declaredVia: "%global",
              line: child.startPosition.row,
              range: nodeToRange(child, sourceText),
              scopeNode: scopeRoot,
            };
          }
        }
      }
    }
  });

  if (paramHit) {
    const base: MacroVarResolution = paramHit;
    const assignedValue = letHit ? (letHit as MacroVarResolution).value : undefined;
    return assignedValue !== undefined ? { ...base, value: assignedValue } : base;
  }

  if (letHit) {
    const found: MacroVarResolution = letHit;
    if (globalHit && !localDeclNode && isMacroScope) {
      return { ...found, scopeType: "global", scopeLabel: "global" };
    }
    return found;
  }

  if (localDeclNode) {
    const decl = localDeclNode as SyntaxNode;
    return {
      name: decl.text,
      kind: "variable",
      scopeType: localScopeType,
      scopeLabel: localScopeLabel,
      declaredVia: "%local",
      line: decl.startPosition.row,
      range: nodeToRange(decl, sourceText),
      scopeNode: scopeRoot,
    };
  }

  if (doHit) return doHit;
  if (sqlHit) return sqlHit;
  if (symputHit) return symputHit;
  if (globalHit) return globalHit;

  return null;
}

/**
 * Resolve a macro variable or parameter at `cursorNode` using SAS macro scoping:
 * enclosing `%MACRO` scopes from innermost to outermost, then file-level top
 * scope plus any file-wide `%GLOBAL` / explicit `'G'` `CALL SYMPUT` declarations.
 */
export function resolveMacroVarInScope(
  rootNode: SyntaxNode,
  cursorNode: SyntaxNode | null,
  varName: string,
  sourceText?: string,
): MacroVarResolution | null {
  const targetLower = varName.toLowerCase();
  const enclosingMacros = collectEnclosingMacros(cursorNode);

  for (const mac of enclosingMacros) {
    const macroName = mac.childForFieldName("name")?.text ?? "macro";
    const hit = scanSingleScopeForVar(mac, targetLower, macroName, sourceText);
    if (hit) return hit;
  }

  // Top-level file scope (excluding other macro definitions).
  const topHit = scanSingleScopeForVar(rootNode, targetLower, null, sourceText);
  if (topHit) return topHit;

  // Check %GLOBAL anywhere in the file as fallback.
  const globalStack = [rootNode];
  while (globalStack.length > 0) {
    const cur = globalStack.pop()!;
    if (cur.type === NODE_TYPES.macro_global_statement) {
      for (const child of cur.children) {
        if (child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
          return {
            name: child.text,
            kind: "variable",
            scopeType: "global",
            scopeLabel: "global",
            declaredVia: "%global",
            line: child.startPosition.row,
            range: nodeToRange(child, sourceText),
            scopeNode: rootNode,
          };
        }
      }
    }
    for (let i = cur.children.length - 1; i >= 0; i--) {
      globalStack.push(cur.children[i]);
    }
  }

  return null;
}

/** True if `macroNode` declares `varLower` as a parameter or via `%LOCAL`. */
export function macroShadowsVariable(macroNode: SyntaxNode, varLower: string): boolean {
  const paramsNode = macroNode.childForFieldName("params");
  if (paramsNode) {
    for (const ch of paramsNode.children) {
      if (ch.type === NODE_TYPES.macro_parameter) {
        const pn = ch.childForFieldName("name");
        if (pn && pn.text.toLowerCase() === varLower) return true;
      }
    }
  }
  let foundLocal = false;
  walkExcludingNestedMacros(macroNode, (n) => {
    if (foundLocal || n.type !== NODE_TYPES.macro_local_statement) return;
    for (const ch of n.children) {
      if (ch.type === NODE_TYPES.identifier && ch.text.toLowerCase() === varLower) {
        foundLocal = true;
        return;
      }
    }
  });
  return foundLocal;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Find all read/write occurrences of macro variable `varName` inside `scopeNode`,
 * optionally skipping nested `%MACRO` blocks that shadow it via parameter or `%LOCAL`.
 */
export function findMacroVarOccurrencesInScope(
  scopeNode: SyntaxNode,
  varName: string,
  sourceText: string,
  skipShadowedNestedMacros = true,
): MacroVarOccurrence[] {
  const targetLower = varName.toLowerCase();
  const out: MacroVarOccurrence[] = [];
  const seen = new Set<string>();
  const add = (range: Range, isWrite: boolean): void => {
    const key = `${range.start.line}:${range.start.character}:${range.end.line}:${range.end.character}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ range, isWrite });
  };
  const inlineRe = new RegExp(`&+${escapeRegExp(varName)}\\b\\.?`, "gi");

  function walk(node: SyntaxNode): void {
    if (node.id !== scopeNode.id && node.type === NODE_TYPES.macro_definition) {
      if (skipShadowedNestedMacros && macroShadowsVariable(node, targetLower)) {
        return;
      }
    }

    if (node.type === NODE_TYPES.macro_parameter) {
      const pn = node.childForFieldName("name");
      if (pn && pn.text.toLowerCase() === targetLower && node.parent?.parent?.id === scopeNode.id) {
        add(nodeToRange(pn, sourceText), true);
      }
      return;
    }

    if (node.type === NODE_TYPES.macro_local_statement || node.type === NODE_TYPES.macro_global_statement) {
      for (const ch of node.children) {
        if (ch.type === NODE_TYPES.identifier && ch.text.toLowerCase() === targetLower) {
          add(nodeToRange(ch, sourceText), true);
        }
      }
      return;
    }

    if (node.type === NODE_TYPES.macro_let_statement) {
      const nameNode = node.childForFieldName("name");
      if (nameNode && nameNode.text.toLowerCase() === targetLower) {
        add(nodeToRange(nameNode, sourceText), true);
      }
      // Continue walking value side for reads like `%let x = &x + 1;`
      for (const ch of node.children) {
        if (ch.startIndex !== nameNode?.startIndex) walk(ch);
      }
      return;
    }

    if (node.type === NODE_TYPES.macro_do_block) {
      const ch = node.children;
      if (
        ch.length >= 3 &&
        ch[0].text.toLowerCase() === "%do" &&
        ch[1].type === NODE_TYPES.identifier &&
        ch[2].type === "=" &&
        ch[1].text.toLowerCase() === targetLower
      ) {
        add(nodeToRange(ch[1], sourceText), true);
      }
    }

    if (node.type === NODE_TYPES.sql_into_clause) {
      for (let i = 0; i < node.children.length - 1; i++) {
        if (
          node.children[i].type === ":" &&
          node.children[i + 1].type === NODE_TYPES.identifier &&
          node.children[i + 1].text.toLowerCase() === targetLower
        ) {
          add(nodeToRange(node.children[i + 1], sourceText), true);
        }
      }
      return;
    }

    if (node.type === NODE_TYPES.call_statement) {
      const nameNode = node.childForFieldName("name") ?? node.children.find(c => c.type === NODE_TYPES.identifier);
      const routine = (nameNode?.text ?? "").toLowerCase();
      if (routine === "symput" || routine === "symputx") {
        const args = extractCallArgs(node);
        const firstArg = args[0];
        if (firstArg?.length === 1 && firstArg[0].type === NODE_TYPES.quoted_string) {
          if (stripQuotes(firstArg[0].text).trim().toLowerCase() === targetLower) {
            const fullR = nodeToRange(firstArg[0], sourceText);
            add(
              {
                start: { line: fullR.start.line, character: fullR.start.character + 1 },
                end: { line: fullR.end.line, character: Math.max(fullR.start.character + 1, fullR.end.character - 1) },
              },
              true,
            );
          }
        }
      }
    }

    if (node.type === NODE_TYPES.macro_variable_reference) {
      if (!isInsideNonResolvingQuote(node)) {
        const nameNode = node.childForFieldName("name");
        if (nameNode && nameNode.text.toLowerCase() === targetLower) {
          add(nodeToRange(node, sourceText), false);
        }
      }
      return;
    }

    if (
      (node.type === NODE_TYPES.double_quoted_string ||
        node.type === NODE_TYPES.macro_text_token ||
        node.type === NODE_TYPES.macro_quoted_text_token ||
        node.type === NODE_TYPES.x_statement) &&
      !isInsideNonResolvingQuote(node)
    ) {
      const strText = node.text;
      const baseRow = node.startPosition.row;
      const baseCol = node.startPosition.column;
      inlineRe.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = inlineRe.exec(strText)) !== null) {
        const before = strText.slice(0, m.index);
        const parts = before.split("\n");
        const startLine = baseRow + parts.length - 1;
        const startCol = parts.length === 1 ? baseCol + parts[0].length : parts[parts.length - 1].length;
        add(
          {
            start: { line: startLine, character: startCol },
            end: { line: startLine, character: startCol + m[0].length },
          },
          false,
        );
      }
      return;
    }

    for (const ch of node.children) {
      walk(ch);
    }
  }

  walk(scopeNode);
  return out;
}

/**
 * Collect macro variables/parameters visible in the enclosing `%MACRO` scope(s)
 * around `cursorNode` (innermost first), without leaking private variables from
 * unrelated macros.
 */
export function collectLocalMacroVariablesInScope(
  _rootNode: SyntaxNode,
  cursorNode: SyntaxNode | null,
): LocalMacroVarEntry[] {
  const macros = collectEnclosingMacros(cursorNode);
  if (macros.length === 0) return [];
  const seen = new Set<string>();
  const out: LocalMacroVarEntry[] = [];

  for (const mac of macros) {
    const scopeName = mac.childForFieldName("name")?.text ?? "macro";
    const paramsNode = mac.childForFieldName("params");
    if (paramsNode) {
      for (const ch of paramsNode.children) {
        if (ch.type !== NODE_TYPES.macro_parameter) continue;
        const pn = ch.childForFieldName("name");
        if (!pn) continue;
        const low = pn.text.toLowerCase();
        if (seen.has(low)) continue;
        seen.add(low);
        const defNode = ch.childForFieldName("default");
        out.push({
          name: pn.text,
          kind: "parameter",
          scopeName,
          line: pn.startPosition.row,
          ...(defNode ? { defaultValue: truncatePreview(defNode.text, 60) } : {}),
        });
      }
    }

    walkExcludingNestedMacros(mac, (n) => {
      if (n.type === NODE_TYPES.macro_local_statement) {
        for (const ch of n.children) {
          if (ch.type !== NODE_TYPES.identifier) continue;
          const low = ch.text.toLowerCase();
          if (seen.has(low)) continue;
          seen.add(low);
          out.push({ name: ch.text, kind: "local", scopeName, line: ch.startPosition.row });
        }
      } else if (n.type === NODE_TYPES.macro_let_statement) {
        const nm = n.childForFieldName("name");
        if (!nm) return;
        const low = nm.text.toLowerCase();
        const val = collectLetValue(n);
        if (seen.has(low)) {
          const existing = out.find(e => e.name.toLowerCase() === low);
          if (existing && val !== undefined && existing.value === undefined) existing.value = val;
          return;
        }
        seen.add(low);
        out.push({
          name: nm.text,
          kind: "local",
          scopeName,
          line: nm.startPosition.row,
          ...(val !== undefined ? { value: val } : {}),
        });
      } else if (n.type === NODE_TYPES.macro_do_block) {
        const ch = n.children;
        if (ch.length >= 3 && ch[0].text.toLowerCase() === "%do" && ch[1].type === NODE_TYPES.identifier && ch[2].type === "=") {
          const low = ch[1].text.toLowerCase();
          if (!seen.has(low)) {
            seen.add(low);
            out.push({ name: ch[1].text, kind: "local", scopeName, line: ch[1].startPosition.row });
          }
        }
      } else if (n.type === NODE_TYPES.sql_into_clause) {
        for (let i = 0; i < n.children.length - 1; i++) {
          if (n.children[i].type === ":" && n.children[i + 1].type === NODE_TYPES.identifier) {
            const id = n.children[i + 1];
            const low = id.text.toLowerCase();
            if (!seen.has(low)) {
              seen.add(low);
              out.push({ name: id.text, kind: "local", scopeName, line: id.startPosition.row });
            }
          }
        }
      } else if (n.type === NODE_TYPES.call_statement) {
        const nm = n.childForFieldName("name") ?? n.children.find(c => c.type === NODE_TYPES.identifier);
        const r = (nm?.text ?? "").toLowerCase();
        if (r === "symput" || r === "symputx") {
          const args = extractCallArgs(n);
          const first = args[0];
          if (first?.length === 1 && first[0].type === NODE_TYPES.quoted_string) {
            const v = stripQuotes(first[0].text).trim();
            if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(v) && !seen.has(v.toLowerCase())) {
              seen.add(v.toLowerCase());
              out.push({ name: v, kind: "local", scopeName, line: first[0].startPosition.row });
            }
          }
        }
      }
    });
  }

  return out;
}

function findEnclosingStepNode(cursorNode: SyntaxNode | null): SyntaxNode | null {
  let cur: SyntaxNode | null = cursorNode;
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

function formatStepLabel(stepNode: SyntaxNode): string {
  if (stepNode.type === NODE_TYPES.data_step) {
    const dsName = stepNode.childForFieldName("name")?.text?.trim();
    return dsName ? `DATA ${dsName}` : "DATA step";
  }
  const fnName = stepNode.childForFieldName("name")?.text?.trim() ?? "function";
  if (stepNode.type === NODE_TYPES.fcmp_subroutine_block) {
    return `FCMP subroutine ${fnName}`;
  }
  return `FCMP function ${fnName}`;
}

function recordEarliestDecl(info: DataStepVarInfo, line: number): void {
  if (info.declaredLine === undefined || line < info.declaredLine) {
    info.declaredLine = line;
  }
}

/**
 * Resolve a variable or array referenced inside a `DATA` step or `PROC FCMP`
 * function/subroutine block by collecting its LENGTH, FORMAT, INFORMAT, LABEL,
 * ATTRIB, RETAIN, ARRAY, assignment, and iterative DO metadata within that step.
 */
export function resolveDataStepVariable(
  cursorNode: SyntaxNode | null,
  varName: string,
): DataStepVarInfo | null {
  const stepNode = findEnclosingStepNode(cursorNode);
  if (!stepNode) return null;

  const targetLower = varName.toLowerCase();
  const info: DataStepVarInfo = {
    name: varName,
    stepLabel: formatStepLabel(stepNode),
  };
  let foundAny = false;

  // Check PROC FCMP function / subroutine parameters.
  if (
    stepNode.type === NODE_TYPES.fcmp_function_block ||
    stepNode.type === NODE_TYPES.fcmp_subroutine_block
  ) {
    let inParens = false;
    for (const child of stepNode.children) {
      if (child.type === "(") {
        inParens = true;
        continue;
      }
      if (child.type === ")") break;
      if (inParens && child.type === NODE_TYPES.identifier && child.text.toLowerCase() === targetLower) {
        info.name = child.text;
        info.isFcmpParam = true;
        recordEarliestDecl(info, child.startPosition.row);
        foundAny = true;
        break;
      }
    }
  }

  function walkStep(node: SyntaxNode): void {
    if (node !== stepNode) {
      if (
        node.type === NODE_TYPES.macro_definition ||
        node.type === NODE_TYPES.proc_step ||
        node.type === NODE_TYPES.data_step
      ) {
        return;
      }
    }

    switch (node.type) {
      case NODE_TYPES.length_statement: {
        const pending: SyntaxNode[] = [];
        const children = node.children;
        for (let i = 0; i < children.length; i++) {
          const ch = children[i];
          if (ch.type === NODE_TYPES.identifier) {
            pending.push(ch);
          } else if (ch.type === "$" && children[i + 1]?.type === NODE_TYPES.number) {
            const lenStr = `$${children[i + 1].text}`;
            for (const p of pending) {
              if (p.text.toLowerCase() === targetLower) {
                info.name = p.text;
                info.varType = "Character";
                info.length = lenStr;
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
            i++;
          } else if (ch.type === NODE_TYPES.number) {
            for (const p of pending) {
              if (p.text.toLowerCase() === targetLower) {
                info.name = p.text;
                info.varType = "Numeric";
                info.length = ch.text;
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
          } else if (ch.type === NODE_TYPES.format_specifier) {
            const isChar = ch.text.trim().startsWith("$");
            for (const p of pending) {
              if (p.text.toLowerCase() === targetLower) {
                info.name = p.text;
                info.varType = isChar ? "Character" : "Numeric";
                info.length = ch.text.trim();
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
          }
        }
        return;
      }

      case NODE_TYPES.format_statement:
      case NODE_TYPES.informat_statement: {
        const isInformat = node.type === NODE_TYPES.informat_statement;
        const pending: SyntaxNode[] = [];
        for (const ch of node.children) {
          if (ch.type === NODE_TYPES.identifier || ch.type === NODE_TYPES.var_range) {
            pending.push(ch);
          } else if (
            ch.type === NODE_TYPES.format_specifier ||
            (ch.type === NODE_TYPES.number && ch.text.includes("."))
          ) {
            const spec = ch.text.trim();
            for (const p of pending) {
              const hit =
                p.type === NODE_TYPES.var_range
                  ? matchesVarRange(p.text, targetLower)
                  : p.text.toLowerCase() === targetLower;
              if (hit) {
                if (p.type === NODE_TYPES.identifier) info.name = p.text;
                if (isInformat) {
                  info.informat = spec;
                } else {
                  info.format = spec;
                }
                if (!info.varType) {
                  info.varType = spec.startsWith("$") ? "Character" : "Numeric";
                }
                recordEarliestDecl(info, p.startPosition.row);
                foundAny = true;
              }
            }
            pending.length = 0;
          }
        }
        return;
      }

      case NODE_TYPES.label_statement: {
        const children = node.children;
        for (let i = 0; i < children.length - 2; i++) {
          if (
            children[i].type === NODE_TYPES.identifier &&
            children[i + 1].type === "=" &&
            children[i + 2].type === NODE_TYPES.quoted_string &&
            children[i].text.toLowerCase() === targetLower
          ) {
            info.name = children[i].text;
            info.label = children[i + 2].text;
            recordEarliestDecl(info, children[i].startPosition.row);
            foundAny = true;
          }
        }
        return;
      }

      case NODE_TYPES.attrib_statement: {
        let pendingVars: SyntaxNode[] = [];
        let inAttrs = false;
        const children = node.children;
        const applyAttr = (attrKind: string, attrVal: string, isChar?: boolean) => {
          for (const v of pendingVars) {
            if (v.text.toLowerCase() !== targetLower) continue;
            info.name = v.text;
            recordEarliestDecl(info, v.startPosition.row);
            foundAny = true;
            if (attrKind === "length") {
              info.length = attrVal;
              info.varType = isChar || attrVal.startsWith("$") ? "Character" : "Numeric";
            } else if (attrKind === "format") {
              info.format = attrVal;
              if (!info.varType) info.varType = attrVal.startsWith("$") ? "Character" : "Numeric";
            } else if (attrKind === "informat") {
              info.informat = attrVal;
              if (!info.varType) info.varType = attrVal.startsWith("$") ? "Character" : "Numeric";
            } else if (attrKind === "label") {
              info.label = attrVal;
            }
          }
        };

        for (let i = 1; i < children.length; i++) {
          const ch = children[i];
          if (ch.type === ";") break;
          const lower = ch.text.toLowerCase();
          if (
            !ch.isNamed &&
            (lower === "length" || lower === "format" || lower === "informat" || lower === "label" || lower === "transcode") &&
            children[i + 1]?.type === "="
          ) {
            inAttrs = true;
            if (lower === "length") {
              if (children[i + 2]?.type === "$" && children[i + 3]?.type === NODE_TYPES.number) {
                applyAttr("length", `$${children[i + 3].text}`, true);
                i += 3;
              } else if (children[i + 2]) {
                applyAttr("length", children[i + 2].text);
                i += 2;
              }
            } else if (lower === "format" || lower === "informat" || lower === "label") {
              if (children[i + 2]) {
                applyAttr(lower, children[i + 2].text);
                i += 2;
              }
            } else {
              i += 2;
            }
            continue;
          }
          if (ch.type === NODE_TYPES.identifier) {
            if (inAttrs) {
              pendingVars = [ch];
              inAttrs = false;
            } else {
              pendingVars.push(ch);
            }
          }
        }
        return;
      }

      case NODE_TYPES.retain_statement: {
        const children = node.children;
        for (let i = 1; i < children.length; i++) {
          const ch = children[i];
          const hit =
            ch.type === NODE_TYPES.var_range
              ? matchesVarRange(ch.text, targetLower)
              : ch.type === NODE_TYPES.identifier && ch.text.toLowerCase() === targetLower;
          if (hit) {
            if (ch.type === NODE_TYPES.identifier) info.name = ch.text;
            info.retained = true;
            const next = children[i + 1];
            if (
              next &&
              (next.type === NODE_TYPES.expression ||
                next.type === NODE_TYPES.number ||
                next.type === NODE_TYPES.quoted_string)
            ) {
              info.retainInitial = truncatePreview(next.text, 40);
            }
            recordEarliestDecl(info, ch.startPosition.row);
            foundAny = true;
          }
        }
        return;
      }

      case NODE_TYPES.array_statement: {
        const firstId = node.children.find(c => c.type === NODE_TYPES.identifier);
        if (firstId && firstId.text.toLowerCase() === targetLower) {
          info.name = firstId.text;
          info.isArray = true;
          info.arrayDecl = truncatePreview(node.text, 80);
          recordEarliestDecl(info, firstId.startPosition.row);
          foundAny = true;
        }
        return;
      }

      case NODE_TYPES.assignment_statement: {
        const targetNode =
          node.childForFieldName("target") ??
          node.children.find(c => c.type === NODE_TYPES.identifier);
        if (targetNode) {
          const idNode =
            targetNode.type === NODE_TYPES.identifier
              ? targetNode
              : targetNode.children.find(c => c.type === NODE_TYPES.identifier);
          if (idNode && idNode.text.toLowerCase() === targetLower) {
            info.name = idNode.text;
            if (info.assignedLine === undefined || node.startPosition.row < info.assignedLine) {
              info.assignedLine = node.startPosition.row;
              const valNode = node.childForFieldName("value");
              if (valNode) {
                info.assignedExpr = truncatePreview(valNode.text, 60);
              }
            }
            foundAny = true;
          }
        }
        break;
      }

      case NODE_TYPES.do_block: {
        const children = node.children;
        if (
          children.length >= 3 &&
          !children[0].isNamed &&
          children[0].text.toLowerCase() === "do" &&
          children[1].type === NODE_TYPES.identifier &&
          children[2].type === "=" &&
          children[1].text.toLowerCase() === targetLower
        ) {
          info.name = children[1].text;
          if (!info.varType) info.varType = "Numeric";
          if (info.assignedLine === undefined || children[1].startPosition.row < info.assignedLine) {
            info.assignedLine = children[1].startPosition.row;
          }
          foundAny = true;
        }
        break;
      }
    }

    for (const child of node.children) {
      walkStep(child);
    }
  }

  walkStep(stepNode);
  return foundAny ? info : null;
}

/**
 * Collect local variable names declared or assigned inside a DATA step (or FCMP block)
 * for context-aware completion inside that step.
 */
export function collectDataStepVariables(stepNode: SyntaxNode): string[] {
  const seen = new Map<string, string>();
  const add = (raw: string): void => {
    const clean = raw.trim();
    if (!clean || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(clean)) return;
    const low = clean.toLowerCase();
    if (!seen.has(low)) seen.set(low, clean);
  };

  function walk(node: SyntaxNode): void {
    switch (node.type) {
      case NODE_TYPES.length_statement:
      case NODE_TYPES.retain_statement:
      case NODE_TYPES.keep_statement:
      case NODE_TYPES.drop_statement:
      case "input_statement": {
        for (const ch of node.children) {
          if (ch.type === NODE_TYPES.identifier) add(ch.text);
        }
        return;
      }
      case NODE_TYPES.attrib_statement: {
        for (let i = 0; i < node.children.length; i++) {
          const ch = node.children[i];
          if (ch.type === NODE_TYPES.identifier && node.children[i + 1]?.type !== "=") {
            const prev = node.children[i - 1];
            if (prev?.type !== "=") add(ch.text);
          }
        }
        return;
      }
      case NODE_TYPES.array_statement: {
        const firstId = node.children.find(c => c.type === NODE_TYPES.identifier);
        if (firstId) add(firstId.text);
        return;
      }
      case NODE_TYPES.assignment_statement:
      case "sum_statement": {
        const target =
          node.childForFieldName("target") ??
          node.children.find(c => c.type === NODE_TYPES.identifier);
        if (target?.type === NODE_TYPES.identifier) add(target.text);
        break;
      }
      case NODE_TYPES.do_block: {
        if (
          node.children.length >= 3 &&
          !node.children[0].isNamed &&
          node.children[0].text.toLowerCase() === "do" &&
          node.children[1].type === NODE_TYPES.identifier &&
          node.children[2].type === "="
        ) {
          add(node.children[1].text);
        }
        break;
      }
    }
    for (const child of node.children) {
      walk(child);
    }
  }

  walk(stepNode);
  return Array.from(seen.values());
}
