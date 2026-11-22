import { TextDocuments } from "vscode-languageserver/node.js";
import { TextDocument } from "vscode-languageserver-textdocument";
import type { Connection } from "vscode-languageserver/node.js";
import type { Language, Parser } from "web-tree-sitter";
import { collectErrors } from "./diagnostics.js";
import { lintSemantic } from "./semantic-linter.js";
import { createDebounceTimer } from "./utils/debounce.js";
import type { SymbolIndex } from "./symbol-index.js";

let parser: Parser | null = null;
let symbolIndex: SymbolIndex | null = null;

export function setParser(p: Parser): void {
  parser = p;
}

/**
 * Set up document management with debounced diagnostic pipeline.
 *
 * Per D-09: Re-parse and re-diagnose on every document change.
 * Per D-16: Debounce 500ms after last change.
 * Per D-17: Discard stale diagnostic results when version has moved on.
 * Per D-15: Use push diagnostics via textDocument/publishDiagnostics.
 */
export function setupDocuments(
  connection: Connection,
  index: SymbolIndex
): TextDocuments<TextDocument> {
  symbolIndex = index;
  const documents = new TextDocuments(TextDocument);

  // Per-document debounce timers
  const timers = new Map<string, { trigger: () => void; cancel: () => void }>();

  documents.onDidChangeContent((change) => {
    const uri = change.document.uri;
    const version = change.document.version;

    // Cancel any existing timer for this document
    const existing = timers.get(uri);
    if (existing) existing.cancel();

    // Per D-16: Debounce 500ms after last change
    const timer = createDebounceTimer(() => {
      // Per D-17: Re-read current version -- if it has moved on, discard
      const doc = documents.get(uri);
      if (!doc || doc.version !== version) return;

      if (!parser) return;
      const sourceText = doc.getText();
      const tree = parser.parse(sourceText);

      // Per D-15: Push diagnostics (syntax errors + semantic warnings).
      // Phase 2 (2C): pass the raw text so lint rules can do regex-level checks.
      const syntaxDiags = collectErrors(tree!.rootNode, sourceText);
      const semanticDiags = lintSemantic(tree!.rootNode, sourceText, symbolIndex ?? undefined);
      const diagnostics = [...syntaxDiags, ...semanticDiags];
      connection.sendDiagnostics({
        uri,
        version,
        diagnostics,
      });

      // Per D-06: Update symbol index on document change
      if (symbolIndex) {
        symbolIndex.updateFile(uri, tree!.rootNode, sourceText);
      }
    }, 500);

    timers.set(uri, timer);
    timer.trigger();
  });

  // Per D-06: Index symbols when document opens
  documents.onDidOpen((event) => {
    if (!parser) return;
    const text = event.document.getText();
    const tree = parser.parse(text);
    if (tree && symbolIndex) {
      symbolIndex.updateFile(event.document.uri, tree.rootNode, text);
    }
  });

  documents.onDidClose((event) => {
    const timer = timers.get(event.document.uri);
    if (timer) {
      timer.cancel();
      timers.delete(event.document.uri);
    }
    // Clear diagnostics for closed document
    connection.sendDiagnostics({
      uri: event.document.uri,
      diagnostics: [],
    });

    // Per D-06: Remove symbols when document closes
    if (symbolIndex) {
      symbolIndex.removeFile(event.document.uri);
    }
  });

  return documents;
}
