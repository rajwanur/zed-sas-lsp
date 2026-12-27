/**
 * On-type formatting handler.
 *
 * Trigger characters:
 *  - "\n": auto-indents the newly created line using `computeIndentEdits`.
 *  - ";": when completing a block-closing statement (`end;`, `%end;`, `%mend ...;`,
 *    `run;`, `quit;`, `endsub;`, `endcomp;`, `endgraph;`, `endlayout;`, etc.),
 *    immediately snaps that line to the matching block depth; mid-statement `;`
 *    remains a no-op.
 */

import type {
  DocumentOnTypeFormattingParams,
  TextEdit,
  TextDocuments,
  TextDocument,
} from "vscode-languageserver/node.js";
import { computeIndentEdits } from "./formatting.js";
import { withDocTree, type ParseSource } from "./document-store.js";

const BLOCK_CLOSING_LINE_RE =
  /^\s*(?:end|%end|%mend(?:\s+[a-zA-Z_][a-zA-Z0-9_]*)?|run|quit|cancel|endsub|endcomp|endgraph|endlayout|enddiscreteattrmap|endrangeattrmap|endcell|endcellheader|endsidebar|endcolumnaxes|endrowaxes|endinnermargin|endrsubmit|endsubmit|enddata|endpackage|endthread|finish)\s*;\s*$/i;

export function handleOnTypeFormat(
  params: DocumentOnTypeFormattingParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): TextEdit[] | null {
  const ch = params.ch;
  if (ch !== "\n" && ch !== ";") {
    return [];
  }

  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const text = doc.getText();
  const targetLine = params.position.line;

  if (ch === ";") {
    const lineText = text.split(/\r?\n/)[targetLine] ?? "";
    if (!BLOCK_CLOSING_LINE_RE.test(lineText)) {
      return [];
    }
  }

  const tabSize = clampTabSize(params.options?.tabSize);
  const insertSpaces = params.options?.insertSpaces !== false;

  return withDocTree(doc, parseSource, (tree) => {
    const allEdits = computeIndentEdits(tree.rootNode, text, tabSize, insertSpaces);
    return allEdits.filter(e => e.range.start.line === targetLine);
  });
}

function clampTabSize(tabSize: number | undefined): number {
  if (!tabSize || tabSize <= 0 || !Number.isFinite(tabSize)) return 2;
  return Math.min(Math.max(Math.round(tabSize), 1), 8); // T-06-01 DoS clamp
}
