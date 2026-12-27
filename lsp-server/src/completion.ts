import {
  CompletionParams,
  CompletionItem,
  CompletionItemKind,
  CompletionTriggerKind,
  InsertTextFormat,
  MarkupKind,
  type CompletionList,
} from "vscode-languageserver/node.js";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import fs from "node:fs";
import path from "node:path";
import { SymbolIndex } from "./symbol-index.js";
import { NODE_TYPES, SYMBOL_KINDS } from "./analysis/node-types.js";
import {
  SAS_KEYWORDS,
  PROC_CATALOG,
  FUNCTION_CATALOG,
  AUTO_MACRO_VARS,
} from "./catalogs.js";
import { cleanDocText, cleanSyntaxHelp, formatFunctionDoc } from "./doc-renderer.js";
import {
  loadCatalogData,
  findPubsdataStatement,
  findPubsdataArg,
  getProcStatementOptions,
  getGlobalStatementOptions,
} from "./catalog-provider.js";
import { findNodeAtPosition, getAncestorsForCompletion } from "./analysis/ast-helpers.js";
import {
  collectDataStepVariables,
  collectLocalMacroVariablesInScope,
} from "./analysis/local-symbols.js";
import type { DatasetSchemaIndex } from "./analysis/dataset-schema.js";
import {
  classifyZone,
  enclosingStatementInfo,
  type EnclosingStatementInfo,
  type Zone,
} from "./analysis/cursor-symbol.js";
import { customMacroRegistry } from "./custom-macros.js";
import { withDocTree, type ParseSource } from "./document-store.js";
import { lspPosToTsPoint } from "./utils/position.js";
import { uriToFsPath } from "./utils/uri.js";

export interface CompletionOptions {
  datasetSchemaIndex?: DatasetSchemaIndex;
  snippetSupport?: boolean;
  workspaceRoots?: string[];
}

function withTier(item: CompletionItem, tier: 0 | 1 | 2 | 3): CompletionItem {
  if (!item.sortText) {
    item.sortText = `${tier}_${item.label.toUpperCase()}`;
  }
  return item;
}

const MACRO_DIRECTIVE_COMPLETIONS = [
  "macro", "mend", "let", "local", "global", "put",
  "do", "end", "to", "by", "while", "until",
  "if", "then", "else", "goto", "return", "abort", "symdel", "include",
];

const COMMENT_SUPPRESS_TYPES: ReadonlySet<string> = new Set([
  NODE_TYPES.block_comment,
  NODE_TYPES.line_comment,
  NODE_TYPES.macro_comment,
]);

/** Suggest relative `.sas` files and subdirectories inside `%INCLUDE "..."` or `FILENAME "..."`. */
function getIncludePathCompletions(
  doc: TextDocument,
  position: { line: number; character: number },
  workspaceRoots: string[],
): CompletionItem[] | null {
  const linePrefix = getLineText(doc, position).slice(0, position.character);
  const m = linePrefix.match(/(?:^|[\s;])(?:%include|%inc|filename\s+[a-zA-Z_][a-zA-Z0-9_]*)\s+['"]([^'"]*)$/i);
  if (!m) return null;

  const typed = m[1];
  const fsPath = uriToFsPath(doc.uri);
  const baseDirs: string[] = [];
  if (fsPath) baseDirs.push(path.dirname(fsPath));
  for (const r of workspaceRoots) {
    const rf = r.startsWith("file:") ? uriToFsPath(r) : r;
    if (rf && !baseDirs.includes(rf)) baseDirs.push(rf);
  }

  const slashIdx = Math.max(typed.lastIndexOf("/"), typed.lastIndexOf("\\"));
  const subDir = slashIdx >= 0 ? typed.slice(0, slashIdx + 1) : "";
  const items: CompletionItem[] = [];
  const seen = new Set<string>();

  for (const base of baseDirs) {
    const targetDir = path.resolve(base, subDir || ".");
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(targetDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      if (entry.isDirectory()) {
        const label = `${entry.name}/`;
        if (seen.has(label.toLowerCase())) continue;
        seen.add(label.toLowerCase());
        items.push(
          withTier(
            {
              label,
              kind: CompletionItemKind.Folder,
              detail: "directory",
              data: { type: "path", name: label },
            },
            0,
          ),
        );
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".sas")) {
        if (seen.has(entry.name.toLowerCase())) continue;
        seen.add(entry.name.toLowerCase());
        items.push(
          withTier(
            {
              label: entry.name,
              kind: CompletionItemKind.File,
              detail: "SAS source file",
              data: { type: "path", name: entry.name },
            },
            0,
          ),
        );
      }
    }
  }
  return items;
}

/**
 * Return an LSP 3.17 CompletionList (preferred by `server.ts`).
 */
export function handleCompletionList(
  params: CompletionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  options?: CompletionOptions,
): CompletionList | null {
  const items = handleCompletion(params, symbolIndex, documents, parseSource, options);
  if (!items) return null;
  return { isIncomplete: false, items };
}

/**
 * Completion handler routing by trigger character:
 * `&` -> scope-aware macro vars, `%` -> user macros + directives + macro functions,
 * `.` -> datasets/tagsets/hash methods, `(` -> null (defer to signature help),
 * default -> zone-filtered (suppressed inside comments & single-quoted strings).
 */
export function handleCompletion(
  params: CompletionParams,
  symbolIndex: SymbolIndex,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  options?: CompletionOptions,
): CompletionItem[] | null {
  const triggerKind = params.context?.triggerKind;
  const triggerChar = params.context?.triggerCharacter;
  const doc = documents.get(params.textDocument.uri);

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "(") {
    return null;
  }

  // Path completion inside %INCLUDE "..." / FILENAME ... "..."
  if (doc) {
    const pathItems = getIncludePathCompletions(
      doc,
      params.position,
      options?.workspaceRoots ?? [],
    );
    if (pathItems && pathItems.length > 0) {
      return pathItems;
    }

    // Suppress completions inside comments or single-quoted strings (unless explicit &/% trigger in tests).
    const isExplicitMacroTrigger =
      triggerKind === CompletionTriggerKind.TriggerCharacter &&
      (triggerChar === "&" || triggerChar === "%");
    if (!isExplicitMacroTrigger) {
      const suppressed = withDocTree(doc, parseSource, (tree) => {
        const pt = lspPosToTsPoint(params.position, doc.getText());
        const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
        if (!node) return false;
        if (COMMENT_SUPPRESS_TYPES.has(node.type)) return true;
        if (node.type === NODE_TYPES.single_quoted_string) return true;
        return false;
      });
      if (suppressed) return null;
    }
  }

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "&") {
    return getMacroVariableCompletions(symbolIndex, doc, params.position, parseSource);
  }

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === "%") {
    return getMacroCompletions(symbolIndex, options?.snippetSupport);
  }

  if (triggerKind === CompletionTriggerKind.TriggerCharacter && triggerChar === ".") {
    if (!doc) return null;
    const linePrefix = getLineText(doc, params.position).slice(0, params.position.character);
    if (/\bods\s+tagsets\.$/i.test(linePrefix)) {
      return getOdsTagsetCompletions();
    }
    const hashItems = getHashMethodCompletions(doc, params.position);
    if (hashItems) return hashItems;
    return getDatasetCompletions(doc, params.position, symbolIndex);
  }

  if (doc) {
    const linePrefix = getLineText(doc, params.position).slice(0, params.position.character);
    if (/(?:^|;)\s*proc\s+[a-zA-Z0-9_]*$/i.test(linePrefix)) {
      return getProcNameCompletions();
    }
    if (/\b(?:call|%syscall)\s+[a-zA-Z0-9_]*$/i.test(linePrefix)) {
      const ctx = computeZoneAndProc(documents, params, parseSource, options?.datasetSchemaIndex);
      return getCallRoutineCompletions(ctx.procName?.toUpperCase() === "IML");
    }
    if (/^\s*ods\s+[a-zA-Z0-9_]*$/i.test(linePrefix)) {
      return getOdsDestinationCompletions();
    }
  }

  const {
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    localDataVars,
    datasetColumns,
  } = computeZoneAndProc(documents, params, parseSource, options?.datasetSchemaIndex);
  return getDefaultCompletions(
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    doc,
    params.position,
    symbolIndex,
    localDataVars,
    datasetColumns,
    options?.snippetSupport,
  );
}

function getProcNameCompletions(): CompletionItem[] {
  const items: CompletionItem[] = [];
  const seen = new Set<string>();
  const data = loadCatalogData();
  for (const [name, entry] of Object.entries(PROC_CATALOG)) {
    const upper = name.toUpperCase();
    if (seen.has(upper)) continue;
    seen.add(upper);
    items.push(
      withTier(
        {
          label: name,
          kind: CompletionItemKind.Class,
          detail: entry.description ? cleanDocText(entry.description).split(/\r?\n/)[0] : undefined,
          data: { type: "proc", name },
        },
        0,
      ),
    );
  }
  for (const [name, doc] of data.pubsdataProcedures.entries()) {
    if (seen.has(name)) continue;
    seen.add(name);
    const desc = doc.statements?.[0]?.description;
    items.push(
      withTier(
        {
          label: name,
          kind: CompletionItemKind.Class,
          detail: desc ? cleanDocText(desc).split(/\r?\n/)[0] : undefined,
          data: { type: "proc", name },
        },
        0,
      ),
    );
  }
  return items;
}

type FormatContext = "format" | "informat" | null;
type StyleContext = "location" | "attribute" | "element" | null;

function computeZoneAndProc(
  documents: TextDocuments<TextDocument>,
  params: CompletionParams,
  parseSource: ParseSource,
  datasetSchemaIndex?: DatasetSchemaIndex,
): {
  zone: Zone;
  procName?: string;
  stmtInfo?: EnclosingStatementInfo;
  isMacroDefOptions?: boolean;
  formatContext?: FormatContext;
  odsDest?: string;
  styleContext?: StyleContext;
  isDataSetOptionContext?: boolean;
  localDataVars?: string[];
  datasetColumns?: Array<{ name: string; type?: string; format?: string; label?: string; datasetKey: string }>;
} {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return { zone: "global" };
  const text = doc.getText();
  return (
    withDocTree(doc, parseSource, (tree) => {
      const ancestors = getAncestorsForCompletion(
        tree.rootNode,
        params.position.line,
        params.position.character,
        text,
      );
      const zone = classifyZone(ancestors);
      const enclosingStep = ancestors.find(
        n =>
          n.type === NODE_TYPES.data_step ||
          n.type === NODE_TYPES.fcmp_function_block ||
          n.type === NODE_TYPES.fcmp_subroutine_block,
      );
      const localDataVars = enclosingStep ? collectDataStepVariables(enclosingStep) : [];
      const datasetColumns = (() => {
        if (!datasetSchemaIndex || ancestors.length === 0) return [];
        const activeDs = datasetSchemaIndex.resolveActiveDatasetForNode(tree.rootNode, ancestors[0]);
        if (!activeDs) return [];
        return datasetSchemaIndex.getColumns(activeDs.dataset, activeDs.library);
      })();
  let procName: string | undefined;
  if (zone === "proc") {
    if (ancestors.some(n => n.type === NODE_TYPES.gtl_define_block)) {
      procName = "STATGRAPH";
    } else {
      const templateBlock = ancestors.find(n => n.type === NODE_TYPES.template_define_block);
      const templateKind = templateBlock?.childForFieldName("kind")?.text?.toUpperCase();
      if (templateKind === "TAGSET") procName = "DEFINE_TAGSET";
      else if (templateKind === "EVENT") procName = "DEFINE_EVENT";
      else {
        const procStep = ancestors.find(n => n.type === NODE_TYPES.proc_generic_step);
        procName = procStep?.childForFieldName("name")?.text;
      }
    }
  }
  const stmtInfo = enclosingStatementInfo(ancestors, text, params.position);

  // Detect `%macro foo(...) / ...;` header option position
  let isMacroDefOptions = false;
  const macroDef = ancestors.find(n => n.type === NODE_TYPES.macro_definition);
  if (macroDef) {
    const linePrefix = getLineText(doc, params.position).slice(0, params.position.character);
    const openRow = macroDef.startPosition.row;
    if (params.position.line === openRow && linePrefix.includes("/")) {
      isMacroDefOptions = true;
    }
  }

  // Detect format / informat context
  let formatContext: FormatContext = null;
  if (ancestors.some(n => n.type === NODE_TYPES.format_statement)) {
    formatContext = "format";
  } else if (ancestors.some(n => n.type === NODE_TYPES.informat_statement)) {
    formatContext = "informat";
  } else if (stmtInfo.stmtName === "ATTRIB" && stmtInfo.afterEquals) {
    if (stmtInfo.currentOption === "FORMAT") formatContext = "format";
    else if (stmtInfo.currentOption === "INFORMAT") formatContext = "informat";
  } else {
    const fnCall = ancestors.find(n => n.type === NODE_TYPES.function_call);
    const fnName = fnCall?.childForFieldName("name")?.text?.toUpperCase();
    if (fnName === "PUT" || fnName === "PUTN" || fnName === "PUTC") {
      formatContext = "format";
    } else if (fnName === "INPUT" || fnName === "INPUTN" || fnName === "INPUTC") {
      formatContext = "informat";
    }
  }

  // Detect ODS destination
  const odsStmt = ancestors.find(n => n.type === NODE_TYPES.ods_statement);
  const odsDest = odsStmt?.childForFieldName("destination")?.text?.toUpperCase();

  // Detect STYLE(...) / STYLE=[...] / DEFINE STYLE context
  let styleContext: StyleContext = null;
  const linePrefix = getLineText(doc, params.position).slice(0, params.position.character);
  if (/\bstyle\s*\([^)]*$/i.test(linePrefix)) {
    styleContext = "location";
  } else if (/\bstyle(?:\([^)]*\))?\s*=\s*[\[{][^\]}]*$/i.test(linePrefix)) {
    styleContext = "attribute";
  } else {
    const tmpl = ancestors.find(n => n.type === NODE_TYPES.template_define_block);
    if (tmpl?.childForFieldName("kind")?.text?.toUpperCase() === "STYLE") {
      styleContext = linePrefix.includes("/") ? "attribute" : "element";
    }
  }

  // Detect dataset-option context inside `data a(...)` / `set b(...)` / `data=c(...)`
  const stmtSliceBeforeCursor = (() => {
    const lines = text.split(/\r?\n/);
    let slice = "";
    const startLine = Math.max(0, params.position.line - 10);
    for (let r = startLine; r <= params.position.line && r < lines.length; r++) {
      const line = lines[r] ?? "";
      slice += (r === params.position.line ? line.slice(0, params.position.character) : line) + "\n";
    }
    const lastSemi = slice.lastIndexOf(";");
    const afterSemi = lastSemi >= 0 ? slice.slice(lastSemi + 1) : slice;
    return afterSemi.replace(/'([^']|'')*'/g, "''").replace(/"([^"]|"")*"/g, '""');
  })();
  const isDataSetOptionContext =
    ancestors.some(n => n.type === NODE_TYPES.data_set_option) ||
    /(?:^|[\s,])(?:data|set|merge|update|modify|output|create\s+(?:table|view))\s+[a-zA-Z_&][a-zA-Z0-9_.&]*(?:\s*\([^)]*\))*\s*\([^()]*$/i.test(
      stmtSliceBeforeCursor,
    ) ||
    /(?:data|out|out2|classdata|map|anno|annotate|base|compare|dupout)\s*=\s*[a-zA-Z_&][a-zA-Z0-9_.&]*\s*\([^()]*$/i.test(
      stmtSliceBeforeCursor,
    );

  return {
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    localDataVars,
    datasetColumns,
  };
    }) ?? { zone: "global" }
  );
}

export function handleResolve(item: CompletionItem): CompletionItem {
  const data = item.data as {
    type?: string;
    name?: string;
    procName?: string;
    stmtName?: string;
  } | undefined;

  if (data?.type === "function" && data.name) {
    const entry = FUNCTION_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = cleanDocText(entry.description);
      item.documentation = { kind: MarkupKind.Markdown, value: formatFunctionDoc(entry) };
    }
  } else if (data?.type === "proc" && data.name) {
    const entry = PROC_CATALOG[data.name.toUpperCase()];
    if (entry) {
      item.detail = cleanDocText(entry.description);
      item.documentation = { kind: MarkupKind.Markdown, value: cleanDocText(entry.description) };
    }
  } else if (data?.type === "iml_function" && data.name) {
    const info = loadCatalogData().imlFunctions.get(data.name.toUpperCase());
    if (info) {
      item.detail = info.syntax;
      item.documentation = {
        kind: MarkupKind.Markdown,
        value: `\`\`\`\n${info.syntax}\n\`\`\`\n\n${cleanDocText(info.description)}`,
      };
    }
  } else if (data?.type === "iml_call_routine" && data.name) {
    const info = loadCatalogData().imlCallRoutines.get(data.name.toUpperCase());
    if (info) {
      item.detail = info.syntax;
      item.documentation = {
        kind: MarkupKind.Markdown,
        value: `\`\`\`\n${info.syntax}\n\`\`\`\n\n${cleanDocText(info.description)}`,
      };
    }
  } else if (data?.type === "iml_statement" && data.name) {
    const desc = loadCatalogData().imlStatements.get(data.name.toUpperCase());
    if (desc) {
      item.detail = desc;
      item.documentation = { kind: MarkupKind.Markdown, value: cleanDocText(desc) };
    }
  } else if (data?.type === "javaobj_method" && data.name) {
    const info = loadCatalogData().javaobjMethods.get(data.name.toUpperCase());
    if (info) {
      item.detail = info.syntax;
      item.documentation = {
        kind: MarkupKind.Markdown,
        value: `\`\`\`\n${info.syntax}\n\`\`\`\n\n${cleanDocText(info.description)}`,
      };
    }
  } else if (data?.type === "ods_suboption" && data.name) {
    const dest = (data.stmtName ?? "").replace(/^ODS\s+/i, "").toUpperCase();
    const list = loadCatalogData().odsOptionsSuboptions.get(dest);
    const hit = list?.find(o => o.name.replace(/=+$/, "").toUpperCase() === data.name!.replace(/=+$/, "").toUpperCase());
    if (hit) {
      item.detail = hit.description;
      item.documentation = { kind: MarkupKind.Markdown, value: cleanDocText(hit.description) };
    }
  } else if (data?.type === "macro_function" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const pub = catalogData.pubsdataFunctions.get(key) ?? catalogData.pubsdataFunctions.get(`%${key}`);
    const help = catalogData.macroFunctions.get(key) ?? catalogData.macroFunctions.get(`%${key}`);
    if (pub?.description || help) {
      item.detail = cleanDocText(pub?.description ?? help ?? "");
      item.documentation = {
        kind: MarkupKind.Markdown,
        value: pub?.syntax?.help
          ? `\`\`\`\n${cleanSyntaxHelp(pub.syntax.help)}\n\`\`\`\n\n${cleanDocText(pub.description ?? "")}`
          : cleanDocText(help ?? ""),
      };
    }
  } else if (data?.type === "statement" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const pubStmt = catalogData.pubsdataStatements.get(key);
    const flat =
      catalogData.dataStepStatements.get(key) ??
      catalogData.globalStatements.get(key) ??
      catalogData.globalProcedureStatements.get(key) ??
      catalogData.macroStatements.get(key);
    if (pubStmt?.description || flat) {
      item.detail = cleanDocText(pubStmt?.description ?? flat ?? "");
      item.documentation = {
        kind: MarkupKind.Markdown,
        value: pubStmt?.help
          ? `\`\`\`\n${cleanSyntaxHelp(pubStmt.help)}\n\`\`\`\n\n${cleanDocText(pubStmt.description ?? "")}`
          : cleanDocText(flat ?? ""),
      };
    }
  } else if (data?.type === "option" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.replace(/=+$/, "").toUpperCase();
    let help = "";
    if (data.procName) {
      const pubProc = catalogData.pubsdataProcedures.get(data.procName.toUpperCase());
      const pubStmt = data.stmtName
        ? findPubsdataStatement(pubProc, data.stmtName)
        : undefined;
      const arg =
        findPubsdataArg(pubStmt?.arguments, key) ??
        pubProc?.statements?.map(s => findPubsdataArg(s.arguments, key)).find(Boolean);
      help = arg?.description ?? arg?.help ?? "";
      if (!help) {
        const sdProc = catalogData.serverDataProcedures.get(data.procName.toUpperCase());
        const sdStmt = data.stmtName ? sdProc?.get(data.stmtName.toUpperCase()) : undefined;
        help = sdStmt?.options.get(key)?.help ?? "";
        if (!help && sdProc) {
          for (const st of sdProc.values()) {
            const hit = st.options.get(key);
            if (hit?.help) { help = hit.help; break; }
          }
        }
      }
    }
    if (!help && data.stmtName) {
      const sdOpt = catalogData.statementOptions.get(data.stmtName.toUpperCase())?.get(key);
      if (sdOpt) help = sdOpt.help;
      if (!help) {
        const pubStmt = catalogData.pubsdataStatements.get(data.stmtName.toUpperCase());
        const arg = findPubsdataArg(pubStmt?.arguments, key);
        help = arg?.description ?? arg?.help ?? "";
      }
    }
    if (!help) {
      help =
        catalogData.dataStepOptions.get(`${key}=`) ??
        catalogData.dataSetOptions.get(`${key}=`) ??
        catalogData.dataSetOptions.get(key) ??
        "";
    }
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "dataset_option" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.replace(/=+$/, "").toUpperCase();
    const help =
      catalogData.dataSetOptions.get(`${key}=`) ??
      catalogData.dataSetOptions.get(key) ??
      "";
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "stat_keyword" && data.name) {
    const catalogData = loadCatalogData();
    const help = catalogData.statisticsKeywords.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "call_routine" && data.name) {
    const catalogData = loadCatalogData();
    const key = data.name.toUpperCase();
    const help = catalogData.callRoutines.get(key) ?? catalogData.pubsdataFunctions.get(key)?.description;
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "hash_method" && data.name) {
    const help = loadCatalogData().hashPackageMethods.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ds2_function" && data.name) {
    const help = loadCatalogData().ds2Functions.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ds2_keyword" && data.name) {
    const help = loadCatalogData().ds2Keywords.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "arm_macro" && data.name) {
    const data2 = loadCatalogData();
    const key = data.name.toUpperCase();
    const help = data2.armMacros.get(key) ?? data2.armMacros.get(`%${key}`);
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "autocall_macro" && data.name) {
    const help = loadCatalogData().autocallMacros.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "macro_def_option" && data.name) {
    const opt = loadCatalogData().macroDefOptions.get(data.name.replace(/=+$/, "").toUpperCase());
    if (opt?.help) {
      item.detail = cleanDocText(opt.help);
      item.documentation = cleanDocText(opt.help);
    }
  } else if (data?.type === "format" && data.name) {
    const help = loadCatalogData().formats.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "informat" && data.name) {
    const help = loadCatalogData().informats.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ods_tagset" && data.name) {
    const help = loadCatalogData().odsTagsets.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "ods_dest" && data.name) {
    const d = loadCatalogData();
    const key = data.name.toUpperCase().startsWith("ODS ")
      ? data.name.toUpperCase()
      : `ODS ${data.name.toUpperCase()}`;
    const help =
      d.pubsdataStatements.get(key)?.description ??
      d.serverDataProcedures.get("ODS")?.get(key)?.help ??
      d.globalProcedureStatements.get(key);
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "style_attr" && data.name) {
    const opt = loadCatalogData().styleAttributes.get(data.name.replace(/=+$/, "").toUpperCase());
    if (opt?.help) {
      item.detail = cleanDocText(opt.help);
      item.documentation = cleanDocText(opt.help);
    }
  } else if (data?.type === "style_elem" && data.name) {
    const help = loadCatalogData().styleElements.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "style_loc" && data.name) {
    const help = loadCatalogData().styleLocations.get(data.name.toUpperCase());
    if (help) {
      item.detail = cleanDocText(help);
      item.documentation = cleanDocText(help);
    }
  } else if (data?.type === "color" && data.name) {
    const hit = loadCatalogData().sasColors.find(
      c => c.name.toUpperCase() === data.name!.toUpperCase(),
    );
    if (hit) {
      item.detail = hit.hex ? `SAS Color (${hit.hex})` : "SAS Color";
    }
  } else if (data?.type === "custom_macro" && data.name) {
    const entry = customMacroRegistry.get(data.name);
    if (entry) {
      const paramLines = (entry.parameters ?? []).map(p =>
        `- \`${p.name}\`${p.defaultValue ? ` (default: \`${p.defaultValue}\`)` : ""}${p.description ? ` — ${p.description}` : ""}`,
      );
      item.detail = entry.description ?? `Custom macro %${entry.name}`;
      if (paramLines.length > 0) {
        item.documentation = `${item.detail}\n\nParameters:\n${paramLines.join("\n")}`;
      } else {
        item.documentation = item.detail;
      }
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

  if (item.documentation && typeof item.documentation === "string") {
    item.documentation = { kind: MarkupKind.Markdown, value: item.documentation };
  }
  return item;
}

function getMacroCompletions(symbolIndex: SymbolIndex, snippetSupport = false): CompletionItem[] {
  const items: CompletionItem[] = [];
  const seen = new Set<string>();
  const data = loadCatalogData();

  // 1. Workspace user-defined macros
  for (const entry of symbolIndex.getSymbolsByKind(SYMBOL_KINDS.MACRO)) {
    const lower = entry.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const params = entry.params ?? [];
    const sig = params
      .map(p => (p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name))
      .join(", ");
    const item: CompletionItem = {
      label: entry.name,
      labelDetails: {
        detail: params.length > 0 ? `(${sig})` : undefined,
        description: `macro · ${path.basename(entry.uri)}`,
      },
      kind: CompletionItemKind.Function,
      detail: `%${entry.name}(${sig}) — ${entry.uri}:${entry.range.start.line + 1}`,
      data: { type: "macro", name: entry.name },
    };
    if (snippetSupport && params.length > 0) {
      const snipArgs = params.map((p, idx) => `\${${idx + 1}:${p.name}}`).join(", ");
      item.insertText = `${entry.name}(${snipArgs})`;
      item.insertTextFormat = InsertTextFormat.Snippet;
    }
    items.push(withTier(item, 1));
  }

  // 1b. Configured custom macros (sas/setCustomMacros / initializationOptions.customMacros)
  for (const cm of customMacroRegistry.list()) {
    const lower = cm.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    const params = cm.parameters ?? [];
    const sig = params
      .map(p => (p.defaultValue ? `${p.name}=${p.defaultValue}` : p.name))
      .join(", ");
    const item: CompletionItem = {
      label: cm.name,
      labelDetails: {
        detail: params.length > 0 ? `(${sig})` : undefined,
        description: "custom macro",
      },
      kind: CompletionItemKind.Function,
      detail: `%${cm.name}(${sig})${cm.description ? ` — ${cm.description}` : ""}`,
      data: { type: "custom_macro", name: cm.name },
    };
    if (snippetSupport && params.length > 0) {
      const snipArgs = params.map((p, idx) => `\${${idx + 1}:${p.name}}`).join(", ");
      item.insertText = `${cm.name}(${snipArgs})`;
      item.insertTextFormat = InsertTextFormat.Snippet;
    }
    items.push(withTier(item, 1));
  }

  // 2. Macro directives (%macro, %let, %do, ...)
  for (const dir of MACRO_DIRECTIVE_COMPLETIONS) {
    if (seen.has(dir)) continue;
    seen.add(dir);
    items.push(withTier({
      label: dir,
      kind: CompletionItemKind.Keyword,
      detail: data.macroStatements.get(`%${dir.toUpperCase()}`) ?? "Macro directive",
      data: { type: "statement", name: `%${dir.toUpperCase()}` },
    }, 2));
  }

  // 3. Built-in macro functions (%sysfunc, %scan, %bquote, ...)
  for (const [key, help] of data.macroFunctions.entries()) {
    const clean = key.replace(/^%+/, "");
    const lower = clean.toLowerCase();
    if (!clean || seen.has(lower)) continue;
    seen.add(lower);
    items.push(withTier({
      label: clean,
      kind: CompletionItemKind.Function,
      detail: help,
      data: { type: "macro_function", name: key },
    }, 2));
  }

  // 4. ARM & Autocall macros
  for (const [key, help] of data.armMacros.entries()) {
    const clean = key.replace(/^%+/, "");
    const lower = clean.toLowerCase();
    if (!clean || seen.has(lower)) continue;
    seen.add(lower);
    items.push(withTier({
      label: clean,
      kind: CompletionItemKind.Function,
      detail: help,
      data: { type: "arm_macro", name: key },
    }, 3));
  }
  for (const [key, help] of data.autocallMacros.entries()) {
    const clean = key.replace(/^%+/, "");
    const lower = clean.toLowerCase();
    if (!clean || seen.has(lower)) continue;
    seen.add(lower);
    items.push(withTier({
      label: clean,
      kind: CompletionItemKind.Function,
      detail: help,
      data: { type: "autocall_macro", name: key },
    }, 3));
  }

  return items;
}

function getCallRoutineCompletions(isIml = false): CompletionItem[] {
  const data = loadCatalogData();
  const items: CompletionItem[] = [];
  const seen = new Set<string>();
  if (isIml) {
    for (const [name, info] of data.imlCallRoutines.entries()) {
      seen.add(name);
      items.push(
        withTier(
          {
            label: name,
            kind: CompletionItemKind.Function,
            detail: `${info.syntax} — ${info.description}`,
            data: { type: "iml_call_routine", name },
          },
          0,
        ),
      );
    }
  }
  for (const [name, help] of data.callRoutines.entries()) {
    if (seen.has(name)) continue;
    items.push({
      label: name,
      kind: CompletionItemKind.Function,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "SAS CALL routine",
      data: { type: "call_routine", name },
    });
  }
  return items;
}

function getHashMethodCompletions(
  doc: TextDocument,
  position: { line: number; character: number },
): CompletionItem[] | null {
  const lineText = getLineText(doc, position);
  const dotIdx =
    position.character > 0 && lineText[position.character - 1] === "."
      ? position.character - 1
      : position.character;
  const objRef = extractLibraryRefBeforeDot(lineText, dotIdx);
  if (!objRef) return null;

  const fullText = doc.getText();
  const escaped = objRef.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const declRe = new RegExp(
    `\\b(?:declare|dcl)\\s+(hash|hiter|javaobj)\\s+${escaped}\\b|\\b${escaped}\\s*=\\s*_new_\\s+(hash|hiter|javaobj)\\b`,
    "i",
  );
  const m = fullText.match(declRe);
  if (!m) return null;

  const objType = (m[1] || m[2] || "").toLowerCase();
  const data = loadCatalogData();
  const items: CompletionItem[] = [];
  if (objType === "javaobj") {
    for (const [name, info] of data.javaobjMethods.entries()) {
      items.push({
        label: name,
        kind: CompletionItemKind.Method,
        detail: `${info.syntax} — ${info.description}`,
        data: { type: "javaobj_method", name },
      });
    }
    return items;
  }

  for (const [name, help] of data.hashPackageMethods.entries()) {
    const isAttr = name === "ITEM_SIZE" || name === "NUM_ITEMS";
    items.push({
      label: name,
      kind: isAttr ? CompletionItemKind.Property : CompletionItemKind.Method,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "Hash package method",
      data: { type: "hash_method", name },
    });
  }
  return items;
}

function getOdsTagsetCompletions(): CompletionItem[] {
  const data = loadCatalogData();
  const items: CompletionItem[] = [];
  for (const [name, help] of data.odsTagsets.entries()) {
    items.push({
      label: name,
      kind: CompletionItemKind.Module,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "ODS Tagset",
      data: { type: "ods_tagset", name },
    });
  }
  return items;
}

function getOdsDestinationCompletions(): CompletionItem[] {
  const data = loadCatalogData();
  const items: CompletionItem[] = [];
  const seen = new Set<string>();
  const addDest = (raw: string, help?: string) => {
    const clean = raw.replace(/^ODS\s+/i, "").trim();
    const upper = clean.toUpperCase();
    if (!clean || seen.has(upper)) return;
    seen.add(upper);
    items.push({
      label: clean,
      kind: CompletionItemKind.Keyword,
      detail: help ? cleanDocText(help).split(/\r?\n/)[0] : undefined,
      data: { type: "ods_dest", name: clean },
    });
  };

  for (const [key, stmt] of data.pubsdataStatements.entries()) {
    if (/^ODS\b/i.test(key)) addDest(stmt.name ?? key, stmt.description);
  }
  const sdOds = data.serverDataProcedures.get("ODS");
  if (sdOds) {
    for (const [key, stmt] of sdOds.entries()) {
      addDest(stmt.name ?? key, stmt.help);
    }
  }
  addDest("TAGSETS.", "ODS Markup Tagset destination");
  return items;
}

function getMacroVariableCompletions(
  symbolIndex: SymbolIndex,
  doc?: TextDocument,
  position?: { line: number; character: number },
  parseSource?: ParseSource,
): CompletionItem[] {
  const items: CompletionItem[] = [];
  const seen = new Set<string>();

  // Tier 0: Enclosing %MACRO scope parameters and local variables (no cross-macro leaks!)
  if (doc && position && parseSource) {
    const text = doc.getText();
    const locals = withDocTree(doc, parseSource, (tree) => {
      const pt = lspPosToTsPoint(position, text);
      const node = findNodeAtPosition(tree.rootNode, pt.row, pt.column);
      return collectLocalMacroVariablesInScope(tree.rootNode, node);
    }) ?? [];

    // Fallback when cursor sits inside an incomplete/ERROR `%macro ...` block
    if (locals.length === 0) {
      const lines = text.split(/\r?\n/);
      let openMacroLine = -1;
      let macroName = "";
      let paramList = "";
      for (let l = position.line; l >= 0; l--) {
        const line = lines[l] ?? "";
        if (l < position.line && /^\s*%mend\b/i.test(line)) break;
        const mm = line.match(/^\s*%macro\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s*\(([^)]*)\))?/i);
        if (mm) {
          openMacroLine = l;
          macroName = mm[1];
          paramList = mm[2] ?? "";
          break;
        }
      }
      if (openMacroLine >= 0) {
        const seenFallback = new Set<string>();
        for (const rawP of paramList.split(",")) {
          const pm = rawP.trim().match(/^([a-zA-Z_][a-zA-Z0-9_]*)(?:\s*=\s*(.*))?$/);
          if (pm && !seenFallback.has(pm[1].toLowerCase())) {
            seenFallback.add(pm[1].toLowerCase());
            locals.push({
              name: pm[1],
              kind: "parameter",
              scopeName: macroName,
              line: openMacroLine,
              ...(pm[2]?.trim() ? { defaultValue: pm[2].trim() } : {}),
            });
          }
        }
        for (let l = openMacroLine + 1; l <= position.line; l++) {
          const line = lines[l] ?? "";
          const locMatch = line.match(/^\s*%local\s+([^;]+)/i);
          if (locMatch) {
            for (const tok of locMatch[1].split(/\s+/)) {
              if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tok) && !seenFallback.has(tok.toLowerCase())) {
                seenFallback.add(tok.toLowerCase());
                locals.push({ name: tok, kind: "local", scopeName: macroName, line: l });
              }
            }
          }
          const letMatch = line.match(/^\s*%let\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*=/i);
          if (letMatch && !seenFallback.has(letMatch[1].toLowerCase())) {
            seenFallback.add(letMatch[1].toLowerCase());
            locals.push({ name: letMatch[1], kind: "local", scopeName: macroName, line: l });
          }
        }
      }
    }

    for (const lv of locals) {
      const lower = lv.name.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      items.push(
        withTier(
          {
            label: lv.name,
            labelDetails: {
              detail: lv.defaultValue ? `=${lv.defaultValue}` : lv.value ? `=${lv.value}` : undefined,
              description: `${lv.kind} · %${lv.scopeName}`,
            },
            kind: CompletionItemKind.Variable,
            detail: `${lv.kind} in %${lv.scopeName} (line ${lv.line + 1})`,
            data: { type: "variable", name: lv.name },
          },
          0,
        ),
      );
    }
  }

  // Tier 1: Workspace global macro variables (never leaking private parameters of unrelated macros!)
  for (const varEntry of symbolIndex.getSymbolsByKind(SYMBOL_KINDS.VARIABLE)) {
    if (varEntry.scope !== "global") continue;
    const lower = varEntry.name.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    items.push(
      withTier(
        {
          label: varEntry.name,
          labelDetails: { description: `global · ${path.basename(varEntry.uri)}` },
          kind: CompletionItemKind.Variable,
          detail: `${varEntry.uri}:${varEntry.range.start.line + 1}`,
          data: { type: "variable", name: varEntry.name },
        },
        1,
      ),
    );
  }

  // Tier 2: Built-in automatic macro variables
  for (const autoVar of AUTO_MACRO_VARS) {
    if (seen.has(autoVar.name.toLowerCase())) continue;
    seen.add(autoVar.name.toLowerCase());
    items.push(
      withTier(
        {
          label: autoVar.name,
          labelDetails: { description: "automatic" },
          kind: CompletionItemKind.Variable,
          detail: "(automatic)",
          data: { type: "variable", name: autoVar.name },
        },
        2,
      ),
    );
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

function getDefaultCompletions(
  zone: Zone,
  procName?: string,
  stmtInfo?: EnclosingStatementInfo,
  isMacroDefOptions?: boolean,
  formatContext?: FormatContext,
  odsDest?: string,
  styleContext?: StyleContext,
  isDataSetOptionContext?: boolean,
  doc?: TextDocument,
  position?: { line: number; character: number },
  symbolIndex?: SymbolIndex,
  localDataVars?: string[],
  datasetColumns?: Array<{ name: string; type?: string; format?: string; label?: string; datasetKey: string }>,
  snippetSupport = false,
): CompletionItem[] {
  const items: CompletionItem[] = [];
  const isNarrowContext = Boolean(
    formatContext ||
    styleContext ||
    isDataSetOptionContext ||
    isMacroDefOptions ||
    stmtInfo?.afterEquals ||
    stmtInfo?.insideParensOfOption,
  );

  // Dataset columns from upstream DATA/PROC SQL steps (Tier 0)
  if (datasetColumns && datasetColumns.length > 0 && !formatContext && !styleContext && !isMacroDefOptions) {
    const seenCols = new Set<string>();
    for (const col of datasetColumns) {
      const low = col.name.toLowerCase();
      if (seenCols.has(low)) continue;
      seenCols.add(low);
      const meta = [col.type, col.format].filter(Boolean).join(", ");
      items.push(
        withTier(
          {
            label: col.name,
            labelDetails: {
              detail: meta ? ` ${meta}` : undefined,
              description: col.datasetKey,
            },
            kind: CompletionItemKind.Field,
            detail: col.label ? `${col.datasetKey} — ${col.label}` : `Column of ${col.datasetKey}`,
            data: { type: "column", name: col.name },
          },
          0,
        ),
      );
    }
  }

  // Stage 13: local DATA step variables, LIBNAME/built-in libraries, user FCMP functions
  if (localDataVars && localDataVars.length > 0) {
    for (const v of localDataVars) {
      items.push(
        withTier(
          {
            label: v,
            kind: CompletionItemKind.Variable,
            detail: "Local DATA step variable",
            data: { type: "data_variable", name: v },
          },
          0,
        ),
      );
    }
  }
  if (symbolIndex) {
    const seenLibs = new Set<string>();
    for (const builtIn of ["WORK", "SASHELP", "SASUSER"]) {
      seenLibs.add(builtIn);
      items.push(
        withTier(
          {
            label: builtIn,
            kind: CompletionItemKind.Module,
            detail: "Built-in SAS library",
            data: { type: "library", name: builtIn },
          },
          2,
        ),
      );
    }
    for (const lib of symbolIndex.getSymbolsByKind(SYMBOL_KINDS.LIBRARY)) {
      const up = lib.name.toUpperCase();
      if (seenLibs.has(up)) continue;
      seenLibs.add(up);
      items.push(
        withTier(
          {
            label: lib.name,
            kind: CompletionItemKind.Module,
            detail: `LIBNAME library (${lib.range.start.line + 1})`,
            data: { type: "library", name: lib.name },
          },
          1,
        ),
      );
    }
    for (const fn of symbolIndex.getSymbolsByKind(SYMBOL_KINDS.FCMP_FUNCTION)) {
      const sig = (fn.params ?? []).map(p => p.name).join(", ");
      const item: CompletionItem = {
        label: fn.name,
        labelDetails: { detail: `(${sig})`, description: `FCMP ${fn.scope}` },
        kind: CompletionItemKind.Function,
        detail: `User FCMP ${fn.scope}: ${fn.name}(${sig})`,
        data: { type: "fcmp_function", name: fn.name },
      };
      if (snippetSupport && (fn.params?.length ?? 0) > 0) {
        item.insertText = `${fn.name}(${(fn.params ?? []).map((p, i) => `\${${i + 1}:${p.name}}`).join(", ")})`;
        item.insertTextFormat = InsertTextFormat.Snippet;
      }
      items.push(withTier(item, 0));
    }
  }

  // Narrow specialized contexts suppress the 1,100-item global keyword/function dump.
  if (!isNarrowContext) {
    if (zone === "global" || zone === "data" || zone === "proc") {
      for (const kw of SAS_KEYWORDS) {
        items.push(withTier({
          label: kw,
          kind: CompletionItemKind.Keyword,
          data: { type: "keyword", name: kw },
        }, 3));
      }
    }

    if (zone === "global" || zone === "macro") {
      for (const [name] of Object.entries(PROC_CATALOG)) {
        items.push(withTier({
          label: name,
          kind: CompletionItemKind.Class,
          data: { type: "proc", name },
        }, 3));
      }
    }

    for (const [name, entry] of Object.entries(FUNCTION_CATALOG)) {
      const paramPreview = entry.params.map(p => p.name).join(", ");
      const item: CompletionItem = {
        label: name,
        labelDetails: { detail: `(${paramPreview})`, description: entry.returnType },
        kind: CompletionItemKind.Function,
        detail: `${name}(${paramPreview})`,
        data: { type: "function", name },
      };
      if (snippetSupport && entry.params.length > 0) {
        item.insertText = `${name}(${entry.params.map((p, i) => `\${${i + 1}:${p.name}}`).join(", ")})`;
        item.insertTextFormat = InsertTextFormat.Snippet;
      }
      items.push(withTier(item, 3));
    }
  }

  appendZoneStatements(
    items,
    zone,
    procName,
    stmtInfo,
    isMacroDefOptions,
    formatContext,
    odsDest,
    styleContext,
    isDataSetOptionContext,
    doc,
    position,
    symbolIndex,
  );
  return items;
}

function appendZoneStatements(
  items: CompletionItem[],
  zone: Zone,
  procName?: string,
  stmtInfo?: EnclosingStatementInfo,
  isMacroDefOptions?: boolean,
  formatContext?: FormatContext,
  odsDest?: string,
  styleContext?: StyleContext,
  isDataSetOptionContext?: boolean,
  doc?: TextDocument,
  position?: { line: number; character: number },
  symbolIndex?: SymbolIndex,
): void {
  const data = loadCatalogData();
  const byKey = new Map<string, CompletionItem>();
  for (const item of items) {
    byKey.set(`${item.kind}:${item.label.toUpperCase()}`, item);
  }

  const addItem = (item: CompletionItem, tier: 0 | 1 | 2 | 3 = 1): void => {
    withTier(item, tier);
    const key = `${item.kind}:${item.label.toUpperCase()}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.data = item.data;
      if (item.detail && !existing.detail) existing.detail = item.detail;
      if (item.sortText && (!existing.sortText || item.sortText < existing.sortText)) {
        existing.sortText = item.sortText;
      }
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
      }, 2);
    }
  } else if (zone === "macro") {
    for (const name of data.macroStatements.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.Keyword,
        data: { type: "statement", name },
      }, 2);
    }
    for (const name of data.macroFunctions.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.Keyword,
        data: { type: "macro_function", name },
      }, 2);
    }
  } else if (zone === "proc") {
    for (const name of data.globalProcedureStatements.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.Keyword,
        data: { type: "statement", name },
      }, 2);
    }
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
            }, 1);
          }
          if (stmt.name && /^PROC\b/i.test(stmt.name) && stmt.arguments) {
            for (const arg of stmt.arguments) {
              if (arg.name && !arg.placeholder) {
                addItem({
                  label: arg.name,
                  kind: CompletionItemKind.Property,
                  detail: arg.description ? cleanDocText(arg.description) : undefined,
                  data: { type: "option", name: arg.name, procName: procUpper, stmtName: stmt.name },
                }, 1);
              }
            }
          }
        }
      }

      // Statement-level options, nested sub-options, and values
      if (stmtInfo?.stmtName) {
        const pubStmt = findPubsdataStatement(pubProc, stmtInfo.stmtName);
        if ((stmtInfo.afterEquals || stmtInfo.insideParensOfOption) && stmtInfo.currentOption) {
          const activeArg = findPubsdataArg(pubStmt?.arguments, stmtInfo.currentOption);
          if (activeArg?.arguments) {
            for (const sub of activeArg.arguments) {
              if (sub.name && !sub.placeholder) {
                addItem({
                  label: sub.name,
                  kind: sub.type === "value" ? CompletionItemKind.Value : CompletionItemKind.Property,
                  detail: sub.description ? cleanDocText(sub.description) : undefined,
                  data: { type: "option", name: sub.name, procName: procUpper, stmtName: stmtInfo.stmtName },
                }, 0);
              }
            }
          }
        }

        for (const opt of getProcStatementOptions(procUpper, stmtInfo.stmtName, data)) {
          addItem({
            label: opt.name,
            kind: CompletionItemKind.Property,
            detail: opt.description ? cleanDocText(opt.description) : undefined,
            data: { type: "option", name: opt.name, procName: procUpper, stmtName: stmtInfo.stmtName },
          }, 1);
        }

        if (/^(OUTPUT|TABLES|VAR|CLASS)$/i.test(stmtInfo.stmtName) || /^(MEANS|SUMMARY|TABULATE|FREQ)$/i.test(procUpper)) {
          for (const stat of data.statisticsKeywords.keys()) {
            addItem({
              label: stat,
              kind: CompletionItemKind.Keyword,
              data: { type: "stat_keyword", name: stat },
            }, 1);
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
        }, 2);
      }
    }
    if (procUpper === "DS2") {
      for (const [name, help] of data.ds2Functions.entries()) {
        addItem({
          label: name,
          kind: CompletionItemKind.Function,
          detail: help ? cleanDocText(help).split(/\r?\n/)[0] : undefined,
          data: { type: "ds2_function", name },
        });
      }
      for (const [name, help] of data.ds2Keywords.entries()) {
        addItem({
          label: name,
          kind: CompletionItemKind.Keyword,
          detail: help ? cleanDocText(help).split(/\r?\n/)[0] : undefined,
          data: { type: "ds2_keyword", name },
        });
      }
    }
    if (procUpper === "IML") {
      for (const [name, desc] of data.imlStatements.entries()) {
        addItem({
          label: name,
          kind: CompletionItemKind.Keyword,
          detail: desc,
          data: { type: "iml_statement", name },
        }, 0);
      }
      for (const [name, info] of data.imlFunctions.entries()) {
        addItem({
          label: name,
          kind: CompletionItemKind.Function,
          detail: `${info.syntax} — ${info.description}`,
          data: { type: "iml_function", name },
        }, 1);
      }
      for (const [name, info] of data.imlCallRoutines.entries()) {
        addItem({
          label: name,
          kind: CompletionItemKind.Function,
          detail: `${info.syntax} — ${info.description}`,
          data: { type: "iml_call_routine", name },
        }, 2);
      }
    }
    if (procUpper === "STATGRAPH" || procUpper === "DEFINE_TAGSET" || procUpper === "DEFINE_EVENT") {
      const sdMap = data.serverDataProcedures.get(procUpper);
      if (sdMap) {
        for (const [name, stmt] of sdMap.entries()) {
          addItem({
            label: name,
            kind: CompletionItemKind.Keyword,
            detail: stmt.help ? cleanDocText(stmt.help).split(/\r?\n/)[0] : undefined,
            data: { type: "statement", name },
          });
        }
        if (stmtInfo?.stmtName) {
          const sdStmt = sdMap.get(stmtInfo.stmtName.toUpperCase());
          if (sdStmt) {
            for (const opt of sdStmt.options.values()) {
              addItem({
                label: opt.name,
                kind: CompletionItemKind.Property,
                detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : undefined,
                data: { type: "option", name: opt.name, procName: procUpper, stmtName: sdStmt.name },
              });
            }
          }
        }
      }
    }
  }

  if (odsDest) {
    const linePrefix = doc && position
      ? getLineText(doc, position).slice(0, position.character)
      : "";
    if (/\boptions\s*\([^)]*$/i.test(linePrefix)) {
      const subOpts = data.odsOptionsSuboptions.get(odsDest.toUpperCase());
      if (subOpts) {
        for (const sub of subOpts) {
          addItem({
            label: sub.name,
            kind: CompletionItemKind.Property,
            detail: sub.description,
            data: { type: "ods_suboption", name: sub.name, stmtName: `ODS ${odsDest}` },
          }, 0);
        }
      }
    }
    const normalizedDest =
      odsDest.startsWith("TAGSETS.") && odsDest !== "TAGSETS.RTF"
        ? "ODS MARKUP"
        : `ODS ${odsDest}`;
    const pubOds = data.pubsdataStatements.get(normalizedDest);
    if (pubOds?.arguments) {
      for (const arg of pubOds.arguments) {
        if (arg.name && !arg.placeholder) {
          addItem({
            label: arg.name,
            kind: CompletionItemKind.Property,
            detail: arg.description ? cleanDocText(arg.description) : undefined,
            data: { type: "option", name: arg.name, stmtName: normalizedDest },
          });
        }
      }
    }
    const sdOdsStmt =
      data.serverDataProcedures.get("ODS")?.get(`ODS ${odsDest}`) ??
      data.serverDataProcedures.get("ODS")?.get(normalizedDest);
    if (sdOdsStmt) {
      for (const opt of sdOdsStmt.options.values()) {
        addItem({
          label: opt.name,
          kind: CompletionItemKind.Property,
          detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : undefined,
          data: { type: "option", name: opt.name, stmtName: "ODS" },
        });
      }
    }
  }

  // Stage 12: suggest in-file AXISn/LEGENDn/SYMBOLn/PATTERNn for graph ref options
  if (doc && position) {
    const lp = getLineText(doc, position).slice(0, position.character);
    const lpMatch = lp.match(/\b(haxis|vaxis|maxis|raxis|gaxis|legend)\s*=\s*[a-zA-Z0-9_]*$/i);
    const optUp =
      (stmtInfo?.afterEquals && stmtInfo.currentOption ? stmtInfo.currentOption.toUpperCase() : null) ??
      (lpMatch ? lpMatch[1].toUpperCase() : null);
    const graphRefKind = optUp
      ? /^(?:HAXIS|VAXIS|MAXIS|RAXIS|GAXIS)$/.test(optUp)
        ? "axis"
        : optUp === "LEGEND"
          ? "legend"
          : null
      : null;
    if (graphRefKind) {
      const defRe = new RegExp(`(?:^|;|\\r?\\n)\\s*(${graphRefKind}\\d+)\\b`, "gi");
      const fullText = doc.getText();
      let dm: RegExpExecArray | null;
      while ((dm = defRe.exec(fullText)) !== null) {
        const refName = dm[1];
        addItem({
          label: refName,
          kind: CompletionItemKind.Reference,
          detail: `Defined ${graphRefKind.toUpperCase()} statement in this file`,
          data: { type: "graph_ref", name: refName },
        }, 0);
      }
    }
  }

  if (styleContext === "location") {
    for (const [name, help] of data.styleLocations.entries()) {
      addItem({
        label: name,
        kind: CompletionItemKind.EnumMember,
        detail: help ? cleanDocText(help).split(/\r?\n/)[0] : undefined,
        data: { type: "style_loc", name },
      }, 0);
    }
  } else if (styleContext === "attribute") {
    for (const opt of data.styleAttributes.values()) {
      addItem({
        label: opt.name,
        kind: CompletionItemKind.Property,
        detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : undefined,
        data: { type: "style_attr", name: opt.name },
      }, 0);
    }
  } else if (styleContext === "element") {
    for (const [name, help] of data.styleElements.entries()) {
      addItem({
        label: name,
        kind: CompletionItemKind.Class,
        detail: help ? cleanDocText(help).split(/\r?\n/)[0] : undefined,
        data: { type: "style_elem", name },
      }, 0);
    }
  }

  if (isMacroDefOptions) {
    for (const opt of data.macroDefOptions.values()) {
      addItem({
        label: opt.name,
        kind: CompletionItemKind.Property,
        detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : undefined,
        data: { type: "macro_def_option", name: opt.name },
      }, 0);
    }
  }

  if (formatContext === "format") {
    if (symbolIndex) {
      for (const fmt of symbolIndex.getSymbolsByKind(SYMBOL_KINDS.FORMAT)) {
        addItem({
          label: `${fmt.name}.`,
          kind: CompletionItemKind.TypeParameter,
          detail: `User PROC FORMAT (${fmt.scope})`,
          data: { type: "format", name: fmt.name },
        }, 0);
      }
    }
    for (const name of data.formats.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.TypeParameter,
        data: { type: "format", name },
      }, 0);
    }
  } else if (formatContext === "informat") {
    for (const name of data.informats.keys()) {
      addItem({
        label: name,
        kind: CompletionItemKind.TypeParameter,
        data: { type: "informat", name },
      }, 0);
    }
  }

  // Dataset options (`data work.a(...)`, `set sashelp.class(...)`, `data=work.in(...)`)
  if (isDataSetOptionContext) {
    for (const [optName, help] of data.dataSetOptions.entries()) {
      addItem({
        label: optName,
        kind: CompletionItemKind.Property,
        detail: help ? cleanDocText(help).split(/\r?\n/)[0] : "SAS data set option",
        data: { type: "dataset_option", name: optName },
      }, 0);
    }
  }

  // Global / DATA step statement options (e.g. OPTIONS, LIBNAME, FILENAME, INFILE, FILE, CAS)
  if (stmtInfo?.stmtName && (zone === "global" || zone === "data" || zone === "macro")) {
    const stmtOpts = getGlobalStatementOptions(stmtInfo.stmtName, data);
    if (stmtInfo.afterEquals && stmtInfo.currentOption) {
      const hit = stmtOpts.find(
        o => o.name.replace(/=+$/, "").toUpperCase() === stmtInfo.currentOption,
      );
      if (hit?.serverEntry?.values.length) {
        for (const val of hit.serverEntry.values) {
          addItem({
            label: val.name,
            kind: CompletionItemKind.Value,
            detail: val.help ? cleanDocText(val.help) : undefined,
            data: { type: "value", name: val.name },
          }, 0);
        }
      }
      if (hit?.pubArg?.arguments) {
        for (const sub of hit.pubArg.arguments) {
          if (sub.name && !sub.placeholder) {
            addItem({
              label: sub.name,
              kind: CompletionItemKind.Value,
              detail: sub.description ? cleanDocText(sub.description) : undefined,
              data: { type: "value", name: sub.name },
            }, 0);
          }
        }
      }
    }
    for (const opt of stmtOpts) {
      addItem({
        label: opt.name,
        kind: CompletionItemKind.Property,
        detail: opt.description ? cleanDocText(opt.description) : undefined,
        data: { type: "option", name: opt.name, stmtName: stmtInfo.stmtName },
      }, 1);
    }
    const sdCtx = zone === "macro" ? "MACRO" : "DATA";
    const sdStmt = data.serverDataProcedures.get(sdCtx)?.get(stmtInfo.stmtName.toUpperCase());
    if (sdStmt) {
      for (const opt of sdStmt.options.values()) {
        addItem({
          label: opt.name,
          kind: CompletionItemKind.Property,
          detail: opt.help ? cleanDocText(opt.help).split(/\r?\n/)[0] : undefined,
          data: { type: "option", name: opt.name, stmtName: stmtInfo.stmtName },
        }, 1);
      }
    }
  }

  // Color-typed option values (SAS/GRAPH, ODS Styles, SG*, GTL)
  const COLOR_OPTION_RE =
    /^(?:c|color|bcolor|cback|ctext|cframe|coutline|cfill|cbypass|caxis|cby|cfreq|chigh|clow|cpattern|csymbol|foreground|background|backgroundcolor|bordercolor|linecolor|fillcolor|textcolor|markercolor|datacolors|datacontrastcolors|colormodel)$/i;
  if ((stmtInfo?.afterEquals || stmtInfo?.insideParensOfOption) && stmtInfo.currentOption) {
    const stmtOpts = stmtInfo.stmtName
      ? getGlobalStatementOptions(stmtInfo.stmtName, data)
      : [];
    const hitOpt = stmtOpts.find(
      o => o.name.replace(/=+$/, "").toUpperCase() === stmtInfo.currentOption,
    );
    const isColorOpt =
      hitOpt?.serverEntry?.type === "C" || COLOR_OPTION_RE.test(stmtInfo.currentOption);
    if (isColorOpt) {
      for (const c of data.sasColors) {
        addItem({
          label: c.name,
          kind: CompletionItemKind.Color,
          detail: c.hex || "SAS Color",
          data: { type: "color", name: c.name },
        }, 0);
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
