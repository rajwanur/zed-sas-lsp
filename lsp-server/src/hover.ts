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
