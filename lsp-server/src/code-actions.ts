import {
  CodeAction,
  CodeActionKind,
  CodeActionParams,
} from "vscode-languageserver/node.js";
import { DIAGNOSTIC_CODES } from "./analysis/node-types.js";

/**
 * Handle textDocument/codeAction requests.
 *
 * Per D-13: Quick fixes for common SAS syntax errors:
 * - Add missing semicolon
 * - Close unclosed construct (RUN;, QUIT;, END;, %END;)
 * - Fix %MEND label to match enclosing %MACRO name
 *
 * Per D-14: Each code action has kind: CodeActionKind.QuickFix,
 * linked to its triggering diagnostic via the diagnostics field,
 * and uses WorkspaceEdit for the fix.
 */
export function handleCodeAction(params: CodeActionParams): CodeAction[] {
  const actions: CodeAction[] = [];
  const uri = params.textDocument.uri;

  for (const diag of params.context.diagnostics) {
    // Only handle SAS diagnostics from our server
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
      actions.push({
        title: "Add missing %END;",
        kind: CodeActionKind.QuickFix,
        diagnostics: [diag],
        edit: {
          changes: {
            [uri]: [{
              range: { start: diag.range.end, end: diag.range.end },
              newText: "\n%end;",
            }],
          },
        },
      });
    }

    if (code === DIAGNOSTIC_CODES.MISSING_MEND_LABEL) {
      const correctLabel = (diag.data as any)?.correctLabel;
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
      // Generic unclosed construct -- add RUN; as best guess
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
