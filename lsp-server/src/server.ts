import {
  createConnection,
  ProposedFeatures,
  InitializeParams,
  InitializeResult,
  TextDocumentSyncKind,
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
} from "./navigation.js";
import { handleCompletion, handleResolve } from "./completion.js";
import { handleSignatureHelp } from "./signature-help.js";
import { handleFormat } from "./formatting.js";
import { handleOnTypeFormat } from "./formatting-ontype.js";
import { handleHover } from "./hover.js";
import { URI } from "vscode-uri";
import fs from "node:fs/promises";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GRAMMAR_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

const connection = createConnection(ProposedFeatures.all);

// Module-level parser instance shared with navigation handlers
let parser: Parser | null = null;

// Symbol index for workspace-wide navigation
const symbolIndex = new SymbolIndex();

// Store rootUri from onInitialize for use in onInitialized
let rootUri = "";

connection.onInitialize(async (params: InitializeParams) => {
  // Per D-19: Negotiate position encoding
  const encodings = params.capabilities.general?.positionEncodings;
  const encoding = encodings?.includes("utf-8") ? "utf-8" : "utf-16";
  setEncoding(encoding);

  // Initialize parser with SAS grammar via web-tree-sitter WASM
  await Parser.init();
  parser = new Parser();
  const language = await Language.load(GRAMMAR_PATH);
  parser.setLanguage(language);
  setParser(parser);

  connection.console.info(
    `SAS LSP server initialized (encoding: ${encoding}, grammar loaded)`
  );

  // Store rootUri for workspace scanning in onInitialized
  rootUri = params.rootUri ?? "";

  const result: InitializeResult = {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      codeActionProvider: true,
      definitionProvider: true,
      referencesProvider: true,
      renameProvider: {
        prepareProvider: true,
      },
      completionProvider: {
        triggerCharacters: ["&", "(", "."],
        resolveProvider: true,
      },
      signatureHelpProvider: {
        triggerCharacters: ["("],
      },
      hoverProvider: true,
      documentFormattingProvider: true,
      documentOnTypeFormattingProvider: {
        firstTriggerCharacter: "\n",
        moreTriggerCharacter: [";"],
      },
    },
  };
  return result;
});

connection.onInitialized(async () => {
  // Per D-05: Scan all .sas files in workspace root to build initial symbol index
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

// Wire up documents with debounced diagnostic pipeline
const documents = setupDocuments(connection, symbolIndex);
documents.listen(connection);

// Per D-13/D-14: Register code action handler for DIAG-03 quick fixes
connection.onCodeAction((params) => handleCodeAction(params));

// Navigation handlers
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

// Completion and signature help handlers
connection.onCompletion((params) =>
  handleCompletion(params, symbolIndex, documents, parser!)
);
connection.onCompletionResolve((item) =>
  handleResolve(item)
);
connection.onSignatureHelp((params) =>
  handleSignatureHelp(params, documents, parser!)
);

// Formatting handler (FMT-01)
connection.onDocumentFormatting((params) =>
  handleFormat(params, documents, parser!)
);

// On-type formatting handler (Phase 2, 2C — auto-indent on newline)
connection.onDocumentOnTypeFormatting((params) =>
  handleOnTypeFormat(params, documents, parser!)
);

// Hover handler (Phase 2, 2A — rich documentation)
connection.onHover((params) =>
  handleHover(params, symbolIndex, documents, parser!)
);

/**
 * Recursively scan a directory for .sas files and index them.
 * Per D-05: Called from onInitialized to build initial symbol index.
 */
async function scanWorkspaceFiles(
  dirPath: string,
  _rootPath: string
): Promise<void> {
  let entries;
  try {
    entries = await fs.readdir(dirPath, { withFileTypes: true });
  } catch {
    return; // Directory not accessible, skip
  }

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      await scanWorkspaceFiles(fullPath, dirPath);
    } else if (
      entry.isFile() &&
      entry.name.toLowerCase().endsWith(".sas")
    ) {
      try {
        const text = await fs.readFile(fullPath, "utf-8");
        if (parser) {
          const tree = parser.parse(text);
          if (tree) {
            const uri = `file:///${fullPath.replace(/\\/g, "/")}`;
            symbolIndex.updateFile(uri, tree.rootNode);
          }
        }
      } catch {
        // Skip unreadable files
      }
    }
  }
}

connection.listen();
