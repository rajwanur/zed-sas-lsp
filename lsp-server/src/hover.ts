/**
 * Hover documentation handler.
 */

import type { Hover, HoverParams, MarkupContent } from "vscode-languageserver/node.js";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import path from "node:path";
import { SymbolIndex } from "./symbol-index.js";
import { SYMBOL_KINDS } from "./analysis/node-types.js";
import { identifyCursorSymbol } from "./analysis/cursor-symbol.js";
import { findNodeAtPosition } from "./analysis/ast-helpers.js";
import { resolveMacroVarInScope, resolveDataStepVariable } from "./analysis/local-symbols.js";
import { nodeToRange, lspPosToTsPoint } from "./utils/position.js";
import { withDocTree, type ParseSource } from "./document-store.js";
import type { DatasetSchemaIndex } from "./analysis/dataset-schema.js";
import type { IncludeGraph } from "./analysis/include-graph.js";
import {
  PROC_CATALOG,
  FUNCTION_CATALOG,
  AUTO_MACRO_VARS,
} from "./catalogs.js";
import {
  loadCatalogData,
  findPubsdataArg,
  findPubsdataStatement,
  normalizeNumberedStatement,
  type FunctionEntry,
  type LoadedCatalogData,
  type ProcEntry,
  type PubsdataProcedureFile,
  type SupportSiteInformation,
} from "./catalog-provider.js";
import {
  toMarkup,
  cleanDocText,
  buildSupportSiteUrl,
  renderFunctionHover,
  renderProcHover,
  renderStatementHover,
  renderOptionHover,
  renderFormatHover,
  renderUserSymbolHover,
} from "./doc-renderer.js";
import { customMacroRegistry } from "./custom-macros.js";

/** Look up option documentation inside a specific PROC's pubsdata schema. */
function findPerProcOption(
  pubProc: PubsdataProcedureFile,
  optionName: string,
  contextStmt?: string,
): { name: string; help: string; docUrl?: string } | undefined {
  const upper = optionName.replace(/=+$/, "").toUpperCase();
  const stmts = pubProc.statements ?? [];
  const prioritized = contextStmt
    ? [
        ...stmts.filter(
          s =>
            (s.name ?? "").toUpperCase() === contextStmt.toUpperCase() ||
            (s.aliases ?? []).some(a => a.toUpperCase() === contextStmt.toUpperCase()),
        ),
        ...stmts.filter(s => /^PROC\b/i.test(s.name ?? "")),
        ...stmts,
      ]
    : [
        ...stmts.filter(s => /^PROC\b/i.test(s.name ?? "")),
        ...stmts.filter(s => !/^PROC\b/i.test(s.name ?? "")),
      ];
  const seen = new Set<object>();
  for (const stmt of prioritized) {
    if (seen.has(stmt)) continue;
    seen.add(stmt);
    const hit = findPubsdataArg(stmt.arguments, upper);
    if (hit) {
      const help = hit.description ?? hit.help ?? "";
      if (help || hit.name) {
        const docUrl = buildSupportSiteUrl(
          stmt.supportSiteInformation ?? pubProc.supportSiteInformation,
          stmt.supportSiteTargetFile,
          hit.supportSiteTargetFragment,
        );
        return {
          name: hit.name ?? `${upper}=`,
          help: help || `Option for ${stmt.name ?? `PROC ${pubProc.name ?? ""}`}`,
          docUrl,
        };
      }
    }
  }
  return undefined;
}

/** Normalize a concrete format specifier (e.g. BEST12., DOLLAR12.2, $20.) and look it up. */
function lookupFormatDoc(
  rawFormat: string,
  data: LoadedCatalogData,
): { baseName: string; help: string; kindLabel: "format" | "informat" } | null {
  const cleaned = rawFormat.trim().toUpperCase();
  const withDot = cleaned.endsWith(".") ? cleaned : `${cleaned}.`;
  const stemMatch = withDot.match(/^(\$?[A-Z_]*?)\d*(?:\.\d*)?\.?$/);
  const stem = stemMatch ? stemMatch[1] : "";
  const hasDecimal = /\.\d+/.test(cleaned);

  const candidates = new Set<string>([cleaned, withDot]);
  if (stem === "$" || !stem) {
    if (cleaned.startsWith("$")) {
      candidates.add("$W.");
      candidates.add("$W.D");
      candidates.add("$.");
    } else {
      candidates.add(hasDecimal ? "W.D" : "W.");
      candidates.add("W.D");
      candidates.add("W.");
    }
  } else {
    if (hasDecimal) {
      candidates.add(`${stem}W.D`);
      candidates.add(`${stem}W.`);
    } else {
      candidates.add(`${stem}W.`);
      candidates.add(`${stem}W.D`);
    }
    candidates.add(`${stem}.`);
    candidates.add(stem);
  }

  for (const key of candidates) {
    const fmtHelp = data.formats.get(key);
    if (fmtHelp) return { baseName: key, help: fmtHelp, kindLabel: "format" };
  }
  for (const key of candidates) {
    const infHelp = data.informats.get(key);
    if (infHelp) return { baseName: key, help: infHelp, kindLabel: "informat" };
  }
  return null;
}

export function handleHover(
  params: HoverParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  datasetSchemaIndex?: DatasetSchemaIndex,
  includeGraph?: IncludeGraph,
): Hover | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const docText = doc.getText();
  return withDocTree(doc, parseSource, (tree) => {
    const tsPos = lspPosToTsPoint(params.position, docText);
    const cursorNode = findNodeAtPosition(tree.rootNode, tsPos.row, tsPos.column);

    const cursor = identifyCursorSymbol(
      params.position,
      doc,
      tree.rootNode,
      symbolIndex,
      datasetSchemaIndex,
    );
    if (!cursor) return null;

    const data = loadCatalogData();

    switch (cursor.kind) {
    case SYMBOL_KINDS.PROC: {
      const upper = cursor.name.toUpperCase();
      const entry: ProcEntry | undefined = PROC_CATALOG[upper];
      const pub = data.pubsdataProcedures.get(upper);
      if (!entry && !pub) return null;
      return buildHover(cursor.range, renderProcHover(entry ?? synthProc(cursor.name), pub));
    }

    case SYMBOL_KINDS.FCMP_FUNCTION: {
      const fcmpEntry = symbolIndex
        .lookup(cursor.name)
        .find(e => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      if (!fcmpEntry) return null;
      return renderFcmpEntryHover(fcmpEntry, cursor.range);
    }

    case SYMBOL_KINDS.FUNCTION: {
      const upper = cursor.name.toUpperCase();
      const entry: FunctionEntry | undefined = FUNCTION_CATALOG[upper];
      const pub = data.pubsdataFunctions.get(upper);
      if (entry || pub) {
        return buildHover(
          cursor.range,
          renderFunctionHover(entry ?? synthFunction(cursor.name), pub),
        );
      }
      const routineHelp = data.callRoutines.get(upper);
      if (routineHelp) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "void", description: routineHelp },
            undefined,
            "CALL routine",
          ),
        );
      }
      const hashDoc = data.hashMethodDocs.get(upper);
      if (hashDoc) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "number", description: `${hashDoc.description}\nSyntax: ${hashDoc.syntax}` },
            undefined,
            "hash package method",
          ),
        );
      }
      const javaDoc = data.javaobjMethods.get(upper);
      if (javaDoc) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "any", description: `${javaDoc.description}\nSyntax: ${javaDoc.syntax}` },
            undefined,
            "JAVAOBJ method",
          ),
        );
      }
      const hashHelp = data.hashPackageMethods.get(upper);
      if (hashHelp) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "number", description: hashHelp },
            undefined,
            "hash package method",
          ),
        );
      }
      if (cursor.contextProc?.toUpperCase() === "IML") {
        const imlFn = data.imlFunctions.get(upper);
        if (imlFn) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              { name: upper, params: [], returnType: "matrix", description: `${imlFn.description}\nSyntax: ${imlFn.syntax}` },
              undefined,
              "IML function",
            ),
          );
        }
        const imlCall = data.imlCallRoutines.get(upper);
        if (imlCall) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              { name: upper, params: [], returnType: "void", description: `${imlCall.description}\nSyntax: ${imlCall.syntax}` },
              undefined,
              "IML CALL routine",
            ),
          );
        }
      }
      if (cursor.contextProc?.toUpperCase() === "DS2") {
        const ds2Ctx = data.ds2ContextPrompts.get(upper);
        if (ds2Ctx?.[0]) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              {
                name: upper,
                params: ds2Ctx[0].parameters.map(p => ({ name: p.name, type: "any", required: true })),
                returnType: "any",
                description: ds2Ctx[0].definition,
              },
              undefined,
              "DS2 function",
            ),
          );
        }
        const ds2Help = data.ds2Functions.get(upper);
        if (ds2Help) {
          return buildHover(
            cursor.range,
            renderFunctionHover(
              { name: upper, params: [], returnType: "any", description: ds2Help },
              undefined,
              "DS2 function",
            ),
          );
        }
      }
      const sasCtx = data.sasContextPrompts.get(upper);
      if (sasCtx?.[0]) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            {
              name: upper,
              params: sasCtx[0].parameters.map(p => ({ name: p.name, type: "any", required: true })),
              returnType: "any",
              description: sasCtx[0].definition,
            },
            undefined,
            "SAS function",
          ),
        );
      }
      const ds2HelpFallback = data.ds2Functions.get(upper);
      if (ds2HelpFallback) {
        return buildHover(
          cursor.range,
          renderFunctionHover(
            { name: upper, params: [], returnType: "any", description: ds2HelpFallback },
            undefined,
            "DS2 function",
          ),
        );
      }
      const fcmpEntry = symbolIndex
        .lookup(cursor.name)
        .find(e => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      if (fcmpEntry) {
        return renderFcmpEntryHover(fcmpEntry, cursor.range);
      }
      return null;
    }

    case SYMBOL_KINDS.OPTION: {
      const upper = cursor.name.toUpperCase();
      if (cursor.contextStmt === "ODS") {
        const odsKey = upper.startsWith("ODS ") ? upper : `ODS ${upper}`;
        const normalizedOds =
          odsKey.startsWith("ODS TAGSETS.") && odsKey !== "ODS TAGSETS.RTF"
            ? "ODS MARKUP"
            : odsKey;
        const pubOds = data.pubsdataStatements.get(normalizedOds);
        if (pubOds) {
          return buildHover(cursor.range, renderStatementHover(pubOds));
        }
        const sdOds = data.serverDataProcedures.get("ODS")?.get(normalizedOds);
        if (sdOds) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdOds.name, description: sdOds.help }),
          );
        }
        if (upper.startsWith("TAGSETS.")) {
          const tsHelp = data.odsTagsets.get(upper.replace(/^TAGSETS\./, ""));
          if (tsHelp) {
            return buildHover(
              cursor.range,
              renderStatementHover({ name: `ODS ${upper}`, description: tsHelp }),
            );
          }
        }
      }
      if (
        cursor.contextProc === "STATGRAPH" ||
        cursor.contextProc === "DEFINE_TAGSET" ||
        cursor.contextProc === "DEFINE_EVENT"
      ) {
        const sdMap = data.serverDataProcedures.get(cursor.contextProc);
        const sdStmt = sdMap?.get(upper);
        if (sdStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdStmt.name, description: sdStmt.help }),
          );
        }
      }
      if (cursor.contextProc) {
        const procUpper = cursor.contextProc.toUpperCase();
        const pubProc = data.pubsdataProcedures.get(procUpper);
        if (pubProc) {
          const perProc = findPerProcOption(pubProc, cursor.name, cursor.contextStmt);
          if (perProc) {
            return buildHover(
              cursor.range,
              renderOptionHover(
                perProc.name,
                perProc.help,
                `PROC ${procUpper} option`,
                perProc.docUrl,
              ),
            );
          }
        }
        const sdProc = data.serverDataProcedures.get(procUpper);
        if (sdProc) {
          for (const st of sdProc.values()) {
            const hit = st.options.get(upper);
            if (hit?.help) {
              return buildHover(
                cursor.range,
                renderOptionHover(hit.name, hit.help, `${procUpper} option`),
              );
            }
          }
        }
      }

      if (cursor.contextStmt === "%MACRO") {
        const macroOpt = data.macroDefOptions.get(upper);
        if (macroOpt) {
          return buildHover(
            cursor.range,
            renderOptionHover(macroOpt.name, macroOpt.help, "Macro definition option"),
          );
        }
      }

      if (cursor.contextStmt === "STYLE") {
        const styleAttr = data.styleAttributes.get(upper);
        if (styleAttr) {
          return buildHover(
            cursor.range,
            renderOptionHover(styleAttr.name, styleAttr.help, "ODS style attribute"),
          );
        }
      }

      if (cursor.contextStmt?.startsWith("ODS")) {
        const odsKey = cursor.contextStmt.toUpperCase();
        const destShort = odsKey.replace(/^ODS\s+/i, "");
        const subOpts = data.odsOptionsSuboptions.get(destShort);
        const subHit = subOpts?.find(o => o.name.replace(/=+$/, "").toUpperCase() === upper);
        if (subHit) {
          return buildHover(
            cursor.range,
            renderOptionHover(subHit.name, subHit.description, `${odsKey} OPTIONS() sub-option`),
          );
        }
        const normalizedOds =
          odsKey.startsWith("ODS TAGSETS.") && odsKey !== "ODS TAGSETS.RTF"
            ? "ODS MARKUP"
            : odsKey;
        const pubOds = data.pubsdataStatements.get(normalizedOds);
        const pubArg = findPubsdataArg(pubOds?.arguments, upper);
        if (pubArg && (pubArg.description || pubArg.help)) {
          const docUrl = buildSupportSiteUrl(
            pubOds?.supportSiteInformation,
            pubOds?.supportSiteTargetFile,
            pubArg.supportSiteTargetFragment,
          );
          return buildHover(
            cursor.range,
            renderOptionHover(
              pubArg.name ?? upper,
              pubArg.description ?? pubArg.help ?? "",
              `${normalizedOds} option`,
              docUrl,
            ),
          );
        }
        const sdOdsOpt =
          data.serverDataProcedures.get("ODS")?.get(normalizedOds)?.options.get(upper) ??
          data.statementOptions.get("ODS")?.get(upper);
        if (sdOdsOpt?.help) {
          return buildHover(
            cursor.range,
            renderOptionHover(sdOdsOpt.name, sdOdsOpt.help, `${normalizedOds} option`),
          );
        }
      }

      if (cursor.contextStmt) {
        const stmtUpper = cursor.contextStmt.toUpperCase();
        const pubStmt = data.pubsdataStatements.get(stmtUpper);
        const pubArg = findPubsdataArg(pubStmt?.arguments, upper);
        const sdOpt = data.statementOptions.get(stmtUpper)?.get(upper);
        const dataProcOpt = data.serverDataProcedures.get("DATA")?.get(stmtUpper)?.options.get(upper);
        const macroProcOpt = data.serverDataProcedures.get("MACRO")?.get(stmtUpper)?.options.get(upper);
        if (sdOpt && sdOpt.help) {
          const docUrl = buildSupportSiteUrl(
            pubStmt?.supportSiteInformation,
            pubStmt?.supportSiteTargetFile,
            pubArg?.supportSiteTargetFragment,
          );
          return buildHover(
            cursor.range,
            renderOptionHover(sdOpt.name, sdOpt.help, `${stmtUpper} statement option`, docUrl),
          );
        }
        if (pubArg && (pubArg.description || pubArg.help)) {
          const docUrl = buildSupportSiteUrl(
            pubStmt?.supportSiteInformation,
            pubStmt?.supportSiteTargetFile,
            pubArg.supportSiteTargetFragment,
          );
          return buildHover(
            cursor.range,
            renderOptionHover(
              pubArg.name ?? upper,
              pubArg.description ?? pubArg.help ?? "",
              `${stmtUpper} statement option`,
              docUrl,
            ),
          );
        }
        const procDataOpt = dataProcOpt ?? macroProcOpt;
        if (procDataOpt?.help) {
          return buildHover(
            cursor.range,
            renderOptionHover(procDataOpt.name, procDataOpt.help, `${stmtUpper} statement option`),
          );
        }
      }

      const key = `${upper}=`;
      const stepOpt = data.dataStepOptions.get(key);
      const setOpt = data.dataSetOptions.get(key);
      if (stepOpt || setOpt) {
        const help = stepOpt ?? setOpt ?? "";
        const label = stepOpt ? "DATA step option" : "data set option";
        return buildHover(cursor.range, renderOptionHover(key, help, label));
      }

      const styleFallback = data.styleAttributes.get(upper);
      if (styleFallback?.help) {
        return buildHover(
          cursor.range,
          renderOptionHover(styleFallback.name, styleFallback.help, "ODS style attribute"),
        );
      }

      const statHelp = data.statisticsKeywords.get(upper);
      if (statHelp) {
        return buildHover(
          cursor.range,
          renderOptionHover(upper, statHelp, "statistic keyword"),
        );
      }

      const fallback = COMMON_PROC_OPTIONS[key];
      if (fallback) {
        return buildHover(cursor.range, renderOptionHover(key, fallback.help, fallback.label));
      }
      return null;
    }

    case SYMBOL_KINDS.COLOR: {
      const upper = cursor.name.toUpperCase();
      const hit = data.sasColors.find(c => c.name.toUpperCase() === upper);
      if (hit) {
        const cssHex = hit.hex.toUpperCase().startsWith("CX")
          ? `#${hit.hex.slice(2)}`
          : hit.hex;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(hit.name, "SAS color", [
            cssHex ? `Hex: \`${cssHex}\` (\`${hit.hex}\`)` : "Named SAS color",
          ]),
        );
      }
      if (/^cx([0-9a-f]{6})$/i.test(cursor.name)) {
        const cssHex = `#${cursor.name.slice(2).toUpperCase()}`;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(cursor.name.toUpperCase(), "SAS RGB color", [
            `Hex: \`${cssHex}\``,
          ]),
        );
      }
      return null;
    }

    case SYMBOL_KINDS.LIBRARY: {
      const libEntries = symbolIndex
        .lookup(cursor.name)
        .filter(e => e.kind === SYMBOL_KINDS.LIBRARY);
      if (libEntries.length > 0) {
        const entry = libEntries[0];
        const fileName = path.basename(entry.uri) || entry.uri;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`LIBNAME ${entry.name}`, "library reference", [
            `Declared in \`${fileName}\` at line ${entry.range.start.line + 1}`,
          ]),
        );
      }
      const upper = cursor.name.toUpperCase();
      if (upper === "WORK") {
        return buildHover(
          cursor.range,
          renderUserSymbolHover("WORK", "built-in SAS library", [
            "Temporary SAS data library automatically assigned for the current session.",
          ]),
        );
      }
      if (upper === "SASHELP") {
        return buildHover(
          cursor.range,
          renderUserSymbolHover("SASHELP", "built-in SAS library", [
            "Read-only SAS sample and system catalog library.",
          ]),
        );
      }
      return null;
    }

    case SYMBOL_KINDS.DATASET: {
      const dsEntries = symbolIndex
        .lookup(cursor.name)
        .filter(e => e.kind === SYMBOL_KINDS.DATASET);
      const preferred = cursor.contextLibrary
        ? dsEntries.find(e => e.scope.toLowerCase() === cursor.contextLibrary!.toLowerCase()) ??
          dsEntries[0]
        : dsEntries[0];
      if (preferred) {
        const fileName = path.basename(preferred.uri) || preferred.uri;
        const details = [
          `Created in \`${fileName}\` at line ${preferred.range.start.line + 1}`,
        ];
        if (datasetSchemaIndex) {
          const cols = datasetSchemaIndex.getColumns(preferred.name, preferred.scope);
          if (cols.length > 0) {
            const preview = cols
              .slice(0, 12)
              .map(c => {
                const meta = [c.type, c.format].filter(Boolean).join(", ");
                return meta ? `\`${c.name}\` (${meta})` : `\`${c.name}\``;
              })
              .join(", ");
            const suffix = cols.length > 12 ? `, … (+${cols.length - 12})` : "";
            details.push(`**Columns (${cols.length}):** ${preview}${suffix}`);
          }
        }
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`${preferred.scope}.${preferred.name}`, "SAS dataset", details),
        );
      }
      return null;
    }

    case SYMBOL_KINDS.FILENAME: {
      const fnEntry = symbolIndex
        .lookup(cursor.name)
        .find(e => e.kind === SYMBOL_KINDS.FILENAME);
      if (!fnEntry) return null;
      const fileName = path.basename(fnEntry.uri) || fnEntry.uri;
      const details = [`Declared in \`${fileName}\` at line ${fnEntry.range.start.line + 1}`];
      const refPath = includeGraph?.getFilerefPath(cursor.name, params.textDocument.uri);
      if (refPath) {
        details.unshift(`Path: \`${refPath}\``);
      }
      return buildHover(
        cursor.range,
        renderUserSymbolHover(`FILENAME ${fnEntry.name}`, "file reference", details),
      );
    }

    case SYMBOL_KINDS.IML_MODULE: {
      const modEntry = symbolIndex
        .lookup(cursor.name)
        .find(e => e.kind === SYMBOL_KINDS.IML_MODULE);
      if (!modEntry) return null;
      const fileName = path.basename(modEntry.uri) || modEntry.uri;
      return buildHover(
        cursor.range,
        renderUserSymbolHover(`START ${modEntry.name}`, "PROC IML module", [
          `Defined in \`${fileName}\` at line ${modEntry.range.start.line + 1}`,
        ]),
      );
    }

    case SYMBOL_KINDS.TEMPLATE: {
      const tmplEntry = symbolIndex
        .lookup(cursor.name)
        .find(e => e.kind === SYMBOL_KINDS.TEMPLATE);
      if (!tmplEntry) return null;
      const fileName = path.basename(tmplEntry.uri) || tmplEntry.uri;
      return buildHover(
        cursor.range,
        renderUserSymbolHover(`${tmplEntry.scope} ${tmplEntry.name}`, "PROC TEMPLATE definition", [
          `Defined in \`${fileName}\` at line ${tmplEntry.range.start.line + 1}`,
        ]),
      );
    }

    case SYMBOL_KINDS.MACRO_FUNCTION: {
      const upper = cursor.name.toUpperCase();
      const pub = data.pubsdataFunctions.get(`%${upper}`) ?? data.pubsdataFunctions.get(upper);
      const flatHelp =
        data.macroFunctions.get(`%${upper}`) ??
        data.macroFunctions.get(upper) ??
        data.autocallMacros.get(upper);
      if (!pub && !flatHelp) {
        const customMacro = customMacroRegistry.get(cursor.name);
        return customMacro ? renderCustomMacroHover(customMacro, cursor.range) : null;
      }
      const synthEntry: FunctionEntry = {
        name: `%${upper}`,
        params:
          pub?.syntax?.arguments?.map(a => ({
            name: a.name ?? "argument",
            type: a.type ?? a.dataTypes?.[0] ?? "any",
            required: a.optional === false,
          })) ?? [],
        returnType: "any",
        description: pub?.description ?? flatHelp ?? "",
      };
      return buildHover(cursor.range, renderFunctionHover(synthEntry, pub, "macro function"));
    }

    case SYMBOL_KINDS.FORMAT: {
      const stem = cursor.name.trim().toLowerCase().replace(/\d*(?:\.\d*)?\.?$/, "");
      const userFmt = symbolIndex
        .lookup(stem)
        .find(e => e.kind === SYMBOL_KINDS.FORMAT);
      if (userFmt) {
        const fileName = path.basename(userFmt.uri) || userFmt.uri;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(
            `${userFmt.name}.`,
            `custom PROC FORMAT ${userFmt.scope}`,
            [`Defined in \`${fileName}\` at line ${userFmt.range.start.line + 1}`],
          ),
        );
      }
      const hit = lookupFormatDoc(cursor.name, data);
      if (!hit) return null;
      return buildHover(
        cursor.range,
        renderFormatHover(cursor.name, hit.baseName, hit.help, hit.kindLabel),
      );
    }

    case SYMBOL_KINDS.STATEMENT:
    case SYMBOL_KINDS.KEYWORD: {
      const upper = normalizeNumberedStatement(cursor.name);
      if (cursor.contextStmt === "ODS") {
        const odsKey = upper.startsWith("ODS ") ? upper : `ODS ${upper}`;
        const normalizedOds =
          odsKey.startsWith("ODS TAGSETS.") && odsKey !== "ODS TAGSETS.RTF"
            ? "ODS MARKUP"
            : odsKey;
        const pubOds = data.pubsdataStatements.get(normalizedOds);
        if (pubOds) {
          return buildHover(cursor.range, renderStatementHover(pubOds));
        }
        const sdOds = data.serverDataProcedures.get("ODS")?.get(normalizedOds);
        if (sdOds) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdOds.name, description: sdOds.help }),
          );
        }
        if (upper.startsWith("TAGSETS.")) {
          const tsHelp = data.odsTagsets.get(upper.replace(/^TAGSETS\./, ""));
          if (tsHelp) {
            return buildHover(
              cursor.range,
              renderStatementHover({ name: `ODS ${upper}`, description: tsHelp }),
            );
          }
        }
      }
      if (
        cursor.contextProc === "STATGRAPH" ||
        cursor.contextProc === "DEFINE_TAGSET" ||
        cursor.contextProc === "DEFINE_EVENT"
      ) {
        const sdMap = data.serverDataProcedures.get(cursor.contextProc);
        const sdStmt = sdMap?.get(upper);
        if (sdStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: sdStmt.name, description: sdStmt.help }),
          );
        }
      }
      if (cursor.contextProc) {
        const pubProc = data.pubsdataProcedures.get(cursor.contextProc.toUpperCase());
        const procStmt = findPubsdataStatement(pubProc, upper);
        if (procStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover(procStmt, pubProc?.supportSiteInformation),
          );
        }
      }
      const stmt = data.pubsdataStatements.get(upper);
      if (stmt) {
        return buildHover(cursor.range, renderStatementHover(stmt));
      }
      const sdDataStmt =
        data.serverDataProcedures.get("DATA")?.get(upper) ??
        data.serverDataProcedures.get("MACRO")?.get(upper);
      if (sdDataStmt) {
        return buildHover(
          cursor.range,
          renderStatementHover({ name: sdDataStmt.name, description: sdDataStmt.help }),
        );
      }
      if (cursor.contextProc?.toUpperCase() === "IML") {
        const imlStmt = data.imlStatements.get(upper);
        if (imlStmt) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: upper, description: imlStmt }),
          );
        }
      }
      if (cursor.contextProc?.toUpperCase() === "DS2") {
        const ds2Kw = data.ds2Keywords.get(upper);
        if (ds2Kw) {
          return buildHover(
            cursor.range,
            renderStatementHover({ name: upper, description: ds2Kw }),
          );
        }
      }
      const flatStmtHelp =
        data.dataStepStatements.get(upper) ??
        data.globalStatements.get(upper) ??
        data.globalProcedureStatements.get(upper) ??
        data.macroStatements.get(upper) ??
        data.statisticsKeywords.get(upper) ??
        data.styleAttributes.get(upper)?.help ??
        data.styleElements.get(upper) ??
        data.styleLocations.get(upper);
      if (flatStmtHelp) {
        return buildHover(
          cursor.range,
          renderStatementHover({ name: upper, description: flatStmtHelp }),
        );
      }
      return null;
    }

    case SYMBOL_KINDS.MACRO: {
      const macroEntry = symbolIndex
        .lookup(cursor.name)
        .find(e => e.kind === SYMBOL_KINDS.MACRO);
      if (macroEntry) {
        const paramSig = (macroEntry.params ?? [])
          .map(p => (p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name))
          .join(", ");
        const fileName = macroEntry.uri.split("/").pop() ?? macroEntry.uri;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`%${macroEntry.name}(${paramSig})`, "macro definition", [
            `Defined in \`${fileName}\` at line ${macroEntry.range.start.line + 1}`,
          ]),
        );
      }
      const customMacro = customMacroRegistry.get(cursor.name);
      if (customMacro) {
        return renderCustomMacroHover(customMacro, cursor.range);
      }
      const macroUpper = cursor.name.toUpperCase();
      const autocallHelp =
        data.autocallMacros.get(macroUpper) ??
        data.armMacros.get(macroUpper) ??
        data.armMacros.get(`%${macroUpper}`);
      if (autocallHelp) {
        const label = data.armMacros.has(macroUpper) || data.armMacros.has(`%${macroUpper}`)
          ? "ARM macro"
          : "autocall macro";
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`%${macroUpper}`, label, [
            cleanDocText(autocallHelp),
          ]),
        );
      }
      return null;
    }

    case SYMBOL_KINDS.VARIABLE:
    case SYMBOL_KINDS.PARAMETER: {
      const resolved = resolveMacroVarInScope(tree.rootNode, cursorNode, cursor.name);
      if (resolved) {
        const fileName = path.basename(params.textDocument.uri) || params.textDocument.uri;
        const subtitle =
          resolved.kind === "parameter"
            ? `macro parameter (${resolved.scopeLabel})`
            : `macro variable (${resolved.scopeLabel})`;
        const details = [
          `Declared via \`${resolved.declaredVia}\` in \`${fileName}\` at line ${resolved.line + 1}`,
        ];
        if (resolved.defaultValue !== undefined) {
          details.push(`Default: \`${resolved.defaultValue}\``);
        }
        if (resolved.value !== undefined) {
          details.push(`Value: \`${resolved.value}\``);
        }
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${resolved.name}`, subtitle, details),
        );
      }

      const upper = cursor.name.toUpperCase();
      const autoEntry = AUTO_MACRO_VARS.find(v => v.name.toUpperCase() === upper);
      const autoDesc = autoEntry?.description || data.autoVariables.get(upper);
      if (autoEntry || autoDesc) {
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${autoEntry?.name ?? upper}`, "automatic macro variable", [
            autoDesc ? cleanDocText(autoDesc) : "",
          ]),
        );
      }

      const symEntry = symbolIndex
        .lookup(cursor.name)
        .find(e => e.kind === SYMBOL_KINDS.VARIABLE || e.kind === SYMBOL_KINDS.PARAMETER);
      if (symEntry) {
        const fileName = path.basename(symEntry.uri);
        const kindDesc =
          symEntry.kind === SYMBOL_KINDS.PARAMETER
            ? `macro parameter (macro: \`%${symEntry.scope}\`)`
            : `macro variable (scope: \`${symEntry.scope}\`)`;
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${symEntry.name}`, kindDesc, [
            `Declared in \`${fileName}\` at line ${symEntry.range.start.line + 1}`,
          ]),
        );
      }

      if (cursor.isExplicitMacroRef) {
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${cursor.name}`, "macro variable", [
            "No static declaration found in current file or workspace.",
          ]),
        );
      }
      return null;
    }

    case SYMBOL_KINDS.DATA_VARIABLE: {
      const info = resolveDataStepVariable(cursorNode, cursor.name);
      if (info) {
        const details: string[] = [];
        if (info.isFcmpParam) {
          details.push(`Parameter of \`${info.stepLabel}\``);
        }
        if (info.isArray && info.arrayDecl) {
          details.push(`Array: \`${info.arrayDecl}\``);
        }
        if (info.varType || info.length) {
          const typeStr = info.varType ?? "";
          const lenStr = info.length ? ` (\`${info.length}\`)` : "";
          details.push(`Type: ${typeStr}${lenStr}`.trim());
        }
        if (info.format) {
          details.push(`Format: \`${info.format}\``);
        }
        if (info.informat) {
          details.push(`Informat: \`${info.informat}\``);
        }
        if (info.label) {
          details.push(`Label: ${info.label}`);
        }
        if (info.retained) {
          details.push(
            `Retained${info.retainInitial ? ` (initial: \`${info.retainInitial}\`)` : ""}`,
          );
        }
        if (info.assignedLine !== undefined) {
          const exprPart = info.assignedExpr ? `: \`${info.assignedExpr}\`` : "";
          details.push(`Assigned at line ${info.assignedLine + 1} in \`${info.stepLabel}\`${exprPart}`);
        } else if (info.declaredLine !== undefined) {
          details.push(`Declared at line ${info.declaredLine + 1} in \`${info.stepLabel}\``);
        }
        const subtitle = info.isArray
          ? "DATA step array"
          : info.isFcmpParam
            ? "FCMP parameter"
            : "DATA step variable";
        return buildHover(
          cursor.range,
          renderUserSymbolHover(info.name, subtitle, details),
        );
      }

      if (datasetSchemaIndex) {
        const activeDs = datasetSchemaIndex.resolveActiveDatasetForNode(tree.rootNode, cursorNode);
        const col = activeDs
          ? datasetSchemaIndex.getColumn(activeDs.dataset, cursor.name, activeDs.library)
          : undefined;
        if (col) {
          const details: string[] = [];
          if (col.type || col.length) {
            details.push(`Type: ${col.type ?? ""}${col.length ? ` (\`${col.length}\`)` : ""}`.trim());
          }
          if (col.format) details.push(`Format: \`${col.format}\``);
          if (col.informat) details.push(`Informat: \`${col.informat}\``);
          if (col.label) details.push(`Label: ${col.label}`);
          const fileName = path.basename(col.uri) || col.uri;
          details.push(`From dataset \`${col.datasetKey}\` (\`${fileName}\`:${col.range.start.line + 1})`);
          return buildHover(
            cursor.range,
            renderUserSymbolHover(col.name, "dataset column", details),
          );
        }
      }
      return null;
    }

    default:
      return null;
  }
  });
}

function renderCustomMacroHover(
  customMacro: ReturnType<typeof customMacroRegistry.get> & object,
  range: ReturnType<typeof nodeToRange>,
): Hover {
  const paramSig = (customMacro.parameters ?? [])
    .map(p => (p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name))
    .join(", ");
  const details: string[] = [];
  if (customMacro.description) details.push(cleanDocText(customMacro.description));
  for (const p of customMacro.parameters ?? []) {
    details.push(
      `- \`${p.name}\`${p.defaultValue ? ` (default: \`${p.defaultValue}\`)` : ""}${p.description ? ` — ${p.description}` : ""}`,
    );
  }
  return buildHover(
    range,
    renderUserSymbolHover(`%${customMacro.name}(${paramSig})`, "custom macro", details),
  );
}

function renderFcmpEntryHover(
  entry: { name: string; scope: string; uri: string; range: { start: { line: number } }; params?: Array<{ name: string }> },
  range: ReturnType<typeof nodeToRange>,
): Hover {
  const paramsStr = (entry.params ?? []).map(p => p.name).join(", ");
  const fileName = path.basename(entry.uri) || entry.uri;
  return buildHover(
    range,
    renderUserSymbolHover(`${entry.name}(${paramsStr})`, `PROC FCMP ${entry.scope}`, [
      `Defined in \`${fileName}\` at line ${entry.range.start.line + 1}`,
    ]),
  );
}

function buildHover(range: ReturnType<typeof nodeToRange>, markdown: string): Hover {
  const contents: MarkupContent = toMarkup(markdown);
  return { contents, range };
}

function synthProc(name: string): ProcEntry {
  return { name: name.toUpperCase(), statements: [], description: "" };
}

function synthFunction(name: string): FunctionEntry {
  return { name: name.toUpperCase(), params: [], returnType: "any", description: "" };
}

const COMMON_PROC_OPTIONS: Record<string, { help: string; label: string }> = {
  "DATA=": {
    help: "Specifies the input SAS data set (or view) that the procedure reads. May be a one-level name (e.g. `mydata`) or a two-level `library.dataset` reference; macro variable references (`&ds`) are allowed.",
    label: "PROC option",
  },
  "OUT=": {
    help: "Specifies the name of the output SAS data set that the procedure creates.",
    label: "PROC option",
  },
};
