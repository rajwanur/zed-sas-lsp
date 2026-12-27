import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import { CompletionTriggerKind } from "vscode-languageserver/node.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalogData } from "../src/catalog-provider.js";
import { handleCompletion } from "../src/completion.js";
import { handleSignatureHelp } from "../src/signature-help.js";
import { handleHover } from "../src/hover.js";
import { SymbolIndex } from "../src/symbol-index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(uri: string, content: string): any {
  const doc = TextDocument.create(uri, "sas", 1, content);
  return { get: (u: string) => (u === uri ? doc : undefined) };
}

describe("Stage 11 — ContextPrompt, DS2, IML, Hash & JAVAOBJ", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  it("loads SASContextPrompt, DS2ContextPrompt, extensions-overlay, and iml-catalog", () => {
    const data = loadCatalogData();
    expect(data.sasContextPrompts.size).toBeGreaterThanOrEqual(700);
    const totalSasOverloads = Array.from(data.sasContextPrompts.values()).reduce((sum, v) => sum + v.length, 0);
    expect(totalSasOverloads).toBeGreaterThanOrEqual(950);
    expect(data.ds2ContextPrompts.size).toBeGreaterThanOrEqual(600);
    expect(data.hashPackageMethods.has("DO_OVER")).toBe(true);
    expect(data.hashPackageMethods.has("EQUALS")).toBe(true);
    expect(data.hashPackageMethods.has("FIND_NEXT")).toBe(true);
    expect(data.hashPackageMethods.has("SUMDUP")).toBe(true);
    expect(data.javaobjMethods.size).toBeGreaterThanOrEqual(15);
    expect(data.ds2Functions.has("SQLEXEC")).toBe(true);
    expect(data.ds2Functions.has("TO_DATE")).toBe(true);
    expect(data.callRoutines.has("DSNCATLGD")).toBe(true);
    expect(data.imlFunctions.size).toBe(167);
    expect(data.imlCallRoutines.size).toBe(147);
    expect(data.imlStatements.size).toBe(33);
  });

  it("completes hash methods for dcl hash and _new_ hash, and javaobj methods for dcl javaobj", () => {
    const hashCode = "data work.t;\n  dcl hash h(dataset: 'work.a');\n  h.\nrun;\n";
    const hDocs = makeDocs("file:///h.sas", hashCode);
    const hItems = handleCompletion(
      {
        textDocument: { uri: "file:///h.sas" },
        position: { line: 2, character: 4 },
        context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "." },
      },
      new SymbolIndex(),
      hDocs,
      parser,
    );
    const hLabels = new Set((hItems ?? []).map(i => i.label.toUpperCase()));
    expect(hLabels.has("DO_OVER")).toBe(true);
    expect(hLabels.has("FIND_NEXT")).toBe(true);
    expect(hLabels.has("NUM_ITEMS")).toBe(true);

    const newCode = "data work.t;\n  declare hash h2();\n  h2 = _new_ hash();\n  h2.\nrun;\n";
    const nDocs = makeDocs("file:///n.sas", newCode);
    const nItems = handleCompletion(
      {
        textDocument: { uri: "file:///n.sas" },
        position: { line: 3, character: 5 },
        context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "." },
      },
      new SymbolIndex(),
      nDocs,
      parser,
    );
    expect((nItems ?? []).some(i => i.label.toUpperCase() === "EQUALS")).toBe(true);

    const javaCode = "data work.t;\n  dcl javaobj j('java/lang/String', 'hi');\n  j.\nrun;\n";
    const jDocs = makeDocs("file:///j.sas", javaCode);
    const jItems = handleCompletion(
      {
        textDocument: { uri: "file:///j.sas" },
        position: { line: 2, character: 4 },
        context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "." },
      },
      new SymbolIndex(),
      jDocs,
      parser,
    );
    expect((jItems ?? []).some(i => i.label.toUpperCase() === "CALLSTRINGMETHOD")).toBe(true);
    expect((jItems ?? []).some(i => i.label.toUpperCase() === "EXCEPTIONCHECK")).toBe(true);
  });

  it("provides ContextPrompt signature help for CALL COMPCOST(, hash/javaobj methods, and DS2 SQLEXEC(", () => {
    const callCode = "data _null_;\n  call compcost(\nrun;\n";
    const callSig = handleSignatureHelp(
      { textDocument: { uri: "file:///c.sas" }, position: { line: 1, character: 16 } },
      makeDocs("file:///c.sas", callCode),
      parser,
    );
    expect(callSig).not.toBeNull();
    expect(callSig!.signatures[0].parameters?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(callSig!.signatures[0].label).not.toContain("(...)");

    const doOverCode = "data _null_;\n  h.do_over(\nrun;\n";
    const doOverSig = handleSignatureHelp(
      { textDocument: { uri: "file:///do.sas" }, position: { line: 1, character: 12 } },
      makeDocs("file:///do.sas", doOverCode),
      parser,
    );
    expect(doOverSig?.signatures[0].label.toUpperCase()).toContain("DO_OVER");

    const ds2Code = "proc ds2;\n  data work.o;\n    method run();\n      rc = sqlexec(\n    end;\n  enddata;\nquit;\n";
    const ds2Sig = handleSignatureHelp(
      { textDocument: { uri: "file:///ds2.sas" }, position: { line: 3, character: 19 } },
      makeDocs("file:///ds2.sas", ds2Code),
      parser,
    );
    expect(ds2Sig?.signatures[0].label.toUpperCase()).toContain("SQLEXEC");
  });

  it("provides PROC IML completions and hover documentation", () => {
    const code = "proc iml;\n  use work.a;\n  x = j(3, 3, 0);\n  call sort(x, 1);\n  \nquit;\n";
    const docs = makeDocs("file:///iml.sas", code);
    const items = handleCompletion(
      { textDocument: { uri: "file:///iml.sas" }, position: { line: 4, character: 2 } },
      new SymbolIndex(),
      docs,
      parser,
    );
    const labels = new Set((items ?? []).map(i => i.label.toUpperCase()));
    expect(labels.has("MATTRIB")).toBe(true);
    expect(labels.has("RANDNORMAL")).toBe(true);
    expect(labels.has("EIGEN")).toBe(true);

    const hover = handleHover(
      { textDocument: { uri: "file:///iml.sas" }, position: { line: 2, character: 6 } },
      new SymbolIndex(),
      docs,
      parser,
    );
    expect(hover).not.toBeNull();
    const val = typeof hover!.contents === "string" ? hover!.contents : (hover!.contents as any).value;
    expect(val).toContain("nrow");
  });
});
