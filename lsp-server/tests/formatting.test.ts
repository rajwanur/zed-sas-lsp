import { describe, it, expect, beforeAll } from "vitest";
import { Parser, Language } from "web-tree-sitter";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
import {
  handleFormat,
  handleRangeFormat,
  computeIndentEdits,
  computeAlignmentEdits,
  collectVerbatimRanges,
} from "../src/formatting.js";
import { utf16ColToUtf8, nodeToRange, setEncoding, getEncoding } from "../src/utils/position.js";
import { configManager } from "../src/config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WASM_PATH = path.resolve(__dirname, "../grammars/tree-sitter-sas.wasm");

describe("Formatting (FMT-01)", () => {
  let parser: Parser;

  beforeAll(async () => {
    await Parser.init();
    parser = new Parser();
    const language = await Language.load(WASM_PATH);
    parser.setLanguage(language);
  });

  /**
   * Helper: parse code, compute formatting edits, apply them to get the result.
   */
  function formatCode(code: string, tabSize: number = 2): string {
    const tree = parser.parse(code);
    const indentEdits = computeIndentEdits(tree.rootNode, code, tabSize);
    const allEdits = computeAlignmentEdits(
      tree.rootNode,
      code,
      indentEdits,
      tabSize
    );
    return applyEdits(code, allEdits);
  }

  /**
   * Apply TextEdits in reverse order (last-to-first) to avoid position shifts.
   */
  function applyEdits(
    text: string,
    edits: Array<{ range: { start: { line: number; character: number }; end: { line: number; character: number } }; newText: string }>
  ): string {
    const lines = text.split("\n");
    // Sort edits in reverse order (last line/char first) to avoid offset shifts
    const sorted = [...edits].sort((a, b) => {
      if (a.range.start.line !== b.range.start.line) {
        return b.range.start.line - a.range.start.line;
      }
      return b.range.start.character - a.range.start.character;
    });
    for (const edit of sorted) {
      const sLine = edit.range.start.line;
      const sChar = edit.range.start.character;
      const eLine = edit.range.end.line;
      const eChar = edit.range.end.character;
      // Reconstruct text: before + newText + after
      const before = lines[sLine].substring(0, sChar);
      const after = lines[eLine].substring(eChar);
      // Replace the span with new text, joining lines if multi-line
      const replacementLines = edit.newText.split("\n");
      const newLines = [
        ...lines.slice(0, sLine),
        before + replacementLines[0],
        ...replacementLines.slice(1, -1),
        ...(replacementLines.length > 1
          ? [replacementLines[replacementLines.length - 1] + after]
          : [before + replacementLines[0] + after]),
      ];
      // Simpler approach: rebuild affected lines
      const result: string[] = [];
      for (let i = 0; i < lines.length; i++) {
        if (i < sLine || i > eLine) {
          result.push(lines[i]);
        } else if (i === sLine && i === eLine) {
          result.push(lines[i].substring(0, sChar) + edit.newText + lines[i].substring(eChar));
        } else if (i === sLine) {
          result.push(lines[i].substring(0, sChar) + edit.newText.split("\n")[0]);
        } else if (i === eLine) {
          const nlParts = edit.newText.split("\n");
          result.push(nlParts[nlParts.length - 1] + lines[i].substring(eChar));
        }
      }
      // Replace lines array
      lines.length = 0;
      lines.push(...result);
    }
    return lines.join("\n");
  }

  // --- Indentation Tests ---

  it("formats DATA step with correct indentation", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n  x=1;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats nested DO block with cumulative indentation", () => {
    const input = "data a;\ndo i=1 to 5;\nx=i;\nend;\nrun;";
    const expected = "data a;\n  do i=1 to 5;\n    x=i;\n  end;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats PROC step body with correct indentation", () => {
    const input = "proc print;\nvar name age;\nrun;";
    const expected = "proc print;\n  var name age;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats macro definition body with correct indentation", () => {
    const input = "%macro foo(a);\nx=&a;\n%mend;";
    const expected = "%macro foo(a);\n  x=&a;\n%mend;";
    expect(formatCode(input)).toBe(expected);
  });

  it("formats deeply nested DATA + DO with cumulative indentation", () => {
    const input = "data a;\ndo i=1 to 5;\ndo j=1 to 3;\nz=i+j;\nend;\nend;\nrun;";
    const expected =
      "data a;\n  do i=1 to 5;\n    do j=1 to 3;\n      z=i+j;\n    end;\n  end;\nrun;";
    expect(formatCode(input)).toBe(expected);
  });

  // --- tabSize Tests ---

  it("respects tabSize=4 for 4-space indentation per level", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n    x=1;\nrun;";
    expect(formatCode(input, 4)).toBe(expected);
  });

  it("respects tabSize=2 for 2-space indentation per level", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n  x=1;\nrun;";
    expect(formatCode(input, 2)).toBe(expected);
  });

  it("clamps tabSize=999999 to 8 (DoS mitigation T-06-01)", () => {
    const input = "data a;\nx=1;\nrun;";
    const result = formatCode(input, 999999);
    // The body of data step should be indented by 8 spaces
    const lines = result.split("\n");
    // Line 1 (x=1) should have exactly 8 leading spaces
    const leadingSpaces = lines[1].match(/^(\s*)/)?.[1].length ?? 0;
    expect(leadingSpaces).toBe(8);
  });

  it("falls back tabSize=0 to 2", () => {
    const input = "data a;\nx=1;\nrun;";
    const expected = "data a;\n  x=1;\nrun;";
    expect(formatCode(input, 0)).toBe(expected);
  });

  // --- CARDS/DATALINES Preservation ---

  it("preserves CARDS block content verbatim", () => {
    const input = "data a;\ninput x y;\ncards;\n1 2\n3 4\n;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Lines 3-4 ("1 2" and "3 4") must be unchanged
    expect(lines[3]).toBe("1 2");
    expect(lines[4]).toBe("3 4");
    // Opening and closing lines should still be formatted
    expect(lines[1]).toMatch(/^\s+input/); // indented
  });

  it("preserves DATALINES block content verbatim", () => {
    const input = "data a;\ninput x;\ndatalines;\nhello world\n;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Line 3 ("hello world") must be unchanged
    expect(lines[3]).toBe("hello world");
  });

  // --- Blank Line Preservation ---

  it("preserves blank lines between sections", () => {
    const input = "data a;\n\nx=1;\n\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Line 1 should still be blank
    expect(lines[1]).toBe("");
    // Line 3 should still be blank
    expect(lines[3]).toBe("");
    // Line 2 (x=1) should be indented
    expect(lines[2]).toBe("  x=1;");
  });

  // --- ERROR Node Resilience ---

  it("does not crash on ERROR nodes (missing semicolon)", () => {
    const input = "data a\nrun;";
    // Should not throw -- ERROR node should be handled gracefully
    expect(() => formatCode(input)).not.toThrow();
  });

  // --- Equals-Sign Alignment ---

  it("aligns equals signs in contiguous assignment_statement group", () => {
    const input = "data a;\nx=1;\nyyyy=2;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Both lines should have '=' at the same column
    const eqPos1 = lines[1].indexOf("=");
    const eqPos2 = lines[2].indexOf("=");
    expect(eqPos1).toBeGreaterThan(0);
    expect(eqPos1).toBe(eqPos2);
  });

  it("does NOT align equals signs inside macro_definition body", () => {
    const input = "%macro foo;\nx=1;\nyyyy=2;\n%mend;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // Lines should just be indented, NOT aligned
    expect(lines[1]).toBe("  x=1;");
    expect(lines[2]).toBe("  yyyy=2;");
  });

  // --- Multi-Statement Line ---

  it("indents based on first statement when multiple statements on one line", () => {
    // SAS allows multiple statements on one line: x=1; y=2;
    const input = "data a;\nx=1; y=2;\nrun;";
    const result = formatCode(input);
    const lines = result.split("\n");
    // The line should be indented (at least the first statement)
    expect(lines[1]).toMatch(/^  /);
  });

  // --- Idempotent ---

  it("produces no edits for already-correctly-formatted code", () => {
    const input = "data a;\n  x=1;\nrun;";
    const tree = parser.parse(input);
    const edits = computeIndentEdits(tree.rootNode, input, 2);
    expect(edits).toHaveLength(0);
  });

  // --- Document Not Found ---

  it("handleFormat returns null when document not found", () => {
    const { TextDocuments } = require("vscode-languageserver/node.js");
    const { TextDocument } = require("vscode-languageserver-textdocument");
    const documents = new TextDocuments(TextDocument);
    // Mock connection using Proxy to handle any method call
    const mockConnection = new Proxy({} as any, {
      get: () => () => {},
    });
    documents.listen(mockConnection);
    const result = handleFormat(
      {
        textDocument: { uri: "file:///nonexistent.sas" },
        options: { tabSize: 2, insertSpaces: true },
      } as any,
      documents,
      parser
    );
    expect(result).toBeNull();
  });

  // --- collectVerbatimRanges ---

  it("collects CARDS block line ranges", () => {
    const input = "data a;\ninput x y;\ncards;\n1 2\n3 4\n;\nrun;";
    const tree = parser.parse(input);
    const ranges = collectVerbatimRanges(tree.rootNode);
    // Lines 2-5 should be in the verbatim range (cards_statement spans those)
    expect(ranges.size).toBeGreaterThan(0);
    // Data lines should be protected
    expect(ranges.has(3)).toBe(true); // "1 2"
    expect(ranges.has(4)).toBe(true); // "3 4"
  });

  // --- Phase 3: select, FCMP, GTL, CRLF, range formatting & UTF-16 ---

  it("indents SELECT/WHEN/END, FCMP functions, and GTL define blocks", () => {
    const input = [
      "data a;",
      "select (x);",
      "when (1) y = 1;",
      "otherwise y = 0;",
      "end;",
      "run;",
      "proc fcmp outlib=work.f.p;",
      "function f(z);",
      "return (z);",
      "endsub;",
      "run;",
    ].join("\n");
    const formatted = formatCode(input);
    const lines = formatted.split("\n");
    expect(lines[1]).toBe("  select (x);");
    expect(lines[2]).toBe("    when (1) y = 1;");
    expect(lines[4]).toBe("  end;");
    expect(lines[7]).toBe("  function f(z);");
    expect(lines[8]).toBe("    return (z);");
    expect(lines[9]).toBe("  endsub;");
  });

  it("aligns equals signs cleanly on CRLF documents without corrupting line endings", () => {
    const input = "data a;\r\nx=1;\r\nlongvar=2;\r\nrun;";
    const tree = parser.parse(input);
    const indentEdits = computeIndentEdits(tree!.rootNode, input, 2);
    const allEdits = computeAlignmentEdits(tree!.rootNode, input, indentEdits, 2);
    const xEdit = allEdits.find(e => e.range.start.line === 1);
    expect(xEdit?.newText).toBe("  x      =");
    expect(xEdit?.newText).not.toContain("\r");
  });

  it("handleRangeFormat scopes formatting edits to the requested line range", () => {
    const code = "data a;\nx = 1;\nrun;\ndata b;\ny = 2;\nrun;\n";
    const docs = {
      get: () => ({ getText: () => code, uri: "file:///r.sas", version: 1 }),
    } as any;
    const edits = handleRangeFormat(
      {
        textDocument: { uri: "file:///r.sas" },
        range: { start: { line: 4, character: 0 }, end: { line: 5, character: 4 } },
        options: { tabSize: 2, insertSpaces: true },
      },
      docs,
      parser
    );
    expect(edits).not.toBeNull();
    expect(edits!.every(e => e.range.start.line >= 4 && e.range.start.line <= 5)).toBe(true);
    expect(edits!.some(e => e.range.start.line === 4)).toBe(true);
  });

  it("maps web-tree-sitter UTF-16 columns to UTF-16 and UTF-8 byte columns for non-ASCII lines", () => {
    const prevEnc = getEncoding();
    try {
      const codeAssign = `data a;\n  label = "é 🚀"; z = 1;\nrun;\n`;
      const assignLine = codeAssign.split("\n")[1];
      const utf16ColOfZ = assignLine.indexOf("z = 1;");
      const utf8ByteColOfZ = Buffer.byteLength(assignLine.slice(0, utf16ColOfZ), "utf8");
      const treeAssign = parser.parse(codeAssign)!;
      const secondAssign = treeAssign.rootNode.children[0].children.filter(c => c.type === "assignment_statement")[1];

      setEncoding("utf-16");
      expect(nodeToRange(secondAssign, codeAssign).start.character).toBe(utf16ColOfZ);

      setEncoding("utf-8");
      expect(utf16ColToUtf8(assignLine, utf16ColOfZ)).toBe(utf8ByteColOfZ);
      expect(nodeToRange(secondAssign, codeAssign).start.character).toBe(utf8ByteColOfZ);
    } finally {
      setEncoding(prevEnc);
    }
  });

  // --- Multi-line control flow, comments, SQL, interactive PROCs, strings & tabs ---

  it("indents else and next-line if/then body (screenshot regressions)", () => {
    const input = [
      "data _null_;",
      "set work.'weird names'n end=eof;",
      "length stmt $200;",
      "if _n_ = 1 then stmt = 'data work.exec_gen; length id $10; ';",
      "else stmt = ' ';",
      "call execute(stmt);",
      "if eof then call execute('run;');",
      "run;",
      "",
      "/* ---------------------------------------------------------------",
      "   5. PRX functions with tricky embedded delimiters/quotes",
      "   --------------------------------------------------------------- */",
      "data work.prx_demo;",
      "length src $50 cleaned $50;",
      "src = 'Subject: 001; Visit: 2; Note: \"ok; proceed\"';",
      "if _n_ = 1 then re = prxparse('/Visit:\\s*(\\d+)/');",
      "if prxmatch(re, src) then",
      "visitnum = input(prxposn(re, 1, src), best.);",
      "cleaned = prxchange('s/[;:\"]/ /', -1, src);",
      "run;",
    ].join("\n");

    const lines = formatCode(input).split("\n");
    expect(lines[4]).toBe("  else stmt = ' ';");
    expect(lines[10]).toBe("   5. PRX functions with tricky embedded delimiters/quotes");
    expect(lines[11]).toBe("   --------------------------------------------------------------- */");
    expect(lines[17]).toBe("    visitnum = input(prxposn(re, 1, src), best.);");
    expect(lines[18]).toBe("  cleaned = prxchange('s/[;:\"]/ /', -1, src);");
  });

  it("shifts multi-line block comments rigidly when indented inside a block", () => {
    const input = [
      "data a;",
      "/* header",
      "   indented line",
      "*/",
      "x = 1;",
      "run;",
    ].join("\n");
    const expected = [
      "data a;",
      "  /* header",
      "     indented line",
      "  */",
      "  x = 1;",
      "run;",
    ].join("\n");
    expect(formatCode(input)).toBe(expected);
  });

  it("formats chained if/else-if/else and %if/%else %if/%else cleanly", () => {
    const sasIf = [
      "data a;",
      "if x = 1 then do;",
      "y = 1;",
      "end;",
      "else if x = 2 then",
      "y = 2;",
      "else do;",
      "y = 3;",
      "end;",
      "run;",
    ].join("\n");
    expect(formatCode(sasIf)).toBe([
      "data a;",
      "  if x = 1 then do;",
      "    y = 1;",
      "  end;",
      "  else if x = 2 then",
      "    y = 2;",
      "  else do;",
      "    y = 3;",
      "  end;",
      "run;",
    ].join("\n"));

    const macroIf = [
      "%macro m(a);",
      "%if &a = 1 %then %do;",
      "%let x = 1;",
      "%end;",
      "%else %if &a = 2 %then",
      "%let x = 2;",
      "%else %let x = 3;",
      "%mend m;",
    ].join("\n");
    expect(formatCode(macroIf)).toBe([
      "%macro m(a);",
      "  %if &a = 1 %then %do;",
      "    %let x = 1;",
      "  %end;",
      "  %else %if &a = 2 %then",
      "    %let x = 2;",
      "  %else %let x = 3;",
      "%mend m;",
    ].join("\n"));
  });

  it("indents SELECT/WHEN/OTHERWISE next-line bodies and do blocks", () => {
    const input = [
      "data a;",
      "select (x);",
      "when (1)",
      "y = 1;",
      "when (2) do;",
      "y = 2;",
      "end;",
      "otherwise",
      "y = 0;",
      "end;",
      "run;",
    ].join("\n");
    expect(formatCode(input)).toBe([
      "data a;",
      "  select (x);",
      "    when (1)",
      "      y = 1;",
      "    when (2) do;",
      "      y = 2;",
      "    end;",
      "    otherwise",
      "      y = 0;",
      "  end;",
      "run;",
    ].join("\n"));
  });

  it("keeps intermediate run; and final quit; at depth 0 for interactive PROCs", () => {
    const input = [
      "proc cas;",
      "table.tableInfo / caslib=\"casuser\";",
      "  run;",
      "  quit;",
      "proc ds2;",
      "data work.d;",
      "method run();",
      "end;",
      "enddata;",
      "  run;",
      "  quit;",
    ].join("\n");
    expect(formatCode(input)).toBe([
      "proc cas;",
      "  table.tableInfo / caslib=\"casuser\";",
      "run;",
      "quit;",
      "proc ds2;",
      "  data work.d;",
      "    method run();",
      "    end;",
      "  enddata;",
      "run;",
      "quit;",
    ].join("\n"));
  });

  it("indents multi-line statements and PROC SQL clauses", () => {
    const stmts = [
      "options",
      "nonumber",
      "center;",
      "ods excel",
      "options(sheet_name=\"AE\");",
      "data a;",
      "merge work.x",
      "work.y(in=b);",
      "input",
      "id $",
      "val 8.;",
      "label",
      "id = 'ID'",
      "val = 'Value';",
      "run;",
      "proc sql;",
      "create table work.out as",
      "select a.id,",
      "b.val",
      "from work.a as a",
      "left join work.b as b",
      "on a.id = b.id",
      "where a.flag = 1",
      "order by a.id;",
      "quit;",
    ].join("\n");
    expect(formatCode(stmts)).toBe([
      "options",
      "  nonumber",
      "  center;",
      "ods excel",
      "  options(sheet_name=\"AE\");",
      "data a;",
      "  merge work.x",
      "    work.y(in=b);",
      "  input",
      "    id $",
      "    val 8.;",
      "  label",
      "    id = 'ID'",
      "    val = 'Value';",
      "run;",
      "proc sql;",
      "  create table work.out as",
      "  select a.id,",
      "    b.val",
      "  from work.a as a",
      "  left join work.b as b",
      "    on a.id = b.id",
      "  where a.flag = 1",
      "  order by a.id;",
      "quit;",
    ].join("\n"));
  });

  it("preserves multi-line string literal interior lines and normalizes leading tabs", () => {
    const input = "data a;\n\ts = 'line1\n    line2\nline3';\nrun;";
    expect(formatCode(input)).toBe("data a;\n  s = 'line1\n    line2\nline3';\nrun;");
  });

  it("breaks assignment alignment groups on blank lines and same-line statements", () => {
    const input = [
      "data a;",
      "x=1;",
      "",
      "yyyy=2;",
      "a=1; longvar=2;",
      "run;",
    ].join("\n");
    expect(formatCode(input)).toBe([
      "data a;",
      "  x=1;",
      "",
      "  yyyy=2;",
      "  a=1; longvar=2;",
      "run;",
    ].join("\n"));
  });

  it("is idempotent on s-test/06_syntax_edge_cases.sas", () => {
    const edgePath = path.resolve(__dirname, "../../s-test/06_syntax_edge_cases.sas");
    const source = fs.readFileSync(edgePath, "utf8");
    const once = formatCode(source);
    const twice = formatCode(once);
    expect(twice).toBe(once);
  });

  // --- v0.4.1 regression tests ---

  it("does not pad multi-statement lines with name literals around equals", () => {
    const input = [
      "data work.'weird names'n;",
      "  length 'subject id'n $10 'lab (mg/dL)'n 8;",
      "  'subject id'n = 'S001'; 'lab (mg/dL)'n = 95.4; output;",
      "  'subject id'n = 'S002'; 'lab (mg/dL)'n = 88.1; output;",
      "run;",
    ].join("\n");
    expect(formatCode(input)).toBe(input);
  });

  it("tightens over-padded equals alignment to canonical trimmed LHS width", () => {
    const input = [
      "data a;",
      "  a             = 1;",
      "  b = 2;",
      "run;",
    ].join("\n");
    const expected = [
      "data a;",
      "  a = 1;",
      "  b = 2;",
      "run;",
    ].join("\n");
    expect(formatCode(input)).toBe(expected);
    expect(formatCode(expected)).toBe(expected);
  });

  it("aligns run; and quit; together across PROCs and inside %macro", () => {
    const input = [
      "proc cas;",
      "  table.tableInfo / caslib=\"casuser\";",
      "  run;",
      "quit;",
      "proc glm data=a;",
      "  model y = x;",
      "    run;",
      "quit;",
      "proc ds2;",
      "  data work.d;",
      "    method run();",
      "    end;",
      "  enddata;",
      "  run;",
      "quit;",
      "%macro m;",
      "  proc cas;",
      "    table.tableInfo / caslib=\"casuser\";",
      "    run;",
      "  quit;",
      "%mend m;",
    ].join("\n");
    const expected = [
      "proc cas;",
      "  table.tableInfo / caslib=\"casuser\";",
      "run;",
      "quit;",
      "proc glm data=a;",
      "  model y = x;",
      "run;",
      "quit;",
      "proc ds2;",
      "  data work.d;",
      "    method run();",
      "    end;",
      "  enddata;",
      "run;",
      "quit;",
      "%macro m;",
      "  proc cas;",
      "    table.tableInfo / caslib=\"casuser\";",
      "  run;",
      "  quit;",
      "%mend m;",
    ].join("\n");
    expect(formatCode(input)).toBe(expected);
    expect(formatCode(expected)).toBe(expected);
  });

  it("keeps endsubmit; aligned with submit; in proc python/lua/r blocks", () => {
    const input = [
      "proc python;",
      "  submit;",
      "import pandas as pd",
      "print(1)",
      "  endsubmit;",
      "run;",
    ].join("\n");
    expect(formatCode(input)).toBe(input);
  });

  it("aligns single-argument keyword lines in multi-line macro calls", () => {
    const input = [
      "%mkf(data= NHISdata2,  group= race,",
      "     time=year, outcome=stroke, se = stroke_se ,",
      "     neff = stroke_neff, /* comment */",
      "\t  Bayesmodel=common_quad,",
      "\t  ARmodel = indep_AR, /* comment 2 */",
      "\t  nbi=1000, nmc=10000, /* multi-arg */",
      "\t  out=emkf1_b1q_rv_ar",
      ");",
    ].join("\n");
    const expected = [
      "%mkf(data= NHISdata2,  group= race,",
      "  time=year, outcome=stroke, se = stroke_se ,",
      "  neff       = stroke_neff, /* comment */",
      "  Bayesmodel = common_quad,",
      "  ARmodel    = indep_AR, /* comment 2 */",
      "  nbi=1000, nmc=10000, /* multi-arg */",
      "  out        = emkf1_b1q_rv_ar",
      ");",
    ].join("\n");
    const once = formatCode(input);
    expect(once).toBe(expected);
    expect(formatCode(once)).toBe(expected);
  });

  it("collapses tabs and preserves empty/multi-line values in macro calls", () => {
    const input = [
      "%mkf(data\t\t = ExternalCauses,",
      "\t  group\t\t = Population,",
      "      time\t\t = Year,",
      "\t  Bayesmodel = ,",
      "\t  slopes \t = indep_cubic indep_quad",
      "\t\t\t\t   common_cubic,",
      "\t  out\t\t = mac",
      "\t  );",
    ].join("\n");
    const once = formatCode(input);
    const lines = once.split("\n");
    expect(lines[1]).toBe("  group      = Population,");
    expect(lines[2]).toBe("  time       = Year,");
    expect(lines[3]).toBe("  Bayesmodel = ,");
    expect(lines[4]).toBe("  slopes     = indep_cubic indep_quad");
    expect(lines[6]).toBe("  out        = mac");
    expect(formatCode(once)).toBe(once);
  });

  it("preserves compact spacing in no-space macro calls and respects alignEquals: false", () => {
    const compact = "%mycall(\n  a=1,\n  long_param=2\n);";
    expect(formatCode(compact)).toBe("%mycall(\n  a         =1,\n  long_param=2\n);");

    configManager.update({ formatting: { alignEquals: false } });
    try {
      const docs = {
        get: () => ({ getText: () => compact, uri: "file:///m.sas", version: 1 }),
      } as any;
      const edits = handleFormat(
        { textDocument: { uri: "file:///m.sas" }, options: { tabSize: 2, insertSpaces: true } },
        docs,
        parser,
      );
      expect(edits).toEqual([]);
    } finally {
      configManager.reset();
    }
  });

  it("is strictly idempotent (0 edits on pass 2) across s-test 06, 16, 23, and 24", () => {
    const files = [
      "06_syntax_edge_cases.sas",
      "16_advanced_procs_cas_connect_ds2.sas",
      "23_cdc_emkf_compare.sas",
      "24_cdc_emkf_mortality.sas",
    ];
    for (const file of files) {
      const fullPath = path.resolve(__dirname, "../../s-test", file);
      const source = fs.readFileSync(fullPath, "utf8");
      const once = formatCode(source);
      const tree2 = parser.parse(once);
      const indent2 = computeIndentEdits(tree2!.rootNode, once, 2, true);
      const all2 = computeAlignmentEdits(tree2!.rootNode, once, indent2, 2);
      expect(all2, `expected 0 edits on pass 2 for ${file}`).toEqual([]);
    }
  });
});
