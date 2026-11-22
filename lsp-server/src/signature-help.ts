import {
  SignatureHelpParams,
  SignatureHelp,
  SignatureInformation,
  ParameterInformation,
} from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { FUNCTION_CATALOG } from "./catalogs.js";
import { loadCatalogData } from "./catalog-provider.js";
import { SymbolIndex } from "./symbol-index.js";
import { SYMBOL_KINDS } from "./analysis/node-types.js";
import { cleanDocText, cleanSyntaxHelp, decodeHtmlEntities } from "./doc-renderer.js";

/**
 * Per COMP-03: Signature help handler for built-in SAS functions,
 * macro functions (`%sysfunc(`, `%scan(`), and user-defined macros (`%mymacro(`).
 */
export function handleSignatureHelp(
  params: SignatureHelpParams,
  documents: TextDocuments<TextDocument>,
  _parser: Parser,
  symbolIndex?: SymbolIndex,
): SignatureHelp | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const position = params.position;
  const text = doc.getText();
  const lines = text.split(/\r?\n/);

  const lineIdx = position.line;
  const colIdx = position.character;

  let parenLine = -1;
  let parenCol = -1;
  let depth = 0;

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

  const parenLineText = lines[parenLine] || "";
  const extracted = extractFunctionNameBeforeParen(parenLineText, parenCol);
  if (!extracted) return null;

  const activeParam = computeActiveParameter(lines, parenLine, parenCol, position);
  const { name, isMacro } = extracted;
  const upper = name.toUpperCase();

  // Macro call `%name(`: check user-defined macros first, then built-in macro functions
  if (isMacro) {
    if (symbolIndex) {
      const macroEntry = symbolIndex
        .lookup(name)
        .find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        const macroParams = macroEntry.params ?? [];
        const paramLabels = macroParams.map(p =>
          p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name,
        );
        const label = `%${macroEntry.name}(${paramLabels.join(", ")})`;
        const parameters = paramLabels.map(pl => ParameterInformation.create(pl));
        return {
          signatures: [
            {
              label,
              documentation: `User macro defined in ${macroEntry.uri}:${macroEntry.range.start.line + 1}`,
              parameters,
            },
          ],
          activeSignature: 0,
          activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0,
        };
      }
    }

    const data = loadCatalogData();
    const pubMacro =
      data.pubsdataFunctions.get(`%${upper}`) ?? data.pubsdataFunctions.get(upper);
    if (pubMacro) {
      const args = pubMacro.syntax?.arguments ?? [];
      const paramLabels = args.map(a => {
        const type = a.type ?? a.dataTypes?.[0] ?? "any";
        return `${decodeHtmlEntities(a.name ?? "arg")}: ${type}${a.optional === false ? "" : "?"}`;
      });
      const parameters = args.map(a =>
        ParameterInformation.create(
          `${decodeHtmlEntities(a.name ?? "arg")}: ${a.type ?? a.dataTypes?.[0] ?? "any"}`,
          a.description ? cleanDocText(a.description) : undefined,
        ),
      );
      return {
        signatures: [
          {
            label: `%${upper}(${paramLabels.join(", ")})`,
            documentation: pubMacro.description
              ? cleanDocText(pubMacro.description)
              : pubMacro.syntax?.help
                ? cleanSyntaxHelp(pubMacro.syntax.help)
                : undefined,
            parameters,
          },
        ],
        activeSignature: 0,
        activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0,
      };
    }

    const flatMacroHelp =
      data.macroFunctions.get(`%${upper}`) ?? data.macroFunctions.get(upper);
    if (flatMacroHelp) {
      return {
        signatures: [
          {
            label: `%${upper}(...)`,
            documentation: cleanDocText(flatMacroHelp),
            parameters: [],
          },
        ],
        activeSignature: 0,
        activeParameter: 0,
      };
    }
    return null;
  }

  // Standard SAS function lookup (overlay catalog first, then pubsdata fallback)
  const entry = FUNCTION_CATALOG[upper];
  if (entry) {
    const paramLabels = entry.params.map(p =>
      `${decodeHtmlEntities(p.name)}: ${p.type}${p.required ? "" : "?"}`,
    );
    const label = `${entry.name}(${paramLabels.join(", ")})`;
    const parameters = entry.params.map(p =>
      ParameterInformation.create(`${decodeHtmlEntities(p.name)}: ${p.type}`),
    );
    const sig: SignatureInformation = {
      label,
      documentation: cleanDocText(entry.description),
      parameters,
    };
    return {
      signatures: [sig],
      activeSignature: 0,
      activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0,
    };
  }

  const data = loadCatalogData();
  const pubFn = data.pubsdataFunctions.get(upper);
  if (pubFn) {
    const args = pubFn.syntax?.arguments ?? [];
    const paramLabels = args.map(a =>
      `${decodeHtmlEntities(a.name ?? "arg")}: ${a.type ?? a.dataTypes?.[0] ?? "any"}${a.optional === false ? "" : "?"}`,
    );
    const parameters = args.map(a =>
      ParameterInformation.create(
        `${decodeHtmlEntities(a.name ?? "arg")}: ${a.type ?? a.dataTypes?.[0] ?? "any"}`,
        a.description ? cleanDocText(a.description) : undefined,
      ),
    );
    return {
      signatures: [
        {
          label: `${upper}(${paramLabels.join(", ")})`,
          documentation: pubFn.description
            ? cleanDocText(pubFn.description)
            : pubFn.syntax?.help
              ? cleanSyntaxHelp(pubFn.syntax.help)
              : undefined,
          parameters,
        },
      ],
      activeSignature: 0,
      activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0,
    };
  }

  return null;
}

function extractFunctionNameBeforeParen(
  lineText: string,
  parenCol: number,
): { name: string; isMacro: boolean } | null {
  let i = parenCol - 1;
  let name = "";
  while (i >= 0 && /[a-zA-Z0-9_]/.test(lineText[i])) {
    name = lineText[i] + name;
    i--;
  }
  if (!name) return null;
  const isMacro = i >= 0 && lineText[i] === "%";
  return { name, isMacro };
}

function computeActiveParameter(
  lines: string[],
  parenLine: number,
  parenCol: number,
  cursor: { line: number; character: number },
): number {
  let commas = 0;
  let depth = 0;

  let l = parenLine;
  let c = parenCol + 1;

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
