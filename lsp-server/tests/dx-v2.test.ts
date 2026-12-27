import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import {
  CodeActionKind,
  CompletionTriggerKind,
  DiagnosticTag,
  InsertTextFormat,
  MarkupKind,
} from "vscode-languageserver/node.js";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { URI } from "vscode-uri";
import { configManager } from "../src/config.js";
import { SymbolIndex } from "../src/symbol-index.js";
import { handleCompletion, handleCompletionList, handleResolve } from "../src/completion.js";
import { lintSemantic } from "../src/semantic-linter.js";
import { handleCodeAction, SOURCE_FIX_ALL_SAS } from "../src/code-actions.js";
import { handleFormat } from "../src/formatting.js";
import { handleOnTypeFormat } from "../src/formatting-ontype.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(uri: string, content: string): any {
  const doc = TextDocument.create(uri, "sas", 1, content);
  return { get: (u: string) => (u === uri ? doc : undefined) };
}

function applyTextEdits(text: string, edits: Array<{ range: any; newText: string }>): string {
  const doc = TextDocument.create("file:///tmp.sas", "sas", 1, text);
  return edits
    .slice()
    .sort((a, b) => doc.offsetAt(b.range.start) - doc.offsetAt(a.range.start))
    .reduce(
      (acc, e) => acc.slice(0, doc.offsetAt(e.range.start)) + e.newText + acc.slice(doc.offsetAt(e.range.end)),
      text,
    );
}

describe("Phase 4: Completion v2, Linter v2, Code Actions v2, Formatting v2", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  it("suppresses completions inside comments/single-quoted strings and supports %INCLUDE path completion", () => {
    const code = "/* comment here */\ndata _null_; x = 'hello world'; run;\n";
    const uri = "file:///supp.sas";
    const docs = makeDocs(uri, code);
    const idx = new SymbolIndex();

    expect(
      handleCompletion({ textDocument: { uri }, position: { line: 0, character: 8 } }, idx, docs, parser),
    ).toBeNull();
    expect(
      handleCompletion({ textDocument: { uri }, position: { line: 1, character: 22 } }, idx, docs, parser),
    ).toBeNull();

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sas-inc-"));
    try {
      fs.writeFileSync(path.join(tmpDir, "helper.sas"), "%macro h; %mend h;\n");
      const incUri = URI.file(path.join(tmpDir, "main.sas")).toString();
      const incCode = '%include "";\n';
      const items = handleCompletion(
        { textDocument: { uri: incUri }, position: { line: 0, character: 10 } },
        idx,
        makeDocs(incUri, incCode),
        parser,
      );
      expect(items?.some(i => i.label === "helper.sas")).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("scopes & completion, narrows specialized contexts, supports snippets, labelDetails, and Markdown resolve", () => {
    const code = [
      "%let global_v = 1;",
      "%macro alpha(p_alpha);",
      "  %local loc_a;",
      "  %put &",
      "%mend alpha;",
      "%macro beta(p_beta);",
      "  %put &p_beta;",
      "%mend beta;",
    ].join("\n");
    const uri = "file:///compv2.sas";
    const docs = makeDocs(uri, code);
    const idx = new SymbolIndex();
    const tree = parser.parse(code)!;
    idx.updateFile(uri, tree.rootNode, code);
    tree.delete();

    const list = handleCompletionList(
      {
        textDocument: { uri },
        position: { line: 3, character: 8 },
        context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "&" },
      },
      idx,
      docs,
      parser,
    );
    const labels = new Set((list?.items ?? []).map(i => i.label));
    expect(labels.has("p_alpha")).toBe(true);
    expect(labels.has("loc_a")).toBe(true);
    expect(labels.has("global_v")).toBe(true);
    expect(labels.has("p_beta")).toBe(false); // NO cross-macro leak!

    // Snippet & labelDetails on % trigger (separate valid macro for SymbolIndex extraction)
    const macCode = "%macro alpha(p_alpha);\n  %put &p_alpha;\n%mend alpha;\n%\n";
    const macUri = "file:///compv2_mac.sas";
    const macIdx = new SymbolIndex();
    const macTree = parser.parse(macCode)!;
    macIdx.updateFile(macUri, macTree.rootNode, macCode);
    macTree.delete();
    const macItems = handleCompletion(
      {
        textDocument: { uri: macUri },
        position: { line: 3, character: 1 },
        context: { triggerKind: CompletionTriggerKind.TriggerCharacter, triggerCharacter: "%" },
      },
      macIdx,
      makeDocs(macUri, macCode),
      parser,
      { snippetSupport: true },
    );
    const alpha = macItems?.find(i => i.label === "alpha");
    expect(alpha?.labelDetails?.detail).toBe("(p_alpha)");
    expect(alpha?.insertTextFormat).toBe(InsertTextFormat.Snippet);
    expect(alpha?.insertText).toContain("${1:p_alpha}");

    // Narrow context (dataset options) omits global function dump like SUBSTR
    const dsOptCode = "data work.out( );\nrun;\n";
    const dsOptItems = handleCompletion(
      { textDocument: { uri: "file:///dso.sas" }, position: { line: 0, character: 14 } },
      idx,
      makeDocs("file:///dso.sas", dsOptCode),
      parser,
    );
    expect(dsOptItems?.some(i => i.label.toUpperCase() === "KEEP=")).toBe(true);
    expect(dsOptItems?.some(i => i.label.toUpperCase() === "SUBSTR")).toBe(false);

    // Markdown resolve
    const resolved = handleResolve({
      label: "SUBSTR",
      data: { type: "function", name: "SUBSTR" },
    });
    expect((resolved.documentation as { kind: string })?.kind).toBe(MarkupKind.Markdown);
  });

  it("emits all 6 new lint rules, tags, relatedInformation, and respects rule config overrides", () => {
    const code = [
      "%macro dup(unused);",
      "  %let leaked = 1;",
      "  %put '&leaked';",
      "%mend dup;",
      "%macro dup;",
      "%mend;",
      "proc sql;",
      "  select * from work.a;",
      "run;",
      "data work.merged;",
      "  merge work.a work.b;",
      "run;",
      "data work.dangling;",
      "  x = 1;",
    ].join("\n");
    const uri = "file:///lintv2.sas";
    const idx = new SymbolIndex();
    const tree = parser.parse(code)!;
    idx.updateFile(uri, tree.rootNode, code);

    const diagsDefault = lintSemantic(tree.rootNode, code, idx, { uri });
    const codes = new Set(diagsDefault.map(d => d.code));
    expect(codes.has("sas.semantic.single-quoted-macro-ref")).toBe(true);
    expect(codes.has("sas.semantic.interactive-proc-run")).toBe(true);
    expect(codes.has("sas.semantic.missing-data-run")).toBe(true);
    expect(codes.has("sas.semantic.merge-without-by")).toBe(true);
    expect(codes.has("sas.semantic.duplicate-macro")).toBe(true);
    // implicit-global-let is opt-in ("off" by default)
    expect(codes.has("sas.semantic.implicit-global-let")).toBe(false);

    const unused = diagsDefault.find(d => d.code === "sas.semantic.unused-param");
    expect(unused?.tags).toContain(DiagnosticTag.Unnecessary);
    const mend = diagsDefault.find(d => d.code === "sas.semantic.missing-mend-label");
    expect(mend?.relatedInformation?.length).toBeGreaterThan(0);

    // Enable implicit-global-let and silence merge-without-by
    const diagsCfg = lintSemantic(tree.rootNode, code, idx, {
      uri,
      rulesConfig: {
        "implicit-global-let": "hint",
        "merge-without-by": "off",
      },
    });
    expect(diagsCfg.some(d => d.code === "sas.semantic.implicit-global-let")).toBe(true);
    expect(diagsCfg.some(d => d.code === "sas.semantic.merge-without-by")).toBe(false);
    tree.delete();
  });

  it("places %LOCAL at %MACRO header, fixes single-quotes & RUN;->QUIT;, supports FixAll and Extract Macro", () => {
    const code = [
      "%macro sample(a, b);",
      "  data _null_;",
      "    x = '&missing_var';",
      "    y = &missing_var;",
      "  run;",
      "%mend;",
      "proc sql;",
      "  select * from work.a;",
      "run;",
    ].join("\n");
    const uri = "file:///actv2.sas";
    const docs = makeDocs(uri, code);
    const tree = parser.parse(code)!;
    const diags = lintSemantic(tree.rootNode, code, undefined, { uri });
    tree.delete();

    // %LOCAL inserts cleanly on line 1 (right after `%macro sample(a, b);`)
    const undecl = diags.find(d => d.code === "sas.semantic.undeclared-variable")!;
    const localActions = handleCodeAction(
      { textDocument: { uri }, range: undecl.range, context: { diagnostics: [undecl] } },
      docs,
      parser,
    );
    const localEdit = localActions[0].edit!.changes![uri][0];
    expect(localEdit.range.start.line).toBe(1);
    expect(localEdit.newText).toContain("%local missing_var;");

    // Single-quoted macro ref fix
    const sqDiag = diags.find(d => d.code === "sas.semantic.single-quoted-macro-ref")!;
    const sqActions = handleCodeAction(
      { textDocument: { uri }, range: sqDiag.range, context: { diagnostics: [sqDiag] } },
      docs,
      parser,
    );
    expect(sqActions[0].edit!.changes![uri][0].newText).toBe('"&missing_var"');

    // FixAll combines missing-mend-label + interactive-proc-run
    const fixAll = handleCodeAction(
      {
        textDocument: { uri },
        range: { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } },
        context: { diagnostics: diags, only: [SOURCE_FIX_ALL_SAS] },
      },
      docs,
      parser,
    );
    expect(fixAll).toHaveLength(1);
    const applied = applyTextEdits(code, fixAll[0].edit!.changes![uri]);
    expect(applied).toContain("%mend sample;");
    expect(applied).toContain("quit;");

    // Extract selection into %MACRO
    const extract = handleCodeAction(
      {
        textDocument: { uri },
        range: { start: { line: 1, character: 2 }, end: { line: 3, character: 6 } },
        context: { diagnostics: [], only: [CodeActionKind.RefactorExtract] },
      },
      docs,
      parser,
    );
    expect(extract).toHaveLength(1);
    expect(extract[0].title).toContain("Extract selection");
  });

  it("honors insertSpaces: false, trimTrailingWhitespace, insertFinalNewline, keywordCase, and ';' on-type dedent", () => {
    const code = "data a;   \n  x = 1;  \n  end;";
    const uri = "file:///fmtv2.sas";
    const docs = makeDocs(uri, code);

    configManager.update({ sas: { formatting: { alignEquals: false, keywordCase: "upper" } } });
    try {
      const edits = handleFormat(
        {
          textDocument: { uri },
          options: {
            tabSize: 2,
            insertSpaces: false,
            trimTrailingWhitespace: true,
            insertFinalNewline: true,
          },
        },
        docs,
        parser,
      );
      const out = applyTextEdits(code, edits!);
      expect(out.startsWith("DATA a;\n\t")).toBe(true);
      expect(out.endsWith("\n")).toBe(true);
      expect(out).not.toMatch(/[ \t]+\n/);
    } finally {
      configManager.reset();
    }

    // `;` on-type dedents block-closing `end;`
    const blockCode = "data a;\n  do i = 1 to 3;\n    x = i;\n    end;\nrun;\n";
    const onTypeEdits = handleOnTypeFormat(
      {
        textDocument: { uri: "file:///ot.sas" },
        position: { line: 3, character: 8 },
        ch: ";",
        options: { tabSize: 2, insertSpaces: true },
      },
      makeDocs("file:///ot.sas", blockCode),
      parser,
    );
    expect(onTypeEdits).toHaveLength(1);
    expect(onTypeEdits![0].newText).toBe("  ");
  });
});
