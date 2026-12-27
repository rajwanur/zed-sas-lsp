import { describe, it, expect, beforeAll, vi } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { URI } from "vscode-uri";
import { DocumentStore } from "../src/document-store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("DocumentStore (incremental parsing & WASM tree disposal)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  it("caches parse tree per document version (O(1) hit without re-parsing)", () => {
    const store = new DocumentStore(parser);
    const parseSpy = vi.spyOn(parser, "parse");
    const doc = TextDocument.create("file:///cache.sas", "sas", 1, "data a; x = 1; run;\n");

    const t1 = store.getTree(doc.uri, doc);
    const t2 = store.getTree(doc.uri, doc);
    expect(t1).not.toBeNull();
    expect(t2).toBe(t1);
    expect(parseSpy).toHaveBeenCalledTimes(1);

    parseSpy.mockRestore();
    store.dispose();
  });

  it("uses incremental tree.edit() and disposes oldTree on update", () => {
    const store = new DocumentStore(parser);
    const uri = "file:///inc.sas";
    const initial = "data work.out;\n  x = 1;\nrun;\n";
    const oldTree = store.open(uri, 1, initial)!;
    const editSpy = vi.spyOn(oldTree, "edit");
    const deleteSpy = vi.spyOn(oldTree, "delete");

    const updated = "data work.out;\n  x = 42;\nrun;\n";
    const newTree = store.updateIncremental(uri, 2, updated, [
      {
        range: { start: { line: 1, character: 6 }, end: { line: 1, character: 7 } },
        text: "42",
      },
    ])!;

    expect(editSpy).toHaveBeenCalledTimes(1);
    expect(deleteSpy).toHaveBeenCalledTimes(1);
    expect(newTree.rootNode.text).toBe(updated);
    expect(newTree.rootNode.hasError).toBe(false);

    const newDeleteSpy = vi.spyOn(newTree, "delete");
    store.close(uri);
    expect(newDeleteSpy).toHaveBeenCalledTimes(1);
  });

  it("disposes temporary trees even if callback throws", () => {
    const store = new DocumentStore(parser);
    const origParse = parser.parse.bind(parser);
    let capturedDelete: ReturnType<typeof vi.spyOn> | null = null;
    const spy = vi.spyOn(parser, "parse").mockImplementation((...args) => {
      const t = origParse(...args);
      if (t) capturedDelete = vi.spyOn(t, "delete");
      return t;
    });

    expect(() =>
      store.withTempTree("data a; x = 1; run;", () => {
        throw new Error("boom");
      }),
    ).toThrow("boom");

    expect(capturedDelete).not.toBeNull();
    expect(capturedDelete!).toHaveBeenCalledTimes(1);
    spy.mockRestore();
    store.dispose();
  });

  it("caches disk trees with LRU eviction and disposes evicted trees", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sas-store-"));
    const f1 = path.join(tmpDir, "a.sas");
    const f2 = path.join(tmpDir, "b.sas");
    const f3 = path.join(tmpDir, "c.sas");
    fs.writeFileSync(f1, "data a; run;\n");
    fs.writeFileSync(f2, "data b; run;\n");
    fs.writeFileSync(f3, "data c; run;\n");

    const store = new DocumentStore(parser, 2);
    try {
      const e1 = store.getDiskTree(URI.file(f1).toString())!;
      const e1Del = vi.spyOn(e1.tree, "delete");
      store.getDiskTree(URI.file(f2).toString());
      // Accessing f1 makes f2 oldest
      store.getDiskTree(URI.file(f1).toString());
      const e2 = store.getDiskTree(URI.file(f2).toString())!;
      const e2Del = vi.spyOn(e2.tree, "delete");
      // Touch f2 so f1 is oldest, then load f3 -> evicts f1
      store.getDiskTree(URI.file(f3).toString());
      expect(e1Del).toHaveBeenCalledTimes(1);
      expect(e2Del).toHaveBeenCalledTimes(0);
      store.dispose();
      expect(e2Del).toHaveBeenCalledTimes(1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
