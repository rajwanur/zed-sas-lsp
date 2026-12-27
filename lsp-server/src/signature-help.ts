import {
  SignatureHelpParams,
  SignatureHelp,
  SignatureInformation,
  ParameterInformation,
} from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { FUNCTION_CATALOG } from "./catalogs.js";
import { loadCatalogData, type ContextPromptEntry } from "./catalog-provider.js";
import { SymbolIndex } from "./symbol-index.js";
import { SYMBOL_KINDS } from "./analysis/node-types.js";
import { cleanDocText, cleanSyntaxHelp, decodeHtmlEntities } from "./doc-renderer.js";
import { customMacroRegistry } from "./custom-macros.js";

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

  // Mask characters inside quoted strings (preserving length) so parens/commas
  // inside string literals like catx(", ", a, b) are ignored accurately.
  const maskedLines = maskQuotedStrings(lines);

  for (let l = lineIdx; l >= 0 && l >= lineIdx - 10; l--) {
    const line = maskedLines[l] || "";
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

  const activeParam = computeActiveParameter(maskedLines, parenLine, parenCol, position);
  const { name, isMacro, isCall, isMethod } = extracted;
  const upper = name.toUpperCase();
  const data = loadCatalogData();

  // Special handling for %sysfunc(fn(...), format) / %qsysfunc(fn(...), format)
  if (isMacro && (upper === "SYSFUNC" || upper === "QSYSFUNC") && activeParam >= 1) {
    return {
      signatures: [
        {
          label: `%${upper}(function(argument-1, ...), <format>)`,
          documentation: `Executes a SAS function in the macro processor and optionally formats the result with a SAS format.`,
          parameters: [
            ParameterInformation.create("function(args)", "SAS function call to execute."),
            ParameterInformation.create("format?", "Optional SAS format applied to the return value (e.g. BEST12., DATE9.)."),
          ],
        },
      ],
      activeSignature: 0,
      activeParameter: Math.min(activeParam, 1),
    };
  }

  if (isCall) {
    if (symbolIndex) {
      const fcmpSub = symbolIndex
        .lookup(name)
        .find(e => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      if (fcmpSub) {
        return buildFcmpSignatureHelp(fcmpSub, activeParam, true);
      }
    }
    const callOverlay = CALL_ROUTINE_SIGNATURES[upper];
    if (callOverlay) {
      const routineHelp = data.callRoutines.get(upper);
      return buildCallOverlaySignatureHelp(callOverlay, routineHelp, activeParam);
    }
    const pubFn = data.pubsdataFunctions.get(`CALL ${upper}`) ?? data.pubsdataFunctions.get(upper);
    const routineHelp = data.callRoutines.get(upper);
    if (pubFn) {
      return buildPubsdataSignatureHelp(`CALL ${upper}`, pubFn, activeParam);
    }
    const ctxEntries = data.sasContextPrompts.get(upper) ?? data.sasContextPrompts.get(`CALL ${upper}`);
    if (ctxEntries && ctxEntries.length > 0) {
      return buildContextPromptSignatureHelp(`CALL ${upper}`, ctxEntries, activeParam);
    }
    const imlCall = data.imlCallRoutines.get(upper);
    if (imlCall) {
      return buildInlineSyntaxSignatureHelp(
        `CALL ${upper}`,
        `${imlCall.description}\nSyntax: ${imlCall.syntax}`,
        activeParam,
      );
    }
    if (routineHelp) {
      return buildInlineSyntaxSignatureHelp(`CALL ${upper}`, routineHelp, activeParam);
    }
    return null;
  }

  if (isMethod) {
    const hashDoc = data.hashMethodDocs.get(upper);
    if (hashDoc) {
      return buildInlineSyntaxSignatureHelp(
        upper,
        `${hashDoc.description}\nSyntax: ${hashDoc.syntax}`,
        activeParam,
      );
    }
    const javaDoc = data.javaobjMethods.get(upper);
    if (javaDoc) {
      return buildInlineSyntaxSignatureHelp(
        upper,
        `${javaDoc.description}\nSyntax: ${javaDoc.syntax}`,
        activeParam,
      );
    }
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

    const customMacro = customMacroRegistry.get(name);
    if (customMacro) {
      const macroParams = customMacro.parameters ?? [];
      const paramLabels = macroParams.map(p =>
        p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name,
      );
      const label = `%${customMacro.name}(${paramLabels.join(", ")})`;
      const parameters = macroParams.map((p, idx) =>
        ParameterInformation.create(paramLabels[idx], p.description),
      );
      return {
        signatures: [
          {
            label,
            documentation: customMacro.description,
            parameters,
          },
        ],
        activeSignature: 0,
        activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0,
      };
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

  // User-defined PROC FCMP functions
  if (symbolIndex) {
    const fcmpEntry = symbolIndex
      .lookup(name)
      .find(e => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
    if (fcmpEntry) {
      return buildFcmpSignatureHelp(fcmpEntry, activeParam, false);
    }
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

  const ds2Ctx = data.ds2ContextPrompts.get(upper);
  const inDs2 = isInsideProc(lines, parenLine, "DS2");
  if (inDs2 && ds2Ctx && ds2Ctx.length > 0) {
    return buildContextPromptSignatureHelp(upper, ds2Ctx, activeParam);
  }

  const inIml = isInsideProc(lines, parenLine, "IML");
  if (inIml) {
    const imlFn = data.imlFunctions.get(upper);
    if (imlFn) {
      return buildInlineSyntaxSignatureHelp(
        upper,
        `${imlFn.description}\nSyntax: ${imlFn.syntax}`,
        activeParam,
      );
    }
  }

  const sasCtx = data.sasContextPrompts.get(upper);
  if (sasCtx && sasCtx.length > 0) {
    return buildContextPromptSignatureHelp(upper, sasCtx, activeParam);
  }

  if (ds2Ctx && ds2Ctx.length > 0) {
    return buildContextPromptSignatureHelp(upper, ds2Ctx, activeParam);
  }

  const ds2Help = data.ds2Functions.get(upper);
  if (ds2Help) {
    return buildInlineSyntaxSignatureHelp(upper, ds2Help, activeParam);
  }

  const imlFnFallback = data.imlFunctions.get(upper);
  if (imlFnFallback) {
    return buildInlineSyntaxSignatureHelp(
      upper,
      `${imlFnFallback.description}\nSyntax: ${imlFnFallback.syntax}`,
      activeParam,
    );
  }

  return null;
}

function maskQuotedStrings(lines: string[]): string[] {
  let quote: string | null = null;
  const out: string[] = [];
  for (const line of lines) {
    let masked = "";
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === quote) {
          if (line[i + 1] === quote) {
            masked += "  ";
            i++;
          } else {
            quote = null;
            masked += ch;
          }
        } else {
          masked += " ";
        }
      } else if (ch === "'" || ch === '"') {
        quote = ch;
        masked += ch;
      } else {
        masked += ch;
      }
    }
    out.push(masked);
  }
  return out;
}

function buildFcmpSignatureHelp(
  entry: NonNullable<ReturnType<SymbolIndex["lookup"]>[number]>,
  activeParam: number,
  isCall: boolean,
): SignatureHelp {
  const params = (entry.params ?? []).map(p => ParameterInformation.create(p.name));
  const paramNames = (entry.params ?? []).map(p => p.name);
  const prefix = isCall ? "CALL " : "";
  return {
    signatures: [
      {
        label: `${prefix}${entry.name}(${paramNames.join(", ")})`,
        documentation: `User-defined PROC FCMP ${entry.scope} (${entry.uri}:${entry.range.start.line + 1})`,
        parameters: params,
      },
    ],
    activeSignature: 0,
    activeParameter: params.length > 0 ? Math.min(activeParam, params.length - 1) : 0,
  };
}

function isInsideProc(lines: string[], fromLine: number, targetProc: string): boolean {
  const procRe = /^\s*proc\s+([a-zA-Z_][a-zA-Z0-9_]*)\b/i;
  const endRe = /^\s*(?:quit|data)\b/i;
  for (let l = fromLine; l >= 0; l--) {
    const line = lines[l] || "";
    const m = line.match(procRe);
    if (m) return m[1].toUpperCase() === targetProc.toUpperCase();
    if (l < fromLine && endRe.test(line)) return false;
  }
  return false;
}

function buildContextPromptSignatureHelp(
  displayName: string,
  entries: ContextPromptEntry[],
  activeParam: number,
): SignatureHelp {
  const signatures: SignatureInformation[] = entries.map(entry => {
    const parameters = entry.parameters.map(p =>
      ParameterInformation.create(
        cleanDocText(p.name),
        p.description ? cleanDocText(p.description) : undefined,
      ),
    );
    const paramNames = parameters.map(p => (typeof p.label === "string" ? p.label : ""));
    return {
      label: `${displayName}(${paramNames.join(", ")})`,
      documentation: entry.definition ? cleanDocText(entry.definition) : undefined,
      parameters,
    };
  });
  let activeSignature = 0;
  const matchIdx = signatures.findIndex(s => (s.parameters?.length ?? 0) > activeParam);
  if (matchIdx >= 0) activeSignature = matchIdx;
  const activeLen = signatures[activeSignature]?.parameters?.length ?? 0;
  return {
    signatures,
    activeSignature,
    activeParameter: activeLen > 0 ? Math.min(activeParam, activeLen - 1) : 0,
  };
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

  const rawHelp = pubFn.syntax?.help ? cleanSyntaxHelp(pubFn.syntax.help).replace(/\r\n?/g, "\n") : "";
  const formLines = rawHelp
    .split("\n")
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

interface CallRoutineOverlay {
  label: string;
  params: string[];
}

const CALL_ROUTINE_SIGNATURES: Record<string, CallRoutineOverlay> = {
  SYMPUT: {
    label: "CALL SYMPUT(macro-variable, value)",
    params: ["macro-variable: character", "value: character | numeric"],
  },
  SYMPUTX: {
    label: "CALL SYMPUTX(macro-variable, value, <symbol-table>)",
    params: ["macro-variable: character", "value: character | numeric", "symbol-table?: 'G' | 'L' | 'F'"],
  },
  EXECUTE: {
    label: "CALL EXECUTE(argument)",
    params: ["argument: character"],
  },
  MISSING: {
    label: "CALL MISSING(variable-1 <, ...variable-n>)",
    params: ["variable-1: any", "...variable-n?: any"],
  },
  SORTN: {
    label: "CALL SORTN(variable-1 <, ...variable-n>)",
    params: ["variable-1: numeric", "...variable-n?: numeric"],
  },
  SORTC: {
    label: "CALL SORTC(variable-1 <, ...variable-n>)",
    params: ["variable-1: character", "...variable-n?: character"],
  },
  PRXCHANGE: {
    label: "CALL PRXCHANGE(regular-expression-id, times, source <, new-source, result-length, truncation-value, number-of-changes>)",
    params: [
      "regular-expression-id: numeric",
      "times: numeric",
      "source: character",
      "new-source?: character",
      "result-length?: numeric",
      "truncation-value?: numeric",
      "number-of-changes?: numeric",
    ],
  },
  PRXSUBSTR: {
    label: "CALL PRXSUBSTR(regular-expression-id, source, position <, length>)",
    params: ["regular-expression-id: numeric", "source: character", "position: numeric", "length?: numeric"],
  },
  PRXNEXT: {
    label: "CALL PRXNEXT(regular-expression-id, start, stop, source, position, length)",
    params: ["regular-expression-id: numeric", "start: numeric", "stop: numeric", "source: character", "position: numeric", "length: numeric"],
  },
  PRXPOSN: {
    label: "CALL PRXPOSN(regular-expression-id, capture-buffer, position <, length>)",
    params: ["regular-expression-id: numeric", "capture-buffer: numeric", "position: numeric", "length?: numeric"],
  },
  PRXDEBUG: {
    label: "CALL PRXDEBUG(on-off)",
    params: ["on-off: numeric (0 | 1)"],
  },
  PRXFREE: {
    label: "CALL PRXFREE(regular-expression-id)",
    params: ["regular-expression-id: numeric"],
  },
  SCAN: {
    label: "CALL SCAN(string, count, position, length <, delimiters, modifiers>)",
    params: ["string: character", "count: numeric", "position: numeric", "length: numeric", "delimiters?: character", "modifiers?: character"],
  },
  SCANQ: {
    label: "CALL SCANQ(string, count, position, length <, delimiters, modifiers>)",
    params: ["string: character", "count: numeric", "position: numeric", "length: numeric", "delimiters?: character", "modifiers?: character"],
  },
  CATS: {
    label: "CALL CATS(result, item-1 <, ...item-n>)",
    params: ["result: character", "item-1: any", "...item-n?: any"],
  },
  CATT: {
    label: "CALL CATT(result, item-1 <, ...item-n>)",
    params: ["result: character", "item-1: any", "...item-n?: any"],
  },
  CATX: {
    label: "CALL CATX(delimiter, result, item-1 <, ...item-n>)",
    params: ["delimiter: character", "result: character", "item-1: any", "...item-n?: any"],
  },
  LABEL: {
    label: "CALL LABEL(variable, label)",
    params: ["variable: any", "label: character"],
  },
  VNAME: {
    label: "CALL VNAME(variable, name)",
    params: ["variable: any", "name: character"],
  },
  VNEXT: {
    label: "CALL VNEXT(variable <, type, length>)",
    params: ["variable: any", "type?: character", "length?: numeric"],
  },
  SET: {
    label: "CALL SET(data-set-id)",
    params: ["data-set-id: numeric"],
  },
  STREAMINIT: {
    label: "CALL STREAMINIT(seed)",
    params: ["seed: numeric"],
  },
  RANUNI: {
    label: "CALL RANUNI(seed, x)",
    params: ["seed: numeric", "x: numeric"],
  },
  RANNOR: {
    label: "CALL RANNOR(seed, x)",
    params: ["seed: numeric", "x: numeric"],
  },
  SLEEP: {
    label: "CALL SLEEP(time <, unit>)",
    params: ["time: numeric", "unit?: numeric"],
  },
  SYSTEM: {
    label: "CALL SYSTEM(command)",
    params: ["command: character"],
  },
  MODULE: {
    label: "CALL MODULE(routine-name <, argument-1, ...>)",
    params: ["routine-name: character", "...arguments?: any"],
  },
  IS8601_CONVERT: {
    label: "CALL IS8601_CONVERT(convert-from, convert-to, from-value, to-value)",
    params: ["convert-from: character", "convert-to: character", "from-value: any", "to-value: any"],
  },
  ALLCOMB: {
    label: "CALL ALLCOMB(n, k, variable-1 <, ...variable-n>)",
    params: ["n: numeric", "k: numeric", "variable-1: any", "...variable-n?: any"],
  },
  ALLPERM: {
    label: "CALL ALLPERM(n, variable-1 <, ...variable-n>)",
    params: ["n: numeric", "variable-1: any", "...variable-n?: any"],
  },
};

function buildCallOverlaySignatureHelp(
  overlay: CallRoutineOverlay,
  helpText: string | undefined,
  activeParam: number,
): SignatureHelp {
  const parameters = overlay.params.map(p => ParameterInformation.create(p));
  return {
    signatures: [
      {
        label: overlay.label,
        documentation: helpText ? cleanDocText(helpText) : undefined,
        parameters,
      },
    ],
    activeSignature: 0,
    activeParameter: parameters.length > 0 ? Math.min(activeParam, parameters.length - 1) : 0,
  };
}
