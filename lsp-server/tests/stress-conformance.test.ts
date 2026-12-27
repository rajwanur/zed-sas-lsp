import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");
const S_TEST_DIR = path.resolve(__dirname, "../../s-test");

/**
 * s-test conformance harness.
 *
 * Each file in ../../s-test/ is a comprehensive SAS program designed to exercise
 * broad language coverage (including real-world Veramed macro code). This harness
 * asserts that the grammar parses every single file with zero ERROR and zero
 * MISSING nodes — i.e., no valid SAS syntax is rejected anywhere across 01–13.
 */
describe("s-test conformance", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  /** Collect every ERROR and MISSING node, descending into subtrees. */
  function collectErrors(root: any, lines: string[]): { type: string; row: number; col: number; snippet: string }[] {
    const errors: { type: string; row: number; col: number; snippet: string }[] = [];
    function walk(node: any): void {
      if (node.isError || node.isMissing) {
        const start = node.startPosition;
        const row = start.row;
        const col = start.column;
        const snippet = lines[row] !== undefined
          ? lines[row].slice(Math.max(0, col - 20), col + 40)
          : "";
        errors.push({ type: node.isMissing ? "MISSING" : "ERROR", row, col, snippet });
      }
      for (const child of node.children) walk(child);
    }
    walk(root);
    return errors;
  }

  /** Parse a file and assert zero ERROR/MISSING nodes. */
  function assertNoErrors(filename: string): void {
    const filePath = path.join(S_TEST_DIR, filename);
    const source = fs.readFileSync(filePath, "utf-8");
    const tree = parser.parse(source);
    expect(tree, `parser returned null for ${filename}`).not.toBeNull();
    const errors = collectErrors(tree!.rootNode, source.split(/\r?\n/));
    if (errors.length > 0) {
      const first = errors[0];
      const detail = `${errors.length} error(s); first: ${first.type} at ${first.row}:${first.col} …${first.snippet}`;
      throw new Error(`${filename} has ${detail}`);
    }
    expect(errors.length, `${filename} should have zero ERROR/MISSING nodes`).toBe(0);
  }

  const sTestFiles = fs
    .readdirSync(S_TEST_DIR)
    .filter((f) => f.endsWith(".sas"))
    .sort();

  it("discovers all s-test SAS files (26+)", () => {
    expect(sTestFiles.length).toBeGreaterThanOrEqual(26);
  });

  for (const filename of sTestFiles) {
    it(`${filename} parses with zero errors`, () => {
      assertNoErrors(filename);
    });
  }
});
