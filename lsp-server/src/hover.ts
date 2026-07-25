/**
 * Hover documentation handler (Phase 2, feature 2A).
 *
 * On hover, identifies the token under the cursor via the shared
 * `identifyCursorSymbol` (reusing the same CST-walking logic navigation
 * uses), classifies it, looks up the matching entry in the merged catalog +
 * adopted pubsdata docs, and renders Markdown documentation.
 *
 * Unknown identifiers return null (no false hover) per the spec.
 *
 * Registered in server.ts alongside the other capability handlers.
 */

import type { Hover, HoverParams, MarkupContent } from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { SymbolIndex } from "./symbol-index.js";
import { SYMBOL_KINDS } from "./analysis/node-types.js";
import { identifyCursorSymbol } from "./analysis/cursor-symbol.js";
import { nodeToRange } from "./utils/position.js";
import {
  PROC_CATALOG,
  FUNCTION_CATALOG,
} from "./catalogs.js";
import {
  loadCatalogData,
  type FunctionEntry,
  type ProcEntry,
} from "./catalog-provider.js";
import {
  toMarkup,
  renderFunctionHover,
  renderProcHover,
  renderStatementHover,
  renderOptionHover,
} from "./doc-renderer.js";

/**
 * Per HOV-01: textDocument/hover handler.
 *
 * Returns Hover with MarkdownContent for PROC/function/macro-function/statement
 * tokens that resolve in the catalog; returns null for unknown identifiers and
 * for navigation-only symbol kinds (macro/variable/parameter) that have no
 * catalog documentation (hover on those is not useful — they have no docs).
 */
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
      const entry: ProcEntry | undefined = PROC_CATALOG[cursor.name.toUpperCase()];
      const pub = data.pubsdataProcedures.get(cursor.name.toUpperCase());
      if (!entry && !pub) return null;
      return buildHover(cursor.range, renderProcHover(entry ?? synthProc(cursor.name), pub));
    }

    case SYMBOL_KINDS.FUNCTION: {
      const entry: FunctionEntry | undefined = FUNCTION_CATALOG[cursor.name.toUpperCase()];
      const pub = data.pubsdataFunctions.get(cursor.name.toUpperCase());
      if (!entry && !pub) return null;
      return buildHover(
        cursor.range,
        renderFunctionHover(entry ?? synthFunction(cursor.name), pub),
      );
    }

    case SYMBOL_KINDS.OPTION: {
      // Option keyword inside a proc_option / data_set_option context (data=,
      // out=, keep=, where=, ...). The option catalogs are keyed UPPER-CASE with
      // a trailing '=' (e.g. "KEEP=", "WHERE="), so normalize the cursor name.
      const key = `${cursor.name.toUpperCase()}=`;
      const stepOpt = data.dataStepOptions.get(key);
      const setOpt = data.dataSetOptions.get(key);
      if (stepOpt || setOpt) {
        const help = stepOpt ?? setOpt ?? "";
        const label = stepOpt ? "DATA step option" : "data set option";
        return buildHover(cursor.range, renderOptionHover(key, help, label));
      }
      // The common PROC options `data=` / `out=` are not in the option catalogs
      // (they are PROC-statement options documented per-procedure, not in the
      // flat option lists). Provide a focused fallback so hovering them is
      // useful instead of silently showing nothing or the wrong PROC doc.
      const fallback = COMMON_PROC_OPTIONS[key];
      if (fallback) {
        return buildHover(cursor.range, renderOptionHover(key, fallback.help, fallback.label));
      }
      return null;
    }

    case SYMBOL_KINDS.MACRO_FUNCTION: {
      // Macro functions live in pubsdata (base.json is plain functions; macro
      // functions are in macro.json) and the flat SASMacroFunctions catalog.
      const pub = data.pubsdataFunctions.get(cursor.name.toUpperCase());
      const flatHelp = data.macroFunctions.get(cursor.name.toUpperCase());
      if (!pub && !flatHelp) return null;
      const synthEntry: FunctionEntry = {
        name: cursor.name,
        params: pub?.syntax?.arguments?.map(a => ({
          name: a.name ?? "argument",
          type: a.type ?? a.dataTypes?.[0] ?? "any",
          required: a.optional === false,
        })) ?? [],
        returnType: "any",
        description: pub?.description ?? flatHelp ?? "",
      };
      return buildHover(cursor.range, renderFunctionHover(synthEntry, pub));
    }

    case SYMBOL_KINDS.STATEMENT:
    case SYMBOL_KINDS.KEYWORD: {
      // Statements/keywords may have pubsdata documentation. Try the
      // statements index first (covers DATA-step, global, macro, standalone).
      const stmt = data.pubsdataStatements.get(cursor.name.toUpperCase());
      if (stmt) {
        return buildHover(cursor.range, renderStatementHover(stmt));
      }
      // Keywords without a pubsdata entry get no hover (avoid noise).
      return null;
    }

    default:
      // MACRO / VARIABLE / PARAMETER: no catalog documentation to show.
      // (Navigation already covers go-to-definition for these.)
      return null;
  }
}

/** Wrap rendered markdown + range into an LSP Hover. */
function buildHover(range: ReturnType<typeof nodeToRange>, markdown: string): Hover {
  const contents: MarkupContent = toMarkup(markdown);
  return { contents, range };
}

/** Synthesize a minimal ProcEntry when only pubsdata has the entry. */
function synthProc(name: string): ProcEntry {
  return { name: name.toUpperCase(), statements: [], description: "" };
}

/** Synthesize a minimal FunctionEntry when only pubsdata has the entry. */
function synthFunction(name: string): FunctionEntry {
  return { name: name.toUpperCase(), params: [], returnType: "any", description: "" };
}

/**
 * Fallback documentation for the most common PROC-statement options that are NOT
 * in the flat SASDataStepOptions / SASDataSetOptions catalogs (those lists cover
 * DATA-step and data-set options like KEEP=/WHERE=/RENAME=, not the PROC-level
 * DATA=/OUT= which are documented per-procedure in pubsdata). These short
 * descriptions make hovering `data=`/`out=` useful without showing the wrong
 * PROC documentation (the original bug).
 */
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
