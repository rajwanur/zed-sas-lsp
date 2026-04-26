import {
  SignatureHelpParams,
  SignatureHelp,
  SignatureInformation,
  ParameterInformation,
} from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { FUNCTION_CATALOG } from "./catalogs.js";

/**
 * Per COMP-03: Signature help handler for built-in SAS functions.
 * Per D-08, D-09: Shows parameter list with active parameter highlighted.
 */
export function handleSignatureHelp(
  params: SignatureHelpParams,
  documents: TextDocuments<TextDocument>,
  _parser: Parser
): SignatureHelp | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const position = params.position;
  const text = doc.getText();
  const lines = text.split("\n");

  // Find the function name and opening paren position
  // Strategy: walk backward from cursor to find ( then collect identifier chars to its left
  let lineIdx = position.line;
  let colIdx = position.character;

  // Search current and previous lines for the opening paren
  let parenLine = -1;
  let parenCol = -1;
  let depth = 0;

  // Walk backward from cursor to find the matching opening paren
  for (let l = lineIdx; l >= 0 && l >= lineIdx - 10; l--) {
    const line = lines[l] || "";
    const startCol = l === lineIdx ? colIdx - 1 : line.length - 1;

    for (let c = startCol; c >= 0; c--) {
      const ch = line[c];
      if (ch === ")") {
        depth++;
      } else if (ch === "(") {
        if (depth === 0) {
          parenLine = l;
          parenCol = c;
          break;
        }
        depth--;
      }
    }
    if (parenLine >= 0) break;
  }

  if (parenLine < 0) return null;

  // Extract function name before the paren
  const parenLineText = lines[parenLine] || "";
  const funcName = extractFunctionNameBeforeParen(parenLineText, parenCol);
  if (!funcName) return null;

  // Look up function in catalog (case-insensitive)
  const entry = FUNCTION_CATALOG[funcName.toUpperCase()];
  if (!entry) return null;

  // Compute active parameter by counting commas at depth 0
  const activeParam = computeActiveParameter(lines, parenLine, parenCol, position);

  // Build signature info
  const paramLabels = entry.params.map(p =>
    `${p.name}: ${p.type}${p.required ? "" : "?"}`
  );
  const label = `${entry.name}(${paramLabels.join(", ")})`;

  const parameters = entry.params.map(p =>
    ParameterInformation.create(`${p.name}: ${p.type}`)
  );

  const sig: SignatureInformation = {
    label,
    documentation: entry.description,
    parameters,
  };

  return {
    signatures: [sig],
    activeSignature: 0,
    activeParameter: Math.min(activeParam, entry.params.length - 1),
  };
}

/**
 * Scan backward from paren position to collect identifier chars (the function name).
 */
function extractFunctionNameBeforeParen(lineText: string, parenCol: number): string | null {
  let i = parenCol - 1;
  let name = "";
  while (i >= 0 && /[a-zA-Z0-9_]/.test(lineText[i])) {
    name = lineText[i] + name;
    i--;
  }
  return name.length > 0 ? name : null;
}

/**
 * Count commas between the opening paren and cursor position at depth 0.
 * Per RESEARCH Pitfall 6: respect nested parentheses.
 */
function computeActiveParameter(
  lines: string[],
  parenLine: number,
  parenCol: number,
  cursor: { line: number; character: number }
): number {
  let commas = 0;
  let depth = 0;

  // Iterate from opening paren to cursor
  let l = parenLine;
  let c = parenCol + 1; // start after the opening paren

  while (l < lines.length) {
    const line = lines[l] || "";
    const endCol = l === cursor.line ? cursor.character : line.length;

    while (c < endCol) {
      const ch = line[c];
      if (ch === "(") {
        depth++;
      } else if (ch === ")") {
        if (depth === 0) return commas;
        depth--;
      } else if (ch === "," && depth === 0) {
        commas++;
      }
      c++;
    }

    if (l === cursor.line) break;
    l++;
    c = 0;
  }

  return commas;
}
