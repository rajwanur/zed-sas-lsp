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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GRAMMAR_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

const connection = createConnection(ProposedFeatures.all);

connection.onInitialize(async (params: InitializeParams) => {
  // Per D-19: Negotiate position encoding
  const encodings = params.capabilities.general?.positionEncodings;
  const encoding = encodings?.includes("utf-8") ? "utf-8" : "utf-16";
  setEncoding(encoding);

  // Initialize parser with SAS grammar via web-tree-sitter WASM
  await Parser.init();
  const parser = new Parser();
  const language = await Language.load(GRAMMAR_PATH);
  parser.setLanguage(language);
  setParser(parser);

  connection.console.info(
    `SAS LSP server initialized (encoding: ${encoding}, grammar loaded)`
  );

  const result: InitializeResult = {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      codeActionProvider: true,
    },
  };
  return result;
});

// Wire up documents with debounced diagnostic pipeline
const documents = setupDocuments(connection);
documents.listen(connection);

// Per D-13/D-14: Register code action handler for DIAG-03 quick fixes
connection.onCodeAction((params) => handleCodeAction(params));

connection.listen();
