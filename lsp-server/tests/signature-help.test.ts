import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { handleSignatureHelp } from "../src/signature-help.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Signature Help Handler", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  function createMockDocuments(files: Map<string, string>) {
    return {
      get: (uri: string) => {
        const text = files.get(uri);
        if (text === undefined) return undefined;
        return {
          getText: () => text,
          uri,
          version: 1,
        };
      },
    } as any;
  }

  describe("Basic signature help (COMP-03)", () => {
    it("returns SignatureHelp with SUBSTR signature when cursor is after substr(", () => {
      const code = "data _null_;\n  x = substr(\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);

      // Cursor right after "substr("
      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 14 } },
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.signatures.length).toBe(1);
      expect(result!.signatures[0].label).toContain("SUBSTR");
      expect(result!.activeParameter).toBe(0);
    });

    it("active parameter is 0 when cursor is right after opening paren", () => {
      const code = "data _null_;\n  x = substr(\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);

      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 14 } },
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.activeParameter).toBe(0);
    });

    it("active parameter is 1 when cursor is after first comma", () => {
      const code = "data _null_;\n  x = substr(x,\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);

      // Cursor after the comma: "substr(x,"
      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 16 } },
        documents,
        parser
      );

      expect(result).not.toBeNull();
      expect(result!.activeParameter).toBe(1);
    });

    it("active parameter respects nested parentheses", () => {
      const code = "data _null_;\n  x = substr(x, scan(y,\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);

      // Cursor after "scan(y," - should still be parameter 1 of substr (nested call)
      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 23 } },
        documents,
        parser
      );

      expect(result).not.toBeNull();
      // The inner function "scan" should be detected since it's the nearest opening paren
      expect(result!.signatures[0].label).toContain("SCAN");
      expect(result!.activeParameter).toBe(1);
    });

    it("returns null for unknown function name", () => {
      const code = "data _null_;\n  x = unknownfunc(\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);

      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 19 } },
        documents,
        parser
      );

      expect(result).toBeNull();
    });

    it("returns null when cursor is not inside a function call", () => {
      const code = "data _null_;\n  x = 1;\nrun;\n";
      const files = new Map<string, string>();
      files.set("file:///test.sas", code);
      const documents = createMockDocuments(files);

      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 5 } },
        documents,
        parser
      );

      expect(result).toBeNull();
    });

    it("case-insensitive lookup: SUBSTR, substr, Substr all resolve", () => {
      const variants = ["substr", "SUBSTR", "Substr"];
      for (const variant of variants) {
        const code = `data _null_;\n  x = ${variant}(\nrun;\n`;
        const files = new Map<string, string>();
        files.set("file:///test.sas", code);
        const documents = createMockDocuments(files);

        const result = handleSignatureHelp(
          { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 7 + variant.length } },
          documents,
          parser
        );

        expect(result).not.toBeNull();
        expect(result!.signatures[0].label).toContain("SUBSTR");
      }
    });
  });
});
