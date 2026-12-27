import {
  DocumentDiagnosticReportKind,
  type Diagnostic,
  type DocumentDiagnosticParams,
  type DocumentDiagnosticReport,
  type WorkspaceDiagnosticParams,
  type WorkspaceDiagnosticReport,
  type WorkspaceDocumentDiagnosticReport,
} from "vscode-languageserver/node.js";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { computeDocumentDiagnostics } from "./documents.js";
import { configManager } from "./config.js";
import type { DocumentStore } from "./document-store.js";
import type { SymbolIndex } from "./symbol-index.js";

function computeResultId(
  version: number | string,
  symbolIndex: SymbolIndex,
): string {
  return `${version}:${symbolIndex.getEpoch()}:${configManager.getEpoch()}`;
}

export function handleDocumentDiagnostic(
  params: DocumentDiagnosticParams,
  documents: TextDocuments<TextDocument>,
  documentStore: DocumentStore,
  symbolIndex: SymbolIndex,
): DocumentDiagnosticReport {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) {
    return {
      kind: DocumentDiagnosticReportKind.Full,
      items: [],
    };
  }

  const resultId = computeResultId(doc.version, symbolIndex);
  if (params.previousResultId && params.previousResultId === resultId) {
    return {
      kind: DocumentDiagnosticReportKind.Unchanged,
      resultId,
    };
  }

  const tree = documentStore.getTree(doc.uri, doc);
  const items: Diagnostic[] = tree
    ? computeDocumentDiagnostics(doc.uri, doc.getText(), tree.rootNode, symbolIndex)
    : [];

  return {
    kind: DocumentDiagnosticReportKind.Full,
    resultId,
    items,
  };
}

export function handleWorkspaceDiagnostic(
  params: WorkspaceDiagnosticParams,
  documents: TextDocuments<TextDocument>,
  documentStore: DocumentStore,
  symbolIndex: SymbolIndex,
): WorkspaceDiagnosticReport {
  const prevByUri = new Map<string, string>();
  for (const prev of params.previousResultIds ?? []) {
    prevByUri.set(prev.uri, prev.value);
  }

  const items: WorkspaceDocumentDiagnosticReport[] = [];
  for (const doc of documents.all()) {
    const resultId = computeResultId(doc.version, symbolIndex);
    if (prevByUri.get(doc.uri) === resultId) {
      items.push({
        uri: doc.uri,
        version: doc.version,
        kind: DocumentDiagnosticReportKind.Unchanged,
        resultId,
      });
      continue;
    }

    const tree = documentStore.getTree(doc.uri, doc);
    const diagnostics = tree
      ? computeDocumentDiagnostics(doc.uri, doc.getText(), tree.rootNode, symbolIndex)
      : [];

    items.push({
      uri: doc.uri,
      version: doc.version,
      kind: DocumentDiagnosticReportKind.Full,
      resultId,
      items: diagnostics,
    });
  }

  return { items };
}
