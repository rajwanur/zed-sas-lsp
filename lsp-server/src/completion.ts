import {
  CompletionParams,
  CompletionItem,
  CompletionItemKind,
  CompletionTriggerKind,
} from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { SymbolIndex } from "./symbol-index.js";
import { NODE_TYPES, SYMBOL_KINDS } from "./analysis/node-types.js";
import {
  SAS_KEYWORDS,
  PROC_CATALOG,
  FUNCTION_CATALOG,
  AUTO_MACRO_VARS,
} from "./catalogs.js";
import { cleanDocText, cleanSyntaxHelp, formatFunctionDoc } from "./doc-renderer.js";
import { loadCatalogData } from "./catalog-provider.js";
import { getAncestorsAtPosition } from "./analysis/ast-helpers.js";
import { classifyZone, type Zone } from "./analysis/cursor-symbol.js";

const MACRO_DIRECTIVE_COMPLETIONS = [
  "macro", "mend", "let", "local", "global", "put",
  "do", "end", "to", "by", "while", "until",
  "if", "then", "else", "goto", "return", "abort", "symdel", "include",
];

/**
 * Completion handler routing by trigger character:
 * `&` -> macro vars, `%` -> user macros + directives + macro functions,
 * `.` -> datasets, `(` -> null (defer to signature help), default -> zone-filtered.
 */
export function handleCompletion(
  params: CompletionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parser: Parser,
): CompletionItem[] | null {
  const triggerKind = params.context?.triggerKind;
  const triggerChar = params.context?.triggerCharacter;

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "(") {
    return null;
  }

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "&") {
    return getMacroVariableCompletions(symbolIndex);
  }

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "%") {
    return getMacroCompletions(symbolIndex);
  }

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === ".") {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return null;
    return getDatasetCompletions(doc, params.position, symbolIndex);
  }

  const { zone, procName } = computeZoneAndProc(documents, params, parser);
  return getDefaultCompletions(zone, procName);
}

function computeZoneAndProc(
  documents: TextDocuments<TextDocument>,
  params: CompletionParams,
  parser: Parser,
): { zone: Zone; procName?: string } {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return { zone: "global" };
  const tree = parser.parse(doc.getText());
  if (!tree) return { zone: "global" };
  const ancestors = getAncestorsAtPosition(
    tree.rootNode,
    params.position.line,
    params.position.character,
  );
  const zone = classifyZone(ancestors);
  let procName: string | undefined;
  if (zone === "proc") {
    const procStep = ancestors.find(n => n.type === NODE_TYPES.proc_generic_step);
    procName = procStep?.childForFieldName("name")?.text;
  }
  return { zone, procName };
}

export function handleResolve(item: CompletionItem): CompletionItem {
  const data = item.data as { type?: string; name?: string } | undefined;

  if (data?.type === "function" && data.name) {
    const entry = FUNCTION_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = cleanDocText(entry.description);
      item.documentation = formatFunctionDoc(entry);
    }
  } else if (data?.type === "proc" && data.name) {
    const entry = PROC_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = cleanDocText(entry.description);
    }
  } else if (data?.type === "macro_function" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const pub = catalogData.pubsdataFunctions.get(key) ?? catalogData.pubsdataFunctions.get(`%${key}`);
    const help = catalogData.macroFunctions.get(key) ?? catalogData.macroFunctions.get(`%${key}`);
    if (pub?.description || help) {
      item.detail = cleanDocText(pub?.description ?? help ?? "");
      item.documentation = pub?.syntax?.help
        ? cleanSyntaxHelp(pub.syntax.help)
        : cleanDocText(help ?? "");
    }
  } else if (data?.type === "statement" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const pubStmt = catalogData.pubsdataStatements.get(key);
    const flat =
      catalogData.dataStepStatements.get(key) ??
      catalogData.globalStatements.get(key) ??
      catalogData.macroStatements.get(key);
    if (pubStmt?.description || flat) {
      item.detail = cleanDocText(pubStmt?.description ?? flat ?? "");
      item.documentation = pubStmt?.help
        ? cleanSyntaxHelp(pubStmt.help)
        : cleanDocText(flat ?? "");
    }
  } else if (!data?.type && item.label) {
    const upper = item.label.toUpperCase();
    if (PROC_CATALOG[upper]) {
      item.detail = cleanDocText(PROC_CATALOG[upper].description);
      item.data = { type: "proc", name: upper };
    } else if (FUNCTION_CATALOG[upper]) {
      const entry = FUNCTION_CATALOG[upper];
      item.detail = cleanDocText(entry.description);
      item.documentation = formatFunctionDoc(entry);
      item.data = { type: "function", name: upper };
    }
  }

  return item;
}

function getMacroCompletions(symbolIndex: SymbolIndex): CompletionItem[] {
  const items: CompletionItem[] = [];
  const seen = new Set<string>();
  const data = loadCatalogData();

  // 1. Workspace user-defined macros
  for (const entry of symbolIndex.getSymbolsByKind(SYMBOL_KINDS.MACRO)) {
    const lower = entry.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const sig = (entry.params ?? [])
      .map(p => (p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name))
      .join(", ");
    items.push({
      label: entry.name,
      kind: CompletionItemKind.Function,
      detail: `%${entry.name}(${sig}) — ${entry.uri}:${entry.range.start.line + 1}`,
      data: { type: "macro", name: entry.name },
    });
  }

  // 2. Macro directives (%macro, %let, %do, ...)
  for (const dir of MACRO_DIRECTIVE_COMPLETIONS) {
    if (seen.has(dir)) continue;
    seen.add(dir);
    items.push({
      label: dir,
      kind: CompletionItemKind.Keyword,
      detail: data.macroStatements.get(`%${dir.toUpperCase()}`) ?? "Macro directive",
      data: { type: "statement", name: `%${dir.toUpperCase()}` },
    });
  }

  // 3. Built-in macro functions (%sysfunc, %scan, %bquote, ...)
  for (const [key, help] of data.macroFunctions.entries()) {
    const clean = key.replace(/^%+/, "");
    const lower = clean.toLowerCase();
    if (!clean || seen.has(lower)) continue;
    seen.add(lower);
    items.push({
      label: clean,
      kind: CompletionItemKind.Function,
      detail: help,
      data: { type: "macro_function", name: key },
    });
  }

  return items;
}

function getMacroVariableCompletions(symbolIndex: SymbolIndex): CompletionItem[] {
  const items: CompletionItem[] = [];
  const seen = new Set<string>();

  for (const varEntry of [
    ...symbolIndex.getSymbolsByKind(SYMBOL_KINDS.VARIABLE),
    ...symbolIndex.getSymbolsByKind(SYMBOL_KINDS.PARAMETER),
  ]) {
    const lower = varEntry.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const detail = `${varEntry.uri}:${varEntry.range.start.line + 1}`;
    items.push({
      label: varEntry.name,
      kind: CompletionItemKind.Variable,
      detail,
      data: { type: "variable", name: varEntry.name },
    });
  }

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

function getDatasetCompletions(
  doc: TextDocument,
  position: { line: number; character: number },
  symbolIndex: SymbolIndex,
): CompletionItem[] {
  const lineText = getLineText(doc, position);
  const libRef = extractLibraryRefBeforeDot(lineText, position.character);

  const items: CompletionItem[] = [];
  const seen = new Set<string>();
  const datasets = symbolIndex.getSymbolsByKind(SYMBOL_KINDS.DATASET);

  if (libRef) {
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

  if (items.length === 0) {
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

function getDefaultCompletions(zone: Zone, procName?: string): CompletionItem[] {
  const items: CompletionItem[] = [];

  if (zone === "global" || zone === "data" || zone === "proc") {
    for (const kw of SAS_KEYWORDS) {
      items.push({
        label: kw,
        kind: CompletionItemKind.Keyword,
        data: { type: "keyword", name: kw },
      });
    }
  }

  if (zone === "global" || zone === "macro") {
    for (const [name] of Object.entries(PROC_CATALOG)) {
      items.push({
        label: name,
        kind: CompletionItemKind.Class,
        data: { type: "proc", name },
      });
    }
  }

  for (const [name, entry] of Object.entries(FUNCTION_CATALOG)) {
    const paramPreview = entry.params.map(p => p.name).join(", ");
    items.push({
      label: name,
      kind: CompletionItemKind.Function,
      detail: `${name}(${paramPreview})`,
      data: { type: "function", name },
    });
  }

  appendZoneStatements(items, zone, procName);
  return items;
}

function appendZoneStatements(items: CompletionItem[], zone: Zone, procName?: string): void {
  const data = loadCatalogData();
  const byKey = new Map<string, CompletionItem>();
  for (const item of items) {
    byKey.set(`${item.kind}:${item.label.toUpperCase()}`, item);
  }

  const addItem = (item: CompletionItem): void => {
    const key = `${item.kind}:${item.label.toUpperCase()}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.data = item.data;
      if (item.detail && !existing.detail) existing.detail = item.detail;
      return;
    }
    byKey.set(key, item);
    items.push(item);
  };

  if (zone === "data") {
    for (const name of data.dataStepStatements.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.Keyword,
        data: { type: "statement", name },
      });
    }
  } else if (zone === "macro") {
    for (const name of data.macroStatements.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.Keyword,
        data: { type: "statement", name },
      });
    }
    for (const name of data.macroFunctions.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.Keyword,
        data: { type: "macro_function", name },
      });
    }
  } else if (zone === "proc") {
    const procUpper = procName?.toUpperCase();
    if (procUpper) {
      const pubProc = data.pubsdataProcedures.get(procUpper);
      if (pubProc?.statements) {
        for (const stmt of pubProc.statements) {
          if (stmt.name && !/^PROC\b/i.test(stmt.name)) {
            addItem({
              label: stmt.name,
              kind: CompletionItemKind.Keyword,
              detail: stmt.description ? cleanDocText(stmt.description) : undefined,
              data: { type: "statement", name: stmt.name },
            });
          }
          if (stmt.name && /^PROC\b/i.test(stmt.name) && stmt.arguments) {
            for (const arg of stmt.arguments) {
              if (arg.name && !arg.placeholder) {
                addItem({
                  label: arg.name,
                  kind: CompletionItemKind.Property,
                  detail: arg.description ? cleanDocText(arg.description) : undefined,
                  data: { type: "option", name: arg.name },
                });
              }
            }
          }
        }
      }
    }
    if (!procUpper || procUpper === "SQL") {
      for (const name of data.sqlKeywords.keys()) {
        addItem({
          label: name,
          kind: CompletionItemKind.Keyword,
          data: { type: "statement", name },
        });
      }
    }
  }
}

function getLineText(doc: TextDocument, position: { line: number; character: number }): string {
  return doc.getText({
    start: { line: position.line, character: 0 },
    end: { line: position.line, character: 9999 },
  });
}

function extractLibraryRefBeforeDot(lineText: string, dotChar: number): string | null {
  let i = dotChar - 1;
  let id = "";
  while (i >= 0 && /[a-zA-Z0-9_]/.test(lineText[i])) {
    id = lineText[i] + id;
    i--;
  }
  return id.length > 0 ? id : null;
}
