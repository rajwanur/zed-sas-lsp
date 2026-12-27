import { type DocumentLink, type DocumentLinkParams } from "vscode-languageserver/node.js";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { withDocTree, type ParseSource } from "./document-store.js";
import { IncludeGraph } from "./analysis/include-graph.js";
import { configManager } from "./config.js";

/**
 * Resolve `%INCLUDE "<path>"` and `FILENAME`-backed `%INCLUDE fileref[(member)]`
 * directives into clickable LSP DocumentLinks.
 */
export function handleDocumentLinks(
  params: DocumentLinkParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  rootUriOrRoots: string | string[],
  includeGraph?: IncludeGraph,
): DocumentLink[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;

  const roots = Array.isArray(rootUriOrRoots)
    ? rootUriOrRoots
    : rootUriOrRoots
      ? [rootUriOrRoots]
      : [];

  return withDocTree(doc, parseSource, (tree) => {
    const graph = includeGraph ?? new IncludeGraph();
    const edges = graph.resolveIncludesInTree(
      params.textDocument.uri,
      tree.rootNode,
      doc.getText(),
      roots,
      configManager.get().sasautos,
    );

    return edges.map(edge => ({
      range: edge.range,
      target: edge.targetUri,
      tooltip: edge.viaFileref
        ? `Open ${edge.rawText} (via FILENAME ${edge.viaFileref})${edge.exists ? "" : " — file not found"}`
        : `Open ${edge.rawText}${edge.exists ? "" : " — file not found"}`,
    }));
  });
}
