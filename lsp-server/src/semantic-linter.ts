import {
  DiagnosticTag,
  type Diagnostic,
  type DiagnosticRelatedInformation,
  type DiagnosticSeverity,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { nodeToRange } from "./utils/position.js";
import { normalizeUri } from "./utils/uri.js";
import { NODE_TYPES, DIAGNOSTIC_CODES, SYMBOL_KINDS } from "./analysis/node-types.js";
import {
  findNodesByType,
  extractParamNames,
  findReferencedVars,
  walkExcludingNestedMacros,
  isInsideNonResolvingQuote,
} from "./analysis/ast-helpers.js";
import { getValidOptionsForProc, UNION_OPTIONS } from "./analysis/proc-options.js";
import { ScopeTracker } from "./analysis/scope-tracker.js";
import { AUTO_MACRO_VARS } from "./catalogs.js";
import { loadCatalogData } from "./catalog-provider.js";
import type { SymbolIndex } from "./symbol-index.js";
import type { RuleSeveritySetting } from "./config.js";

const WARNING = 2 as DiagnosticSeverity; // Per D-12: default Warning

export interface LintOptions {
  uri?: string;
  rulesConfig?: Record<string, RuleSeveritySetting>;
}

export interface LintRule {
  /** Stable identifier (for enabling/disabling in lint config). */
  id: string;
  /** Default rule severity when not overridden by config ("off" = opt-in rule). */
  defaultSeverity?: RuleSeveritySetting;
  /** Pure rule implementation. */
  run: (
    tree: SyntaxNode,
    text: string,
    symbolIndex?: SymbolIndex,
    options?: LintOptions,
  ) => Diagnostic[];
}

function severitySettingToLsp(setting: RuleSeveritySetting): DiagnosticSeverity | null {
  switch (setting) {
    case "off":
      return null;
    case "error":
      return 1 as DiagnosticSeverity;
    case "warning":
      return 2 as DiagnosticSeverity;
    case "info":
      return 3 as DiagnosticSeverity;
    case "hint":
      return 4 as DiagnosticSeverity;
  }
}

// ---------------------------------------------------------------------------
// Shared helpers used by multiple rules.
// ---------------------------------------------------------------------------

/** Collect PROC option keys without descending into dataset option `(keep=...)` lists. */
function findProcOptionKeyNodes(node: SyntaxNode): SyntaxNode[] {
  const out: SyntaxNode[] = [];
  const walk = (n: SyntaxNode) => {
    if (n.type === NODE_TYPES.data_set_option || n.type === NODE_TYPES.style_override_block) return;
    if (n.type === NODE_TYPES.proc_option_key) {
      out.push(n);
      return;
    }
    for (const c of n.children) walk(c);
  };
  walk(node);
  return out;
}

/** Infer the proc name from a *_step node type (defensive fallback). */
function inferProcNameFromStep(node: SyntaxNode): string {
  const m = node.type.match(/^proc_(.+)_step$/);
  return m ? m[1] : "";
}

/** Unwrap proc_step -> proc_generic_step when present. */
function getInnerProcStep(procStep: SyntaxNode): SyntaxNode {
  return procStep.children.find(c => /^proc_.+_step$/.test(c.type)) ?? procStep;
}

/** Strip matching single or double quotes from a SAS quoted_string literal. */
function stripQuotes(raw: string): string {
  const t = raw.trim();
  if (t.length >= 2 && ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"')))) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}

/** True for spaced ampersand (`& Serious`) or indirect `&&prefix` macro references. */
function isIndirectOrSpacedMacroRef(ref: SyntaxNode): boolean {
  const trimmed = ref.text.trim();
  if (!/^&+[a-zA-Z_]/.test(trimmed)) return true;
  if (trimmed.startsWith("&&")) return true;
  return false;
}

/** Extract comma-separated argument lists inside a `call_statement` node. */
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
 * Collect macro variable declarations within `container` (excluding nested
 * `macro_definition` subtrees) into `scope`, promoting explicit global
 * declarations into `globalScope`.
 */
function collectDeclarations(
  container: SyntaxNode,
  scope: ScopeTracker,
  globalScope: ScopeTracker,
  isGlobalContainer: boolean,
): void {
  walkExcludingNestedMacros(container, (node) => {
    if (node.type === NODE_TYPES.macro_let_statement) {
      const nameNode = node.childForFieldName("name");
      if (nameNode && nameNode.type === NODE_TYPES.identifier) scope.declareVar(nameNode.text);
      return;
    }

    if (node.type === NODE_TYPES.macro_local_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier) scope.declareLocal(child.text);
      }
      return;
    }

    if (node.type === NODE_TYPES.macro_global_statement) {
      for (const child of node.children) {
        if (child.type === NODE_TYPES.identifier) {
          scope.declareGlobal(child.text);
          globalScope.declareGlobal(child.text);
        }
      }
      return;
    }

    if (node.type === NODE_TYPES.macro_do_block) {
      for (let i = 0; i < node.children.length - 1; i++) {
        if (node.children[i].type === NODE_TYPES.identifier && node.children[i + 1].type === "=") {
          scope.declareVar(node.children[i].text);
          break;
        }
      }
      return;
    }

    if (node.type === NODE_TYPES.sql_into_clause) {
      const children = node.children;
      for (let i = 0; i < children.length - 1; i++) {
        if (children[i].type === ":" && children[i + 1].type === NODE_TYPES.identifier) {
          const name1 = children[i + 1].text;
          scope.declareVar(name1);
          if (isGlobalContainer) globalScope.declareGlobal(name1);

          // Support numbered ranges such as `into :var1 - :var10`
          if (
            i + 4 < children.length &&
            children[i + 2].type === "-" &&
            children[i + 3].type === ":" &&
            children[i + 4].type === NODE_TYPES.identifier
          ) {
            const name2 = children[i + 4].text;
            const m1 = name1.match(/^([a-zA-Z_]+)(\d+)$/);
            const m2 = name2.match(/^([a-zA-Z_]+)(\d+)$/);
            if (m1 && m2 && m1[1].toLowerCase() === m2[1].toLowerCase()) {
              const start = Number.parseInt(m1[2], 10);
              const end = Number.parseInt(m2[2], 10);
              if (end >= start && end - start <= 1000) {
                for (let k = start; k <= end; k++) {
                  const v = `${m1[1]}${k}`;
                  scope.declareVar(v);
                  if (isGlobalContainer) globalScope.declareGlobal(v);
                }
              }
            }
          }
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
        if (firstArg && firstArg.length === 1 && firstArg[0].type === NODE_TYPES.quoted_string) {
          const varName = stripQuotes(firstArg[0].text).trim();
          if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(varName)) {
            scope.declareVar(varName);
            const thirdArg = args[2];
            const explicitGlobal =
              thirdArg?.length === 1 &&
              thirdArg[0].type === NODE_TYPES.quoted_string &&
              /^g$/i.test(stripQuotes(thirdArg[0].text).trim());
            if (isGlobalContainer || explicitGlobal) {
              globalScope.declareGlobal(varName);
            }
          }
        }
      }
      return;
    }

    if (node.type === NODE_TYPES.function_call) {
      const nameNode = node.childForFieldName("name");
      const fn = (nameNode?.text ?? "").toLowerCase();
      if (fn === "dosubl" || fn === "execute") {
        const intoRe = /\binto\s*:([a-zA-Z_][a-zA-Z0-9_]*)/gi;
        const symputRe = /\bcall\s+symputx?\s*\(\s*['"]([a-zA-Z_][a-zA-Z0-9_]*)['"]/gi;
        for (const re of [intoRe, symputRe]) {
          let m: RegExpExecArray | null;
          while ((m = re.exec(node.text)) !== null) {
            scope.declareVar(m[1]);
            if (isGlobalContainer) globalScope.declareGlobal(m[1]);
          }
        }
      }
    }
  });
}

/** Collect direct child `macro_definition` nodes without descending further into them. */
function collectDirectNestedMacros(container: SyntaxNode): SyntaxNode[] {
  const nested: SyntaxNode[] = [];
  function walk(node: SyntaxNode): void {
    for (const child of node.children) {
      if (child.type === NODE_TYPES.macro_definition) {
        nested.push(child);
      } else {
        walk(child);
      }
    }
  }
  walk(container);
  return nested;
}

// ---------------------------------------------------------------------------
// Rules.
// ---------------------------------------------------------------------------

/**
 * Rule 1: undeclared macro variable references.
 */
const undeclaredVariableRule: LintRule = {
  id: "undeclared-variable",
  run: (tree, text, symbolIndex) => {
    const diagnostics: Diagnostic[] = [];
    const globalScope = new ScopeTracker();

    // 1. Automatic SAS macro variables
    for (const autoVar of AUTO_MACRO_VARS) {
      globalScope.declareGlobal(autoVar.name);
    }

    // 2. Workspace-level global variables from SymbolIndex (cross-file %LET/%GLOBAL)
    if (symbolIndex) {
      for (const name of symbolIndex.getGlobalVariables()) {
        globalScope.declareGlobal(name);
      }
    }

    // 3. Pre-pass: %GLOBAL anywhere in file + explicit global CALL SYMPUTX(..., 'G')
    for (const gStmt of findNodesByType(tree, NODE_TYPES.macro_global_statement)) {
      for (const child of gStmt.children) {
        if (child.type === NODE_TYPES.identifier) globalScope.declareGlobal(child.text);
      }
    }
    for (const callStmt of findNodesByType(tree, NODE_TYPES.call_statement)) {
      const nameNode = callStmt.childForFieldName("name") ?? callStmt.children.find(c => c.type === NODE_TYPES.identifier);
      if ((nameNode?.text ?? "").toLowerCase() === "symputx") {
        const args = extractCallArgs(callStmt);
        const firstArg = args[0];
        const thirdArg = args[2];
        if (
          firstArg?.length === 1 &&
          firstArg[0].type === NODE_TYPES.quoted_string &&
          thirdArg?.length === 1 &&
          thirdArg[0].type === NODE_TYPES.quoted_string &&
          /^g$/i.test(stripQuotes(thirdArg[0].text).trim())
        ) {
          const varName = stripQuotes(firstArg[0].text).trim();
          if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(varName)) {
            globalScope.declareGlobal(varName);
          }
        }
      }
    }

    // 4. Top-level declarations (excluding macro_definition subtrees)
    collectDeclarations(tree, globalScope, globalScope, true);

    // Check top-level references (outside all macro definitions)
    walkExcludingNestedMacros(tree, (node) => {
      if (node.type !== NODE_TYPES.macro_variable_reference) return;
      if (isInsideNonResolvingQuote(node) || isIndirectOrSpacedMacroRef(node)) return;
      const nameNode = node.childForFieldName("name");
      if (nameNode && !globalScope.isDeclared(nameNode.text)) {
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(node, text),
          message: `Macro variable '&${nameNode.text}' may be undeclared`,
          source: "sas",
          code: DIAGNOSTIC_CODES.UNDECLARED_VARIABLE,
          data: { varName: nameNode.text, insideMacro: false },
        });
      }
    });

    // Check macro definitions recursively with proper lexical/macro scope nesting
    function lintMacro(macro: SyntaxNode, parentScope: ScopeTracker): void {
      const macroScope = new ScopeTracker();
      for (const v of parentScope.getDeclared()) macroScope.declareVar(v);

      const paramsNode = macro.childForFieldName("params");
      for (const p of extractParamNames(paramsNode)) {
        macroScope.declareParam(p);
      }

      collectDeclarations(macro, macroScope, globalScope, false);

      walkExcludingNestedMacros(macro, (node) => {
        if (node.type !== NODE_TYPES.macro_variable_reference) return;
        if (isInsideNonResolvingQuote(node) || isIndirectOrSpacedMacroRef(node)) return;
        const nameNode = node.childForFieldName("name");
        if (nameNode && !macroScope.isDeclared(nameNode.text)) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(node, text),
            message: `Macro variable '&${nameNode.text}' may be undeclared`,
            source: "sas",
            code: DIAGNOSTIC_CODES.UNDECLARED_VARIABLE,
            data: { varName: nameNode.text, insideMacro: true },
          });
        }
      });

      for (const childMacro of collectDirectNestedMacros(macro)) {
        lintMacro(childMacro, macroScope);
      }
    }

    for (const topMacro of collectDirectNestedMacros(tree)) {
      lintMacro(topMacro, globalScope);
    }

    return diagnostics;
  },
};

/**
 * Rule 2: missing/mismatched %MEND label.
 */
const missingMendLabelRule: LintRule = {
  id: "missing-mend-label",
  run: (tree, text, _symbolIndex, options) => {
    const diagnostics: Diagnostic[] = [];
    const macros = findNodesByType(tree, NODE_TYPES.macro_definition);
    for (const macro of macros) {
      const macroNameNode = macro.childForFieldName("name");
      if (!macroNameNode) continue;
      const macroName = macroNameNode.text;
      let mendNode: SyntaxNode | null = null;
      let mendSemiNode: SyntaxNode | null = null;
      let mendNameNode: SyntaxNode | null = null;
      for (let i = 0; i < macro.childCount; i++) {
        const child = macro.child(i);
        if (child?.type === "%mend") {
          mendNode = child;
          for (let j = i + 1; j < macro.childCount; j++) {
            const sibling = macro.child(j);
            if (sibling?.type === NODE_TYPES.identifier) mendNameNode = sibling;
            if (sibling?.type === ";") {
              mendSemiNode = sibling;
              break;
            }
          }
          break;
        }
      }
      if (!mendNode) continue;
      const mendRange = {
        start: nodeToRange(mendNode, text).start,
        end: nodeToRange(mendSemiNode ?? mendNameNode ?? mendNode, text).end,
      };
      const relatedInformation: DiagnosticRelatedInformation[] | undefined = options?.uri
        ? [
            {
              location: { uri: normalizeUri(options.uri), range: nodeToRange(macroNameNode, text) },
              message: `Opening %MACRO ${macroName} defined here`,
            },
          ]
        : undefined;
      if (!mendNameNode) {
        diagnostics.push({
          severity: WARNING,
          range: mendRange,
          message: `%MEND should include label '%MEND ${macroName};' to match %MACRO name`,
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_MEND_LABEL,
          data: { correctLabel: macroName },
          ...(relatedInformation ? { relatedInformation } : {}),
        });
      } else if (mendNameNode.text.toLowerCase() !== macroName.toLowerCase()) {
        diagnostics.push({
          severity: WARNING,
          range: mendRange,
          message: `%MEND label '${mendNameNode.text}' does not match %MACRO name '${macroName}'`,
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_MEND_LABEL,
          data: { correctLabel: macroName },
          ...(relatedInformation ? { relatedInformation } : {}),
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 3: unused macro parameters.
 */
const unusedParamRule: LintRule = {
  id: "unused-param",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    const macros = findNodesByType(tree, NODE_TYPES.macro_definition);
    for (const macro of macros) {
      const paramsNode = macro.childForFieldName("params");
      const paramNames = extractParamNames(paramsNode);
      if (paramNames.length === 0) continue;
      const bodyNodes = macro.children.filter(c => c.type !== NODE_TYPES.macro_parameters);
      const referencedVars = findReferencedVars(bodyNodes);
      for (const param of paramNames) {
        if (!referencedVars.has(param.toLowerCase())) {
          let paramRange = nodeToRange(macro, text);
          if (paramsNode) {
            for (const child of paramsNode.children) {
              if (child.type === NODE_TYPES.macro_parameter) {
                const nameNode = child.childForFieldName("name");
                if (nameNode && nameNode.text.toLowerCase() === param.toLowerCase()) {
                  paramRange = nodeToRange(nameNode, text);
                  break;
                }
              }
            }
          }
          diagnostics.push({
            severity: WARNING,
            range: paramRange,
            message: `Macro parameter '${param}' is never used`,
            source: "sas",
            code: DIAGNOSTIC_CODES.UNUSED_PARAM,
            tags: [DiagnosticTag.Unnecessary],
            data: { paramName: param },
          });
        }
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 4: unmatched DO/END (lone END without a matching block; lone DO without END).
 */
const unmatchedBlocksRule: LintRule = {
  id: "unmatched-blocks",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    const blockNodes = [
      ...findNodesByType(tree, NODE_TYPES.do_block),
      ...findNodesByType(tree, NODE_TYPES.macro_do_block),
      ...findNodesByType(tree, NODE_TYPES.select_statement),
      ...findNodesByType(tree, NODE_TYPES.gtl_define_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_begingraph_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_layout_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_attrmap_block),
      ...findNodesByType(tree, NODE_TYPES.gtl_container_block),
      ...findNodesByType(tree, NODE_TYPES.ds2_block),
      ...findNodesByType(tree, NODE_TYPES.rsubmit_block),
      ...findNodesByType(tree, NODE_TYPES.submit_block),
      ...findNodesByType(tree, NODE_TYPES.iml_module_block),
    ];
    const matchedRanges: { startRow: number; endRow: number }[] = blockNodes.map(b => ({
      startRow: b.startPosition.row,
      endRow: b.endPosition.row,
    }));

    const bareStatements = findNodesByType(tree, NODE_TYPES.bare_statement);
    for (const stmt of bareStatements) {
      const firstChild = stmt.children[0];
      if (firstChild && firstChild.type === NODE_TYPES.identifier) {
        if (firstChild.text.toLowerCase() === "end") {
          const insideMatched = matchedRanges.some(
            r => stmt.startPosition.row >= r.startRow && stmt.endPosition.row <= r.endRow,
          );
          let cur: SyntaxNode | null = stmt.parent;
          let insideOdsOrTemplateProc = false;
          while (cur) {
            if (cur.type === NODE_TYPES.proc_generic_step) {
              const pName = cur.childForFieldName("name")?.text ?? "";
              if (/^(odslist|odstable|odstext|template)$/i.test(pName)) {
                insideOdsOrTemplateProc = true;
              }
              break;
            }
            cur = cur.parent;
          }
          if (!insideMatched && !insideOdsOrTemplateProc) {
            diagnostics.push({
              severity: WARNING,
              range: nodeToRange(stmt, text),
              message: "END statement has no matching DO",
              source: "sas",
              code: DIAGNOSTIC_CODES.UNMATCHED_END,
            });
          }
        }
      }
    }

    const errorNodes = findNodesByType(tree, "ERROR");
    for (const error of errorNodes) {
      let hasDo = false;
      let hasEnd = false;
      for (const child of error.children) {
        const childText = child.text.toLowerCase();
        if (childText === "do" || childText === "%do") hasDo = true;
        if (childText === "end" || childText === "%end") hasEnd = true;
      }
      if (hasDo && !hasEnd) {
        const doNode = error.children.find(c => {
          const t = c.text.toLowerCase();
          return t === "do" || t === "%do";
        });
        if (doNode) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(doNode, text),
            message: "DO block has no matching END",
            source: "sas",
            code: DIAGNOSTIC_CODES.UNMATCHED_DO,
          });
        }
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 5: unbalanced PROC/RUN/QUIT.
 */
const unbalancedProcRunRule: LintRule = {
  id: "unbalanced-proc-run",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    const procs = findNodesByType(tree, NODE_TYPES.proc_step);
    for (const proc of procs) {
      const innerStep = getInnerProcStep(proc);
      const hasDirectTerminator = innerStep.children.some(
        c => c.type === "run" || c.type === "quit",
      );
      const sibling = proc.nextNamedSibling;
      const hasSiblingTerminator =
        sibling?.type === "run_statement" || sibling?.type === "quit_statement";
      if (!hasDirectTerminator && !hasSiblingTerminator) {
        const nameNode = innerStep.childForFieldName("name");
        const procName = nameNode?.text ?? inferProcNameFromStep(innerStep);
        const procRange = nodeToRange(proc, text);
        const range = nameNode ? nodeToRange(nameNode, text) : procRange;
        const terminator = loadCatalogData().interactiveProcs.has(procName.toUpperCase())
          ? "quit;"
          : "run;";
        diagnostics.push({
          severity: WARNING,
          range,
          message: "PROC step has no terminating RUN; or QUIT;",
          source: "sas",
          code: DIAGNOSTIC_CODES.UNBALANCED_PROC_RUN,
          data: {
            procName,
            insertAt: procRange.end,
            terminator,
          },
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 6: deprecated/footgun syntax.
 */
const FOOTGUNS: Array<{ regex: RegExp; message: string }> = [
  {
    regex: /\boptions\b[^;]*\bobs\s*=\s*0\b/i,
    message: "options obs=0 silently drops all observations; likely unintended",
  },
];

const deprecatedSyntaxRule: LintRule = {
  id: "deprecated-syntax",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    const optionsStmts = findNodesByType(tree, NODE_TYPES.options_statement);
    for (const stmt of optionsStmts) {
      const stmtText = text.slice(stmt.startIndex, stmt.endIndex);
      for (const fg of FOOTGUNS) {
        if (fg.regex.test(stmtText)) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(stmt, text),
            message: fg.message,
            source: "sas",
            code: DIAGNOSTIC_CODES.DEPRECATED_SYNTAX,
            tags: [DiagnosticTag.Deprecated],
          });
        }
      }
    }
    return diagnostics;
  },
};

const RESERVED_NAMES = new Set([
  "_ALL_", "_CHARACTER_", "_NUMERIC_", "_N_", "_ERROR_",
  "AND", "OR", "NOT", "EQ", "NE", "GT", "LT", "GE", "LE",
  "IN", "NOTIN",
]);

const SAS_NAME_MAX_LENGTH = 32;

/**
 * Rule 7: naming-convention checks.
 */
const namingConventionRule: LintRule = {
  id: "naming-convention",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];

    const dataNames = findNodesByType(tree, NODE_TYPES.data_name);
    for (const dn of dataNames) {
      const dsNode = dn.childForFieldName("dataset");
      const name = dsNode?.text ?? dn.text;
      checkName(name, dn, "Dataset", diagnostics, text);
    }

    const assigns = findNodesByType(tree, NODE_TYPES.assignment_statement);
    for (const a of assigns) {
      const target = a.children[0];
      if (target?.type === NODE_TYPES.identifier) {
        checkName(target.text, target, "Variable", diagnostics, text);
      }
    }
    return diagnostics;
  },
};

function checkName(
  name: string,
  node: SyntaxNode,
  kind: string,
  diagnostics: Diagnostic[],
  text: string,
): void {
  if (name.includes("&")) return;
  const upper = name.toUpperCase();
  if (RESERVED_NAMES.has(upper)) {
    diagnostics.push({
      severity: WARNING,
      range: nodeToRange(node, text),
      message: `${kind} name '${name}' is a reserved word and may cause ambiguity`,
      source: "sas",
      code: DIAGNOSTIC_CODES.NAMING_CONVENTION,
    });
  } else if (name.length > SAS_NAME_MAX_LENGTH) {
    diagnostics.push({
      severity: WARNING,
      range: nodeToRange(node, text),
      message: `${kind} name '${name}' exceeds the ${SAS_NAME_MAX_LENGTH}-character SAS limit`,
      source: "sas",
      code: DIAGNOSTIC_CODES.NAMING_CONVENTION,
    });
  }
}

/**
 * Rule 8: unreachable code after run;/quit;.
 */
const unreachableAfterRunRule: LintRule = {
  id: "unreachable-after-run",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    const children = tree.children;
    for (let i = 1; i < children.length; i++) {
      const prev = children[i - 1];
      const curr = children[i];
      const prevStepForTerminator =
        prev.type === NODE_TYPES.proc_step ? getInnerProcStep(prev) : prev;
      const prevIsTerminatedStep =
        (prev.type === NODE_TYPES.data_step || prev.type === NODE_TYPES.proc_step) &&
        prevStepForTerminator.children.some(c => c.type === "run" || c.type === "quit");
      if (prevIsTerminatedStep && curr.type === "ERROR") {
        const target = curr.children[0] ?? curr;
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(target, text),
          message: "Statement appears after a terminated step (run;/quit;) and is unreachable",
          source: "sas",
          code: DIAGNOSTIC_CODES.UNREACHABLE_AFTER_RUN,
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 9: invalid PROC option.
 */
const invalidProcOptionRule: LintRule = {
  id: "invalid-proc-option",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    const procs = findNodesByType(tree, NODE_TYPES.proc_step);
    for (const proc of procs) {
      const innerStep = getInnerProcStep(proc);
      const nameNode = innerStep.childForFieldName("name");
      const procName = nameNode?.text ?? inferProcNameFromStep(innerStep);
      const valid = getValidOptionsForProc(procName);
      if (valid.size === 0) continue;
      const optionsNode = innerStep.childForFieldName("options");
      if (!optionsNode) continue;
      const keyNodes = findProcOptionKeyNodes(optionsNode);
      for (const keyNode of keyNodes) {
        const key = keyNode.text.toLowerCase();
        if (valid.has(key) || UNION_OPTIONS.has(key)) continue;
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(keyNode, text),
          message: `Option '${keyNode.text}' is not valid for PROC ${procName.toUpperCase()}`,
          source: "sas",
          code: DIAGNOSTIC_CODES.INVALID_PROC_OPTION,
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 10 (v0.4.0): macro variable reference inside single-quoted string literal.
 */
const singleQuotedMacroRefRule: LintRule = {
  id: "single-quoted-macro-ref",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    const macroRefRe = /&+[a-zA-Z_][a-zA-Z0-9_]*/;
    for (const sqs of findNodesByType(tree, NODE_TYPES.single_quoted_string)) {
      if (isInsideNonResolvingQuote(sqs)) continue;
      const raw = sqs.text;
      // Ignore URL query strings (`?a=1&b=2`) and spaced ampersands
      if (/^['"]https?:\/\//i.test(raw)) continue;
      if (!macroRefRe.test(raw)) continue;
      // Skip common format/date/macro-eval literals with '&' inside parens after %bquote/%nrstr etc.
      let p: SyntaxNode | null = sqs.parent;
      let skip = false;
      while (p) {
        if (p.type === NODE_TYPES.macro_quoting_function) {
          skip = true;
          break;
        }
        p = p.parent;
      }
      if (skip) continue;
      // Avoid flagging query parameters like `foo=1&bar=2`
      if (/[a-zA-Z0-9_]+=[^'"\s]*&[a-zA-Z_]/.test(raw)) continue;
      const inner = raw.slice(1, -1);
      const converted = `"${inner.replace(/''/g, "'").replace(/"/g, '""')}"`;
      const range = nodeToRange(sqs, text);
      diagnostics.push({
        severity: WARNING,
        range,
        message: "Macro variable reference inside single quotes will not resolve; use double quotes",
        source: "sas",
        code: DIAGNOSTIC_CODES.SINGLE_QUOTED_MACRO_REF,
        data: { range, replacement: converted },
      });
    }
    return diagnostics;
  },
};

/**
 * Rule 11 (v0.4.0): PROC SQL terminated by RUN; instead of QUIT;.
 */
const interactiveProcRunRule: LintRule = {
  id: "interactive-proc-run",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    for (const proc of findNodesByType(tree, NODE_TYPES.proc_generic_step)) {
      const nameNode = proc.childForFieldName("name");
      const procName = nameNode?.text?.toUpperCase() ?? "";
      if (procName !== "SQL") continue;
      const runTok = proc.children.find(c => !c.isNamed && c.type.toLowerCase() === "run");
      if (runTok) {
        const range = nodeToRange(runTok, text);
        diagnostics.push({
          severity: WARNING,
          range,
          message: "PROC SQL should be terminated with QUIT; instead of RUN;",
          source: "sas",
          code: DIAGNOSTIC_CODES.INTERACTIVE_PROC_RUN,
          data: { runRange: range },
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 12 (v0.4.0): DATA step missing terminating RUN; statement.
 */
const missingDataRunRule: LintRule = {
  id: "missing-data-run",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    for (const ds of findNodesByType(tree, NODE_TYPES.data_step)) {
      if (ds.hasError) continue;
      const hasDirectRun = ds.children.some(c => !c.isNamed && c.type.toLowerCase() === "run");
      const sibling = ds.nextNamedSibling;
      const hasSiblingRun = sibling?.type === "run_statement";
      if (!hasDirectRun && !hasSiblingRun) {
        const dsRange = nodeToRange(ds, text);
        const nameNode = ds.childForFieldName("name");
        diagnostics.push({
          severity: WARNING,
          range: nameNode ? nodeToRange(nameNode, text) : dsRange,
          message: "DATA step has no terminating RUN; statement",
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_DATA_RUN,
          data: { insertAt: dsRange.end },
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 13 (v0.4.0): DATA step with MERGE of >=2 datasets and no BY statement.
 */
const mergeWithoutByRule: LintRule = {
  id: "merge-without-by",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    for (const ds of findNodesByType(tree, NODE_TYPES.data_step)) {
      const merges = findNodesByType(ds, NODE_TYPES.merge_statement);
      if (merges.length === 0) continue;
      const hasBy = findNodesByType(ds, "by_statement").length > 0;
      if (hasBy) continue;
      for (const m of merges) {
        const refs = m.children.filter(c => c.type === NODE_TYPES.data_reference);
        if (refs.length >= 2) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(m, text),
            message: "MERGE combines multiple datasets without a BY statement (row-by-row merge may silently mismatch rows)",
            source: "sas",
            code: DIAGNOSTIC_CODES.MERGE_WITHOUT_BY,
          });
        }
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 14 (v0.4.0): Duplicate %MACRO definitions across workspace / file.
 */
const duplicateMacroRule: LintRule = {
  id: "duplicate-macro",
  run: (tree, text, symbolIndex, options) => {
    const diagnostics: Diagnostic[] = [];
    const curUri = options?.uri ? normalizeUri(options.uri) : undefined;
    const localMacros = findNodesByType(tree, NODE_TYPES.macro_definition);

    for (const mac of localMacros) {
      // Skip macros nested inside another macro definition
      let p = mac.parent;
      let isNested = false;
      while (p) {
        if (p.type === NODE_TYPES.macro_definition) { isNested = true; break; }
        p = p.parent;
      }
      if (isNested) continue;
      const nameNode = mac.childForFieldName("name");
      if (!nameNode) continue;
      const myRange = nodeToRange(nameNode, text);

      if (symbolIndex) {
        const matches = symbolIndex
          .lookup(nameNode.text)
          .filter(e => e.kind === SYMBOL_KINDS.MACRO);
        const others = matches.filter(
          e => !(normalizeUri(e.uri) === curUri && e.range.start.line === myRange.start.line),
        );
        if (others.length > 0) {
          const other = others[0];
          diagnostics.push({
            severity: WARNING,
            range: myRange,
            message: `Duplicate %MACRO definition '${nameNode.text}'`,
            source: "sas",
            code: DIAGNOSTIC_CODES.DUPLICATE_MACRO,
            relatedInformation: [
              {
                location: { uri: other.uri, range: other.range },
                message: `Another definition of %MACRO ${other.name} exists here`,
              },
            ],
          });
        }
      } else {
        const dupInFile = localMacros.find(other => {
          if (other.startIndex === mac.startIndex) return false;
          let op = other.parent;
          while (op) {
            if (op.type === NODE_TYPES.macro_definition) return false;
            op = op.parent;
          }
          const on = other.childForFieldName("name");
          return on && on.text.toLowerCase() === nameNode.text.toLowerCase();
        });
        if (dupInFile) {
          const on = dupInFile.childForFieldName("name")!;
          diagnostics.push({
            severity: WARNING,
            range: myRange,
            message: `Duplicate %MACRO definition '${nameNode.text}'`,
            source: "sas",
            code: DIAGNOSTIC_CODES.DUPLICATE_MACRO,
            ...(curUri
              ? {
                  relatedInformation: [
                    {
                      location: { uri: curUri, range: nodeToRange(on, text) },
                      message: `Another definition of %MACRO ${on.text} exists here`,
                    },
                  ],
                }
              : {}),
          });
        }
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 15 (v0.4.0, opt-in via config): %LET inside %MACRO without parameter/%LOCAL/%GLOBAL.
 */
const implicitGlobalLetRule: LintRule = {
  id: "implicit-global-let",
  defaultSeverity: "off",
  run: (tree, text) => {
    const diagnostics: Diagnostic[] = [];
    for (const mac of findNodesByType(tree, NODE_TYPES.macro_definition)) {
      const declared = new Set<string>(
        extractParamNames(mac.childForFieldName("params")).map(p => p.toLowerCase()),
      );
      walkExcludingNestedMacros(mac, (n) => {
        if (n.type === NODE_TYPES.macro_local_statement || n.type === NODE_TYPES.macro_global_statement) {
          for (const ch of n.children) {
            if (ch.type === NODE_TYPES.identifier) declared.add(ch.text.toLowerCase());
          }
        }
      });

      const headerSemi = mac.children.find(c => !c.isNamed && c.type === ";");
      const headerEndLine = headerSemi ? headerSemi.endPosition.row : mac.startPosition.row;

      walkExcludingNestedMacros(mac, (n) => {
        if (n.type !== NODE_TYPES.macro_let_statement) return;
        const nameNode = n.childForFieldName("name");
        if (!nameNode || nameNode.type !== NODE_TYPES.identifier) return;
        if (declared.has(nameNode.text.toLowerCase())) return;
        declared.add(nameNode.text.toLowerCase());
        diagnostics.push({
          severity: 4 as DiagnosticSeverity, // Hint when enabled
          range: nodeToRange(nameNode, text),
          message: `%LET '${nameNode.text}' inside %MACRO is not declared %LOCAL or %GLOBAL (may pollute outer scope)`,
          source: "sas",
          code: DIAGNOSTIC_CODES.IMPLICIT_GLOBAL_LET,
          data: {
            varName: nameNode.text,
            insideMacro: true,
            insertLine: headerEndLine + 1,
          },
        });
      });
    }
    return diagnostics;
  },
};

export const RULES: LintRule[] = [
  undeclaredVariableRule,
  missingMendLabelRule,
  unusedParamRule,
  unmatchedBlocksRule,
  unbalancedProcRunRule,
  deprecatedSyntaxRule,
  namingConventionRule,
  unreachableAfterRunRule,
  invalidProcOptionRule,
  singleQuotedMacroRefRule,
  interactiveProcRunRule,
  missingDataRunRule,
  mergeWithoutByRule,
  duplicateMacroRule,
  implicitGlobalLetRule,
];

/**
 * Rule-based semantic linter for SAS code (DIAG-02 + v0.4.0 configurable severities).
 *
 * Per D-11: Best-effort scope resolution — no macro expansion.
 * Per D-12: Default severity Warning; per-rule overrides supported via `options.rulesConfig`.
 */
export function lintSemantic(
  rootNode: SyntaxNode,
  _text?: string,
  symbolIndex?: SymbolIndex,
  options?: LintOptions,
): Diagnostic[] {
  const text = _text ?? "";
  const rulesCfg = options?.rulesConfig;
  const out: Diagnostic[] = [];
  for (const rule of RULES) {
    const setting: RuleSeveritySetting =
      rulesCfg?.[rule.id] ?? rule.defaultSeverity ?? "warning";
    const sev = severitySettingToLsp(setting);
    if (sev === null) continue;
    const ruleDiags = rule.run(rootNode, text, symbolIndex, options);
    const hasExplicitOverride = rulesCfg?.[rule.id] !== undefined;
    for (const d of ruleDiags) {
      out.push(hasExplicitOverride ? { ...d, severity: sev } : d);
    }
  }
  return out;
}
