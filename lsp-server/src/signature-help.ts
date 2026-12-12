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
  const { name, isMacro, isCall, isMethod } = extracted;
  const upper = name.toUpperCase();
  const data = loadCatalogData();

  if (isCall) {
    const pubFn = data.pubsdataFunctions.get(upper);
    const routineHelp = data.callRoutines.get(upper);
    if (pubFn) {
      return buildPubsdataSignatureHelp(upper, pubFn, activeParam);
    }
    if (routineHelp) {
      return buildInlineSyntaxSignatureHelp(`CALL ${upper}`, routineHelp, activeParam);
    }
    return null;
  }

  if (isMethod) {
    const hashHelp = data.hashPackageMethods.get(upper);
    if (hashHelp) {
      return buildInlineSyntaxSignatureHelp(upper, hashHelp, activeParam);
    }
    return null;
  }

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

    const pubMacro =
      data.pubsdataFunctions.get(`%${upper}`) ?? data.pubsdataFunctions.get(upper);
    if (pubMacro) {
      return buildPubsdataSignatureHelp(`%${upper}`, pubMacro, activeParam);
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

  // Standard SAS function lookup (overlay catalog first, enriched with pubsdata args/forms)
  const entry = FUNCTION_CATALOG[upper];
  const pubFn = data.pubsdataFunctions.get(upper);
  if (entry) {
    if (pubFn && pubFn.syntax?.help && /Form\s+2\s*:/i.test(pubFn.syntax.help)) {
      return buildPubsdataSignatureHelp(upper, pubFn, activeParam);
    }
    const pubArgs = pubFn?.syntax?.arguments ?? [];
    const paramLabels = entry.params.map(p =>
      `${decodeHtmlEntities(p.name)}: ${p.type}${p.required ? "" : "?"}`,
    );
    const label = `${entry.name}(${paramLabels.join(", ")})`;
    const parameters = entry.params.map((p, idx) => {
      const pubMatch =
        pubArgs.find(a => (a.name ?? "").toLowerCase() === p.name.toLowerCase()) ??
        pubArgs[idx];
      const doc = pubMatch?.description ? cleanDocText(pubMatch.description) : undefined;
      return ParameterInformation.create(`${decodeHtmlEntities(p.name)}: ${p.type}`, doc);
    });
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

  if (pubFn) {
    return buildPubsdataSignatureHelp(upper, pubFn, activeParam);
  }

  const ds2Help = data.ds2Functions.get(upper);
  if (ds2Help) {
    return buildInlineSyntaxSignatureHelp(upper, ds2Help, activeParam);
  }

  return null;
}

function buildPubsdataSignatureHelp(
  displayName: string,
  pubFn: NonNullable<ReturnType<typeof loadCatalogData>["pubsdataFunctions"] extends Map<string, infer V> ? V : never>,
  activeParam: number,
): SignatureHelp {
  const args = pubFn.syntax?.arguments ?? [];
  const docText = pubFn.description
    ? cleanDocText(pubFn.description)
    : pubFn.syntax?.help
      ? cleanSyntaxHelp(pubFn.syntax.help)
      : undefined;

  const rawHelp = pubFn.syntax?.help ? cleanSyntaxHelp(pubFn.syntax.help) : "";
  const formLines = rawHelp
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => /^Form\s+\d+\s*:/i.test(l));

  if (formLines.length > 1) {
    const signatures: SignatureInformation[] = formLines.map(fl => {
      const cleaned = fl.replace(/^Form\s+\d+\s*:\s*/i, "").replace(/;$/, "").trim();
      const innerMatch = cleaned.match(/\(([^)]*)\)/);
      const rawParams = innerMatch
        ? innerMatch[1].split(",").map(s => s.trim()).filter(Boolean)
        : [];
      const parameters = rawParams.map(rp => {
        const cleanRp = rp.replace(/[<>]/g, "").trim();
        const argDoc = args.find(
          a => (a.name ?? "").toLowerCase() === cleanRp.toLowerCase(),
        );
        return ParameterInformation.create(
          cleanRp,
          argDoc?.description ? cleanDocText(argDoc.description) : undefined,
        );
      });
      return {
        label: cleaned,
        documentation: docText,
        parameters,
      };
    });

    let activeSignature = 0;
    const matchIdx = signatures.findIndex(
      s => (s.parameters?.length ?? 0) > activeParam,
    );
    if (matchIdx >= 0) activeSignature = matchIdx;
    const activeParamsLen = signatures[activeSignature]?.parameters?.length ?? 0;
    return {
      signatures,
      activeSignature,
      activeParameter: activeParamsLen > 0 ? Math.min(activeParam, activeParamsLen - 1) : 0,
    };
  }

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
        label: `${displayName}(${paramLabels.join(", ")})`,
        documentation: docText,
        parameters,
      },
    ],
    activeSignature: 0,
    activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0,
  };
}

function buildInlineSyntaxSignatureHelp(
  displayName: string,
  helpText: string,
  activeParam: number,
): SignatureHelp {
  const cleaned = cleanDocText(helpText);
  const synMatch = cleaned.match(/Syntax:\s*([^\r\n]+)/i);
  const label = synMatch ? synMatch[1].trim() : `${displayName}(...)`;
  const innerMatch = label.match(/\(([^)]*)\)/);
  const params = innerMatch
    ? innerMatch[1]
        .split(",")
        .map(s => s.trim())
        .filter(Boolean)
        .map(p => ParameterInformation.create(p))
    : [];
  return {
    signatures: [{ label, documentation: cleaned, parameters: params }],
    activeSignature: 0,
    activeParameter: params.length > 0 ? Math.min(activeParam, params.length - 1) : 0,
  };
}

function extractFunctionNameBeforeParen(
  lineText: string,
  parenCol: number,
): { name: string; isMacro: boolean; isCall: boolean; isMethod: boolean } | null {
  let i = parenCol - 1;
  while (i >= 0 && /\s/.test(lineText[i])) i--;
  let name = "";
  while (i >= 0 && /[a-zA-Z0-9_]/.test(lineText[i])) {
    name = lineText[i] + name;
    i--;
  }
  if (!name) return null;
  const isMacro = i >= 0 && lineText[i] === "%";
  const isMethod = i >= 0 && lineText[i] === ".";
  const before = lineText.slice(0, i + 1);
  const isCall = !isMacro && !isMethod && /\bcall\s+$/i.test(before);
  return { name, isMacro, isCall, isMethod };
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
