/**
 * Hover documentation handler.
 */

import type { Hover, HoverParams, MarkupContent } from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import path from "node:path";
import { SymbolIndex } from "./symbol-index.js";
import { SYMBOL_KINDS } from "./analysis/node-types.js";
import { identifyCursorSymbol } from "./analysis/cursor-symbol.js";
import { nodeToRange } from "./utils/position.js";
import {
  PROC_CATALOG,
  FUNCTION_CATALOG,
  AUTO_MACRO_VARS,
} from "./catalogs.js";
import {
  loadCatalogData,
  type FunctionEntry,
  type LoadedCatalogData,
  type ProcEntry,
  type PubsdataArg,
  type PubsdataProcedureFile,
} from "./catalog-provider.js";
import {
  toMarkup,
  renderFunctionHover,
  renderProcHover,
  renderStatementHover,
  renderOptionHover,
  renderFormatHover,
  renderUserSymbolHover,
} from "./doc-renderer.js";

/** Recursively search pubsdata option/argument trees for an option key match. */
function findProcArg(args: PubsdataArg[] | undefined, optionUpper: string): PubsdataArg | undefined {
  if (!args) return undefined;
  for (const arg of args) {
    const clean = (arg.name ?? "").replace(/=+$/, "").toUpperCase();
    if (clean === optionUpper && !arg.placeholder) {
      return arg;
    }
    const nested = findProcArg(arg.arguments, optionUpper);
    if (nested) return nested;
  }
  return undefined;
}

/** Look up option documentation inside a specific PROC's pubsdata schema. */
function findPerProcOption(
  pubProc: PubsdataProcedureFile,
  optionName: string,
): { name: string; help: string } | undefined {
  const upper = optionName.replace(/=+$/, "").toUpperCase();
  const stmts = pubProc.statements ?? [];
  const sorted = [
    ...stmts.filter(s => /^PROC\b/i.test(s.name ?? "")),
    ...stmts.filter(s => !/^PROC\b/i.test(s.name ?? "")),
  ];
  for (const stmt of sorted) {
    const hit = findProcArg(stmt.arguments, upper);
    if (hit) {
      const help = hit.description ?? hit.help ?? "";
      if (help || hit.name) {
        return {
          name: hit.name ?? `${upper}=`,
          help: help || `Option for ${stmt.name ?? `PROC ${pubProc.name ?? ""}`}`,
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
  parser: Parser,
): Hover | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const tree = parser.parse(doc.getText());
  if (!tree) return null;

  const cursor = identifyCursorSymbol(
    params.position,
    doc,
    tree.rootNode,
    symbolIndex,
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
      return null;
    }

    case SYMBOL_KINDS.OPTION: {
      const upper = cursor.name.toUpperCase();
      if (cursor.contextProc) {
        const pubProc = data.pubsdataProcedures.get(cursor.contextProc.toUpperCase());
        if (pubProc) {
          const perProc = findPerProcOption(pubProc, cursor.name);
          if (perProc) {
            return buildHover(
              cursor.range,
              renderOptionHover(perProc.name, perProc.help, `PROC ${cursor.contextProc.toUpperCase()} option`),
            );
          }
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

      const fallback = COMMON_PROC_OPTIONS[key];
      if (fallback) {
        return buildHover(cursor.range, renderOptionHover(key, fallback.help, fallback.label));
      }
      return null;
    }

    case SYMBOL_KINDS.MACRO_FUNCTION: {
      const upper = cursor.name.toUpperCase();
      const pub = data.pubsdataFunctions.get(`%${upper}`) ?? data.pubsdataFunctions.get(upper);
      const flatHelp =
        data.macroFunctions.get(`%${upper}`) ??
        data.macroFunctions.get(upper) ??
        data.autocallMacros.get(upper);
      if (!pub && !flatHelp) return null;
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
      const hit = lookupFormatDoc(cursor.name, data);
      if (!hit) return null;
      return buildHover(
        cursor.range,
        renderFormatHover(cursor.name, hit.baseName, hit.help, hit.kindLabel),
      );
    }

    case SYMBOL_KINDS.STATEMENT:
    case SYMBOL_KINDS.KEYWORD: {
      const upper = cursor.name.toUpperCase();
      if (cursor.contextProc) {
        const pubProc = data.pubsdataProcedures.get(cursor.contextProc.toUpperCase());
        const procStmt = pubProc?.statements?.find(s => (s.name ?? "").toUpperCase() === upper);
        if (procStmt) {
          return buildHover(cursor.range, renderStatementHover(procStmt));
        }
      }
      const stmt = data.pubsdataStatements.get(upper);
      if (stmt) {
        return buildHover(cursor.range, renderStatementHover(stmt));
      }
      const flatStmtHelp =
        data.dataStepStatements.get(upper) ??
        data.globalStatements.get(upper) ??
        data.macroStatements.get(upper);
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
      const autocallHelp = data.autocallMacros.get(cursor.name.toUpperCase());
      if (autocallHelp) {
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`%${cursor.name.toUpperCase()}`, "autocall macro", [autocallHelp]),
        );
      }
      return null;
    }

    case SYMBOL_KINDS.VARIABLE:
    case SYMBOL_KINDS.PARAMETER: {
      const upper = cursor.name.toUpperCase();
      const autoEntry = AUTO_MACRO_VARS.find(v => v.name.toUpperCase() === upper);
      const autoDesc = autoEntry?.description || data.autoVariables.get(upper);
      if (autoEntry || autoDesc) {
        return buildHover(
          cursor.range,
          renderUserSymbolHover(`&${autoEntry?.name ?? upper}`, "automatic macro variable", [
            autoDesc ?? "",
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
      return null;
    }

    default:
      return null;
  }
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
