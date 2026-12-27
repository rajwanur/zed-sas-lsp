import fs from "node:fs";
import { Edit, type Parser, type Point, type Tree } from "web-tree-sitter";
import type { Range } from "vscode-languageserver/node.js";
import type { TextDocument } from "vscode-languageserver-textdocument";
import { normalizeUri, uriToFsPath } from "./utils/uri.js";

export type ParseSource = Parser | DocumentStore;

interface CachedOpenDoc {
  version: number;
  text: string;
  tree: Tree;
}

interface CachedDiskDoc {
  mtimeMs: number;
  text: string;
  tree: Tree;
}

const DEFAULT_MAX_DISK_CACHE = 64;

/** Convert a UTF-16 string index to a `{ row, column }` Point (UTF-16 code units). */
function indexToPoint(text: string, index: number): Point {
  const clamped = Math.max(0, Math.min(index, text.length));
  let row = 0;
  let lastLineStart = 0;
  for (let i = 0; i < clamped; i++) {
    if (text.charCodeAt(i) === 10 /* '\n' */) {
      row++;
      lastLineStart = i + 1;
    }
  }
  return { row, column: clamped - lastLineStart };
}

/** Convert an LSP UTF-16 `{ line, character }` Position to a string offset. */
function positionToIndex(text: string, line: number, character: number): number {
  if (line <= 0) return Math.max(0, Math.min(character, text.length));
  let curLine = 0;
  let i = 0;
  while (i < text.length && curLine < line) {
    if (text.charCodeAt(i) === 10 /* '\n' */) {
      curLine++;
    }
    i++;
  }
  let lineEnd = text.indexOf("\n", i);
  if (lineEnd === -1) lineEnd = text.length;
  // Ignore trailing CR only if position exceeds it; clamp to lineEnd.
  return Math.min(i + Math.max(0, character), lineEnd);
}

/** Compute a minimal single-span Edit transforming `oldText` into `newText`. */
function computeDiffEdit(oldText: string, newText: string): Edit | null {
  if (oldText === newText) return null;
  const oldLen = oldText.length;
  const newLen = newText.length;
  let prefix = 0;
  const minLen = Math.min(oldLen, newLen);
  while (prefix < minLen && oldText.charCodeAt(prefix) === newText.charCodeAt(prefix)) {
    prefix++;
  }
  let oldEnd = oldLen;
  let newEnd = newLen;
  while (
    oldEnd > prefix &&
    newEnd > prefix &&
    oldText.charCodeAt(oldEnd - 1) === newText.charCodeAt(newEnd - 1)
  ) {
    oldEnd--;
    newEnd--;
  }
  return new Edit({
    startIndex: prefix,
    oldEndIndex: oldEnd,
    newEndIndex: newEnd,
    startPosition: indexToPoint(oldText, prefix),
    oldEndPosition: indexToPoint(oldText, oldEnd),
    newEndPosition: indexToPoint(newText, newEnd),
  });
}

/**
 * Centralized parse-tree cache and WASM lifetime manager.
 *
 * Guarantees deterministic `tree.delete()` on every replacement, close,
 * LRU eviction, and temporary parse so `web-tree-sitter` never leaks WASM heap.
 * Uses incremental `tree.edit()` + `parser.parse(newText, oldTree)` on updates.
 */
export class DocumentStore {
  private readonly parser: Parser;
  private readonly maxDiskCache: number;
  private readonly openDocs = new Map<string, CachedOpenDoc>();
  private readonly diskCache = new Map<string, CachedDiskDoc>();

  constructor(parser: Parser, maxDiskCache = DEFAULT_MAX_DISK_CACHE) {
    this.parser = parser;
    this.maxDiskCache = Math.max(1, maxDiskCache);
  }

  getParser(): Parser {
    return this.parser;
  }

  /** Parse and cache an opened document (disposing any prior tree for `uri`). */
  open(uri: string, version: number, text: string): Tree | null {
    const key = normalizeUri(uri);
    const prev = this.openDocs.get(key);
    if (prev) {
      prev.tree.delete();
      this.openDocs.delete(key);
    }
    const tree = this.parser.parse(text);
    if (!tree) return null;
    this.openDocs.set(key, { version, text, tree });
    return tree;
  }

  /**
   * Incrementally update an open document's cached parse tree.
   * Accepts optional LSP incremental change events; if omitted, computes a
   * minimal prefix/suffix diff against the previously cached text.
   */
  updateIncremental(
    uri: string,
    version: number,
    newText: string,
    changes?: Array<{ range?: Range; text: string }>,
  ): Tree | null {
    const key = normalizeUri(uri);
    const prev = this.openDocs.get(key);

    if (!prev) {
      return this.open(key, version, newText);
    }

    if (prev.version === version && prev.text === newText) {
      return prev.tree;
    }

    if (prev.text === newText) {
      prev.version = version;
      return prev.tree;
    }

    const oldTree = prev.tree;
    let appliedEdit = false;

    if (changes && changes.length > 0 && changes.every(c => c.range !== undefined)) {
      let runningText = prev.text;
      for (const change of changes) {
        const range = change.range!;
        const startIndex = positionToIndex(runningText, range.start.line, range.start.character);
        const oldEndIndex = positionToIndex(runningText, range.end.line, range.end.character);
        const newEndIndex = startIndex + change.text.length;
        const startPosition = indexToPoint(runningText, startIndex);
        const oldEndPosition = indexToPoint(runningText, oldEndIndex);
        const nextRunning =
          runningText.slice(0, startIndex) + change.text + runningText.slice(oldEndIndex);
        const newEndPosition = indexToPoint(nextRunning, newEndIndex);
        oldTree.edit(
          new Edit({
            startIndex,
            oldEndIndex,
            newEndIndex,
            startPosition,
            oldEndPosition,
            newEndPosition,
          }),
        );
        runningText = nextRunning;
        appliedEdit = true;
      }
      if (runningText !== newText) {
        // Fallback safety if client changes drifted from computed buffer.
        oldTree.delete();
        this.openDocs.delete(key);
        const fresh = this.parser.parse(newText);
        if (!fresh) return null;
        this.openDocs.set(key, { version, text: newText, tree: fresh });
        return fresh;
      }
    } else {
      const diff = computeDiffEdit(prev.text, newText);
      if (diff) {
        oldTree.edit(diff);
        appliedEdit = true;
      }
    }

    const nextTree = appliedEdit
      ? this.parser.parse(newText, oldTree)
      : this.parser.parse(newText);
    oldTree.delete();

    if (!nextTree) {
      this.openDocs.delete(key);
      return null;
    }
    this.openDocs.set(key, { version, text: newText, tree: nextTree });
    return nextTree;
  }

  /**
   * Return the cached tree for an open `TextDocument`, reparsing incrementally
   * only when the document version or content has changed.
   */
  getTree(uri: string, doc: TextDocument): Tree | null {
    const key = normalizeUri(uri);
    const cached = this.openDocs.get(key);
    if (cached && cached.version === doc.version) {
      return cached.tree;
    }
    return this.updateIncremental(key, doc.version, doc.getText());
  }

  /** Return cached open document text if present. */
  getOpenText(uri: string): string | undefined {
    return this.openDocs.get(normalizeUri(uri))?.text;
  }

  /** Remove and dispose the cached tree for a closed document. */
  close(uri: string): void {
    const key = normalizeUri(uri);
    const entry = this.openDocs.get(key);
    if (entry) {
      entry.tree.delete();
      this.openDocs.delete(key);
    }
  }

  /**
   * Read and cache an unopened workspace file from disk (LRU, mtime-validated).
   * Calls `evicted.tree.delete()` when evicting oldest entries.
   */
  getDiskTree(uri: string): { text: string; tree: Tree } | null {
    const key = normalizeUri(uri);
    const open = this.openDocs.get(key);
    if (open) {
      return { text: open.text, tree: open.tree };
    }

    const fsPath = uriToFsPath(key);
    if (!fsPath) return null;

    let stat: fs.Stats;
    try {
      stat = fs.statSync(fsPath);
    } catch {
      this.invalidateDisk(key);
      return null;
    }

    const cached = this.diskCache.get(key);
    if (cached && cached.mtimeMs === stat.mtimeMs) {
      // Refresh LRU position
      this.diskCache.delete(key);
      this.diskCache.set(key, cached);
      return { text: cached.text, tree: cached.tree };
    }

    if (cached) {
      cached.tree.delete();
      this.diskCache.delete(key);
    }

    let text: string;
    try {
      text = fs.readFileSync(fsPath, "utf8");
    } catch {
      return null;
    }

    const tree = this.parser.parse(text);
    if (!tree) return null;

    // Evict least-recently-used entries if over cap
    while (this.diskCache.size >= this.maxDiskCache) {
      const oldestKey = this.diskCache.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.diskCache.get(oldestKey);
      oldest?.tree.delete();
      this.diskCache.delete(oldestKey);
    }

    this.diskCache.set(key, { mtimeMs: stat.mtimeMs, text, tree });
    return { text, tree };
  }

  /** Invalidate and dispose a cached disk entry after file change or deletion. */
  invalidateDisk(uri: string): void {
    const key = normalizeUri(uri);
    const entry = this.diskCache.get(key);
    if (entry) {
      entry.tree.delete();
      this.diskCache.delete(key);
    }
  }

  /** Parse temporary text and guarantee `tree.delete()` in a `finally` block. */
  withTempTree<T>(text: string, fn: (tree: Tree) => T): T | null {
    const tree = this.parser.parse(text);
    if (!tree) return null;
    try {
      return fn(tree);
    } finally {
      tree.delete();
    }
  }

  /** Dispose every cached open and disk tree. */
  dispose(): void {
    for (const entry of this.openDocs.values()) {
      entry.tree.delete();
    }
    this.openDocs.clear();
    for (const entry of this.diskCache.values()) {
      entry.tree.delete();
    }
    this.diskCache.clear();
  }
}

export function isDocumentStore(source: ParseSource): source is DocumentStore {
  return source instanceof DocumentStore;
}

/**
 * Borrow a `Tree` for an open `TextDocument` from either a `DocumentStore`
 * (cached, owned by store) or a raw `Parser` (temporary, disposed after `fn`).
 */
export function withDocTree<T>(
  doc: TextDocument,
  source: ParseSource,
  fn: (tree: Tree) => T,
): T | null {
  if (isDocumentStore(source)) {
    const tree = source.getTree(doc.uri, doc);
    if (!tree) return null;
    return fn(tree);
  }
  const tree = source.parse(doc.getText());
  if (!tree) return null;
  try {
    return fn(tree);
  } finally {
    tree.delete();
  }
}

/**
 * Borrow a temporary `Tree` for arbitrary source text (always disposed after `fn`).
 */
export function withTextTree<T>(
  text: string,
  source: ParseSource,
  fn: (tree: Tree) => T,
): T | null {
  if (isDocumentStore(source)) {
    return source.withTempTree(text, fn);
  }
  const tree = source.parse(text);
  if (!tree) return null;
  try {
    return fn(tree);
  } finally {
    tree.delete();
  }
}
