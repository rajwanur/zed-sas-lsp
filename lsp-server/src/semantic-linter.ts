import type { Diagnostic, DiagnosticSeverity } from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { nodeToRange } from "./utils/position.js";
import { NODE_TYPES, DIAGNOSTIC_CODES } from "./analysis/node-types.js";
import { findNodesByType, extractParamNames, findReferencedVars } from "./analysis/ast-helpers.js";
import { getValidOptionsForProc, UNION_OPTIONS } from "./analysis/proc-options.js";
import { ScopeTracker } from "./analysis/scope-tracker.js";

const WARNING = 2 as DiagnosticSeverity; // Per D-12: always Warning

/**
 * Phase 2 (2C) refactor: each lint rule is a pure function `(tree, text) =>
 * Diagnostic[]`. `lintSemantic` runs every rule and concatenates the results.
 *
 * This preserves the original 5 rules' behavior exactly (verified by the
 * unchanged `tests/linter.test.ts`) while making new rules trivial to add —
 * append to the `RULES` array.
 */
export interface LintRule {
  /** Stable identifier (for enabling/disabling in a future lint-config). */
  id: string;
  /** Pure rule implementation. */
  run: (tree: SyntaxNode, text: string) => Diagnostic[];
}

// ---------------------------------------------------------------------------
// Shared helpers used by multiple rules.
// ---------------------------------------------------------------------------

/** True if the node is anywhere inside a macro_definition (walks ancestors). */
function isInsideMacro(node: SyntaxNode): boolean {
  let parent: SyntaxNode | null = node.parent;
  while (parent) {
    if (parent.type === NODE_TYPES.macro_definition) return true;
    parent = parent.parent;
  }
  return false;
}

/** Collect every node whose type ends in '_option_key' (currently
 *  proc_option_key; the suffix match is kept so any future per-proc rules are
 *  picked up with no linter change). Lets the linter validate options for any
 *  PROC struct without a code change per proc. */
function findAllOptionKeyNodes(node: SyntaxNode): SyntaxNode[] {
  const out: SyntaxNode[] = [];
  const walk = (n: SyntaxNode) => {
    if (n.type.endsWith("_option_key")) out.push(n);
    for (const c of n.children) walk(c);
  };
  walk(node);
  return out;
}

/**
 * Detect whether a `do`/`%do` keyword node inside an ERROR subtree is actually a
 * prefix-split artifact rather than a genuine DO statement.
 *
 * The SAS grammar does not use tree-sitter's `word` reserved-word mechanism, so
 * keyword regexes prefix-match: `dow` lexes as `do` (keyword) + `w` (identifier),
 * `iff` as `if` + `f`, etc. When such a split happens the surrounding assignment
 * collapses into an ERROR node whose leading child is the bare keyword. A real
 * DO/IF statement is always followed by whitespace (or `;`) before its next
 * token, so a zero-width gap between the keyword and the next sibling token
 * signals a mis-tokenization, not a real block opener.
 *
 * Returns true when the keyword node is immediately adjacent (no character gap)
 * to the next sibling that is an identifier or name character -- i.e. it was
 * split off from a longer identifier.
 */
function isKeywordPrefixSplit(keywordNode: SyntaxNode): boolean {
  // Find the next sibling token by position. We cannot use parent.children +
  // indexOf because tree-sitter returns fresh wrapper objects per call, so node
  // identity is not stable across `.children` accesses. Instead, walk the
  // parent's children and find the one whose start position immediately follows
  // the keyword's end position.
  const parent = keywordNode.parent;
  if (!parent) return false;
  const kEnd = keywordNode.endPosition;
  let next: SyntaxNode | null = null;
  for (const child of parent.children) {
    // Skip the keyword itself (match by position, not identity).
    if (child.startPosition.row === keywordNode.startPosition.row &&
        child.startPosition.column === keywordNode.startPosition.column &&
        child.type === keywordNode.type) {
      continue;
    }
    // The next sibling is the first child that starts at or after the keyword end.
    if (child.startPosition.row > kEnd.row ||
        (child.startPosition.row === kEnd.row && child.startPosition.column >= kEnd.column)) {
      next = child;
      break;
    }
  }
  if (!next) return false;
  // Same row, zero column gap between the keyword end and the next token start,
  // and the next token begins with an identifier character => the two were one
  // word. The next token may be an identifier, a single letter, or a named
  // expression node (e.g. binary_expression "f = 2" from `iff`) whose text
  // starts with the continuation of the split identifier.
  const sameRow = kEnd.row === next.startPosition.row;
  const adjacent = kEnd.column === next.startPosition.column;
  if (!sameRow || !adjacent) return false;
  const nextStart = next.text.charAt(0);
  return /[a-zA-Z0-9_]/.test(nextStart);
}

/** Infer the proc name from a *_step node type (e.g. proc_generic_step ->
 *  'generic'). NOTE: the primary code path reads the proc name from the step's
 *  'name' field (proc_generic_step exposes field('name', $.proc_name)); this is
 *  only a defensive fallback. */
function inferProcNameFromStep(node: SyntaxNode): string {
  const m = node.type.match(/^proc_(.+)_step$/);
  return m ? m[1] : "";
}

/** proc_step wraps a single proc_generic_step child that carries the
 *  name/options/body fields and the run/quit terminator. This returns that
 *  inner step, or the node itself if it isn't a dispatcher proc_step
 *  (defensive). */
function getInnerProcStep(procStep: SyntaxNode): SyntaxNode {
  return procStep.children.find(c => /^proc_.+_step$/.test(c.type)) ?? procStep;
}

/**
 * Build the top-level (global) scope: %LET / %GLOBAL / %LOCAL declarations that
 * are NOT inside a macro body. Used by the undeclared-variable rule.
 */
function buildTopLevelScope(rootNode: SyntaxNode): ScopeTracker {
  const scope = new ScopeTracker();
  const letStmts = findNodesByType(rootNode, NODE_TYPES.macro_let_statement);
  for (const stmt of letStmts) {
    if (isInsideMacro(stmt)) continue;
    const nameNode = stmt.childForFieldName("name");
    if (nameNode) scope.declareVar(nameNode.text);
  }
  for (const type of [NODE_TYPES.macro_global_statement, NODE_TYPES.macro_local_statement]) {
    const stmts = findNodesByType(rootNode, type);
    for (const stmt of stmts) {
      if (isInsideMacro(stmt)) continue;
      for (const child of stmt.children) {
        if (child.type === NODE_TYPES.identifier) scope.declareVar(child.text);
      }
    }
  }
  return scope;
}

// ---------------------------------------------------------------------------
// Rules.
// ---------------------------------------------------------------------------

/**
 * Rule 1: undeclared macro variable references.
 *
 * Checks &var references both at top level (outside macros) and inside each
 * macro body against the relevant scope. Exact port of the original inline
 * logic; behavior preserved.
 */
const undeclaredVariableRule: LintRule = {
  id: "undeclared-variable",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];
    const scope = buildTopLevelScope(tree);

    // Top-level references (outside macro bodies)
    const topRefs = findNodesByType(tree, NODE_TYPES.macro_variable_reference);
    for (const ref of topRefs) {
      if (isInsideMacro(ref)) continue;
      const nameNode = ref.childForFieldName("name");
      if (nameNode && !scope.isDeclared(nameNode.text)) {
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(ref),
          message: `Macro variable '&${nameNode.text}' may be undeclared`,
          source: "sas",
          code: DIAGNOSTIC_CODES.UNDECLARED_VARIABLE,
        });
      }
    }

    // Intra-macro references
    const macros = findNodesByType(tree, NODE_TYPES.macro_definition);
    for (const macro of macros) {
      const macroScope = new ScopeTracker();
      for (const v of scope.getDeclared()) macroScope.declareVar(v);
      const paramsNode = macro.childForFieldName("params");
      const paramNames = extractParamNames(paramsNode);
      for (const p of paramNames) macroScope.declareParam(p);
      const macroLetStmts = findNodesByType(macro, NODE_TYPES.macro_let_statement);
      for (const stmt of macroLetStmts) {
        const nameNode = stmt.childForFieldName("name");
        if (nameNode) macroScope.declareVar(nameNode.text);
      }
      for (const type of [NODE_TYPES.macro_global_statement, NODE_TYPES.macro_local_statement]) {
        const stmts = findNodesByType(macro, type);
        for (const stmt of stmts) {
          for (const child of stmt.children) {
            if (child.type === NODE_TYPES.identifier) macroScope.declareVar(child.text);
          }
        }
      }
      const macroRefs = findNodesByType(macro, NODE_TYPES.macro_variable_reference);
      for (const ref of macroRefs) {
        const nameNode = ref.childForFieldName("name");
        if (nameNode && !macroScope.isDeclared(nameNode.text)) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(ref),
            message: `Macro variable '&${nameNode.text}' may be undeclared`,
            source: "sas",
            code: DIAGNOSTIC_CODES.UNDECLARED_VARIABLE,
          });
        }
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 2: missing/mismatched %MEND label.
 *
 * Exact port of the original logic; behavior preserved.
 */
const missingMendLabelRule: LintRule = {
  id: "missing-mend-label",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];
    const macros = findNodesByType(tree, NODE_TYPES.macro_definition);
    for (const macro of macros) {
      const macroNameNode = macro.childForFieldName("name");
      if (!macroNameNode) continue;
      const macroName = macroNameNode.text;
      let mendNameNode: SyntaxNode | null = null;
      for (let i = 0; i < macro.childCount; i++) {
        const child = macro.child(i);
        if (child?.type === "%mend") {
          for (let j = i + 1; j < macro.childCount; j++) {
            const sibling = macro.child(j);
            if (sibling?.type === NODE_TYPES.identifier) mendNameNode = sibling;
            if (sibling?.type === ";") break;
          }
          break;
        }
      }
      if (!mendNameNode) {
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(macroNameNode),
          message: `%MEND should include label '%MEND ${macroName};' to match %MACRO name`,
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_MEND_LABEL,
          data: { correctLabel: macroName },
        });
      } else if (mendNameNode.text.toLowerCase() !== macroName.toLowerCase()) {
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(mendNameNode),
          message: `%MEND label '${mendNameNode.text}' does not match %MACRO name '${macroName}'`,
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_MEND_LABEL,
          data: { correctLabel: macroName },
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 3: unused macro parameters.
 *
 * Exact port of the original logic; behavior preserved.
 */
const unusedParamRule: LintRule = {
  id: "unused-param",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];
    const macros = findNodesByType(tree, NODE_TYPES.macro_definition);
    for (const macro of macros) {
      const paramsNode = macro.childForFieldName("params");
      const paramNames = extractParamNames(paramsNode);
      const bodyNodes = macro.children;
      const referencedVars = findReferencedVars(bodyNodes);
      for (const param of paramNames) {
        if (!referencedVars.has(param.toLowerCase())) {
          let paramRange = nodeToRange(macro);
          if (paramsNode) {
            for (const child of paramsNode.children) {
              if (child.type === NODE_TYPES.macro_parameter) {
                const nameNode = child.childForFieldName("name");
                if (nameNode && nameNode.text.toLowerCase() === param.toLowerCase()) {
                  paramRange = nodeToRange(nameNode);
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
          });
        }
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 4: unmatched DO/END (lone END without a DO block; lone DO without END).
 *
 * Exact port of the original checkUnmatchedBlocks logic; behavior preserved.
 */
const unmatchedBlocksRule: LintRule = {
  id: "unmatched-blocks",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];
    const doBlocks = findNodesByType(tree, NODE_TYPES.do_block);
    const macroDoBlocks = findNodesByType(tree, NODE_TYPES.macro_do_block);
    const matchedRanges: { startRow: number; endRow: number }[] = [];
    for (const block of [...doBlocks, ...macroDoBlocks]) {
      matchedRanges.push({ startRow: block.startPosition.row, endRow: block.endPosition.row });
    }
    const bareStatements = findNodesByType(tree, "bare_statement");
    for (const stmt of bareStatements) {
      const firstChild = stmt.children[0];
      if (firstChild && firstChild.type === NODE_TYPES.identifier) {
        if (firstChild.text.toLowerCase() === "end") {
          let insideMatched = false;
          for (const range of matchedRanges) {
            if (stmt.startPosition.row >= range.startRow && stmt.endPosition.row <= range.endRow) {
              insideMatched = true;
              break;
            }
          }
          if (!insideMatched) {
            diagnostics.push({
              severity: WARNING,
              range: nodeToRange(stmt),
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
        const text = child.text.toLowerCase();
        if (text === "do" || text === "%do") hasDo = true;
        if (text === "end" || text === "%end") hasEnd = true;
      }
      if (hasDo && !hasEnd) {
        const doNode = error.children.find(c => c.text.toLowerCase() === "do" || c.text.toLowerCase() === "%do");
        // Defense-in-depth against keyword-prefix mis-tokenization: when the
        // grammar lacks `word`-based reserved-word handling, an identifier like
        // `dow` lexes as `do` (keyword) + `w` (identifier) and the whole
        // assignment collapses into an ERROR node whose first child is a bare
        // `do` token. A real DO statement is always followed by whitespace
        // before its next token, so if the `do`/`%do` token is immediately
        // adjacent (no gap) to the following token, it is a prefix-split
        // artifact -- do NOT report it as an unmatched DO block.
        if (doNode && !isKeywordPrefixSplit(doNode)) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(doNode),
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
 * Rule 5 (Phase 2 — 2C): unbalanced PROC/RUN/QUIT.
 *
 * Flags a `proc_step` that has no closing `run;` or `quit;` as a direct
 * child. Generalizes the unmatched-DO rule to PROC steps. Common in clinical
 * code where a step is accidentally left unterminated.
 *
 * The PROC body is `repeat1(choice(...))` of PROC-specific statement rules.
 * When the body contains a construct the grammar does not yet handle (e.g. a
 * `%do` loop, an unusual PROC FORMAT/PRINT body), tree-sitter's error
 * recovery consumes the rest of the step and the trailing `run;`/`quit;` is
 * re-emitted as a standalone `run_statement`/`quit_statement` *sibling* of
 * the `proc_step` rather than a direct child. Such steps ARE terminated from
 * the user's perspective, so a following terminator sibling also counts.
 */
const unbalancedProcRunRule: LintRule = {
  id: "unbalanced-proc-run",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];
    const procs = findNodesByType(tree, NODE_TYPES.proc_step);
    for (const proc of procs) {
      // proc_step wraps proc_generic_step, which carries the run/quit
      // terminator, so descend before checking.
      const innerStep = getInnerProcStep(proc);
      // Case 1: a clean parse keeps `run`/`quit` as a direct child.
      const hasDirectTerminator = innerStep.children.some(
        c => c.type === "run" || c.type === "quit",
      );
      // Case 2: body-level error recovery pushed the terminator out as a
      // sibling (`run_statement`/`quit_statement`). The step is still
      // terminated — only flag when there is no terminator at all.
      const sibling = proc.nextNamedSibling;
      const hasSiblingTerminator =
        sibling?.type === "run_statement" || sibling?.type === "quit_statement";
      if (!hasDirectTerminator && !hasSiblingTerminator) {
        // Range the diagnostic on the proc_name if present (more precise than
        // the whole step), else the proc_step itself.
        const nameNode = innerStep.childForFieldName("name");
        const range = nameNode ? nodeToRange(nameNode) : nodeToRange(proc);
        diagnostics.push({
          severity: WARNING,
          range,
          message: "PROC step has no terminating RUN; or QUIT;",
          source: "sas",
          code: DIAGNOSTIC_CODES.UNBALANCED_PROC_RUN,
        });
      }
    }
    return diagnostics;
  },
};

/**
 * Rule 6 (Phase 2 — 2C): deprecated/footgun syntax.
 *
 * A small curated list of known SAS footguns, matched by AST + text:
 *   - `options obs=0;` — silently drops observations; almost always a mistake.
 *   - More entries can be appended to the FOOTGUNS list as needed.
 */
const FOOTGUNS: Array<{ regex: RegExp; message: string }> = [
  {
    // Match `obs=0` as a top-level option (not obs=0 inside a dataset option).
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
      // Re-derive the statement text from the document text by range.
      const start = stmt.startIndex;
      const end = stmt.endIndex;
      const stmtText = text.slice(start, end);
      for (const fg of FOOTGUNS) {
        if (fg.regex.test(stmtText)) {
          diagnostics.push({
            severity: WARNING,
            range: nodeToRange(stmt),
            message: fg.message,
            source: "sas",
            code: DIAGNOSTIC_CODES.DEPRECATED_SYNTAX,
          });
        }
      }
    }
    return diagnostics;
  },
};

/**
 * SAS reserved words that should not be used as dataset/variable names.
 * (Curated short list — the full set is large; this covers the most common
 * collisions that cause silent bugs.)
 */
const RESERVED_NAMES = new Set([
  "_ALL_", "_CHARACTER_", "_NUMERIC_", "_N_", "_ERROR_",
  "AND", "OR", "NOT", "EQ", "NE", "GT", "LT", "GE", "LE",
  "IN", "NOTIN",
]);

/** SAS name length limit (names + variable names). */
const SAS_NAME_MAX_LENGTH = 32;

/**
 * Rule 7 (Phase 2 — 2C): naming-convention checks.
 *
 * Flags dataset and variable names that are either reserved words or exceed
 * the SAS 32-character name limit. Checks `data_name` (datasets) and
 * `assignment_statement` targets (variables). Style-oriented (Warning).
 */
const namingConventionRule: LintRule = {
  id: "naming-convention",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];

    // Dataset names: check the dataset identifier inside data_name nodes.
    const dataNames = findNodesByType(tree, NODE_TYPES.data_name);
    for (const dn of dataNames) {
      // data_name has a `dataset` field (and optional `library`).
      const dsNode = dn.childForFieldName("dataset");
      const name = dsNode?.text ?? dn.text;
      checkName(name, dn, "Dataset", diagnostics);
    }

    // Variable names: the assignment target identifier.
    const assigns = findNodesByType(tree, NODE_TYPES.assignment_statement);
    for (const a of assigns) {
      const target = a.children[0];
      if (target?.type === NODE_TYPES.identifier) {
        checkName(target.text, target, "Variable", diagnostics);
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
): void {
  const upper = name.toUpperCase();
  if (RESERVED_NAMES.has(upper)) {
    diagnostics.push({
      severity: WARNING,
      range: nodeToRange(node),
      message: `${kind} name '${name}' is a reserved word and may cause ambiguity`,
      source: "sas",
      code: DIAGNOSTIC_CODES.NAMING_CONVENTION,
    });
  } else if (name.length > SAS_NAME_MAX_LENGTH) {
    diagnostics.push({
      severity: WARNING,
      range: nodeToRange(node),
      message: `${kind} name '${name}' exceeds the ${SAS_NAME_MAX_LENGTH}-character SAS limit`,
      source: "sas",
      code: DIAGNOSTIC_CODES.NAMING_CONVENTION,
    });
  }
}

/**
 * Rule 8 (Phase 2 — 2C): unreachable code after run;/quit;.
 *
 * The SAS grammar kicks statements after a terminating `run;`/`quit;` out of
 * the step — they parse as ERROR nodes (or a bare run_statement) at the top
 * level. This rule flags an ERROR node that immediately follows a terminated
 * data_step/proc_step, since such statements are unreachable (the step has
 * ended). The diagnostics pipeline already surfaces the ERROR as a syntax
 * error; this rule adds the semantic "why": the code is after a terminator.
 */
const unreachableAfterRunRule: LintRule = {
  id: "unreachable-after-run",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];
    const children = tree.children;
    for (let i = 1; i < children.length; i++) {
      const prev = children[i - 1];
      const curr = children[i];
      // Previous sibling is a terminated step (data_step/proc_step ending in
      // run/quit); current sibling is an ERROR node => unreachable code.
      // For proc_step, the run/quit terminator lives on the inner per-proc
      // *_step child (dispatcher), so descend before checking.
      const prevStepForTerminator =
        prev.type === NODE_TYPES.proc_step ? getInnerProcStep(prev) : prev;
      const prevIsTerminatedStep =
        (prev.type === NODE_TYPES.data_step || prev.type === NODE_TYPES.proc_step) &&
        prevStepForTerminator.children.some(c => c.type === "run" || c.type === "quit");
      if (prevIsTerminatedStep && curr.type === "ERROR") {
        // Use the ERROR node's first child as the precise range, if any.
        const target = curr.children[0] ?? curr;
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(target),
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
 * Rule 9 (Phase 3 — per-proc options): invalid PROC option.
 *
 * For each proc_step, read the proc name and validate every option key
 * against that proc's pubsdata option list (+ overlay). An option that is
 * neither valid for the proc NOR valid in any proc (union whitelist) is
 * flagged as a Warning. Unknown procs (empty schema) are skipped to avoid
 * false positives.
 *
 * Works identically inside %macro — proc_step nodes are the same wherever
 * they appear in the tree.
 */
const invalidProcOptionRule: LintRule = {
  id: "invalid-proc-option",
  run: (tree) => {
    const diagnostics: Diagnostic[] = [];
    const procs = findNodesByType(tree, NODE_TYPES.proc_step);
    for (const proc of procs) {
      // proc_step wraps a single proc_generic_step child that carries the
      // name/options fields. Descend to that inner step node.
      const innerStep = getInnerProcStep(proc);
      const nameNode = innerStep.childForFieldName("name");
      // proc_generic_step exposes the proc name via the 'name' field
      // (field('name', $.proc_name) -- a plain identifier), so the real proc
      // name (copy, means, sql, ...) comes from nameNode.text. The
      // inferProcNameFromStep fallback is kept for defensive completeness only.
      const procName = nameNode?.text ?? inferProcNameFromStep(innerStep);
      const valid = getValidOptionsForProc(procName);
      // Empty schema => unknown proc: skip entirely (no false positives).
      if (valid.size === 0) continue;
      // Collect option key nodes from the step's options field.
      const optionsNode = innerStep.childForFieldName("options");
      if (!optionsNode) continue;
      // Collect every *_option_key node. The per-proc option_key rules were
      // collapsed into a single proc_option_key (aggressive refactor to shrink
      // parser.c), so this now matches proc_option_key; suffix matching is kept
      // so any future per-proc rules are picked up with no linter change.
      const keyNodes = findAllOptionKeyNodes(optionsNode);
      for (const keyNode of keyNodes) {
        const key = keyNode.text.toLowerCase();
        // Skip if it's valid for this proc, OR whitelisted in the union.
        if (valid.has(key) || UNION_OPTIONS.has(key)) continue;
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(keyNode),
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
 * The full rule registry. New rules append here.
 */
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
];

/**
 * Rule-based semantic linter for SAS code (DIAG-02).
 *
 * Phase 2 (2C): runs every rule in {@link RULES} and concatenates results.
 * The `text` parameter is accepted for future rules that need raw text (e.g.
 * regex-level checks); current rules operate on the tree.
 *
 * Per D-11: Best-effort scope resolution — no macro expansion.
 * Per D-12: All diagnostics use Warning severity.
 */
export function lintSemantic(rootNode: SyntaxNode, _text?: string): Diagnostic[] {
  const text = _text ?? "";
  return RULES.flatMap(rule => rule.run(rootNode, text));
}
