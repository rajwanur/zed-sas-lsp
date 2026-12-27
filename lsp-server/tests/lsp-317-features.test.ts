import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import { DocumentDiagnosticReportKind, InlayHintKind } from "vscode-languageserver/node.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DocumentStore } from "../src/document-store.js";
import { SymbolIndex } from "../src/symbol-index.js";
import { configManager } from "../src/config.js";
import { handleInlayHints } from "../src/inlay-hints.js";
import { handleLinkedEditingRange } from "../src/linked-editing.js";
import {
  SemanticTokensCache,
  SEMANTIC_TOKENS_LEGEND,
  handleSemanticTokensFull,
  handleSemanticTokensDelta,
  handleSemanticTokensRange,
} from "../src/semantic-tokens.js";
import { handleDocumentDiagnostic, handleWorkspaceDiagnostic } from "../src/pull-diagnostics.js";
import {
  handlePrepareCallHierarchy,
  handleIncomingCalls,
  handleOutgoingCalls,
} from "../src/call-hierarchy.js";
import { handleSelectionRanges } from "../src/selection-range.js";
import { handleDocumentColors, handleColorPresentation } from "../src/document-colors.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(files: Record<string, string>): any {
  const map = new Map<string, TextDocument>();
  for (const [uri, content] of Object.entries(files)) {
    map.set(uri, TextDocument.create(uri, "sas", 1, content));
  }
  return { get: (u: string) => map.get(u), all: () => Array.from(map.values()) };
}

describe("Phase 3: LSP 3.17 features & ConfigManager", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  afterEach(() => {
    configManager.reset();
  });

  it("provides Inlay Hints for positional macro/function args and long block closing labels", () => {
    const lines = [
      "%macro helper(indata, outdata);",
      "  data &outdata;",
      "    set &indata;",
      ...Array.from({ length: 26 }, (_, i) => `    v${i} = ${i};`),
      "  run;",
      "%mend;",
      "%helper(sashelp.class, work.out);",
      "data _null_;",
      "  s = substr(txt, 2, 3);",
      "run;",
    ];
    const code = lines.join("\n");
    const uri = "file:///inlay.sas";
    const docs = makeDocs({ [uri]: code });
    const idx = new SymbolIndex();
    const tree = parser.parse(code)!;
    idx.updateFile(uri, tree.rootNode, code);
    tree.delete();

    const hints = handleInlayHints(
      {
        textDocument: { uri },
        range: { start: { line: 0, character: 0 }, end: { line: lines.length, character: 0 } },
      },
      docs,
      parser,
      idx,
      undefined,
      {
        parameterNames: true,
        blockClosingLabels: true,
        blockClosingMinLines: 25,
        dataVariableTypes: false,
        macroValues: false,
      },
    );

    const paramLabels = hints.filter(h => h.kind === InlayHintKind.Parameter).map(h => h.label);
    expect(paramLabels).toContain("indata:");
    expect(paramLabels).toContain("outdata:");
    expect(paramLabels).toContain("string:");
    expect(paramLabels).toContain("position:");
    expect(hints.some(h => h.label === "/* %macro helper */")).toBe(true);
    expect(hints.some(h => h.label === "/* DATA &outdata */")).toBe(true);
  });

  it("provides Linked Editing Ranges for %macro/%mend and PROC IML START/FINISH", () => {
    const code = [
      "%macro foo(a);",
      "  %put &a;",
      "%mend foo;",
      "proc iml;",
      "  start mymod(x);",
      "    return (x);",
      "  finish mymod;",
      "quit;",
    ].join("\n");
    const uri = "file:///linked.sas";
    const docs = makeDocs({ [uri]: code });

    const macLinked = handleLinkedEditingRange(
      { textDocument: { uri }, position: { line: 0, character: 8 } },
      docs,
      parser,
    );
    expect(macLinked?.ranges).toHaveLength(2);
    expect(macLinked!.ranges[0].start.line).toBe(0);
    expect(macLinked!.ranges[1].start.line).toBe(2);

    const imlLinked = handleLinkedEditingRange(
      { textDocument: { uri }, position: { line: 6, character: 10 } },
      docs,
      parser,
    );
    expect(imlLinked?.ranges).toHaveLength(2);
    expect(imlLinked!.ranges[0].start.line).toBe(4);
    expect(imlLinked!.ranges[1].start.line).toBe(6);
  });

  it("supports Semantic Tokens v2 legend modifiers, delta, and range", () => {
    expect(SEMANTIC_TOKENS_LEGEND.tokenTypes).toContain("parameter");
    expect(SEMANTIC_TOKENS_LEGEND.tokenModifiers).toContain("declaration");
    expect(SEMANTIC_TOKENS_LEGEND.tokenModifiers).toContain("defaultLibrary");
    expect(SEMANTIC_TOKENS_LEGEND.tokenModifiers).toContain("readonly");

    const code = [
      "%let g = 1;",
      "%macro m(p);",
      "  %put &p &g &sysdate;",
      "%mend m;",
      "data work.out;",
      "  x = 1;",
      "run;",
    ].join("\n");
    const uri = "file:///semv2.sas";
    const idx = new SymbolIndex();
    const store = new DocumentStore(parser);
    const cache = new SemanticTokensCache();
    const doc = TextDocument.create(uri, "sas", 1, code);
    const docs: any = { get: (u: string) => (u === uri ? doc : undefined) };
    const t = store.open(uri, 1, code)!;
    idx.updateFile(uri, t.rootNode, code);

    const full = handleSemanticTokensFull({ textDocument: { uri } }, docs, store, idx, cache);
    expect(full.resultId).toBeDefined();
    expect(full.data.length).toBeGreaterThan(0);

    const delta = handleSemanticTokensDelta(
      { textDocument: { uri }, previousResultId: full.resultId! },
      docs,
      store,
      idx,
      cache,
    );
    expect("edits" in delta).toBe(true);
    if ("edits" in delta) {
      expect(delta.edits).toHaveLength(0);
    }

    const ranged = handleSemanticTokensRange(
      {
        textDocument: { uri },
        range: { start: { line: 4, character: 0 }, end: { line: 5, character: 10 } },
      },
      docs,
      store,
      idx,
    );
    expect(ranged.data.length).toBeGreaterThan(0);
    expect(ranged.data.length).toBeLessThan(full.data.length);
    store.dispose();
  });

  it("supports Pull Diagnostics (Full, Unchanged, Workspace) and ConfigManager updates", () => {
    const code = "%macro unused_demo(a);\n%mend unused_demo;\n";
    const uri = "file:///pull.sas";
    const doc = TextDocument.create(uri, "sas", 1, code);
    const docs: any = { get: (u: string) => (u === uri ? doc : undefined), all: () => [doc] };
    const store = new DocumentStore(parser);
    const idx = new SymbolIndex();
    const t = store.open(uri, 1, code)!;
    idx.updateFile(uri, t.rootNode, code);

    const r1 = handleDocumentDiagnostic({ textDocument: { uri } }, docs, store, idx);
    expect(r1.kind).toBe(DocumentDiagnosticReportKind.Full);
    if (r1.kind === DocumentDiagnosticReportKind.Full) {
      expect(r1.items.some(d => d.code === "sas.semantic.unused-param")).toBe(true);
      const r2 = handleDocumentDiagnostic(
        { textDocument: { uri }, previousResultId: r1.resultId },
        docs,
        store,
        idx,
      );
      expect(r2.kind).toBe(DocumentDiagnosticReportKind.Unchanged);

      // Turning rule off bumps configEpoch so pull returns Full with 0 items
      configManager.update({ sas: { diagnostics: { rules: { "unused-param": "off" } } } });
      const r3 = handleDocumentDiagnostic(
        { textDocument: { uri }, previousResultId: r1.resultId },
        docs,
        store,
        idx,
      );
      expect(r3.kind).toBe(DocumentDiagnosticReportKind.Full);
      if (r3.kind === DocumentDiagnosticReportKind.Full) {
        expect(r3.items).toHaveLength(0);
      }

      const ws = handleWorkspaceDiagnostic(
        { previousResultIds: [{ uri, value: r3.resultId! }] },
        docs,
        store,
        idx,
      );
      expect(ws.items).toHaveLength(1);
      expect(ws.items[0].kind).toBe(DocumentDiagnosticReportKind.Unchanged);
    }

    store.dispose();
  });

  it("supports Call Hierarchy (prepare, incoming, outgoing), Selection Ranges, and Document Colors", () => {
    const code = [
      "%macro leaf;",
      "  %put hi;",
      "%mend leaf;",
      "%macro caller;",
      "  %leaf;",
      "%mend caller;",
      "goptions cback=CXFF0000 ctext=blue;",
    ].join("\n");
    const uri = "file:///ch.sas";
    const docs = makeDocs({ [uri]: code });
    const idx = new SymbolIndex();
    const tree = parser.parse(code)!;
    idx.updateFile(uri, tree.rootNode, code);
    tree.delete();

    const prepared = handlePrepareCallHierarchy(
      { textDocument: { uri }, position: { line: 0, character: 8 } },
      idx,
      docs,
      parser,
    );
    expect(prepared).toHaveLength(1);
    const incoming = handleIncomingCalls({ item: prepared![0] }, idx, docs, parser);
    expect(incoming).toHaveLength(1);
    expect(incoming[0].from.name).toBe("%caller");

    const callerPrepared = handlePrepareCallHierarchy(
      { textDocument: { uri }, position: { line: 3, character: 8 } },
      idx,
      docs,
      parser,
    );
    const outgoing = handleOutgoingCalls({ item: callerPrepared![0] }, idx, docs, parser);
    expect(outgoing).toHaveLength(1);
    expect(outgoing[0].to.name).toBe("%leaf");

    const sel = handleSelectionRanges(
      { textDocument: { uri }, positions: [{ line: 4, character: 4 }] },
      docs,
      parser,
    );
    expect(sel).toHaveLength(1);
    expect(sel![0].parent).toBeDefined();

    const colors = handleDocumentColors({ textDocument: { uri } }, docs, parser);
    expect(colors.length).toBeGreaterThanOrEqual(2);
    expect(colors[0].color.red).toBeCloseTo(1, 2);
    expect(colors[0].color.green).toBeCloseTo(0, 2);

    const pres = handleColorPresentation({
      textDocument: { uri },
      color: { red: 1, green: 0, blue: 0, alpha: 1 },
      range: colors[0].range,
    });
    expect(pres.some(p => p.label === "CXFF0000")).toBe(true);
  });
});
