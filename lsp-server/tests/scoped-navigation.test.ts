import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import { SymbolKind as LspSymbolKind } from "vscode-languageserver/node.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SymbolIndex } from "../src/symbol-index.js";
import {
  handleDefinition,
  handleReferences,
  handleRename,
  handleDocumentHighlight,
  handleWorkspaceSymbols,
} from "../src/navigation.js";
import { handleHover } from "../src/hover.js";
import { IncludeGraph } from "../src/analysis/include-graph.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(files: Record<string, string>): any {
  const map = new Map<string, TextDocument>();
  for (const [uri, content] of Object.entries(files)) {
    map.set(uri, TextDocument.create(uri, "sas", 1, content));
  }
  return { get: (u: string) => map.get(u), all: () => Array.from(map.values()) };
}

describe("Phase 2: Scoped macro navigation & complete symbol plumbing", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  it("isolates Definition, References, Rename, and Highlight to the owning %MACRO for local vars/params", () => {
    const code = [
      "%macro alpha(x);",
      "  %local tmp;",
      "  %let tmp = &x;",
      "  %put &tmp &x;",
      "%mend alpha;",
      "",
      "%macro beta(x);",
      "  %local tmp;",
      "  %let tmp = &x;",
      "  %put &tmp &x;",
      "%mend beta;",
    ].join("\n");
    const uri = "file:///scoped.sas";
    const docs = makeDocs({ [uri]: code });
    const idx = new SymbolIndex();
    const tree = parser.parse(code)!;
    idx.updateFile(uri, tree.rootNode, code);
    tree.delete();

    // Go-to-Definition on `&tmp` inside %alpha (line 3, col 8) -> `%let tmp = &x;` (line 2)
    const def = handleDefinition(
      { textDocument: { uri }, position: { line: 3, character: 8 } },
      idx,
      docs,
      parser,
    );
    expect(def).toHaveLength(1);
    expect(def![0].range.start.line).toBe(2);

    // References on `&x` inside %alpha (line 2, col 14) -> ONLY lines 0, 2, 3 (NOT %beta lines 6, 8, 9)
    const refs = handleReferences(
      { textDocument: { uri }, position: { line: 2, character: 14 }, context: { includeDeclaration: true } },
      idx,
      docs,
      parser,
    );
    const refLines = (refs ?? []).map(r => r.range.start.line);
    expect(refLines).toContain(0);
    expect(refLines).toContain(2);
    expect(refLines).toContain(3);
    expect(refLines.some(l => l >= 6)).toBe(false);

    // Rename `tmp` inside %alpha -> NEVER touches %beta
    const edit = handleRename(
      { textDocument: { uri }, position: { line: 3, character: 8 }, newName: "alpha_tmp" },
      idx,
      docs,
      parser,
    );
    const editLines = (edit?.changes?.[uri] ?? []).map(e => e.range.start.line);
    expect(editLines).toContain(1);
    expect(editLines).toContain(2);
    expect(editLines).toContain(3);
    expect(editLines.some(l => l >= 6)).toBe(false);

    // Highlight `&tmp` inside %beta -> ONLY lines 7, 8, 9
    const hl = handleDocumentHighlight(
      { textDocument: { uri }, position: { line: 9, character: 8 } },
      idx,
      docs,
      parser,
    );
    expect(hl).not.toBeNull();
    expect(hl!.every(h => h.range.start.line >= 7 && h.range.start.line <= 9)).toBe(true);
  });

  it("supports Definition, References, Hover, and accurate WorkspaceSymbol kinds for FILENAME, FORMAT, TEMPLATE, and IML_MODULE", () => {
    const code = [
      'filename rawin "/data/raw.csv";',
      "data _null_;",
      "  infile rawin;",
      "run;",
      "proc format;",
      '  value grpfmt 1 = "Low" 2 = "High";',
      "run;",
      "data fmt_test;",
      "  x = 1;",
      "  format x grpfmt.;",
      "run;",
      "proc template;",
      "  define statgraph work.mygraph;",
      "    begingraph; endgraph;",
      "  end;",
      "run;",
      "proc sgrender data=fmt_test template=work.mygraph;",
      "run;",
      "proc iml;",
      "  start mymod(a); return (a); finish mymod;",
      "  call mymod(1);",
      "quit;",
    ].join("\n");
    const uri = "file:///kinds.sas";
    const docs = makeDocs({ [uri]: code });
    const idx = new SymbolIndex();
    const incGraph = new IncludeGraph();
    const tree = parser.parse(code)!;
    idx.updateFile(uri, tree.rootNode, code);
    incGraph.updateFile(uri, tree.rootNode, code, [], idx);
    tree.delete();

    // Workspace symbol kinds
    const ws = handleWorkspaceSymbols({ query: "" }, idx);
    expect(ws.find(s => s.name === "rawin")?.kind).toBe(LspSymbolKind.File);
    expect(ws.find(s => s.name === "grpfmt")?.kind).toBe(LspSymbolKind.TypeParameter);
    expect(ws.find(s => s.name === "mygraph")?.kind).toBe(LspSymbolKind.Struct);
    expect(ws.find(s => s.name === "mymod")?.kind).toBe(LspSymbolKind.Method);

    // FILENAME hover & references
    const fnHover = handleHover(
      { textDocument: { uri }, position: { line: 2, character: 10 } },
      idx,
      docs,
      parser,
      undefined,
      incGraph,
    );
    expect((fnHover?.contents as { value: string })?.value).toContain("/data/raw.csv");

    const fnRefs = handleReferences(
      { textDocument: { uri }, position: { line: 2, character: 10 }, context: { includeDeclaration: true } },
      idx,
      docs,
      parser,
    );
    expect((fnRefs ?? []).map(r => r.range.start.line).sort()).toEqual([0, 2]);

    // FORMAT go-to-definition from `grpfmt.` on line 9
    const fmtDef = handleDefinition(
      { textDocument: { uri }, position: { line: 9, character: 12 } },
      idx,
      docs,
      parser,
    );
    expect(fmtDef).toHaveLength(1);
    expect(fmtDef![0].range.start.line).toBe(5);

    // TEMPLATE references from `template=work.mygraph` (line 16)
    const tmplRefs = handleReferences(
      { textDocument: { uri }, position: { line: 16, character: 44 }, context: { includeDeclaration: true } },
      idx,
      docs,
      parser,
    );
    expect((tmplRefs ?? []).map(r => r.range.start.line).sort()).toEqual([12, 16]);

    // IML_MODULE hover & references
    const imlHover = handleHover(
      { textDocument: { uri }, position: { line: 20, character: 8 } },
      idx,
      docs,
      parser,
    );
    expect((imlHover?.contents as { value: string })?.value).toContain("PROC IML module");

    const imlRefs = handleReferences(
      { textDocument: { uri }, position: { line: 20, character: 8 }, context: { includeDeclaration: true } },
      idx,
      docs,
      parser,
    );
    expect((imlRefs ?? []).map(r => r.range.start.line).sort()).toEqual([19, 19, 20]);
  });
});
