import { TextDocuments } from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";
import type { Connection } from "vscode-languageserver/node.js";
import type { Parser } from "web-tree-sitter";
import fs from "node:fs";
import { collectErrors } from "./diagnostics.js";
import { lintSemantic } from "./semantic-linter.js";
import { createDebounceTimer } from "./utils/debounce.js";
import { normalizeUri, uriToFsPath } from "./utils/uri.js";
import { DocumentStore } from "./document-store.js";
import { configManager } from "./config.js";
import type { SymbolIndex } from "./symbol-index.js";
import type { DatasetSchemaIndex } from "./analysis/dataset-schema.js";
import type { IncludeGraph } from "./analysis/include-graph.js";

let parser: Parser | null = null;
let documentStore: DocumentStore | null = null;
let symbolIndex: SymbolIndex | null = null;
let datasetSchemaIndex: DatasetSchemaIndex | null = null;
let includeGraph: IncludeGraph | null = null;
let workspaceRoots: string[] = [];
let pushDiagnosticsEnabled = true;

export interface DocumentPipelineHooks {
  datasetSchemaIndex?: DatasetSchemaIndex;
  includeGraph?: IncludeGraph;
  getWorkspaceRoots?: () => string[];
  onGlobalSymbolsChanged?: (uri: string) => void;
  onDocumentClosed?: (uri: string) => void;
}

let pipelineHooks: DocumentPipelineHooks = {};

export function setParser(p: Parser): void {
  parser = p;
  if (!documentStore || documentStore.getParser() !== p) {
    documentStore?.dispose();
    documentStore = new DocumentStore(p);
  }
}

export function setDocumentStore(store: DocumentStore): void {
  documentStore = store;
  parser = store.getParser();
}

export function getDocumentStore(): DocumentStore | null {
  return documentStore;
}

export function setPushDiagnosticsEnabled(enabled: boolean): void {
  pushDiagnosticsEnabled = enabled;
}

export function setWorkspaceRootsForDocuments(roots: string[]): void {
  workspaceRoots = roots;
}

/**
 * Re-index a closed file from disk when it still exists so cross-file symbols
 * stay available; remove it from `index` only if missing or non-file URI.
 */
export function reindexOrRemoveClosedFile(uri: string, index: SymbolIndex): void {
  const key = normalizeUri(uri);
  const fsPath = uriToFsPath(key);
  if (fsPath && parser) {
    try {
      const diskText = fs.readFileSync(fsPath, "utf8");
      const runWithTree = (rootNode: import("web-tree-sitter").Node) => {
        index.updateFile(key, rootNode, diskText);
        datasetSchemaIndex?.updateFile(key, rootNode, diskText);
        const roots = pipelineHooks.getWorkspaceRoots?.() ?? workspaceRoots;
        includeGraph?.updateFile(key, rootNode, diskText, roots, index, configManager.get().sasautos);
      };
      if (documentStore) {
        const ok = documentStore.withTempTree(diskText, (tree) => {
          runWithTree(tree.rootNode);
          return true;
        });
        if (ok) return;
      } else {
        const tree = parser.parse(diskText);
        if (tree) {
          try {
            runWithTree(tree.rootNode);
          } finally {
            tree.delete();
          }
          return;
        }
      }
    } catch {
      // File deleted or unreadable — remove below
    }
  }
  index.removeFile(key);
  datasetSchemaIndex?.removeFile(key);
  includeGraph?.removeFile(key);
}

/** Run syntax + semantic diagnostics on a single document text using a cached or temp tree. */
export function computeDocumentDiagnostics(
  uri: string,
  sourceText: string,
  rootNode: import("web-tree-sitter").Node,
  index?: SymbolIndex,
) {
  const cfg = configManager.get();
  if (!cfg.diagnostics.enabled) return [];
  const syntaxDiags = collectErrors(rootNode, sourceText);
  const semanticDiags = lintSemantic(rootNode, sourceText, index, {
    uri,
    rulesConfig: cfg.diagnostics.rules,
  });
  return [...syntaxDiags, ...semanticDiags];
}

/**
 * Set up document management with incremental tree-sitter caching and debounced
 * diagnostic pipeline (push fallback when pull diagnostics are not active).
 */
export function setupDocuments(
  connection: Connection,
  index: SymbolIndex,
  hooks: DocumentPipelineHooks = {},
): TextDocuments<TextDocument> & { revalidateAll: (excludeUri?: string) => void; revalidateUri: (uri: string) => void } {
  symbolIndex = index;
  pipelineHooks = hooks;
  datasetSchemaIndex = hooks.datasetSchemaIndex ?? null;
  includeGraph = hooks.includeGraph ?? null;

  const documents = new TextDocuments(TextDocument);

  // Per-document debounce timers keyed by canonical URI
  const timers = new Map<string, { trigger: () => void; cancel: () => void }>();

  const runDiagnosticsForDoc = (doc: TextDocument): void => {
    if (!documentStore) return;
    const key = normalizeUri(doc.uri);
    const version = doc.version;
    const sourceText = doc.getText();
    const tree = documentStore.getTree(key, doc);
    if (!tree) return;

    const changedGlobal = symbolIndex
      ? symbolIndex.updateFile(key, tree.rootNode, sourceText)
      : false;
    datasetSchemaIndex?.updateFile(key, tree.rootNode, sourceText);
    const roots = pipelineHooks.getWorkspaceRoots?.() ?? workspaceRoots;
    if (symbolIndex) {
      includeGraph?.updateFile(
        key,
        tree.rootNode,
        sourceText,
        roots,
        symbolIndex,
        configManager.get().sasautos,
      );
    }

    if (pushDiagnosticsEnabled) {
      const diagnostics = computeDocumentDiagnostics(
        doc.uri,
        sourceText,
        tree.rootNode,
        symbolIndex ?? undefined,
      );
      connection.sendDiagnostics({
        uri: doc.uri,
        version,
        diagnostics,
      });
    }

    if (changedGlobal) {
      pipelineHooks.onGlobalSymbolsChanged?.(key);
    }
  };

  const scheduleRevalidate = (doc: TextDocument, delayMs?: number): void => {
    const key = normalizeUri(doc.uri);
    const version = doc.version;
    const existing = timers.get(key);
    if (existing) existing.cancel();

    const wait = delayMs ?? configManager.get().diagnostics.debounceMs;
    const timer = createDebounceTimer(() => {
      const current = documents.get(doc.uri);
      if (!current || current.version !== version) return;
      runDiagnosticsForDoc(current);
    }, wait);

    timers.set(key, timer);
    timer.trigger();
  };

  documents.onDidChangeContent((change) => {
    const key = normalizeUri(change.document.uri);
    const version = change.document.version;
    const sourceText = change.document.getText();

    // Update incremental parse tree immediately so hover/completion/tokens are hot.
    if (documentStore) {
      documentStore.updateIncremental(key, version, sourceText);
    }

    scheduleRevalidate(change.document);
  });

  documents.onDidOpen((event) => {
    const key = normalizeUri(event.document.uri);
    const text = event.document.getText();
    if (documentStore) {
      const tree = documentStore.open(key, event.document.version, text);
      if (tree && symbolIndex) {
        symbolIndex.updateFile(key, tree.rootNode, text);
        datasetSchemaIndex?.updateFile(key, tree.rootNode, text);
        const roots = pipelineHooks.getWorkspaceRoots?.() ?? workspaceRoots;
        includeGraph?.updateFile(
          key,
          tree.rootNode,
          text,
          roots,
          symbolIndex,
          configManager.get().sasautos,
        );
      }
      if (tree && pushDiagnosticsEnabled) {
        const diagnostics = computeDocumentDiagnostics(
          event.document.uri,
          text,
          tree.rootNode,
          symbolIndex ?? undefined,
        );
        connection.sendDiagnostics({
          uri: event.document.uri,
          version: event.document.version,
          diagnostics,
        });
      }
    }
  });

  documents.onDidClose((event) => {
    const key = normalizeUri(event.document.uri);
    const timer = timers.get(key);
    if (timer) {
      timer.cancel();
      timers.delete(key);
    }
    documentStore?.close(key);
    pipelineHooks.onDocumentClosed?.(key);

    if (pushDiagnosticsEnabled) {
      connection.sendDiagnostics({
        uri: event.document.uri,
        diagnostics: [],
      });
    }

    if (symbolIndex) {
      reindexOrRemoveClosedFile(key, symbolIndex);
    }
  });

  const augmented = documents as TextDocuments<TextDocument> & {
    revalidateAll: (excludeUri?: string) => void;
    revalidateUri: (uri: string) => void;
  };

  augmented.revalidateAll = (excludeUri?: string) => {
    const excludedKey = excludeUri ? normalizeUri(excludeUri) : undefined;
    for (const doc of documents.all()) {
      if (excludedKey && normalizeUri(doc.uri) === excludedKey) continue;
      scheduleRevalidate(doc, 100);
    }
  };

  augmented.revalidateUri = (uri: string) => {
    const targetKey = normalizeUri(uri);
    for (const doc of documents.all()) {
      if (normalizeUri(doc.uri) === targetKey) {
        scheduleRevalidate(doc, 50);
        return;
      }
    }
  };

  return augmented;
}
