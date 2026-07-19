/**
 * On-type formatting handler (Phase 2, feature 2C).
 *
 * Auto-adjusts indentation as the user types, reusing the proven AST-based
 * `computeIndentEdits` engine from formatting.ts. Rather than reformat the
 * whole document, this scopes the work to the line the cursor just landed on.
 *
 * Strategy (cheapest reuse): parse the whole doc (same cost as full format —
 * already the established pattern), compute the full indent-edits set, then
 * filter to the edited line. The full-doc computation is what's correct; the
 * filter just narrows what we return so we don't touch unrelated lines.
 *
 * Trigger characters: "\n" (newline — the common case) and ";". For the ";"
 * trigger, only act when the cursor is at end-of-line (post-semicolon
 * dedent/indent on the NEXT line is rare mid-statement), so we deliberately
 * no-op on ";" for now to avoid fighting the user mid-statement.
 *
 * Registered in server.ts with
 *   documentOnTypeFormattingProvider: { firstTriggerCharacter: "\n",
 *                                      moreTriggerCharacter: [";"] }.
 */

import type {
  DocumentOnTypeFormattingParams,
  TextEdit,
  TextDocuments,
  TextDocument,
} from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import { computeIndentEdits } from "./formatting.js";

export function handleOnTypeFormat(
  params: DocumentOnTypeFormattingParams,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): TextEdit[] | null {
  const ch = params.ch;
  // On ";" mid-line, do nothing — indentation logic operates on line starts,
  // and acting mid-statement would surprise the user. (The "\n" after a
  // terminating ";" is where dedent happens, and that's a separate trigger.)
  if (ch !== "\n") {
    return [];
  }

  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const tree = parser.parse(text);
  if (!tree) return null;

  const tabSize = clampTabSize(params.options?.tabSize);
  const allEdits = computeIndentEdits(tree.rootNode, text, tabSize);

  // The cursor's line is the just-created line (the newline put us here).
  // Narrow the full-doc edits to that single line.
  const targetLine = params.position.line;
  return allEdits.filter(e => e.range.start.line === targetLine);
}

function clampTabSize(tabSize: number | undefined): number {
  if (!tabSize || tabSize <= 0 || !Number.isFinite(tabSize)) return 2;
  return Math.min(Math.max(Math.round(tabSize), 1), 8); // T-06-01 DoS clamp
}
