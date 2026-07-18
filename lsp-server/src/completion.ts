import {
  CompletionParams,
  CompletionItem,
  CompletionItemKind,
  CompletionTriggerKind,
} from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { SymbolIndex } from "./symbol-index.js";
import { SYMBOL_KINDS } from "./analysis/node-types.js";
import {
  SAS_KEYWORDS,
  PROC_CATALOG,
  FUNCTION_CATALOG,
  AUTO_MACRO_VARS,
} from "./catalogs.js";
// Phase 2: formatFunctionDoc extracted to the shared doc-renderer module so
// hover (2A) can reuse it. The FunctionEntry type is no longer needed here.
import { formatFunctionDoc } from "./doc-renderer.js";
// Phase 2 (2B): zone-based completion. Zones are derived from CST containment
// via the shared cursor-symbol module, and zone-relevant catalog slices come
// from the adopted JSON via catalog-provider.
import { loadCatalogData } from "./catalog-provider.js";
import {
  getAncestorsAtPosition,
} from "./analysis/ast-helpers.js";
import { classifyZone, type Zone } from "./analysis/cursor-symbol.js";

/**
 * Per COMP-01, COMP-02, COMP-04: Completion handler that routes by trigger character.
 * Per D-01: & -> macro vars, . -> datasets, ( -> null (signature help),
 *           default -> keywords/PROCs/functions filtered by zone (2B).
 */
export function handleCompletion(
  params: CompletionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser
): CompletionItem[] | null {
  const triggerKind = params.context?.triggerKind;
  const triggerChar = params.context?.triggerCharacter;

  // Per RESEARCH Pitfall 1: let signature help handle "(" trigger
  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "(") {
    return null;
  }

  // & trigger: macro variable completions (COMP-02)
  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "&") {
    return getMacroVariableCompletions(symbolIndex);
  }

  // . trigger: dataset completions (COMP-04)
  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === ".") {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return null;
    return getDatasetCompletions(doc, params.position, symbolIndex);
  }

  // Default (Invoked/typing): classify the cursor's zone from CST ancestors
  // and offer completions filtered by zone (2B).
  const zone = computeZone(documents, params, parser);
  return getDefaultCompletions(zone);
}

/**
 * Compute the cursor's zone by parsing the document and walking the ancestor
 * chain. Returns "global" when the document can't be loaded or parsed (safe
 * fallback — offers the full unfiltered completion set).
 */
function computeZone(
  documents: TextDocuments<TextDocument>,
  params: CompletionParams,
  parser: Parser,
): Zone {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return "global";
  const tree = parser.parse(doc.getText());
  if (!tree) return "global";
  const ancestors = getAncestorsAtPosition(
    tree.rootNode,
    params.position.line,
    params.position.character,
  );
  return classifyZone(ancestors);
}

/**
 * Per D-02: resolve handler adds detail and documentation to completion items.
 */
export function handleResolve(item: CompletionItem): CompletionItem {
  const data = item.data as { type?: string; name?: string } | undefined;

  if (data?.type === "function" && data.name) {
    const entry = FUNCTION_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = entry.description;
      item.documentation = formatFunctionDoc(entry);
    }
  } else if (data?.type === "proc" && data.name) {
    const entry = PROC_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = entry.description;
    }
  } else if (!data?.type && item.label) {
    // Fallback: search catalogs by label
    const upper = item.label.toUpperCase();
    if (PROC_CATALOG[upper]) {
      item.detail = PROC_CATALOG[upper].description;
      item.data = { type: "proc", name: upper };
    } else if (FUNCTION_CATALOG[upper]) {
      const entry = FUNCTION_CATALOG[upper];
      item.detail = entry.description;
      item.documentation = formatFunctionDoc(entry);
      item.data = { type: "function", name: upper };
    }
  }

  return item;
}

function getMacroVariableCompletions(symbolIndex: SymbolIndex): CompletionItem[] {
  const items: CompletionItem[] = [];

  // Workspace %LET variables from SymbolIndex
  // Scan all entries for variable kinds
  const seen = new Set<string>();
  // Access the private symbols map indirectly by scanning known %LET patterns
  // Instead, we'll iterate over all indexed files' symbols
  for (const varName of getAllVariableNames(symbolIndex)) {
    if (seen.has(varName.toLowerCase())) continue;
    seen.add(varName.toLowerCase());
    const entries = symbolIndex.lookup(varName);
    const varEntry = entries.find(e => e.kind === SYMBOL_KINDS.VARIABLE);
    if (varEntry) {
      const detail = `${varEntry.uri}:${varEntry.range.start.line + 1}`;
      items.push({
        label: varEntry.name,
        kind: CompletionItemKind.Variable,
        detail,
        data: { type: "variable", name: varEntry.name },
      });
    }
  }

  // Automatic macro variables (COMP-02)
  for (const autoVar of AUTO_MACRO_VARS) {
    if (seen.has(autoVar.name.toLowerCase())) continue;
    seen.add(autoVar.name.toLowerCase());
    items.push({
      label: autoVar.name,
      kind: CompletionItemKind.Variable,
      detail: "(automatic)",
      data: { type: "variable", name: autoVar.name },
    });
  }

  return items;
}

/**
 * Extract all unique variable names from the symbol index.
 */
function getAllVariableNames(symbolIndex: SymbolIndex): string[] {
  const names: string[] = [];
  const symbolsMap = (symbolIndex as any).symbols as Map<string, any[]>;
  if (symbolsMap) {
    for (const [, entries] of symbolsMap) {
      for (const entry of entries) {
        if (entry.kind === SYMBOL_KINDS.VARIABLE) {
          names.push(entry.name);
        }
      }
    }
  }
  return names;
}

function getDatasetCompletions(
  doc: TextDocument,
  position: { line: number; character: number },
  symbolIndex: SymbolIndex
): CompletionItem[] {
  const lineText = getLineText(doc, position);
  const libRef = extractLibraryRefBeforeDot(lineText, position.character);

  const items: CompletionItem[] = [];
  const seen = new Set<string>();

  if (libRef) {
    // Get datasets scoped to this library
    const datasets = getAllDatasetEntries(symbolIndex);
    for (const ds of datasets) {
      if (ds.scope.toLowerCase() === libRef.toLowerCase()) {
        if (seen.has(ds.name.toLowerCase())) continue;
        seen.add(ds.name.toLowerCase());
        items.push({
          label: ds.name,
          kind: CompletionItemKind.Reference,
          detail: `Library: ${ds.scope}`,
          data: { type: "dataset", name: ds.name },
        });
      }
    }
  }

  // Per D-11: fallback to all workspace datasets if no library-specific ones found
  if (items.length === 0) {
    const datasets = getAllDatasetEntries(symbolIndex);
    for (const ds of datasets) {
      if (seen.has(ds.name.toLowerCase())) continue;
      seen.add(ds.name.toLowerCase());
      items.push({
        label: ds.name,
        kind: CompletionItemKind.Reference,
        detail: `Library: ${ds.scope}`,
        data: { type: "dataset", name: ds.name },
      });
    }
  }

  return items;
}

/**
 * Per COMP-01 + Phase 2 (2B): build the default completion set, filtered by
 * the cursor's zone.
 *
 * - global: keywords + PROCs + functions (the original unfiltered behavior —
 *   this is also the fallback, so existing completion tests at top level stay
 *   valid).
 * - data: DATA-step statements (SET/MERGE/KEEP/...) + functions + a small set
 *   of always-relevant keywords. PROCs omitted (you don't start a PROC inside
 *   a DATA step).
 * - proc: PROC-specific statements + options from the adopted data catalogs +
 *   functions. PROCs omitted mid-step.
 * - macro: macro statements + macro functions from the adopted JSON.
 */
function getDefaultCompletions(zone: Zone): CompletionItem[] {
  const items: CompletionItem[] = [];

  // Keywords — global offers all; data/macro offer a context-relevant subset
  // plus the full set is deliberately NOT pruned away (users do sometimes type
  // RUN/END across zones), but the ordering surfaces zone-relevant ones first.
  if (zone === "global" || zone === "data" || zone === "proc") {
    for (const kw of SAS_KEYWORDS) {
      items.push({
        label: kw,
        kind: CompletionItemKind.Keyword,
        data: { type: "keyword", name: kw },
      });
    }
  }

  // PROC names — offered at global scope (where you start a PROC) and inside
  // macro bodies (macros often wrap PROCs). Omitted inside DATA/PROC steps
  // where starting a new PROC is not meaningful mid-statement.
  if (zone === "global" || zone === "macro") {
    for (const [name] of Object.entries(PROC_CATALOG)) {
      items.push({
        label: name,
        kind: CompletionItemKind.Class,
        data: { type: "proc", name },
      });
    }
  }

  // Functions — offered everywhere (function calls appear in all zones).
  for (const [name, entry] of Object.entries(FUNCTION_CATALOG)) {
    const paramPreview = entry.params.map(p => p.name).join(", ");
    items.push({
      label: name,
      kind: CompletionItemKind.Function,
      detail: `${name}(${paramPreview})`,
      data: { type: "function", name },
    });
  }

  // Zone-specific statement completions from the adopted JSON catalogs.
  appendZoneStatements(items, zone);

  return items;
}

/**
 * Append zone-specific statement/keyword completions sourced from the adopted
 * server/data JSON (DATA-step statements, macro statements/functions, SQL
 * keywords). These appear as CompletionItemKind.Keyword items with
 * data.type "statement" so hover/resolve can later look them up.
 */
function appendZoneStatements(items: CompletionItem[], zone: Zone): void {
  const data = loadCatalogData();
  const sources: Array<{ map: Map<string, string>; label: string }> = [];
  if (zone === "data") {
    sources.push({ map: data.dataStepStatements, label: "data-step statement" });
  } else if (zone === "macro") {
    sources.push({ map: data.macroStatements, label: "macro statement" });
    sources.push({ map: data.macroFunctions, label: "macro function" });
  } else if (zone === "proc") {
    sources.push({ map: data.sqlKeywords, label: "SQL keyword" });
  }
  for (const { map } of sources) {
    for (const name of map.keys()) {
      items.push({
        label: name,
        kind: CompletionItemKind.Keyword,
        data: { type: "statement", name },
      });
    }
  }
}

function getLineText(doc: TextDocument, position: { line: number; character: number }): string {
  return doc.getText({
    start: { line: position.line, character: 0 },
    end: { line: position.line, character: 9999 },
  });
}

/**
 * Per RESEARCH Pitfall 5: find identifier immediately before the dot position.
 * Only activate if preceding text looks like a library reference (identifier chars).
 */
function extractLibraryRefBeforeDot(lineText: string, dotChar: number): string | null {
  // Walk backward from dotChar - 1, collecting identifier chars
  let i = dotChar - 1;
  let id = "";
  while (i >= 0 && /[a-zA-Z0-9_]/.test(lineText[i])) {
    id = lineText[i] + id;
    i--;
  }
  return id.length > 0 ? id : null;
}

/**
 * Get all dataset entries from the symbol index.
 * Uses a practical approach since SymbolIndex doesn't expose iteration.
 */
function getAllDatasetEntries(symbolIndex: SymbolIndex): Array<{ name: string; scope: string }> {
  // Access the internal symbols map via (symbolIndex as any)
  const entries: Array<{ name: string; scope: string }> = [];
  const symbolsMap = (symbolIndex as any).symbols as Map<string, any[]>;
  if (symbolsMap) {
    for (const [, symbolEntries] of symbolsMap) {
      for (const entry of symbolEntries) {
        if (entry.kind === SYMBOL_KINDS.DATASET) {
          entries.push({ name: entry.name, scope: entry.scope });
        }
      }
    }
  }
  return entries;
}
