import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleCompletion } from "../src/completion.js";
import { lintSemantic } from "../src/semantic-linter.js";
import { handleCodeAction } from "../src/code-actions.js";
import { handleSignatureHelp } from "../src/signature-help.js";
import { handleDocumentSymbols, handleRename } from "../src/navigation.js";
import { handleDocumentLinks } from "../src/document-links.js";
import { handleSemanticTokensFull } from "../src/semantic-tokens.js";
import { handleFormat } from "../src/formatting.js";
import { SymbolIndex } from "../src/symbol-index.js";
import { SYMBOL_KINDS } from "../src/analysis/node-types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(uri: string, content: string): any {
  const doc = TextDocument.create(uri, "sas", 1, content);
  return { get: (u: string) => (u === uri ? doc : undefined) };
}

function applyTextEdit(text: string, range: any, newText: string): string {
  const doc = TextDocument.create("file:///tmp.sas", "sas", 1, text);
  const start = doc.offsetAt(range.start);
  const end = doc.offsetAt(range.end);
  return text.slice(0, start) + newText + text.slice(end);
}

describe("Stage 13 — LSP reliability, navigation, links, and semantic tokens", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  it("completes PROC names for `proc sg|`", () => {
    const code = "proc sg";
    const items = handleCompletion(
      { textDocument: { uri: "file:///p.sas" }, position: { line: 0, character: 7 } },
      new SymbolIndex(),
      makeDocs("file:///p.sas", code),
      parser,
    );
    const labels = new Set((items ?? []).map(i => i.label.toUpperCase()));
    expect(labels.has("SGPLOT")).toBe(true);
    expect(labels.has("SGPANEL")).toBe(true);
    expect(labels.has("SGSCATTER")).toBe(true);
    expect(labels.has("SGRENDER")).toBe(true);
    expect(labels.has("SGDESIGN")).toBe(true);
  });

  it("targets %mend; (never %macro header) in MISSING_MEND_LABEL quick fix", () => {
    const code = "%macro mymac(x);\n  %put &x;\n%mend;\n";
    const tree = parser.parse(code)!;
    const diags = lintSemantic(tree.rootNode, code);
    const mendDiag = diags.find(d => d.code === "sas.semantic.missing-mend-label");
    expect(mendDiag).toBeDefined();
    expect(mendDiag!.range.start.line).toBe(2);

    const actions = handleCodeAction({
      textDocument: { uri: "file:///m.sas" },
      range: mendDiag!.range,
      context: { diagnostics: [mendDiag!] },
    });
    expect(actions.length).toBe(1);
    const edit = actions[0].edit!.changes!["file:///m.sas"][0];
    const updated = applyTextEdit(code, edit.range, edit.newText);
    expect(updated).toBe("%macro mymac(x);\n  %put &x;\n%mend mymac;\n");
  });

  it("handles quoted commas, user FCMP functions, and %sysfunc 2nd arg in SignatureHelp", () => {
    const code1 = 'data _null_; y = catx(", ", a, b); run;\n';
    const sig1 = handleSignatureHelp(
      { textDocument: { uri: "file:///s1.sas" }, position: { line: 0, character: 28 } },
      makeDocs("file:///s1.sas", code1),
      parser,
    );
    expect(sig1?.activeParameter).toBe(1);

    const code2 = "data _null_; y = catx(', ', a, b); run;\n";
    const sig2 = handleSignatureHelp(
      { textDocument: { uri: "file:///s2.sas" }, position: { line: 0, character: 28 } },
      makeDocs("file:///s2.sas", code2),
      parser,
    );
    expect(sig2?.activeParameter).toBe(1);

    const fcmpCode = "proc fcmp outlib=work.f.p;\n  function my_add(lhs, rhs);\n    return (lhs + rhs);\n  endsub;\nrun;\ndata _null_; z = my_add(1, 2); run;\n";
    const idx = new SymbolIndex();
    idx.updateFile("file:///fcmp.sas", parser.parse(fcmpCode)!.rootNode, fcmpCode);
    const fcmpSig = handleSignatureHelp(
      { textDocument: { uri: "file:///fcmp.sas" }, position: { line: 5, character: 27 } },
      makeDocs("file:///fcmp.sas", fcmpCode),
      parser,
      idx,
    );
    expect(fcmpSig?.signatures[0].label).toBe("my_add(lhs, rhs)");
    expect(fcmpSig?.activeParameter).toBe(1);

    const sysCode = "%let n = %sysfunc(abs(-1), best12.);\n";
    const sysSig = handleSignatureHelp(
      { textDocument: { uri: "file:///sf.sas" }, position: { line: 0, character: 29 } },
      makeDocs("file:///sf.sas", sysCode),
      parser,
    );
    expect(sysSig?.signatures[0].label.toUpperCase()).toContain("%SYSFUNC");
    expect(sysSig?.activeParameter).toBe(1);
  });

  it("indexes multi-output DATA steps, FILENAME, PROC FORMAT, and PROC IML START modules", () => {
    const code = [
      'filename rawf "input.csv";',
      "data work.good work.bad;",
      "  set sashelp.class;",
      "run;",
      "proc format;",
      '  value grpfmt 1 = "Low" 2 = "High";',
      "run;",
      "proc iml;",
      "  start mymod(a); return (a); finish mymod;",
      "quit;",
    ].join("\n");
    const idx = new SymbolIndex();
    idx.updateFile("file:///idx.sas", parser.parse(code)!.rootNode, code);

    const ds = idx.getSymbolsByKind(SYMBOL_KINDS.DATASET).map(d => d.name);
    expect(ds).toContain("good");
    expect(ds).toContain("bad");
    expect(idx.getSymbolsByKind(SYMBOL_KINDS.FILENAME).some(f => f.name === "rawf")).toBe(true);
    expect(idx.getSymbolsByKind(SYMBOL_KINDS.FORMAT).some(f => f.name === "grpfmt")).toBe(true);
    expect(idx.getSymbolsByKind(SYMBOL_KINDS.IML_MODULE).some(m => m.name === "mymod")).toBe(true);

    const outline = handleDocumentSymbols(
      { textDocument: { uri: "file:///idx.sas" } },
      makeDocs("file:///idx.sas", code),
      parser,
    );
    const names = (outline ?? []).map(o => o.name);
    expect(names).toContain("DATA work.good");
    expect(names).toContain("DATA work.bad");
  });

  it("includes double-quoted &var in references and rename while skipping %nrstr", () => {
    const code = '%let myvar = 42;\n%put "Value: &myvar";\n%put %nrstr("&myvar");\n';
    const docs = makeDocs("file:///rq.sas", code);
    const idx = new SymbolIndex();
    idx.updateFile("file:///rq.sas", parser.parse(code)!.rootNode, code);

    const refs = idx.findReferences(
      "myvar",
      SYMBOL_KINDS.VARIABLE,
      u => (u === "file:///rq.sas" ? code : undefined),
      t => parser.parse(t)?.rootNode ?? null,
    );
    // def on line 0 + double-quoted ref on line 1; %nrstr on line 2 excluded
    expect(refs.some(r => r.range.start.line === 0)).toBe(true);
    expect(refs.some(r => r.range.start.line === 1)).toBe(true);
    expect(refs.some(r => r.range.start.line === 2)).toBe(false);

    const edit = handleRename(
      { textDocument: { uri: "file:///rq.sas" }, position: { line: 0, character: 6 }, newName: "newvar" },
      idx,
      docs,
      parser,
    );
    const edits = edit?.changes?.["file:///rq.sas"] ?? [];
    expect(edits.some(e => e.range.start.line === 1)).toBe(true);
    expect(edits.some(e => e.range.start.line === 2)).toBe(false);
  });

  it("suggests local DATA step variables, libraries, user FCMP functions, and custom formats", () => {
    const code = [
      'libname mylib "/tmp";',
      "proc format;",
      '  value myfmt 1 = "A";',
      "run;",
      "proc fcmp outlib=work.f.p;",
      "  function my_fn(a); return (a); endsub;",
      "run;",
      "data work.out;",
      "  length local_var 8;",
      "  format local_var ",
      "run;",
    ].join("\n");
    const docs = makeDocs("file:///comp.sas", code);
    const idx = new SymbolIndex();
    idx.updateFile("file:///comp.sas", parser.parse(code)!.rootNode, code);

    const items = handleCompletion(
      { textDocument: { uri: "file:///comp.sas" }, position: { line: 9, character: 19 } },
      idx,
      docs,
      parser,
    );
    const labels = new Set((items ?? []).map(i => i.label.toUpperCase()));
    expect(labels.has("LOCAL_VAR")).toBe(true);
    expect(labels.has("MYLIB")).toBe(true);
    expect(labels.has("SASUSER")).toBe(true);
    expect(labels.has("MY_FN")).toBe(true);
    expect(labels.has("MYFMT.")).toBe(true);
  });

  it("provides %INCLUDE documentLinks and full semanticTokens", () => {
    const code = [
      'libname app "/data";',
      '%include "macros/helper.sas";',
      "%macro greet(who);",
      '  %put "Hello &who";',
      "%mend greet;",
      "%greet(world);",
      "data app.out;",
      "  x = 1;",
      "run;",
    ].join("\n");
    const uri = "file:///proj/main.sas";
    const docs = makeDocs(uri, code);
    const idx = new SymbolIndex();
    idx.updateFile(uri, parser.parse(code)!.rootNode, code);

    const links = handleDocumentLinks(
      { textDocument: { uri } },
      docs,
      parser,
      "file:///proj",
    );
    expect(links).toHaveLength(1);
    expect(links![0].target).toContain("helper.sas");

    const sem = handleSemanticTokensFull(
      { textDocument: { uri } },
      docs,
      parser,
      idx,
    );
    expect(sem).not.toBeNull();
    expect(sem!.data.length).toBeGreaterThan(0);
    // 5 integers per token
    expect(sem!.data.length % 5).toBe(0);
  });

  it("formats Stage 9 blocks idempotently", () => {
    const code = [
      "data work.h;",
      "dcl hash h();",
      'putlog "hi";',
      "run;",
      "proc template;",
      "define statgraph work.g;",
      "begingraph;",
      'rangeattrmap name="m";',
      "range min - 18.5 / rangecolormodel=(blue green);",
      "endrangeattrmap;",
      "beginpolygon x=px y=py;",
      "endpolygon;",
      "endgraph;",
      "end;",
      "run;",
    ].join("\n");
    const opts = { tabSize: 2, insertSpaces: true };
    const apply = (src: string) => {
      const edits = handleFormat(
        { textDocument: { uri: "file:///fmt.sas" }, options: opts },
        makeDocs("file:///fmt.sas", src),
        parser,
      );
      if (!edits || edits.length === 0) return src;
      const doc = TextDocument.create("file:///fmt.sas", "sas", 1, src);
      return edits
        .slice()
        .sort((a, b) => doc.offsetAt(b.range.start) - doc.offsetAt(a.range.start))
        .reduce((acc, e) => acc.slice(0, doc.offsetAt(e.range.start)) + e.newText + acc.slice(doc.offsetAt(e.range.end)), src);
    };
    const pass1 = apply(code);
    const pass2 = apply(pass1);
    expect(pass2).toBe(pass1);
  });
});
