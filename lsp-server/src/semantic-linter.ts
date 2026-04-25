import type { Diagnostic, DiagnosticSeverity } from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { nodeToRange } from "./utils/position.js";
import { NODE_TYPES, DIAGNOSTIC_CODES } from "./analysis/node-types.js";
import { findNodesByType, extractParamNames, findReferencedVars } from "./analysis/ast-helpers.js";
import { ScopeTracker } from "./analysis/scope-tracker.js";

const WARNING = 2 as DiagnosticSeverity; // Per D-12: always Warning

/**
 * Rule-based semantic linter for SAS code (DIAG-02).
 *
 * Implements four rules per D-10:
 * 1. Undeclared variable detection (&var not in scope)
 * 2. Missing %MEND label (%MEND without name or wrong name)
 * 3. Unused macro parameters (parameter never referenced via &param)
 * 4. Unmatched DO/END (lone END keyword without matching DO block)
 *
 * Per D-11: Best-effort scope resolution -- no macro expansion.
 * Per D-12: All diagnostics use Warning severity.
 */
export function lintSemantic(rootNode: SyntaxNode): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  // Build scope tracker from top-level %LET declarations
  const scope = new ScopeTracker();
  const letStmts = findNodesByType(rootNode, NODE_TYPES.macro_let_statement);
  for (const stmt of letStmts) {
    // Only track top-level %LET (not inside macro bodies)
    let parent = stmt.parent;
    let insideMacro = false;
    while (parent) {
      if (parent.type === NODE_TYPES.macro_definition) { insideMacro = true; break; }
      parent = parent.parent;
    }
    if (!insideMacro) {
      const nameNode = stmt.childForFieldName("name");
      if (nameNode) scope.declareVar(nameNode.text);
    }
  }

  // Track %GLOBAL and %LOCAL at top level
  for (const type of [NODE_TYPES.macro_global_statement, NODE_TYPES.macro_local_statement]) {
    const stmts = findNodesByType(rootNode, type);
    for (const stmt of stmts) {
      let parent = stmt.parent;
      let insideMacro = false;
      while (parent) {
        if (parent.type === NODE_TYPES.macro_definition) { insideMacro = true; break; }
        parent = parent.parent;
      }
      if (!insideMacro) {
        for (const child of stmt.children) {
          if (child.type === NODE_TYPES.identifier) {
            scope.declareVar(child.text);
          }
        }
      }
    }
  }

  // Rule 1: Check undeclared variable references at top level (outside macro bodies)
  const topRefs = findNodesByType(rootNode, NODE_TYPES.macro_variable_reference);
  for (const ref of topRefs) {
    let insideMacro = false;
    let parent = ref.parent;
    while (parent) {
      if (parent.type === NODE_TYPES.macro_definition) { insideMacro = true; break; }
      parent = parent.parent;
    }
    if (insideMacro) continue;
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

  // Process each macro_definition for rules 2, 3, and intra-macro rule 1
  const macros = findNodesByType(rootNode, NODE_TYPES.macro_definition);
  for (const macro of macros) {
    // Create macro-local scope inheriting parent scope
    const macroScope = new ScopeTracker();
    for (const v of scope.getDeclared()) macroScope.declareVar(v);

    // Extract macro parameters
    const paramsNode = macro.childForFieldName("params");
    const paramNames = extractParamNames(paramsNode);
    for (const p of paramNames) macroScope.declareParam(p);

    // Track %LET, %GLOBAL, %LOCAL within macro body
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

    // Rule 2: Missing %MEND label
    // Collect all identifier children that are named via the 'name' field or standalone
    const macroNameNode = macro.childForFieldName("name");
    if (macroNameNode) {
      const macroName = macroNameNode.text;
      // Find the %mend keyword, then check if the next sibling is an identifier
      let mendNameNode: SyntaxNode | null = null;
      for (let i = 0; i < macro.childCount; i++) {
        const child = macro.child(i);
        // After %mend keyword, look for identifier
        if (child?.type === "%mend") {
          // Check remaining children after %mend for identifier
          for (let j = i + 1; j < macro.childCount; j++) {
            const sibling = macro.child(j);
            if (sibling?.type === NODE_TYPES.identifier) {
              mendNameNode = sibling;
            }
            // Stop at semicolon
            if (sibling?.type === ";") break;
          }
          break;
        }
      }

      if (!mendNameNode) {
        // %MEND has no name after it
        diagnostics.push({
          severity: WARNING,
          range: nodeToRange(macroNameNode),
          message: `%MEND should include label '%MEND ${macroName};' to match %MACRO name`,
          source: "sas",
          code: DIAGNOSTIC_CODES.MISSING_MEND_LABEL,
          data: { correctLabel: macroName },
        });
      } else if (mendNameNode.text.toLowerCase() !== macroName.toLowerCase()) {
        // %MEND has wrong name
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

    // Rule 3: Unused macro parameters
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

    // Rule 1 (intra-macro): Undeclared variables inside macro body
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

  // Rule 4: Unmatched DO/END detection
  diagnostics.push(...checkUnmatchedBlocks(rootNode));

  return diagnostics;
}

/**
 * Detect unmatched END keywords and lone DO keywords not inside a proper do_block.
 *
 * Strategy: The grammar produces `do_block` nodes only when DO has a matching END.
 * An unmatched END keyword is parsed as a `bare_statement` containing an `identifier`
 * with text "end". We look for these to detect unmatched END.
 *
 * For unmatched DO, the grammar produces ERROR nodes when DO lacks END.
 * Since syntax diagnostics (DIAG-01) already catch ERROR nodes, the semantic
 * linter focuses on detecting the unmatched END case for a more specific message.
 */
function checkUnmatchedBlocks(rootNode: SyntaxNode): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  // Find all do_block nodes -- these are matched by definition (grammar requires END)
  const doBlocks = findNodesByType(rootNode, NODE_TYPES.do_block);
  const macroDoBlocks = findNodesByType(rootNode, NODE_TYPES.macro_do_block);

  // Collect the ranges covered by matched do_block/macro_do_block nodes
  const matchedRanges: { startRow: number; endRow: number }[] = [];
  for (const block of [...doBlocks, ...macroDoBlocks]) {
    matchedRanges.push({
      startRow: block.startPosition.row,
      endRow: block.endPosition.row,
    });
  }

  // Walk for bare_statement nodes containing an identifier with text "end"
  // These are unmatched END keywords (not inside any do_block)
  const bareStatements = findNodesByType(rootNode, "bare_statement");
  for (const stmt of bareStatements) {
    // Check if it's an "end" keyword parsed as bare_statement
    // bare_statement children: identifier("end") + optional ";"
    const firstChild = stmt.children[0];
    if (firstChild && firstChild.type === NODE_TYPES.identifier) {
      const text = firstChild.text.toLowerCase();
      if (text === "end") {
        // Check if this END is inside a matched do_block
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

  // Detect unmatched DO by checking for ERROR nodes that contain a 'do' keyword
  // but no corresponding 'end' keyword. This supplements the syntax error diagnostics.
  const errorNodes = findNodesByType(rootNode, "ERROR");
  for (const error of errorNodes) {
    let hasDo = false;
    let hasEnd = false;
    for (const child of error.children) {
      const text = child.text.toLowerCase();
      if (text === "do" || text === "%do") hasDo = true;
      if (text === "end" || text === "%end") hasEnd = true;
    }
    if (hasDo && !hasEnd) {
      // Find the 'do' keyword node for range
      const doNode = error.children.find(c => c.text.toLowerCase() === "do" || c.text.toLowerCase() === "%do");
      if (doNode) {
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
}
