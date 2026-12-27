import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { TextDocument } from "vscode-languageserver-textdocument";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeUri } from "../src/utils/uri.js";
import { setEncoding, getEncoding } from "../src/utils/position.js";
import { handleHover } from "../src/hover.js";
import { handleSemanticTokensFull } from "../src/semantic-tokens.js";
import { handleFormat } from "../src/formatting.js";
import { SymbolIndex } from "../src/symbol-index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

function makeDocs(uri: string, content: string): any {
  const doc = TextDocument.create(uri, "sas", 1, content);
  return { get: (u: string) => (u === uri ? doc : undefined) };
}

describe("UTF-16 encoding safety & canonical URI normalization", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    parser.setLanguage(await Language.load(WASM_PATH));
    setEncoding("utf-16");
  });

  it("defaults to utf-16 encoding and normalizes Windows file URIs", () => {
    expect(getEncoding()).toBe("utf-16");
    if (process.platform === "win32") {
      const a = normalizeUri("file:///D:/Work/prog.sas");
      const b = normalizeUri("file:///d%3A/Work/prog.sas");
      expect(a).toBe(b);
    }
    expect(normalizeUri("untitled:Untitled-1")).toBe("untitled:Untitled-1");
  });

  it("produces exact UTF-16 offsets on lines with non-ASCII clinical symbols (µ, ±, °, —, ≤, ≥, 😀)", () => {
    const code = '/* µg/mL ± SD — °C ≤ ≥ 😀 */ %let dose = 50;\n%put "Dose: &dose";\n';
    const uri = "file:///unicode.sas";
    const docs = makeDocs(uri, code);
    const idx = new SymbolIndex();
    const tree = parser.parse(code)!;
    idx.updateFile(uri, tree.rootNode, code);
    tree.delete();

    // Exact UTF-16 column of `dose` in `%let dose = 50;`
    const doseCol = code.split("\n")[0].indexOf("dose");
    const hover = handleHover(
      { textDocument: { uri }, position: { line: 0, character: doseCol + 1 } },
      idx,
      docs,
      parser,
    );
    expect(hover).not.toBeNull();
    expect((hover!.contents as { value: string }).value).toContain("dose");

    const sem = handleSemanticTokensFull(
      { textDocument: { uri } },
      docs,
      parser,
      idx,
    );
    expect(sem.data.length).toBeGreaterThan(0);
    // First token on line 0 should start at exact UTF-16 offset `doseCol`
    expect(sem.data[0]).toBe(0);
    expect(sem.data[1]).toBe(doseCol);
    expect(sem.data[2]).toBe(4);

    // Formatting leaves Unicode line intact
    const edits = handleFormat(
      { textDocument: { uri }, options: { tabSize: 2, insertSpaces: true } },
      docs,
      parser,
    );
    expect(edits).toEqual([]);
  });
});
