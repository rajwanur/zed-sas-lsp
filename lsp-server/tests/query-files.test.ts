import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Phase 2 (2D) test gate: validate the languages/sas/*.scm query files and the
 * snippets/sas.json without depending on web-tree-sitter's query-compile API
 * (which is not exposed in 0.26's typed surface).
 *
 * Strategy: parse grammar node-types.json to get the set of valid named node
 * types, then assert every node-type token referenced in each .scm file (the
 * bare identifiers at the start of a pattern, like `(data_step ...`) is a real
 * grammar node. This catches the actual failure mode — typos in node names —
 * which is what would make Zed reject the query at load time.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANG_DIR = path.resolve(__dirname, "../../languages/sas");
const SNIPPETS_PATH = path.resolve(__dirname, "../../snippets/sas.json");
const NODE_TYPES_PATH = path.resolve(__dirname, "../../grammars/sas/src/node-types.json");

/** Load the set of valid named node types + anonymous token literals. */
function loadGrammarNodeTypes(): { named: Set<string>; anon: Set<string> } {
  const raw = JSON.parse(fs.readFileSync(NODE_TYPES_PATH, "utf8")) as Array<{
    type: string;
    named: boolean;
  }>;
  const named = new Set<string>();
  const anon = new Set<string>();
  for (const e of raw) {
    (e.named ? named : anon).add(e.type);
  }
  return { named, anon };
}

/**
 * Extract node-type identifiers referenced in an .scm query file. Captures the
 * parenthesized node names (e.g. `(data_step` -> `data_step`) and field
 * bindings (`name: (identifier)` -> `identifier`). The tree-sitter wildcard
 * `_` (any node) is excluded — it is valid query syntax, not a node type.
 */
function referencedNodeTypes(scm: string): string[] {
  const out: string[] = [];
  // Match `(identifier` patterns — a `(` followed by a node-type token.
  const re = /\(([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(scm)) !== null) {
    if (m[1] !== "_") out.push(m[1]);
  }
  return out;
}

/**
 * Strip tree-sitter query comments (`;` to end of line) from an .scm file.
 * The `m` flag is required so `$` matches end-of-line, not end-of-string
 * (without it, a single leading `;` would erase the entire multi-line string
 * up to the last line).
 */
function stripComments(scm: string): string {
  return scm.replace(/;.*$/gm, "");
}

describe("languages/sas query files (Phase 2 — 2D)", () => {
  const { named, anon } = loadGrammarNodeTypes();

  // Every .scm file in the language directory.
  const scmFiles = fs
    .readdirSync(LANG_DIR)
    .filter(f => f.endsWith(".scm"));

  it("found the expected .scm files including the new folding.scm", () => {
    expect(scmFiles).toContain("folding.scm");
    expect(scmFiles).toContain("outline.scm");
    expect(scmFiles.length).toBeGreaterThanOrEqual(5);
  });

  for (const file of scmFiles) {
    it(`${file} references only valid grammar node types`, () => {
      const scm = fs.readFileSync(path.join(LANG_DIR, file), "utf8");
      const codeOnly = stripComments(scm);
      const refs = referencedNodeTypes(codeOnly);
      for (const ref of refs) {
        // Must be a named node OR an anonymous token literal in the grammar.
        const valid = named.has(ref) || anon.has(ref);
        expect(valid).toBe(true);
      }
    });
  }

  it("folding.scm captures @fold on the structural block types", () => {
    const codeOnly = stripComments(fs.readFileSync(path.join(LANG_DIR, "folding.scm"), "utf8"));
    // Each structural block must be captured with @fold.
    for (const nodeType of ["data_step", "proc_step", "macro_definition", "do_block"]) {
      expect(codeOnly).toContain(`(${nodeType})`);
    }
    expect(codeOnly).toContain("@fold");
  });

  it("outline.scm surfaces DO blocks + label/format statements (2D enrichment)", () => {
    const codeOnly = stripComments(fs.readFileSync(path.join(LANG_DIR, "outline.scm"), "utf8"));
    expect(codeOnly).toContain("(do_block)");
    expect(codeOnly).toContain("(label_statement");
    expect(codeOnly).toContain("(format_statement");
  });
});

describe("snippets/sas.json (Phase 2 — 2D)", () => {
  it("parses as valid JSON", () => {
    const raw = fs.readFileSync(SNIPPETS_PATH, "utf8");
    expect(() => JSON.parse(raw)).not.toThrow();
  });

  it("every snippet has the required keys (prefix, body, description)", () => {
    const snippets = JSON.parse(fs.readFileSync(SNIPPETS_PATH, "utf8")) as Record<
      string,
      { prefix: string; body: string[]; description: string }
    >;
    expect(Object.keys(snippets).length).toBeGreaterThanOrEqual(5);
    for (const [name, snip] of Object.entries(snippets)) {
      expect(typeof snip.prefix, `${name}.prefix`).toBe("string");
      expect(Array.isArray(snip.body), `${name}.body`).toBe(true);
      expect(snip.body.length, `${name}.body non-empty`).toBeGreaterThan(0);
      expect(typeof snip.description, `${name}.description`).toBe("string");
    }
  });

  it("includes the ported PROC SQL template and a DATA-step template", () => {
    const snippets = JSON.parse(fs.readFileSync(SNIPPETS_PATH, "utf8")) as Record<
      string,
      { prefix: string }
    >;
    // Prefixes are space-free tokens (Zed struggles with multi-word prefixes
    // containing spaces — see GitHub discussion zed-industries/zed#31032).
    expect(Object.values(snippets).some(s => s.prefix === "procsql")).toBe(true);
    expect(Object.values(snippets).some(s => s.prefix === "datastep")).toBe(true);
  });

  it("uses space-free prefixes (Zed limitation on multi-word prefixes)", () => {
    const snippets = JSON.parse(fs.readFileSync(SNIPPETS_PATH, "utf8")) as Record<
      string,
      { prefix: string }
    >;
    for (const [name, snip] of Object.entries(snippets)) {
      expect(snip.prefix, `${name}.prefix must not contain spaces`).not.toMatch(/\s/);
    }
  });

  it("extension.toml declares the snippets file", () => {
    const ext = fs.readFileSync(
      path.resolve(__dirname, "../../extension.toml"),
      "utf8",
    );
    expect(ext).toContain('snippets = ["snippets/sas.json"]');
  });
});
