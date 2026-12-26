import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { handleSignatureHelp } from "../src/signature-help.js";
import { SymbolIndex } from "../src/symbol-index.js";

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

  describe("Macro signature help", () => {
    it("returns signature help for user-defined %macro calls with active parameter tracking", () => {
      const code = "%macro build_tbl(indata, outdata=work.out, where=%str());\n%mend build_tbl;\n%build_tbl(adam.adsl, \n";
      const tree = parser.parse(code)!;
      const index = new SymbolIndex();
      index.updateFile("file:///test.sas", tree.rootNode, code);
      const documents = createMockDocuments(new Map([["file:///test.sas", code]]));

      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 22 } },
        documents,
        parser,
        index
      );

      expect(result).not.toBeNull();
      expect(result!.signatures[0].label).toContain("%build_tbl(indata, outdata=work.out");
      expect(result!.signatures[0].parameters?.length).toBe(3);
      expect(result!.activeParameter).toBe(1);
    });

    it("returns signature help for built-in macro functions like %scan(", () => {
      const code = "%let w = %scan(&list, \n";
      const documents = createMockDocuments(new Map([["file:///test.sas", code]]));
      const result = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 22 } },
        documents,
        parser
      );
      expect(result).not.toBeNull();
      expect(result!.signatures[0].label).toContain("%SCAN(");
    });

    it("returns signature help for CALL routines and hash package methods", () => {
      const callCode = "data _null_;\n  call symputx('a', \nrun;\n";
      const callRes = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 20 } },
        createMockDocuments(new Map([["file:///test.sas", callCode]])),
        parser,
      );
      expect(callRes).not.toBeNull();
      expect(callRes!.signatures[0].label).toContain("CALL SYMPUTX(macro-variable, value");
      expect(callRes!.signatures[0].parameters?.length).toBe(3);
      expect(callRes!.activeParameter).toBe(1);

      const missingCode = "data _null_;\n  call missing(a, \nrun;\n";
      const missingRes = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 1, character: 18 } },
        createMockDocuments(new Map([["file:///test.sas", missingCode]])),
        parser,
      );
      expect(missingRes).not.toBeNull();
      expect(missingRes!.signatures[0].label).toContain("CALL MISSING(variable-1");
      expect(missingRes!.activeParameter).toBe(1);

      const sysfuncCode = "%let d = %sysfunc(today(), \n";
      const sysfuncRes = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 0, character: 27 } },
        createMockDocuments(new Map([["file:///test.sas", sysfuncCode]])),
        parser,
      );
      expect(sysfuncRes).not.toBeNull();
      expect(sysfuncRes!.signatures[0].label).not.toContain("\r");

      const hashCode = "data _null_;\n  declare hash h();\n  rc = h.add(\nrun;\n";
      const hashRes = handleSignatureHelp(
        { textDocument: { uri: "file:///test.sas" }, position: { line: 2, character: 13 } },
        createMockDocuments(new Map([["file:///test.sas", hashCode]])),
        parser,
      );
      expect(hashRes).not.toBeNull();
      expect(hashRes!.signatures[0].label.toUpperCase()).toContain("ADD");
    });
  });
});
