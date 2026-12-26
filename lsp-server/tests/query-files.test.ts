import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language, Query } from "web-tree-sitter";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Query and snippet validation suite for languages/sas/*.scm and snippets/sas.json.
 *
 * Compiles all 6 Zed Tree-sitter query files (.scm) with web-tree-sitter's real
 * `new Query(language, scm)` compiler, verifies non-empty matches against real SAS
 * programs (`fixtures/clinical-program.sas` and `s-test/13_dominolab_macro1.sas`), validates all node-type
 * references against grammars/sas/src/node-types.json (when present locally), and validates snippets/sas.json.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANG_DIR = path.resolve(__dirname, "../../languages/sas");
const SNIPPETS_PATH = path.resolve(__dirname, "../../snippets/sas.json");
const NODE_TYPES_PATH = path.resolve(__dirname, "../../grammars/sas/src/node-types.json");
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");
const TEST3_PATH = path.resolve(__dirname, "./fixtures/clinical-program.sas");
const S13_PATH = path.resolve(__dirname, "../../s-test/13_dominolab_macro1.sas");

const EXPECTED_SCM_FILES = [
  "brackets.scm",
  "folding.scm",
  "highlights.scm",
  "indents.scm",
  "injections.scm",
  "outline.scm",
  "textobjects.scm",
];

function loadGrammarNodeTypes(): { named: Set<string>; anon: Set<string> } | null {
  if (!fs.existsSync(NODE_TYPES_PATH)) return null;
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

function referencedNodeTypes(scm: string): string[] {
  const out: string[] = [];
  const re = /\(([a-zA-Z_][a-zA-Z0-9_]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(scm)) !== null) {
    if (m[1] !== "_") out.push(m[1]);
  }
  return out;
}

function stripComments(scm: string): string {
  return scm.replace(/;.*$/gm, "");
}

describe("languages/sas query files", () => {
  const nodeTypes = loadGrammarNodeTypes();
  let parser: Parser;
  let language: Language;
  let realWorldTree: ReturnType<Parser["parse"]>;

  const scmFiles = fs
    .readdirSync(LANG_DIR)
    .filter((f) => f.endsWith(".scm"))
    .sort();

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
    const combined =
      fs.readFileSync(TEST3_PATH, "utf8") +
      "\n" +
      fs.readFileSync(S13_PATH, "utf8");
    realWorldTree = parser.parse(combined);
  });

  it("contains all 7 expected .scm query files", () => {
    expect(scmFiles).toEqual(EXPECTED_SCM_FILES);
  });

  for (const file of EXPECTED_SCM_FILES) {
    it(`${file} compiles cleanly with web-tree-sitter Query and matches real SAS files`, () => {
      const scm = fs.readFileSync(path.join(LANG_DIR, file), "utf8");
      const query = new Query(language, scm);
      expect(query.captureNames.length).toBeGreaterThan(0);
      if (file !== "injections.scm") {
        const captures = query.captures(realWorldTree!.rootNode);
        expect(captures.length).toBeGreaterThan(0);
      }
    });

    it.skipIf(!nodeTypes)(`${file} references only valid grammar node types`, () => {
      const { named, anon } = nodeTypes!;
      const scm = fs.readFileSync(path.join(LANG_DIR, file), "utf8");
      const codeOnly = stripComments(scm);
      const refs = referencedNodeTypes(codeOnly);
      for (const ref of refs) {
        const valid = named.has(ref) || anon.has(ref);
        expect(valid, `Invalid node type '(${ref}' in ${file}`).toBe(true);
      }
    });
  }

  it("folding.scm captures @fold on structural blocks", () => {
    const codeOnly = stripComments(fs.readFileSync(path.join(LANG_DIR, "folding.scm"), "utf8"));
    for (const nodeType of [
      "data_step",
      "proc_step",
      "macro_definition",
      "do_block",
      "macro_do_block",
      "select_statement",
      "fcmp_function_block",
      "gtl_define_block",
    ]) {
      expect(codeOnly).toContain(`(${nodeType})`);
    }
    expect(codeOnly).toContain("@fold");
  });

  it("outline.scm emits exactly one @item for a macro with closing %mend name", () => {
    const scm = fs.readFileSync(path.join(LANG_DIR, "outline.scm"), "utf8");
    const query = new Query(language, scm);
    const tree = parser.parse("%macro foo(x);\n  %let a = &x;\n%mend foo;\n");
    const items = query.captures(tree!.rootNode).filter((c) => c.name === "item");
    const names = query.captures(tree!.rootNode).filter((c) => c.name === "name");
    expect(items).toHaveLength(1);
    expect(names).toHaveLength(1);
    expect(names[0].node.text).toBe("foo");
  });

  it("outline.scm emits exactly one @item for a multi-output DATA step", () => {
    const scm = fs.readFileSync(path.join(LANG_DIR, "outline.scm"), "utf8");
    const query = new Query(language, scm);
    const tree = parser.parse("data work.out1 work.out2;\n  x = 1;\nrun;\n");
    const items = query.captures(tree!.rootNode).filter((c) => c.name === "item");
    expect(items).toHaveLength(1);
  });

  it("brackets.scm covers (), [], and {}", () => {
    const scm = fs.readFileSync(path.join(LANG_DIR, "brackets.scm"), "utf8");
    for (const tok of ['"("', '")"', '"["', '"]"', '"{"', '"}"']) {
      expect(scm).toContain(tok);
    }
  });

  it("injections.scm captures embedded Python, Lua, and R submit blocks", () => {
    const scm = fs.readFileSync(path.join(LANG_DIR, "injections.scm"), "utf8");
    const query = new Query(language, scm);
    const sample = `
proc python;
  submit;
import math
print(math.pi)
  endsubmit;
run;
proc lua;
  submit;
local x = 42
  ENDSUBMIT;
run;
proc r;
  submit;
x <- c(1, 2, 3)
  endsubmit;
run;
`;
    const tree = parser.parse(sample);
    const matches = query.matches(tree!.rootNode);
    const langs = matches.map(m => m.setProperties?.["injection.language"]);
    expect(langs).toEqual(["python", "lua", "r"]);
    for (const m of matches) {
      expect(m.captures.some(c => c.name === "injection.content")).toBe(true);
    }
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
    expect(Object.values(snippets).some((s) => s.prefix === "procsql")).toBe(true);
    expect(Object.values(snippets).some((s) => s.prefix === "datastep")).toBe(true);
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
