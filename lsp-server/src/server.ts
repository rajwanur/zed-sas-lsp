import {
  createConnection,
  ProposedFeatures,
  InitializeParams,
  InitializeResult,
  TextDocumentSyncKind,
  FileChangeType,
} from "vscode-languageserver/node.js";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { setEncoding } from "./utils/position.js";
import { setupDocuments, setParser } from "./documents.js";
import { handleCodeAction } from "./code-actions.js";
import { SymbolIndex } from "./symbol-index.js";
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
  SEMANTIC_TOKENS_LEGEND,
} from "./semantic-tokens.js";
import { customMacroRegistry } from "./custom-macros.js";
import { handleCompletion, handleResolve } from "./completion.js";
import { handleSignatureHelp } from "./signature-help.js";
import { handleFormat, handleRangeFormat } from "./formatting.js";
import { handleOnTypeFormat } from "./formatting-ontype.js";
import { handleHover } from "./hover.js";
import { URI } from "vscode-uri";
import fs from "node:fs/promises";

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
const symbolIndex = new SymbolIndex();
let rootUri = "";

connection.onInitialize(async (params: InitializeParams) => {
  const encodings = params.capabilities.general?.positionEncodings;
  const encoding = encodings?.includes("utf-8") ? "utf-8" : "utf-16";
  setEncoding(encoding);

  await Parser.init();
  parser = new Parser();
  const language = await Language.load(GRAMMAR_PATH);
  parser.setLanguage(language);
  setParser(parser);

  connection.console.info(
    `SAS LSP server initialized (encoding: ${encoding}, grammar loaded)`
  );

  rootUri = params.rootUri ?? "";

  const initOpts = params.initializationOptions as { customMacros?: unknown } | undefined;
  if (initOpts?.customMacros) {
    customMacroRegistry.set(initOpts.customMacros);
  }

  const result: InitializeResult = {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      codeActionProvider: true,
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
        full: true,
      },
      documentFormattingProvider: true,
      documentRangeFormattingProvider: true,
      documentOnTypeFormattingProvider: {
        firstTriggerCharacter: "\n",
        moreTriggerCharacter: [";"],
      },
    },
  };
  return result;
});

connection.onInitialized(async () => {
  if (rootUri) {
    try {
      const rootPath = URI.parse(rootUri).fsPath;
      await scanWorkspaceFiles(rootPath, rootPath);
      connection.console.info(`Workspace scan complete for ${rootUri}`);
    } catch (err) {
      connection.console.error(`Workspace scan failed: ${err}`);
    }
  }
});

const documents = setupDocuments(connection, symbolIndex);
documents.listen(connection);

connection.onCodeAction((params) => handleCodeAction(params));

connection.onDefinition((params) =>
  handleDefinition(params, symbolIndex, documents, parser!)
);
connection.onReferences((params) =>
  handleReferences(params, symbolIndex, documents, parser!)
);
connection.onRenameRequest((params) =>
  handleRename(params, symbolIndex, documents, parser!)
);
connection.onPrepareRename((params) =>
  handlePrepareRename(params, symbolIndex, documents, parser!)
);

connection.onDocumentSymbol((params) =>
  handleDocumentSymbols(params, documents, parser!)
);
connection.onWorkspaceSymbol((params) =>
  handleWorkspaceSymbols(params, symbolIndex)
);
connection.onDocumentHighlight((params) =>
  handleDocumentHighlight(params, symbolIndex, documents, parser!)
);
connection.onFoldingRanges((params) =>
  handleFoldingRanges(params, documents, parser!)
);

connection.onNotification("sas/setCustomMacros", (payload: unknown) => {
  try {
    customMacroRegistry.set(payload);
  } catch {
    customMacroRegistry.clear();
  }
});

connection.onCompletion((params) =>
  handleCompletion(params, symbolIndex, documents, parser!)
);
connection.onCompletionResolve((item) =>
  handleResolve(item)
);
connection.onSignatureHelp((params) =>
  handleSignatureHelp(params, documents, parser!, symbolIndex)
);

connection.onDocumentFormatting((params) =>
  handleFormat(params, documents, parser!)
);
connection.onDocumentRangeFormatting((params) =>
  handleRangeFormat(params, documents, parser!)
);

connection.onDocumentOnTypeFormatting((params) =>
  handleOnTypeFormat(params, documents, parser!)
);

connection.onHover((params) =>
  handleHover(params, symbolIndex, documents, parser!)
);

connection.onDocumentLinks((params) =>
  handleDocumentLinks(params, documents, parser!, rootUri)
);

connection.languages.semanticTokens.on((params) =>
  handleSemanticTokensFull(params, documents, parser!, symbolIndex)
);

connection.onDidChangeWatchedFiles(async (params) => {
  for (const change of params.changes) {
    if (!change.uri.toLowerCase().endsWith(".sas")) continue;
    if (change.type === FileChangeType.Deleted) {
      symbolIndex.removeFile(change.uri);
      continue;
    }
    try {
      const fsPath = URI.parse(change.uri).fsPath;
      const text = await fs.readFile(fsPath, "utf-8");
      if (parser) {
        const tree = parser.parse(text);
        if (tree) {
          const normalizedUri = URI.file(fsPath).toString();
          symbolIndex.updateFile(normalizedUri, tree.rootNode, text);
        }
      }
    } catch {
      // Skip unreadable changed files
    }
  }
});

async function scanWorkspaceFiles(
  dirPath: string,
  _rootPath: string,
): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(dirPath, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      await scanWorkspaceFiles(path.join(dirPath, entry.name), dirPath);
    } else if (
      entry.isFile() &&
      entry.name.toLowerCase().endsWith(".sas")
    ) {
      const fullPath = path.join(dirPath, entry.name);
      try {
        const text = await fs.readFile(fullPath, "utf-8");
        if (parser) {
          const tree = parser.parse(text);
          if (tree) {
            const uri = URI.file(fullPath).toString();
            symbolIndex.updateFile(uri, tree.rootNode, text);
          }
        }
      } catch {
        // Skip unreadable files
      }
    }
  }
}

connection.listen();
