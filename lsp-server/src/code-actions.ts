import {
  CodeAction,
  CodeActionKind,
  CodeActionParams,
  type TextEdit,
  type TextDocuments,
  type TextDocument,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { DIAGNOSTIC_CODES, NODE_TYPES } from "./analysis/node-types.js";
import { findNodeAtPosition } from "./analysis/ast-helpers.js";
import { lspPosToTsPoint, nodeToRange } from "./utils/position.js";
import { withDocTree, type ParseSource } from "./document-store.js";

export const SOURCE_FIX_ALL_SAS = "source.fixAll.sas";

/** Find the line + indentation right after the enclosing `%MACRO ...;` header. */
function findMacroHeaderInsertion(
  rootNode: SyntaxNode,
  position: { line: number; character: number },
  text: string,
): { line: number; character: number; indent: string } | null {
  const pt = lspPosToTsPoint(position, text);
  let cur: SyntaxNode | null = findNodeAtPosition(rootNode, pt.row, pt.column);
  while (cur && cur.type !== NODE_TYPES.macro_definition) {
    cur = cur.parent;
  }
  if (!cur) return null;
  const headerSemi = cur.children.find(c => !c.isNamed && c.type === ";");
  const insertLine = headerSemi ? headerSemi.endPosition.row + 1 : cur.startPosition.row + 1;
  const lines = text.split(/\r?\n/);
  const headerLine = lines[cur.startPosition.row] ?? "";
  const baseIndent = headerLine.match(/^(\s*)/)?.[1] ?? "";
  const bodyIndent = `${baseIndent}  `;
  return { line: insertLine, character: 0, indent: bodyIndent };
}

/** Build a TextEdit removing an unused macro parameter (plus adjacent comma). */
function buildRemoveParamEdit(
  rootNode: SyntaxNode,
  paramRange: { start: { line: number; character: number }; end: { line: number; character: number } },
  text: string,
): TextEdit | null {
  const pt = lspPosToTsPoint(paramRange.start, text);
  let cur: SyntaxNode | null = findNodeAtPosition(rootNode, pt.row, pt.column);
  while (cur && cur.type !== NODE_TYPES.macro_parameter) {
    cur = cur.parent;
  }
  if (!cur) return null;
  const parent = cur.parent;
  if (!parent) return null;
  let start = nodeToRange(cur, text).start;
  let end = nodeToRange(cur, text).end;
  const next = cur.nextSibling;
  const prev = cur.previousSibling;
  if (next?.type === ",") {
    end = nodeToRange(next, text).end;
  } else if (prev?.type === ",") {
    start = nodeToRange(prev, text).start;
  }
  return { range: { start, end }, newText: "" };
}

/**
 * Handle textDocument/codeAction requests:
 *  - QuickFixes for syntax & semantic SAS diagnostics (incl. %LOCAL header placement)
 *  - Source action `source.fixAll.sas` applying safe mechanical fixes in one edit
 *  - Refactoring `refactor.extract`: extract selection into a `%MACRO`
 */
export function handleCodeAction(
  params: CodeActionParams,
  documents?: TextDocuments<TextDocument>,
  parseSource?: ParseSource,
): CodeAction[] {
  const actions: CodeAction[] = [];
  const uri = params.textDocument.uri;
  const only = params.context.only;
  const wantsKind = (kind: string): boolean => {
    if (!only || only.length === 0) return true;
    return only.some(o => kind === o || kind.startsWith(`${o}.`));
  };

  const doc = documents?.get(uri);
  const text = doc?.getText();
  const safeFixEdits: TextEdit[] = [];
  const safeFixDiags = [];

  for (const diag of params.context.diagnostics) {
    if (diag.source !== "sas") continue;
    const code = diag.code as string;

    if (wantsKind(CodeActionKind.QuickFix)) {
      if (code === DIAGNOSTIC_CODES.MISSING_SEMICOLON) {
        actions.push({
          title: "Add missing semicolon",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{ range: { start: diag.range.end, end: diag.range.end }, newText: ";" }],
            },
          },
        });
      }

      if (code === DIAGNOSTIC_CODES.MISSING_END) {
        actions.push({
          title: "Add missing END;",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{ range: { start: diag.range.end, end: diag.range.end }, newText: "\nend;" }],
            },
          },
        });
      }

      if (code === DIAGNOSTIC_CODES.MISSING_RUN) {
        actions.push({
          title: "Add missing RUN;",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{ range: { start: diag.range.end, end: diag.range.end }, newText: "\nrun;" }],
            },
          },
        });
      }

      if (code === DIAGNOSTIC_CODES.MISSING_QUIT) {
        actions.push({
          title: "Add missing QUIT;",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{ range: { start: diag.range.end, end: diag.range.end }, newText: "\nquit;" }],
            },
          },
        });
      }

      if (code === DIAGNOSTIC_CODES.MISSING_MACRO_END) {
        const isMend = diag.message.includes("%MEND");
        actions.push({
          title: isMend ? "Add missing %MEND;" : "Add missing %END;",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{
                range: { start: diag.range.end, end: diag.range.end },
                newText: isMend ? "\n%mend;" : "\n%end;",
              }],
            },
          },
        });
      }

      if (code === DIAGNOSTIC_CODES.UNBALANCED_PROC_RUN) {
        const data = diag.data as { insertAt?: { line: number; character: number }; terminator?: string } | undefined;
        const insertAt = data?.insertAt ?? diag.range.end;
        const terminator = data?.terminator ?? "run;";
        const isQuit = terminator.toLowerCase().startsWith("quit");
        const edit: TextEdit = { range: { start: insertAt, end: insertAt }, newText: `\n${terminator}` };
        safeFixEdits.push(edit);
        safeFixDiags.push(diag);
        actions.push({
          title: isQuit ? "Add missing QUIT;" : "Add missing RUN;",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: { changes: { [uri]: [edit] } },
        });
      }

      if (code === DIAGNOSTIC_CODES.MISSING_DATA_RUN) {
        const data = diag.data as { insertAt?: { line: number; character: number } } | undefined;
        const insertAt = data?.insertAt ?? diag.range.end;
        const edit: TextEdit = { range: { start: insertAt, end: insertAt }, newText: "\nrun;" };
        safeFixEdits.push(edit);
        safeFixDiags.push(diag);
        actions.push({
          title: "Add missing RUN;",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: { changes: { [uri]: [edit] } },
        });
      }

      if (code === DIAGNOSTIC_CODES.INTERACTIVE_PROC_RUN) {
        const data = diag.data as { runRange?: { start: { line: number; character: number }; end: { line: number; character: number } } } | undefined;
        const targetRange = data?.runRange ?? diag.range;
        const edit: TextEdit = { range: targetRange, newText: "quit" };
        safeFixEdits.push(edit);
        safeFixDiags.push(diag);
        actions.push({
          title: "Replace RUN; with QUIT;",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: { changes: { [uri]: [edit] } },
        });
      }

      if (code === DIAGNOSTIC_CODES.SINGLE_QUOTED_MACRO_REF) {
        const data = diag.data as { replacement?: string } | undefined;
        if (data?.replacement) {
          actions.push({
            title: "Convert to double quotes so &var resolves",
            kind: CodeActionKind.QuickFix,
            diagnostics: [diag],
            edit: {
              changes: {
                [uri]: [{ range: diag.range, newText: data.replacement }],
              },
            },
          });
        }
      }

      if (code === DIAGNOSTIC_CODES.UNDECLARED_VARIABLE) {
        const data = diag.data as { varName?: string; insideMacro?: boolean } | undefined;
        if (data?.varName) {
          const insideMacro = Boolean(data.insideMacro);
          let insertPos = { line: diag.range.start.line, character: 0 };
          let indent = "";
          if (insideMacro && doc && parseSource && text !== undefined) {
            const loc = withDocTree(doc, parseSource, (tree) =>
              findMacroHeaderInsertion(tree.rootNode, diag.range.start, text),
            );
            if (loc) {
              insertPos = { line: loc.line, character: loc.character };
              indent = loc.indent;
            }
          }
          actions.push({
            title: insideMacro
              ? `Declare %LOCAL ${data.varName};`
              : `Declare %LET ${data.varName} = ;`,
            kind: CodeActionKind.QuickFix,
            diagnostics: [diag],
            edit: {
              changes: {
                [uri]: [{
                  range: { start: insertPos, end: insertPos },
                  newText: insideMacro
                    ? `${indent}%local ${data.varName};\n`
                    : `%let ${data.varName} = ;\n`,
                }],
              },
            },
          });
        }
      }

      if (code === DIAGNOSTIC_CODES.IMPLICIT_GLOBAL_LET) {
        const data = diag.data as { varName?: string; insertLine?: number } | undefined;
        if (data?.varName) {
          let insertPos = { line: data.insertLine ?? diag.range.start.line, character: 0 };
          let indent = "  ";
          if (doc && parseSource && text !== undefined) {
            const loc = withDocTree(doc, parseSource, (tree) =>
              findMacroHeaderInsertion(tree.rootNode, diag.range.start, text),
            );
            if (loc) {
              insertPos = { line: loc.line, character: loc.character };
              indent = loc.indent;
            }
          }
          actions.push({
            title: `Add %LOCAL ${data.varName}; to enclosing %MACRO`,
            kind: CodeActionKind.QuickFix,
            diagnostics: [diag],
            edit: {
              changes: {
                [uri]: [{
                  range: { start: insertPos, end: insertPos },
                  newText: `${indent}%local ${data.varName};\n`,
                }],
              },
            },
          });
        }
      }

      if (code === DIAGNOSTIC_CODES.UNUSED_PARAM && doc && parseSource && text !== undefined) {
        const paramName = (diag.data as { paramName?: string } | undefined)?.paramName ?? "parameter";
        const removeEdit = withDocTree(doc, parseSource, (tree) =>
          buildRemoveParamEdit(tree.rootNode, diag.range, text),
        );
        if (removeEdit) {
          actions.push({
            title: `Remove unused parameter '${paramName}'`,
            kind: CodeActionKind.QuickFix,
            diagnostics: [diag],
            edit: { changes: { [uri]: [removeEdit] } },
          });
        }
      }

      if (code === DIAGNOSTIC_CODES.MISSING_MEND_LABEL) {
        const correctLabel = (diag.data as { correctLabel?: string } | undefined)?.correctLabel;
        if (correctLabel) {
          const edit: TextEdit = { range: diag.range, newText: `%mend ${correctLabel};` };
          safeFixEdits.push(edit);
          safeFixDiags.push(diag);
          actions.push({
            title: `Fix %MEND label to '%MEND ${correctLabel};'`,
            kind: CodeActionKind.QuickFix,
            diagnostics: [diag],
            edit: { changes: { [uri]: [edit] } },
          });
        }
      }

      if (code === DIAGNOSTIC_CODES.UNCLOSED_CONSTRUCT) {
        actions.push({
          title: "Close unclosed construct (add RUN;)",
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{ range: { start: diag.range.end, end: diag.range.end }, newText: "\nrun;" }],
            },
          },
        });
      }
    } else if (
      code === DIAGNOSTIC_CODES.MISSING_MEND_LABEL ||
      code === DIAGNOSTIC_CODES.UNBALANCED_PROC_RUN ||
      code === DIAGNOSTIC_CODES.MISSING_DATA_RUN ||
      code === DIAGNOSTIC_CODES.INTERACTIVE_PROC_RUN
    ) {
      // Collect safe mechanical fixes even when caller asks only for source.fixAll.sas
      if (code === DIAGNOSTIC_CODES.MISSING_MEND_LABEL) {
        const correctLabel = (diag.data as { correctLabel?: string } | undefined)?.correctLabel;
        if (correctLabel) {
          safeFixEdits.push({ range: diag.range, newText: `%mend ${correctLabel};` });
          safeFixDiags.push(diag);
        }
      } else if (code === DIAGNOSTIC_CODES.UNBALANCED_PROC_RUN) {
        const data = diag.data as { insertAt?: { line: number; character: number }; terminator?: string } | undefined;
        const insertAt = data?.insertAt ?? diag.range.end;
        safeFixEdits.push({ range: { start: insertAt, end: insertAt }, newText: `\n${data?.terminator ?? "run;"}` });
        safeFixDiags.push(diag);
      } else if (code === DIAGNOSTIC_CODES.MISSING_DATA_RUN) {
        const data = diag.data as { insertAt?: { line: number; character: number } } | undefined;
        const insertAt = data?.insertAt ?? diag.range.end;
        safeFixEdits.push({ range: { start: insertAt, end: insertAt }, newText: "\nrun;" });
        safeFixDiags.push(diag);
      } else if (code === DIAGNOSTIC_CODES.INTERACTIVE_PROC_RUN) {
        const data = diag.data as { runRange?: { start: { line: number; character: number }; end: { line: number; character: number } } } | undefined;
        safeFixEdits.push({ range: data?.runRange ?? diag.range, newText: "quit" });
        safeFixDiags.push(diag);
      }
    }
  }

  // Source action: apply all safe mechanical fixes in one command
  const explicitlyWantsFixAll =
    Boolean(only && only.some(o => o === SOURCE_FIX_ALL_SAS || o === CodeActionKind.SourceFixAll));
  if (
    safeFixEdits.length > 0 &&
    (explicitlyWantsFixAll || (safeFixEdits.length >= 2 && wantsKind(SOURCE_FIX_ALL_SAS)))
  ) {
    const dedup = new Map<string, TextEdit>();
    for (const e of safeFixEdits) {
      const k = `${e.range.start.line}:${e.range.start.character}:${e.range.end.line}:${e.range.end.character}:${e.newText}`;
      if (!dedup.has(k)) dedup.set(k, e);
    }
    actions.push({
      title: "Fix all auto-fixable SAS issues",
      kind: SOURCE_FIX_ALL_SAS,
      diagnostics: safeFixDiags,
      edit: { changes: { [uri]: Array.from(dedup.values()) } },
    });
  }

  // Refactoring: extract non-empty selection into a %MACRO
  if (doc && text !== undefined && wantsKind(CodeActionKind.RefactorExtract)) {
    const sel = params.range;
    const isNonEmpty =
      sel.end.line > sel.start.line ||
      (sel.end.line === sel.start.line && sel.end.character > sel.start.character);
    if (isNonEmpty) {
      const selectedText = doc.getText(sel);
      if (selectedText.trim().length > 0 && selectedText.includes(";")) {
        const insertAt = { line: sel.start.line, character: 0 };
        const indentedBody = selectedText
          .split(/\r?\n/)
          .map(l => (l.trim().length > 0 ? `  ${l.trimStart()}` : ""))
          .join("\n");
        const macroDef = `%macro extracted_macro;\n${indentedBody}\n%mend extracted_macro;\n\n`;
        actions.push({
          title: "Extract selection into %MACRO",
          kind: CodeActionKind.RefactorExtract,
          edit: {
            changes: {
              [uri]: [
                { range: { start: insertAt, end: insertAt }, newText: macroDef },
                { range: sel, newText: "%extracted_macro;" },
              ],
            },
          },
        });
      }
    }
  }

  return actions;
}
