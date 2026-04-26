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
  type FunctionEntry,
} from "./catalogs.js";

/**
 * Per COMP-01, COMP-02, COMP-04: Completion handler that routes by trigger character.
 * Per D-01: & -> macro vars, . -> datasets, ( -> null (signature help), default -> keywords/PROCs/functions
 */
export function handleCompletion(
  params: CompletionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  _parser: Parser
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

  // Default (Invoked/typing): keywords + PROCs + functions (COMP-01)
  return getDefaultCompletions();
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

function getDefaultCompletions(): CompletionItem[] {
  const items: CompletionItem[] = [];

  // SAS Keywords
  for (const kw of SAS_KEYWORDS) {
    items.push({
      label: kw,
      kind: CompletionItemKind.Keyword,
      data: { type: "keyword", name: kw },
    });
  }

  // PROC Catalog entries (D-05: mapped to Class)
  for (const [name, entry] of Object.entries(PROC_CATALOG)) {
    items.push({
      label: name,
      kind: CompletionItemKind.Class,
      data: { type: "proc", name },
    });
  }

  // Function Catalog entries
  for (const [name, entry] of Object.entries(FUNCTION_CATALOG)) {
    const paramPreview = entry.params.map(p => p.name).join(", ");
    items.push({
      label: name,
      kind: CompletionItemKind.Function,
      detail: `${name}(${paramPreview})`,
      data: { type: "function", name },
    });
  }

  return items;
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

function formatFunctionDoc(entry: FunctionEntry): string {
  const params = entry.params
    .map(p => `${p.name}: ${p.type}${p.required ? "" : " (optional)"}`)
    .join("\n");
  return `${entry.description}\n\nParameters:\n${params}\n\nReturns: ${entry.returnType}`;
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
