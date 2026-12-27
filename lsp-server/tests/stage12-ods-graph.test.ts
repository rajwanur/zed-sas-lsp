import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalogData } from "../src/catalog-provider.js";
import { handleHover } from "../src/hover.js";
import { handleCompletion } from "../src/completion.js";
import { SymbolIndex } from "../src/symbol-index.js";
import { SYMBOL_KINDS } from "../src/analysis/node-types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(uri: string, content: string): any {
  const doc = TextDocument.create(uri, "sas", 1, content);
  return { get: (u: string) => (u === uri ? doc : undefined) };
}

describe("Stage 12 — ODS & SAS/GRAPH Intelligence", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  it("hovers on numbered statements (AXIS1, SYMBOL2, PATTERN1, LEGEND1, TITLE2, FOOTNOTE2)", () => {
    const code = [
      'axis1 label=("X");',
      "symbol2 value=dot color=blue;",
      "pattern1 value=solid color=green;",
      'legend1 label=("Group");',
      'title2 "Sub Title";',
      'footnote2 "Foot";',
    ].join("\n");
    const docs = makeDocs("file:///num.sas", code);
    const idx = new SymbolIndex();
    idx.updateFile("file:///num.sas", parser.parse(code)!.rootNode, code);

    for (let line = 0; line < 6; line++) {
      const hover = handleHover(
        { textDocument: { uri: "file:///num.sas" }, position: { line, character: 2 } },
        idx,
        docs,
        parser,
      );
      expect(hover, `hover should not be null on line ${line + 1}: ${code.split("\n")[line]}`).not.toBeNull();
    }
  });

  it("loads ods-suboptions-overlay.json and completes OPTIONS(...) sub-options for EXCEL/HTML5/PDF", () => {
    const data = loadCatalogData();
    expect(data.odsOptionsSuboptions.get("EXCEL")?.some(o => o.name === "SHEET_NAME=")).toBe(true);
    expect(data.odsOptionsSuboptions.get("TAGSETS.EXCELXP")?.some(o => o.name === "AUTOFILTER=")).toBe(true);
    expect(data.odsOptionsSuboptions.get("HTML5")?.some(o => o.name === "SVG_MODE=")).toBe(true);
    expect(data.odsOptionsSuboptions.get("PDF")?.some(o => o.name === "BOOKMARKLIST=")).toBe(true);
    expect(data.serverDataProcedures.get("ODS")?.has("ODS EPUB2")).toBe(true);
    expect(data.serverDataProcedures.get("ODS")?.has("ODS LAYOUT")).toBe(true);
    expect(data.serverDataProcedures.get("ODS")?.has("ODS PREFERENCES")).toBe(true);

    const code = 'ods excel file="out.xlsx" options( );\n';
    const items = handleCompletion(
      { textDocument: { uri: "file:///o.sas" }, position: { line: 0, character: 34 } },
      new SymbolIndex(),
      makeDocs("file:///o.sas", code),
      parser,
    );
    const labels = new Set((items ?? []).map(i => i.label.toUpperCase()));
    expect(labels.has("SHEET_NAME=")).toBe(true);
    expect(labels.has("FROZEN_HEADERS=")).toBe(true);
  });

  it("indexes PROC TEMPLATE definitions and ODS OUTPUT datasets", () => {
    const code = [
      "proc template;",
      "  define statgraph work.my_plot;",
      "    begingraph; layout overlay; endlayout; endgraph;",
      "  end;",
      "  define style styles.custom;",
      "    parent = styles.htmlblue;",
      "  end;",
      "run;",
      "ods output ParameterEstimates=work.pe_out FitStatistics=fit_out;",
    ].join("\n");
    const idx = new SymbolIndex();
    idx.updateFile("file:///t.sas", parser.parse(code)!.rootNode, code);

    const tmpls = idx.getSymbolsByKind(SYMBOL_KINDS.TEMPLATE);
    expect(tmpls.some(t => t.name === "my_plot" && t.scope === "statgraph")).toBe(true);
    expect(tmpls.some(t => t.name === "custom" && t.scope === "style")).toBe(true);

    const ds = idx.getSymbolsByKind(SYMBOL_KINDS.DATASET);
    expect(ds.some(d => d.name === "pe_out" && d.scope === "work")).toBe(true);
    expect(ds.some(d => d.name === "fit_out" && d.scope === "work")).toBe(true);
  });

  it("suggests in-file AXISn/LEGENDn definitions for haxis= and legend=", () => {
    const code = [
      'axis1 label=("X");',
      'legend1 label=("Grp");',
      "proc gplot data=sashelp.class;",
      "  plot weight*height / haxis=;",
      "run;",
      "quit;",
    ].join("\n");
    const items = handleCompletion(
      { textDocument: { uri: "file:///g.sas" }, position: { line: 3, character: 29 } },
      new SymbolIndex(),
      makeDocs("file:///g.sas", code),
      parser,
    );
    expect((items ?? []).some(i => i.label.toLowerCase() === "axis1")).toBe(true);

    const code2 = [
      'legend2 label=("Grp");',
      "proc gplot data=sashelp.class;",
      "  plot weight*height / legend=;",
      "run;",
      "quit;",
    ].join("\n");
    const items2 = handleCompletion(
      { textDocument: { uri: "file:///g2.sas" }, position: { line: 2, character: 30 } },
      new SymbolIndex(),
      makeDocs("file:///g2.sas", code2),
      parser,
    );
    expect((items2 ?? []).some(i => i.label.toLowerCase() === "legend2")).toBe(true);
  });
});
