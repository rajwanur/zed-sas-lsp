import {
  CodeAction,
  CodeActionKind,
  CodeActionParams,
} from "vscode-languageserver/node.js";
import { DIAGNOSTIC_CODES } from "./analysis/node-types.js";

/**
 * Handle textDocument/codeAction requests.
 *
 * Per D-13: Quick fixes for common SAS syntax and semantic issues:
 * - Add missing semicolon
 * - Close unclosed construct (RUN;, QUIT;, END;, %END;, %MEND;)
 * - Fix %MEND label to match enclosing %MACRO name
 * - Declare undeclared macro variable (%LOCAL / %LET)
 *
 * Per D-14: Each code action has kind: CodeActionKind.QuickFix,
 * linked to its triggering diagnostic via the diagnostics field,
 * and uses WorkspaceEdit for the fix.
 */
export function handleCodeAction(params: CodeActionParams): CodeAction[] {
  const actions: CodeAction[] = [];
  const uri = params.textDocument.uri;

  for (const diag of params.context.diagnostics) {
    if (diag.source !== "sas") continue;

    const code = diag.code as string;

    if (code === DIAGNOSTIC_CODES.MISSING_SEMICOLON) {
      actions.push({
        title: "Add missing semicolon",
        kind: CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: ";",
            }],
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
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nend;",
            }],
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
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nrun;",
            }],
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
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nquit;",
            }],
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
      actions.push({
        title: isQuit ? "Add missing QUIT;" : "Add missing RUN;",
        kind: CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: insertAt, end: insertAt },
              newText: `\n${terminator}`,
            }],
          },
        },
      });
    }

    if (code === DIAGNOSTIC_CODES.UNDECLARED_VARIABLE) {
      const data = diag.data as { varName?: string; insideMacro?: boolean } | undefined;
      if (data?.varName) {
        const lineStart = { line: diag.range.start.line, character: 0 };
        const insideMacro = Boolean(data.insideMacro);
        actions.push({
          title: insideMacro
            ? `Declare %LOCAL ${data.varName};`
            : `Declare %LET ${data.varName} = ;`,
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{
                range: { start: lineStart, end: lineStart },
                newText: insideMacro
                  ? `%local ${data.varName};\n`
                  : `%let ${data.varName} = ;\n`,
              }],
            },
          },
        });
      }
    }

    if (code === DIAGNOSTIC_CODES.MISSING_MEND_LABEL) {
      const correctLabel = (diag.data as { correctLabel?: string } | undefined)?.correctLabel;
      if (correctLabel) {
        actions.push({
          title: `Fix %MEND label to '%MEND ${correctLabel};'`,
          kind: CodeActionKind.QuickFix,
          diagnostics: [diag],
          edit: {
            changes: {
              [uri]: [{
                range: diag.range,
                newText: `%mend ${correctLabel};`,
              }],
            },
          },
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
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\nrun;",
            }],
          },
        },
      });
    }
  }

  return actions;
}
