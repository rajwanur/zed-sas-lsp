import {
  createConnection,
  ProposedFeatures,
  InitializeParams,
  InitializeResult,
  TextDocumentSyncKind,
  FileChangeType,
  CodeActionKind,
} from "vscode-languageserver/node.js";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs/promises";
import { URI } from "vscode-uri";
import { setEncoding } from "./utils/position.js";
import { normalizeUri, uriToFsPath } from "./utils/uri.js";
import {
  setupDocuments,
  setDocumentStore,
  setPushDiagnosticsEnabled,
  setWorkspaceRootsForDocuments,
} from "./documents.js";
import { DocumentStore } from "./document-store.js";
import { configManager } from "./config.js";
import { handleCodeAction, SOURCE_FIX_ALL_SAS } from "./code-actions.js";
import { SymbolIndex } from "./symbol-index.js";
import { DatasetSchemaIndex } from "./analysis/dataset-schema.js";
import { IncludeGraph } from "./analysis/include-graph.js";
import {
  handleDefinition,
  handleReferences,
  handleRename,
  handlePrepareRename,
  handleDocumentSymbols,
  handleWorkspaceSymbols,
  handleDocumentHighlight,
} from "./navigation.js";
import { handleFoldingRanges } from "./folding.js";
import { handleDocumentLinks } from "./document-links.js";
import {
  handleSemanticTokensFull,
  handleSemanticTokensDelta,
  handleSemanticTokensRange,
  semanticTokensCache,
  SEMANTIC_TOKENS_LEGEND,
} from "./semantic-tokens.js";
import {
  handleDocumentDiagnostic,
  handleWorkspaceDiagnostic,
} from "./pull-diagnostics.js";
import { handleInlayHints } from "./inlay-hints.js";
import { handleLinkedEditingRange } from "./linked-editing.js";
import {
  handlePrepareCallHierarchy,
  handleIncomingCalls,
  handleOutgoingCalls,
} from "./call-hierarchy.js";
import { handleSelectionRanges } from "./selection-range.js";
import {
  handleDocumentColors,
  handleColorPresentation,
} from "./document-colors.js";
import { customMacroRegistry } from "./custom-macros.js";
import { handleCompletionList, handleResolve } from "./completion.js";
import { handleSignatureHelp } from "./signature-help.js";
import { handleFormat, handleRangeFormat } from "./formatting.js";
import { handleOnTypeFormat } from "./formatting-ontype.js";
import { handleHover } from "./hover.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GRAMMAR_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "target",
  "dist",
  "build",
  ".ts-cache",
  ".venv",
  "__pycache__",
]);

const connection = createConnection(ProposedFeatures.all);

let parser: Parser | null = null;
let documentStore: DocumentStore | null = null;
const symbolIndex = new SymbolIndex();
const datasetSchemaIndex = new DatasetSchemaIndex();
const includeGraph = new IncludeGraph();
let workspaceRoots: string[] = [];
let sasautosIndexedUris = new Set<string>();
let clientSupportsPullDiagnostics = false;
let clientSupportsWorkspaceConfig = false;
let clientSnippetSupport = false;
let clientSupportsWorkspaceFolders = false;

function getParseSource(): DocumentStore | Parser {
  return documentStore ?? parser!;
}

connection.onInitialize(async (params: InitializeParams) => {
  // Explicitly standardize on UTF-16 wire encoding (matches web-tree-sitter, JS strings,
  // vscode-languageserver-textdocument, and Zed's native UTF-8 <-> UTF-16 bridge).
  setEncoding("utf-16");

  await Parser.init();
  parser = new Parser();
  const language = await Language.load(GRAMMAR_PATH);
  parser.setLanguage(language);
  documentStore = new DocumentStore(parser);
  setDocumentStore(documentStore);

  clientSupportsPullDiagnostics = Boolean(params.capabilities.textDocument?.diagnostic);
  clientSupportsWorkspaceConfig = Boolean(params.capabilities.workspace?.configuration);
  clientSupportsWorkspaceFolders = Boolean(params.capabilities.workspace?.workspaceFolders);
  clientSnippetSupport = Boolean(
    params.capabilities.textDocument?.completion?.completionItem?.snippetSupport,
  );
  setPushDiagnosticsEnabled(!clientSupportsPullDiagnostics);

  connection.console.info(
    `SAS LSP server initialized (encoding: utf-16, pullDiagnostics: ${clientSupportsPullDiagnostics}, grammar loaded)`,
  );

  if (params.workspaceFolders && params.workspaceFolders.length > 0) {
    workspaceRoots = params.workspaceFolders.map(f => normalizeUri(f.uri));
  } else if (params.rootUri) {
    workspaceRoots = [normalizeUri(params.rootUri)];
  } else {
    workspaceRoots = [];
  }
  setWorkspaceRootsForDocuments(workspaceRoots);

  if (params.initializationOptions) {
    configManager.update(params.initializationOptions);
  }

  const result: InitializeResult = {
    capabilities: {
      positionEncoding: "utf-16",
      textDocumentSync: TextDocumentSyncKind.Incremental,
      codeActionProvider: {
        codeActionKinds: [
          CodeActionKind.QuickFix,
          CodeActionKind.RefactorExtract,
          SOURCE_FIX_ALL_SAS,
        ],
      },
      definitionProvider: true,
      referencesProvider: true,
      documentHighlightProvider: true,
      foldingRangeProvider: true,
      renameProvider: {
        prepareProvider: true,
      },
      documentSymbolProvider: true,
      workspaceSymbolProvider: true,
      completionProvider: {
        triggerCharacters: ["&", "%", "(", "."],
        resolveProvider: true,
      },
      signatureHelpProvider: {
        triggerCharacters: ["(", ","],
      },
      hoverProvider: true,
      documentLinkProvider: {
        resolveProvider: false,
      },
      semanticTokensProvider: {
        legend: SEMANTIC_TOKENS_LEGEND,
        full: { delta: true },
        range: true,
      },
      diagnosticProvider: {
        interFileDependencies: true,
        workspaceDiagnostics: true,
      },
      inlayHintProvider: true,
      linkedEditingRangeProvider: true,
      callHierarchyProvider: true,
      selectionRangeProvider: true,
      colorProvider: true,
      documentFormattingProvider: true,
      documentRangeFormattingProvider: true,
      documentOnTypeFormattingProvider: {
        firstTriggerCharacter: "\n",
        moreTriggerCharacter: [";"],
      },
      workspace: {
        workspaceFolders: {
          supported: true,
          changeNotifications: true,
        },
      },
    },
  };
  return result;
});

const documents = setupDocuments(connection, symbolIndex, {
  datasetSchemaIndex,
  includeGraph,
  getWorkspaceRoots: () => workspaceRoots,
  onGlobalSymbolsChanged: (changedUri) => {
    documents.revalidateAll(changedUri);
    if (clientSupportsPullDiagnostics) {
      connection.languages.diagnostics.refresh();
    }
  },
  onDocumentClosed: (closedUri) => {
    semanticTokensCache.clearUri(closedUri);
  },
});
documents.listen(connection);

async function indexDirectoryWithProgress(
  roots: string[],
  label: string,
  trackAsSasautos = false,
): Promise<void> {
  if (!documentStore || roots.length === 0) return;

  const cfg = configManager.get();
  const maxFiles = cfg.workspace.maxIndexedFiles;
  const maxBytes = cfg.workspace.maxFileSizeBytes;
  const excludePatterns = cfg.workspace.excludeGlobs.map(g => g.toLowerCase());
  const visitedDirs = new Set<string>();
  let indexedCount = 0;

  let progress: Awaited<ReturnType<typeof connection.window.createWorkDoneProgress>> | null = null;
  try {
    progress = await connection.window.createWorkDoneProgress();
    progress.begin(label, 0, "Scanning SAS files...");
  } catch {
    progress = null;
  }

  const walk = async (dirPath: string): Promise<void> => {
    if (indexedCount >= maxFiles) return;
    let realDir: string;
    try {
      realDir = await fs.realpath(dirPath);
    } catch {
      return;
    }
    if (visitedDirs.has(realDir)) return;
    visitedDirs.add(realDir);

    let entries;
    try {
      entries = await fs.readdir(realDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (indexedCount >= maxFiles) break;
      const fullPath = path.join(realDir, entry.name);
      const lowerName = entry.name.toLowerCase();
      if (excludePatterns.some(pat => pat && fullPath.toLowerCase().includes(pat))) {
        continue;
      }

      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
        await walk(fullPath);
      } else if (entry.isFile() && lowerName.endsWith(".sas")) {
        try {
          const stat = await fs.stat(fullPath);
          if (stat.size > maxBytes) continue;
          const text = await fs.readFile(fullPath, "utf-8");
          const uri = normalizeUri(URI.file(fullPath).toString());
          documentStore!.withTempTree(text, (tree) => {
            symbolIndex.updateFile(uri, tree.rootNode, text);
            datasetSchemaIndex.updateFile(uri, tree.rootNode, text);
            includeGraph.updateFile(
              uri,
              tree.rootNode,
              text,
              workspaceRoots,
              symbolIndex,
              configManager.get().sasautos,
            );
          });
          if (trackAsSasautos) sasautosIndexedUris.add(uri);
          indexedCount++;
          if (indexedCount % 10 === 0) {
            progress?.report(`Indexed ${indexedCount} file(s)...`);
            await new Promise<void>(resolve => setImmediate(resolve));
          }
        } catch {
          // Skip unreadable files
        }
      }
    }
  };

  try {
    for (const r of roots) {
      const fsPath = r.startsWith("file:") ? uriToFsPath(r) : r;
      if (fsPath) await walk(fsPath);
    }
  } finally {
    progress?.done();
  }
  connection.console.info(`${label}: indexed ${indexedCount} SAS file(s)`);
}

async function rescanSasautos(): Promise<void> {
  for (const oldUri of sasautosIndexedUris) {
    symbolIndex.removeFile(oldUri);
    datasetSchemaIndex.removeFile(oldUri);
    includeGraph.removeFile(oldUri);
  }
  sasautosIndexedUris = new Set();
  const dirs = configManager.get().sasautos;
  if (dirs.length > 0) {
    await indexDirectoryWithProgress(dirs, "Indexing SASAUTOS", true);
  }
}

connection.onInitialized(async () => {
  if (clientSupportsWorkspaceConfig) {
    try {
      const remoteCfg = await connection.workspace.getConfiguration("sas");
      if (remoteCfg) configManager.update(remoteCfg);
    } catch {
      // Client refused configuration pull; retain initOptions/defaults
    }
  }

  if (clientSupportsWorkspaceFolders) {
    connection.workspace.onDidChangeWorkspaceFolders(async (event) => {
      for (const removed of event.removed) {
        const remUri = normalizeUri(removed.uri);
        workspaceRoots = workspaceRoots.filter(r => r !== remUri);
        for (const indexed of symbolIndex.getIndexedUris()) {
          if (indexed.startsWith(remUri) && !workspaceRoots.some(r => indexed.startsWith(r))) {
            symbolIndex.removeFile(indexed);
            datasetSchemaIndex.removeFile(indexed);
            includeGraph.removeFile(indexed);
          }
        }
      }
      const addedUris: string[] = [];
      for (const added of event.added) {
        const addUri = normalizeUri(added.uri);
        if (!workspaceRoots.includes(addUri)) {
          workspaceRoots.push(addUri);
          addedUris.push(addUri);
        }
      }
      setWorkspaceRootsForDocuments(workspaceRoots);
      if (addedUris.length > 0) {
        await indexDirectoryWithProgress(addedUris, "Indexing SAS workspace");
      }
      documents.revalidateAll();
      if (clientSupportsPullDiagnostics) {
        connection.languages.diagnostics.refresh();
      }
    });
  }

  try {
    if (workspaceRoots.length > 0) {
      await indexDirectoryWithProgress(workspaceRoots, "Indexing SAS workspace");
    }
    if (configManager.get().sasautos.length > 0) {
      await rescanSasautos();
    }
    documents.revalidateAll();
    if (clientSupportsPullDiagnostics) {
      connection.languages.diagnostics.refresh();
    }
  } catch (err) {
    connection.console.error(`Workspace scan failed: ${err}`);
  }
});

connection.onDidChangeConfiguration(async (params) => {
  const res = configManager.update(params.settings);
  if (res.sasautosChanged) {
    await rescanSasautos();
  }
  if (res.diagnosticsChanged || res.sasautosChanged) {
    documents.revalidateAll();
    if (clientSupportsPullDiagnostics) {
      connection.languages.diagnostics.refresh();
    }
  }
});

connection.onCodeAction((params) =>
  handleCodeAction(params, documents, getParseSource())
);

connection.onDefinition((params) =>
  handleDefinition(params, symbolIndex, documents, getParseSource(), datasetSchemaIndex)
);
connection.onReferences((params) =>
  handleReferences(params, symbolIndex, documents, getParseSource(), datasetSchemaIndex)
);
connection.onRenameRequest((params) =>
  handleRename(params, symbolIndex, documents, getParseSource(), datasetSchemaIndex)
);
connection.onPrepareRename((params) =>
  handlePrepareRename(params, symbolIndex, documents, getParseSource(), datasetSchemaIndex)
);

connection.onDocumentSymbol((params) =>
  handleDocumentSymbols(params, documents, getParseSource())
);
connection.onWorkspaceSymbol((params) =>
  handleWorkspaceSymbols(params, symbolIndex)
);
connection.onDocumentHighlight((params) =>
  handleDocumentHighlight(params, symbolIndex, documents, getParseSource(), datasetSchemaIndex)
);
connection.onFoldingRanges((params) =>
  handleFoldingRanges(params, documents, getParseSource())
);

connection.onNotification("sas/setCustomMacros", (payload: unknown) => {
  try {
    customMacroRegistry.set(payload);
  } catch {
    customMacroRegistry.clear();
  }
});

connection.onCompletion((params) =>
  handleCompletionList(params, symbolIndex, documents, getParseSource(), {
    datasetSchemaIndex,
    snippetSupport: clientSnippetSupport,
    workspaceRoots,
  })
);
connection.onCompletionResolve((item) => handleResolve(item));
connection.onSignatureHelp((params) =>
  handleSignatureHelp(params, documents, parser!, symbolIndex)
);

connection.onDocumentFormatting((params) =>
  handleFormat(params, documents, getParseSource())
);
connection.onDocumentRangeFormatting((params) =>
  handleRangeFormat(params, documents, getParseSource())
);
connection.onDocumentOnTypeFormatting((params) =>
  handleOnTypeFormat(params, documents, getParseSource())
);

connection.onHover((params) =>
  handleHover(params, symbolIndex, documents, getParseSource(), datasetSchemaIndex, includeGraph)
);

connection.onDocumentLinks((params) =>
  handleDocumentLinks(params, documents, getParseSource(), workspaceRoots, includeGraph)
);

connection.languages.semanticTokens.on((params) =>
  handleSemanticTokensFull(params, documents, getParseSource(), symbolIndex)
);
connection.languages.semanticTokens.onDelta((params) =>
  handleSemanticTokensDelta(params, documents, getParseSource(), symbolIndex)
);
connection.languages.semanticTokens.onRange((params) =>
  handleSemanticTokensRange(params, documents, getParseSource(), symbolIndex)
);

connection.languages.diagnostics.on((params) =>
  handleDocumentDiagnostic(params, documents, documentStore!, symbolIndex)
);
connection.languages.diagnostics.onWorkspace((params) =>
  handleWorkspaceDiagnostic(params, documents, documentStore!, symbolIndex)
);

connection.languages.inlayHint.on((params) =>
  handleInlayHints(
    params,
    documents,
    getParseSource(),
    symbolIndex,
    datasetSchemaIndex,
    configManager.get().inlayHints,
  )
);

connection.languages.onLinkedEditingRange((params) =>
  handleLinkedEditingRange(params, documents, getParseSource())
);

connection.languages.callHierarchy.onPrepare((params) =>
  handlePrepareCallHierarchy(params, symbolIndex, documents, getParseSource())
);
connection.languages.callHierarchy.onIncomingCalls((params) =>
  handleIncomingCalls(params, symbolIndex, documents, getParseSource())
);
connection.languages.callHierarchy.onOutgoingCalls((params) =>
  handleOutgoingCalls(params, symbolIndex, documents, getParseSource())
);

connection.onSelectionRanges((params) =>
  handleSelectionRanges(params, documents, getParseSource())
);

connection.onDocumentColor((params) =>
  handleDocumentColors(params, documents, getParseSource())
);
connection.onColorPresentation((params) =>
  handleColorPresentation(params)
);

connection.onDidChangeWatchedFiles(async (params) => {
  let anyChanged = false;
  for (const change of params.changes) {
    if (!change.uri.toLowerCase().endsWith(".sas")) continue;
    const normUri = normalizeUri(change.uri);
    documentStore?.invalidateDisk(normUri);
    if (change.type === FileChangeType.Deleted) {
      if (symbolIndex.removeFile(normUri)) anyChanged = true;
      datasetSchemaIndex.removeFile(normUri);
      includeGraph.removeFile(normUri);
      continue;
    }
    try {
      const fsPath = uriToFsPath(normUri);
      if (!fsPath) continue;
      const text = await fs.readFile(fsPath, "utf-8");
      documentStore?.withTempTree(text, (tree) => {
        if (symbolIndex.updateFile(normUri, tree.rootNode, text)) anyChanged = true;
        datasetSchemaIndex.updateFile(normUri, tree.rootNode, text);
        includeGraph.updateFile(
          normUri,
          tree.rootNode,
          text,
          workspaceRoots,
          symbolIndex,
          configManager.get().sasautos,
        );
      });
    } catch {
      // Skip unreadable changed files
    }
  }
  if (anyChanged) {
    documents.revalidateAll();
    if (clientSupportsPullDiagnostics) {
      connection.languages.diagnostics.refresh();
    }
  }
});

connection.onShutdown(() => {
  documentStore?.dispose();
});

connection.listen();
