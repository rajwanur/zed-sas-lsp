import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { SymbolIndex } from "../src/symbol-index.js";
import { handleHover } from "../src/hover.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Hover Handler (Phase 2 — 2A)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  // Same scaffolding pattern as navigation/completion tests.
  function createMockDocuments(files: Map<string, string>) {
    return {
      get: (uri: string) => {
        const text = files.get(uri);
        if (text === undefined) return undefined;
        return {
          getText: (range?: { start: { line: number; character: number }; end: { line: number; character: number } }) => {
            if (!range) return text;
            const lines = text.split("\n");
            const startLine = range.start.line;
            const endLine = range.end.line;
            const result: string[] = [];
            for (let i = startLine; i <= endLine && i < lines.length; i++) {
              let line = lines[i];
              if (i === startLine && i === endLine) {
                line = line.substring(range.start.character, range.end.character);
              } else if (i === startLine) {
                line = line.substring(range.start.character);
              } else if (i === endLine) {
                line = line.substring(0, range.end.character);
              }
              result.push(line);
            }
            return result.join("\n");
          },
          uri,
          version: 1,
        };
      },
    } as any;
  }

  function buildIndex(files: Map<string, string>): SymbolIndex {
    const index = new SymbolIndex();
    for (const [uri, code] of files) {
      const tree = parser.parse(code);
      index.updateFile(uri, tree!.rootNode);
    }
    return index;
  }

  function hover(code: string, line: number, character: number) {
    const files = new Map<string, string>([["file:///t.sas", code]]);
    const documents = createMockDocuments(files);
    const index = buildIndex(files);
    return handleHover(
      { textDocument: { uri: "file:///t.sas" }, position: { line, character } },
      index,
      documents,
      parser,
    );
  }

  describe("PROC hover (HOV-01)", () => {
    it("returns documentation for PROC MEANS containing its purpose", () => {
      // "proc means data=..." — the 'm' of means is at column 5.
      const code = "proc means data=sashelp.class;\n  var age;\nrun;\n";
      const result = hover(code, 0, 5);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value;
      // MEANS description (overlay or pubsdata) must mention descriptive stats.
      expect(md.toLowerCase()).toContain("descriptive statistic");
      expect(md).toContain("PROC MEANS");
    });

    it("returns null for an unknown PROC name", () => {
      // NOTAREALPROC is not in the catalog.
      const code = "proc notarealproc data=x;\nrun;\n";
      const result = hover(code, 0, 7);
      expect(result).toBeNull();
    });
  });

  describe("Function hover (HOV-02)", () => {
    it("returns signature + description for a known function (SUBSTR)", () => {
      // "x = substr(s, 2);" — 'substr' starts at column 4.
      const code = "data _null_;\n  x = substr('abc', 2);\nrun;\n";
      const result = hover(code, 1, 6);
      expect(result).not.toBeNull();
      const md = (result!.contents as { value: string }).value;
      expect(md.toLowerCase()).toContain("substring");
    });

    it("returns null for an unknown function name", () => {
      const code = "data _null_;\n  x = notarealfunction(1);\nrun;\n";
      const result = hover(code, 1, 6);
      expect(result).toBeNull();
    });
  });

  describe("Unknown-identifier behavior (HOV-03)", () => {
    it("returns null when hovering an unknown identifier with no catalog match", () => {
      // A plain variable name has no catalog documentation.
      const code = "data a;\n  myvar = 1;\nrun;\n";
      const result = hover(code, 1, 2);
      expect(result).toBeNull();
    });
  });
});
