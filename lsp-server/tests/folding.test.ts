import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { FoldingRangeKind } from "vscode-languageserver/node.js";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { computeFoldingRanges, handleFoldingRanges } from "../src/folding.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Folding Range Handler (Stage 8)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  it("folds DATA/PROC steps, macros, DS2/submit/rsubmit blocks, multi-line comments, and #region blocks", () => {
    const code = [
      "/* #region Setup */",
      "/* multi-line",
      "   block comment */",
      "data work.a;",
      "  do i = 1 to 3;",
      "    x = i;",
      "  end;",
      "run;",
      "/* #endregion */",
      "proc python;",
      "  submit;",
      "import sys",
      "print(sys.version)",
      "  endsubmit;",
      "run;",
      "rsubmit;",
      "  proc print data=work.a; run;",
      "endrsubmit;",
    ].join("\n");

    const doc = { getText: () => code, uri: "file:///fold.sas", version: 1 } as any;
    const docs = { get: (u: string) => (u === "file:///fold.sas" ? doc : undefined) } as any;

    const ranges = handleFoldingRanges(
      { textDocument: { uri: "file:///fold.sas" } },
      docs,
      parser,
    );
    expect(ranges).not.toBeNull();
    // #region .. #endregion (0..8)
    expect(ranges!.some(r => r.startLine === 0 && r.endLine === 8 && r.kind === FoldingRangeKind.Region)).toBe(true);
    // multi-line block comment (1..2)
    expect(ranges!.some(r => r.startLine === 1 && r.endLine === 2 && r.kind === FoldingRangeKind.Comment)).toBe(true);
    // data step (3..7) and do block (4..6)
    expect(ranges!.some(r => r.startLine === 3 && r.endLine === 7)).toBe(true);
    expect(ranges!.some(r => r.startLine === 4 && r.endLine === 6)).toBe(true);
    // submit block (10..13) and rsubmit block (15..17)
    expect(ranges!.some(r => r.startLine === 10 && r.endLine === 13)).toBe(true);
    expect(ranges!.some(r => r.startLine === 15 && r.endLine === 17)).toBe(true);
  });

  it("ignores single-line constructs", () => {
    const code = "data a; x=1; run;\n";
    const tree = parser.parse(code)!;
    expect(computeFoldingRanges(tree.rootNode, code)).toEqual([]);
  });
});
