import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Grammar loading", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  it("loads the SAS grammar and parses a simple DATA step", () => {
    const tree = parser.parse("data a;\n  x = 1;\nrun;\n");
    expect(tree).not.toBeNull();
    expect(tree!.rootNode.type).toBe("source_file");
    expect(tree!.rootNode.hasError).toBe(false);
  });

  it("detects ERROR nodes in invalid SAS", () => {
    const tree = parser.parse("data a\n  x = 1;\nrun;\n");
    expect(tree).not.toBeNull();
    expect(tree!.rootNode.hasError).toBe(true);
    let foundError = false;
    function walk(node: any): void {
      if (node.isError) {
        foundError = true;
        return;
      }
      for (const child of node.children) walk(child);
    }
    walk(tree!.rootNode);
    expect(foundError).toBe(true);
  });

  it("detects MISSING nodes for incomplete constructs", () => {
    // Unmatched parenthesis produces a MISSING ")" node
    const tree = parser.parse("data a;\n  x = (1 + 2;\nrun;\n");
    expect(tree).not.toBeNull();
    let foundMissing = false;
    function walk(node: any): void {
      if (node.isMissing) {
        foundMissing = true;
        return;
      }
      for (const child of node.children) walk(child);
    }
    walk(tree!.rootNode);
    expect(foundMissing).toBe(true);
  });

  it("parses a PROC step without errors", () => {
    // Use simpler syntax without dot-access (known grammar limitation per STATE.md)
    const tree = parser.parse("proc means;\n  var age;\nrun;\n");
    expect(tree).not.toBeNull();
    expect(tree!.rootNode.hasError).toBe(false);
  });

  it("parses a macro definition without errors", () => {
    const code = `%macro mymacro(param1);\n  %let x = &param1;\n%mend mymacro;\n`;
    const tree = parser.parse(code);
    expect(tree).not.toBeNull();
    expect(tree!.rootNode.hasError).toBe(false);
  });
});
