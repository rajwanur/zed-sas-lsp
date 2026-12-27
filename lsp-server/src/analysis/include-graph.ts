import fs from "node:fs";
import path from "node:path";
import type { Node as SyntaxNode } from "web-tree-sitter";
import type { Range } from "vscode-languageserver/node.js";
import { URI } from "vscode-uri";
import { NODE_TYPES } from "./node-types.js";
import { findNodesByType } from "./ast-helpers.js";
import { nodeToRange } from "../utils/position.js";
import { normalizeUri, uriToFsPath } from "../utils/uri.js";
import type { SymbolIndex } from "../symbol-index.js";

export interface IncludeEdge {
  fromUri: string;
  targetUri: string;
  rawText: string;
  range: Range; // inner path or fileref range for DocumentLink
  exists: boolean;
  viaFileref?: string;
}

function unquote(raw: string): string {
  const t = raw.trim();
  if (
    t.length >= 2 &&
    ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"')))
  ) {
    const q = t[0];
    return t.slice(1, -1).replace(new RegExp(q + q, "g"), q);
  }
  return t;
}

/** Extract `fileref -> raw path` mappings from all `FILENAME` statements in a file. */
export function extractFilenamePaths(rootNode: SyntaxNode): Map<string, string> {
  const map = new Map<string, string>();
  for (const stmt of findNodesByType(rootNode, NODE_TYPES.filename_statement)) {
    const nameNode = stmt.childForFieldName("name");
    if (!nameNode) continue;
    const strNodes = findNodesByType(stmt, NODE_TYPES.quoted_string);
    if (strNodes.length > 0) {
      const p = unquote(strNodes[0].text);
      if (p && !/[&%]/.test(p)) {
        map.set(nameNode.text.toLowerCase(), p);
      }
    }
  }
  return map;
}

/**
 * Tracks `%INCLUDE` edges across workspace files (supporting both quoted paths
 * and `FILENAME`-backed `%include fileref;` / `%include fileref(member.sas);`).
 */
export class IncludeGraph {
  private outgoing = new Map<string, IncludeEdge[]>();
  private incoming = new Map<string, Set<string>>();
  private filerefPathsByUri = new Map<string, Map<string, string>>();

  updateFile(
    uri: string,
    rootNode: SyntaxNode,
    sourceText: string,
    workspaceRoots: string[],
    _symbolIndex?: SymbolIndex,
    sasautos: string[] = [],
  ): IncludeEdge[] {
    const key = normalizeUri(uri);
    this.removeFile(key);

    const localRefs = extractFilenamePaths(rootNode);
    if (localRefs.size > 0) {
      this.filerefPathsByUri.set(key, localRefs);
    }

    const edges = this.resolveIncludesInTree(key, rootNode, sourceText, workspaceRoots, sasautos, localRefs);
    if (edges.length > 0) {
      this.outgoing.set(key, edges);
      for (const edge of edges) {
        const tgt = normalizeUri(edge.targetUri);
        const set = this.incoming.get(tgt) ?? new Set<string>();
        set.add(key);
        this.incoming.set(tgt, set);
      }
    }
    return edges;
  }

  /** Compute include edges for a file without mutating graph state. */
  resolveIncludesInTree(
    uri: string,
    rootNode: SyntaxNode,
    sourceText: string,
    workspaceRoots: string[],
    sasautos: string[] = [],
    localFilerefs?: Map<string, string>,
  ): IncludeEdge[] {
    const key = normalizeUri(uri);
    const fsPath = uriToFsPath(key);
    const docDir = fsPath ? path.dirname(fsPath) : "";
    const fileRefs = localFilerefs ?? extractFilenamePaths(rootNode);

    const lookupFileref = (refName: string): string | undefined => {
      const low = refName.toLowerCase();
      const local = fileRefs.get(low);
      if (local) return local;
      for (const map of this.filerefPathsByUri.values()) {
        const hit = map.get(low);
        if (hit) return hit;
      }
      return undefined;
    };

    const resolvePath = (rawPath: string): { resolved: string; exists: boolean } | null => {
      if (!rawPath || /[&%]/.test(rawPath)) return null;
      const candidates: string[] = [];
      if (path.isAbsolute(rawPath)) {
        candidates.push(rawPath);
      } else {
        if (docDir) candidates.push(path.resolve(docDir, rawPath));
        for (const root of workspaceRoots) {
          const rootFs = root.startsWith("file:") ? uriToFsPath(root) : root;
          if (rootFs && rootFs !== docDir) {
            candidates.push(path.resolve(rootFs, rawPath));
          }
        }
        for (const autoDir of sasautos) {
          if (autoDir) candidates.push(path.resolve(autoDir, rawPath));
        }
      }
      const existing = candidates.find(c => {
        try {
          return fs.existsSync(c);
        } catch {
          return false;
        }
      });
      if (existing) return { resolved: existing, exists: true };
      return candidates[0] ? { resolved: candidates[0], exists: false } : null;
    };

    const edges: IncludeEdge[] = [];
    for (const inc of findNodesByType(rootNode, NODE_TYPES.include_statement)) {
      const strNodes = findNodesByType(inc, NODE_TYPES.quoted_string);
      if (strNodes.length > 0) {
        for (const strNode of strNodes) {
          const rawPath = unquote(strNode.text);
          const hit = resolvePath(rawPath);
          if (!hit) continue;
          const fullRange = nodeToRange(strNode, sourceText);
          const innerRange: Range = {
            start: { line: fullRange.start.line, character: fullRange.start.character + 1 },
            end: {
              line: fullRange.end.line,
              character: Math.max(fullRange.start.character + 1, fullRange.end.character - 1),
            },
          };
          edges.push({
            fromUri: key,
            targetUri: URI.file(hit.resolved).toString(),
            rawText: rawPath,
            range: innerRange,
            exists: hit.exists,
          });
        }
        continue;
      }

      // Check `%include fileref;` or `%include fileref(member);`
      const children = inc.children;
      for (let i = 1; i < children.length; i++) {
        const ch = children[i];
        if (ch.type === "/") break;
        if (ch.type !== NODE_TYPES.identifier) continue;
        const refPath = lookupFileref(ch.text);
        if (!refPath) continue;

        let memberName: string | undefined;
        let endNode = ch;
        if (children[i + 1]?.type === "(" && children[i + 2]?.type === NODE_TYPES.identifier) {
          memberName = children[i + 2].text;
          endNode = children[i + 3]?.type === ")" ? children[i + 3] : children[i + 2];
          i += children[i + 3]?.type === ")" ? 3 : 2;
        }

        const rawTarget = memberName
          ? path.join(refPath, memberName.toLowerCase().endsWith(".sas") ? memberName : `${memberName}.sas`)
          : refPath;
        const hit = resolvePath(rawTarget);
        if (!hit) continue;
        const startPos = nodeToRange(ch, sourceText).start;
        const endPos = nodeToRange(endNode, sourceText).end;
        edges.push({
          fromUri: key,
          targetUri: URI.file(hit.resolved).toString(),
          rawText: rawTarget,
          range: { start: startPos, end: endPos },
          exists: hit.exists,
          viaFileref: ch.text,
        });
      }
    }

    return edges;
  }

  getIncludes(uri: string): IncludeEdge[] {
    return [...(this.outgoing.get(normalizeUri(uri)) ?? [])];
  }

  getIncludedBy(uri: string): string[] {
    return Array.from(this.incoming.get(normalizeUri(uri)) ?? []);
  }

  getFilerefPath(fileref: string, preferUri?: string): string | undefined {
    const low = fileref.toLowerCase();
    if (preferUri) {
      const local = this.filerefPathsByUri.get(normalizeUri(preferUri))?.get(low);
      if (local) return local;
    }
    for (const map of this.filerefPathsByUri.values()) {
      const hit = map.get(low);
      if (hit) return hit;
    }
    return undefined;
  }

  removeFile(uri: string): void {
    const key = normalizeUri(uri);
    const oldEdges = this.outgoing.get(key);
    if (oldEdges) {
      for (const edge of oldEdges) {
        const tgt = normalizeUri(edge.targetUri);
        const set = this.incoming.get(tgt);
        if (set) {
          set.delete(key);
          if (set.size === 0) this.incoming.delete(tgt);
        }
      }
      this.outgoing.delete(key);
    }
    this.filerefPathsByUri.delete(key);
  }
}
