import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatasetSchemaIndex } from "../src/analysis/dataset-schema.js";
import { SymbolIndex } from "../src/symbol-index.js";
import { handleHover } from "../src/hover.js";
import { handleDefinition } from "../src/navigation.js";
import { handleCompletion } from "../src/completion.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(uri: string, content: string): any {
  const doc = TextDocument.create(uri, "sas", 1, content);
  return { get: (u: string) => (u === uri ? doc : undefined) };
}

describe("DatasetSchemaIndex (columns, lineage, _LAST_, hover, definition, completion)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
  });

  it("extracts columns from DATA steps, inherits across SET/KEEP/RENAME, and resolves in PROC steps", () => {
    const code = [
      "data work.raw;",
      "  length usubjid $20 age 8;",
      "  format age 8.1;",
      '  label age = "Patient Age";',
      "  weight = 70;",
      "run;",
      "data work.clean;",
      "  set work.raw(keep=usubjid age rename=(age=years));",
      "  bmi = years / 10;",
      "run;",
      "proc means data=work.clean;",
      "  var years;",
      "run;",
    ].join("\n");
    const uri = "file:///schema.sas";
    const docs = makeDocs(uri, code);
    const symIdx = new SymbolIndex();
    const schemaIdx = new DatasetSchemaIndex();
    const tree = parser.parse(code)!;
    symIdx.updateFile(uri, tree.rootNode, code);
    schemaIdx.updateFile(uri, tree.rootNode, code);
    tree.delete();

    const rawCols = schemaIdx.getColumns("raw", "work").map(c => c.name.toLowerCase());
    expect(rawCols).toContain("usubjid");
    expect(rawCols).toContain("age");
    expect(rawCols).toContain("weight");

    const cleanCols = schemaIdx.getColumns("clean", "work").map(c => c.name.toLowerCase());
    expect(cleanCols).toContain("usubjid");
    expect(cleanCols).toContain("years");
    expect(cleanCols).toContain("bmi");
    expect(cleanCols).not.toContain("weight");

    // Hover on dataset shows column count & preview
    const dsHover = handleHover(
      { textDocument: { uri }, position: { line: 10, character: 22 } },
      symIdx,
      docs,
      parser,
      schemaIdx,
    );
    expect((dsHover?.contents as { value: string })?.value).toContain("Columns");

    // Hover on `years` in PROC MEANS resolves column metadata from upstream DATA step
    const colHover = handleHover(
      { textDocument: { uri }, position: { line: 11, character: 7 } },
      symIdx,
      docs,
      parser,
      schemaIdx,
    );
    expect((colHover?.contents as { value: string })?.value).toContain("dataset column");
    expect((colHover?.contents as { value: string })?.value).toContain("8.1");

    // Definition on `years` in PROC MEANS jumps to original `age` declaration in work.raw
    const colDef = handleDefinition(
      { textDocument: { uri }, position: { line: 11, character: 7 } },
      symIdx,
      docs,
      parser,
      schemaIdx,
    );
    expect(colDef).toHaveLength(1);
    expect(colDef![0].range.start.line).toBe(1);

    // Completion inside PROC MEANS includes columns from active dataset at tier 0
    const comp = handleCompletion(
      { textDocument: { uri }, position: { line: 11, character: 6 } },
      symIdx,
      docs,
      parser,
      { datasetSchemaIndex: schemaIdx },
    );
    const yearsItem = (comp ?? []).find(i => i.label.toLowerCase() === "years");
    expect(yearsItem).toBeDefined();
    expect(yearsItem!.sortText).toMatch(/^0_/);
  });

  it("extracts columns from PROC SQL CREATE TABLE and supports _LAST_ fallback", () => {
    const code = [
      "proc sql;",
      "  create table work.summary as",
      "  select id, count(*) as total_n",
      "  from work.source;",
      "quit;",
      "proc print;",
      "  var total_n;",
      "run;",
    ].join("\n");
    const uri = "file:///sqlschema.sas";
    const schemaIdx = new DatasetSchemaIndex();
    const tree = parser.parse(code)!;
    schemaIdx.updateFile(uri, tree.rootNode, code);

    const cols = schemaIdx.getColumns("summary", "work").map(c => c.name.toLowerCase());
    expect(cols).toContain("id");
    expect(cols).toContain("total_n");

    // PROC PRINT without DATA= resolves to work.summary (_LAST_)
    const procPrint = tree.rootNode.children[1];
    const active = schemaIdx.resolveActiveDatasetForNode(tree.rootNode, procPrint);
    expect(active?.dataset.toLowerCase()).toBe("summary");
    tree.delete();
  });
});
