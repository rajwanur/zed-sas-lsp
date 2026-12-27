/**
 * Formatting engine for SAS documents.
 * Per FMT-01: AST-based indentation and equals-sign alignment.
 */
import type {
  DocumentFormattingParams,
  DocumentRangeFormattingParams,
  FormattingOptions,
  TextEdit,
  TextDocuments,
  TextDocument,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import { NODE_TYPES } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";
import { withDocTree, type ParseSource } from "./document-store.js";
import { configManager } from "./config.js";
import { getEncoding, utf16ColToUtf8 } from "./utils/position.js";

/** Node types that trigger block indentation (matching indents.scm). */
const BLOCK_NODE_TYPES: ReadonlySet<string> = new Set([
  NODE_TYPES.data_step,
  NODE_TYPES.proc_generic_step,
  NODE_TYPES.macro_definition,
  NODE_TYPES.do_block,
  NODE_TYPES.macro_do_block,
  NODE_TYPES.select_statement,
  NODE_TYPES.fcmp_function_block,
  NODE_TYPES.fcmp_subroutine_block,
  NODE_TYPES.gtl_define_block,
  NODE_TYPES.gtl_begingraph_block,
  NODE_TYPES.gtl_layout_block,
  NODE_TYPES.gtl_attrmap_block,
  NODE_TYPES.gtl_container_block,
  NODE_TYPES.template_define_block,
  NODE_TYPES.report_compute_statement,
  NODE_TYPES.rsubmit_block,
  NODE_TYPES.submit_block,
  NODE_TYPES.ds2_block,
  NODE_TYPES.iml_module_block,
]);

/** Wrapper nodes whose children share the wrapper's depth. */
const TRANSPARENT_WRAPPERS: ReadonlySet<string> = new Set([
  "source_file",
  NODE_TYPES.proc_step,
  "global_statement",
  "macro_statement",
  "proc_body",
]);

const COMMENT_NODE_TYPES: ReadonlySet<string> = new Set([
  "block_comment",
  "line_comment",
  "macro_comment",
]);

const IF_NODE_TYPES: ReadonlySet<string> = new Set([
  "if_statement",
  "macro_if_statement",
]);

const SQL_STATEMENT_TYPES: ReadonlySet<string> = new Set([
  "sql_select_statement",
  NODE_TYPES.sql_create_table,
  NODE_TYPES.sql_create_view,
  "sql_insert_into",
  "sql_delete_statement",
  "sql_update_statement",
]);

const SQL_CLAUSE_NODE_TYPES: ReadonlySet<string> = new Set([
  "sql_from_clause",
  "sql_join_clause",
  "sql_where_clause",
  "sql_group_by_clause",
  "sql_having_clause",
  "sql_order_by_clause",
  "sql_into_clause",
]);

const SQL_CLAUSE_KEYWORDS: ReadonlySet<string> = new Set([
  "select",
  "union",
  "except",
  "intersect",
  "values",
  "set",
]);

/** Closing / boundary token types aligned with the opening block's depth. */
const CLOSING_TOKENS: ReadonlySet<string> = new Set([
  "run",
  "quit",
  "cancel",
  "end",
  "%end",
  "%mend",
  "endsub",
  "endcomp",
  "endgraph",
  "endlayout",
  NODE_TYPES.gtl_end_keyword,
  "enddiscreteattrmap",
  "endrangeattrmap",
  "endcell",
  "endcellheader",
  "endsidebar",
  "endcolumnaxes",
  "endrowaxes",
  "endinnermargin",
  "endrsubmit",
  "endsubmit",
  "enddata",
  "endpackage",
  "endthread",
  "finish",
  ";",
]);

/** Maximum nesting depth to prevent stack overflow (T-06-02). */
const MAX_DEPTH = 50;

const CLOSING_DELIM_ONLY_RE = /^\s*[\)\]\}]*;?\s*$/;
const STANDALONE_TERMINATOR_RE = /^\s*(?:run|quit|cancel)\s*;\s*(?:\/\*.*\*\/\s*)?$/i;
const STANDALONE_RUN_RE = /^\s*run\s*;\s*(?:\/\*.*\*\/\s*)?$/i;
const STANDALONE_QUIT_RE = /^\s*quit\s*;\s*(?:\/\*.*\*\/\s*)?$/i;
const COMMENT_ONLY_LINE_RE = /^\s*(?:\/\*.*\*\/|\*[^;]*;|%\*[^;]*;)\s*$/;

function lspCharCol(lineText: string, utf16Col: number): number {
  return getEncoding() === "utf-8" ? utf16ColToUtf8(lineText, utf16Col) : utf16Col;
}

function clampTabSize(tabSize: number | undefined): number {
  if (!tabSize || tabSize <= 0 || !Number.isFinite(tabSize)) return 2;
  return Math.min(Math.max(Math.round(tabSize), 1), 8);
}

function getLeadingWhitespaceLength(line: string): number {
  let count = 0;
  while (count < line.length && (line[count] === " " || line[count] === "\t")) {
    count++;
  }
  return count;
}

function visualWidth(ws: string, tabSize: number): number {
  let width = 0;
  for (let i = 0; i < ws.length; i++) {
    width += ws[i] === "\t" ? tabSize : 1;
  }
  return width;
}

function isClosingDelimiterOnlyLine(line: string): boolean {
  return line.trim().length > 0 && CLOSING_DELIM_ONLY_RE.test(line);
}

interface CommentShift {
  openLine: number;
  preserveOnly: boolean;
}

interface IndentContext {
  lines: string[];
  indentMap: Map<number, number>;
  verbatimRanges: Set<number>;
  commentShifts: Map<number, CommentShift>;
}

function setLineDepth(ctx: IndentContext, line: number, depth: number): void {
  if (line < 0 || line >= ctx.lines.length) return;
  if (ctx.verbatimRanges.has(line) || ctx.commentShifts.has(line)) return;
  if (!ctx.indentMap.has(line)) {
    ctx.indentMap.set(line, Math.min(depth, MAX_DEPTH));
  }
}

function buildIndentUnit(tabSize: number, insertSpaces: boolean): string {
  return insertSpaces ? " ".repeat(tabSize) : "\t";
}

function applyKeywordCaseEdits(
  rootNode: SyntaxNode,
  lines: string[],
  verbatimRanges: Set<number>,
  keywordCase: "preserve" | "upper" | "lower",
): TextEdit[] {
  if (keywordCase === "preserve") return [];
  const edits: TextEdit[] = [];
  const seen = new Set<string>();
  const transform = (s: string) =>
    keywordCase === "upper" ? s.toUpperCase() : s.toLowerCase();

  function walk(node: SyntaxNode): void {
    if (node.type === "ERROR" || COMMENT_NODE_TYPES.has(node.type)) return;
    if (node.type === "single_quoted_string" || node.type === "double_quoted_string") return;
    if (verbatimRanges.has(node.startPosition.row)) return;

    const isKeywordToken =
      (!node.isNamed && /^[a-zA-Z%][a-zA-Z0-9_]*$/.test(node.type)) ||
      node.type === NODE_TYPES.proc_statement_keyword ||
      node.type === NODE_TYPES.global_statement_keyword;

    if (isKeywordToken && node.startPosition.row === node.endPosition.row) {
      const orig = node.text;
      const target = transform(orig);
      if (orig !== target) {
        const line = node.startPosition.row;
        const startChar = node.startPosition.column;
        const endChar = node.endPosition.column;
        const key = `${line}:${startChar}:${endChar}`;
        if (!seen.has(key) && lines[line]?.slice(startChar, endChar) === orig) {
          seen.add(key);
          edits.push({
            range: {
              start: { line, character: startChar },
              end: { line, character: endChar },
            },
            newText: target,
          });
        }
      }
      return;
    }

    for (const ch of node.children) walk(ch);
  }

  walk(rootNode);
  return edits;
}

/**
 * Compute full-document formatting edits (indentation, alignment, whitespace, final newline, keyword case).
 */
function formatDocumentAllEdits(
  doc: TextDocument,
  parseSource: ParseSource,
  options?: Partial<FormattingOptions>,
): TextEdit[] | null {
  const text = doc.getText();
  const fmtCfg = configManager.get().formatting;
  const tabSize = clampTabSize(options?.tabSize);
  const insertSpaces = options?.insertSpaces !== false;

  return withDocTree(doc, parseSource, (tree) => {
    const indentEdits = computeIndentEdits(tree.rootNode, text, tabSize, insertSpaces);
    let edits =
      insertSpaces && fmtCfg.alignEquals
        ? computeAlignmentEdits(tree.rootNode, text, indentEdits, tabSize)
        : indentEdits;

    const lines = text.split(/\r?\n/);
    const verbatimRanges = collectVerbatimRanges(tree.rootNode);

    if (fmtCfg.keywordCase !== "preserve") {
      const kwEdits = applyKeywordCaseEdits(tree.rootNode, lines, verbatimRanges, fmtCfg.keywordCase);
      edits = [...edits, ...kwEdits];
    }

    if (options?.trimTrailingWhitespace) {
      for (let i = 0; i < lines.length; i++) {
        if (verbatimRanges.has(i)) continue;
        const line = lines[i];
        const trimmed = line.replace(/[ \t]+$/, "");
        if (trimmed.length < line.length) {
          edits.push({
            range: {
              start: { line: i, character: trimmed.length },
              end: { line: i, character: line.length },
            },
            newText: "",
          });
        }
      }
    }

    if (options?.insertFinalNewline && text.length > 0 && !text.endsWith("\n")) {
      const lastLine = lines.length - 1;
      edits.push({
        range: {
          start: { line: lastLine, character: lines[lastLine].length },
          end: { line: lastLine, character: lines[lastLine].length },
        },
        newText: "\n",
      });
    }

    return edits;
  });
}

/**
 * Per D-12, D-07, D-10, D-11: Main document formatting handler.
 */
export function handleFormat(
  params: DocumentFormattingParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): TextEdit[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  return formatDocumentAllEdits(doc, parseSource, params.options);
}

/**
 * textDocument/rangeFormatting handler — computes full-document AST formatting
 * and scopes edits to lines within `[params.range.start.line, params.range.end.line]`.
 */
export function handleRangeFormat(
  params: DocumentRangeFormattingParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
): TextEdit[] | null {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return null;
  const allEdits = formatDocumentAllEdits(doc, parseSource, params.options);
  if (!allEdits) return null;

  const startLine = params.range.start.line;
  const endLine = params.range.end.line;
  return allEdits.filter(
    e => e.range.start.line >= startLine && e.range.start.line <= endLine,
  );
}

/**
 * Collect line ranges whose content must remain verbatim (CARDS/DATALINES,
 * embedded SUBMIT blocks, and interior lines of multi-line string literals).
 */
export function collectVerbatimRanges(rootNode: SyntaxNode): Set<number> {
  const ranges = new Set<number>();
  const cardsNodes = findNodesByType(rootNode, NODE_TYPES.cards_statement);
  const cards4Nodes = findNodesByType(rootNode, NODE_TYPES.cards4_statement);
  for (const node of [...cardsNodes, ...cards4Nodes]) {
    for (let line = node.startPosition.row; line <= node.endPosition.row; line++) {
      ranges.add(line);
    }
  }
  const submitBlocks = findNodesByType(rootNode, NODE_TYPES.submit_block);
  for (const sub of submitBlocks) {
    const emb = sub.childForFieldName("body");
    if (!emb) continue;
    const endToken = sub.children.find(c => !c.isNamed && c.type.toLowerCase() === "endsubmit");
    const startLine = emb.startPosition.row === sub.startPosition.row ? emb.startPosition.row + 1 : emb.startPosition.row;
    const endLine = endToken && emb.endPosition.row === endToken.startPosition.row ? emb.endPosition.row - 1 : emb.endPosition.row;
    for (let line = startLine; line <= endLine; line++) {
      ranges.add(line);
    }
  }
  const stringNodes = [
    ...findNodesByType(rootNode, "single_quoted_string"),
    ...findNodesByType(rootNode, "double_quoted_string"),
  ];
  for (const str of stringNodes) {
    if (str.endPosition.row > str.startPosition.row) {
      for (let line = str.startPosition.row + 1; line <= str.endPosition.row; line++) {
        ranges.add(line);
      }
    }
  }
  return ranges;
}

/**
 * Compute indentation TextEdits from a top-down AST walk.
 */
export function computeIndentEdits(
  rootNode: SyntaxNode,
  text: string,
  tabSize: number,
  insertSpaces = true,
): TextEdit[] {
  tabSize = clampTabSize(tabSize);
  const indentUnit = buildIndentUnit(tabSize, insertSpaces);
  const lines = text.split(/\r?\n/);
  const ctx: IndentContext = {
    lines,
    indentMap: new Map<number, number>(),
    verbatimRanges: collectVerbatimRanges(rootNode),
    commentShifts: new Map<number, CommentShift>(),
  };

  formatNode(rootNode, 0, ctx);
  alignRunQuitPairs(ctx);

  const edits: TextEdit[] = [];
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    if (ctx.verbatimRanges.has(lineIdx)) continue;

    const lineContent = lines[lineIdx];
    if (lineContent.trim().length === 0) continue;

    const origWsLen = getLeadingWhitespaceLength(lineContent);
    const origWs = lineContent.slice(0, origWsLen);

    const commentShift = ctx.commentShifts.get(lineIdx);
    if (commentShift) {
      if (commentShift.preserveOnly) continue;
      const openLine = commentShift.openLine;
      const openDepth = ctx.indentMap.get(openLine) ?? 0;
      const targetOpenSpaces = openDepth * tabSize;
      const origOpenWsLen = getLeadingWhitespaceLength(lines[openLine]);
      const origOpenVisual = visualWidth(lines[openLine].slice(0, origOpenWsLen), tabSize);
      const delta = targetOpenSpaces - origOpenVisual;
      if (delta === 0) continue;

      const origVisual = visualWidth(origWs, tabSize);
      const targetSpaces = Math.max(0, origVisual + delta);
      const targetText = insertSpaces
        ? " ".repeat(targetSpaces)
        : "\t".repeat(Math.floor(targetSpaces / tabSize)) + " ".repeat(targetSpaces % tabSize);
      if (origWs !== targetText) {
        edits.push({
          range: {
            start: { line: lineIdx, character: 0 },
            end: { line: lineIdx, character: origWsLen },
          },
          newText: targetText,
        });
      }
      continue;
    }

    const depth = ctx.indentMap.get(lineIdx) ?? 0;
    const targetText = indentUnit.repeat(depth);

    if (origWs !== targetText) {
      edits.push({
        range: {
          start: { line: lineIdx, character: 0 },
          end: { line: lineIdx, character: origWsLen },
        },
        newText: targetText,
      });
    }
  }

  return edits;
}

function formatNode(node: SyntaxNode, depth: number, ctx: IndentContext): void {
  if (depth > MAX_DEPTH || node.type === "ERROR") return;

  if (COMMENT_NODE_TYPES.has(node.type)) {
    formatComment(node, depth, ctx);
    return;
  }

  if (TRANSPARENT_WRAPPERS.has(node.type)) {
    for (const child of node.children) {
      formatNode(child, depth, ctx);
    }
    return;
  }

  if (IF_NODE_TYPES.has(node.type)) {
    formatIfStatement(node, depth, ctx);
    return;
  }

  if (node.type === "when_clause") {
    formatWhenClause(node, depth, ctx);
    return;
  }

  if (node.type === "otherwise_clause") {
    formatOtherwiseClause(node, depth, ctx);
    return;
  }

  if (BLOCK_NODE_TYPES.has(node.type)) {
    formatBlock(node, depth, ctx);
    return;
  }

  if (SQL_STATEMENT_TYPES.has(node.type)) {
    formatSqlStatement(node, depth, ctx);
    return;
  }

  formatStatement(node, depth, ctx);
}

function formatComment(node: SyntaxNode, depth: number, ctx: IndentContext): void {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);

  const endLine = node.endPosition.row;
  if (endLine > openLine) {
    const lineText = ctx.lines[openLine] ?? "";
    const preserveOnly = node.startPosition.column > getLeadingWhitespaceLength(lineText);
    for (let line = openLine + 1; line <= endLine; line++) {
      if (!ctx.verbatimRanges.has(line) && !ctx.commentShifts.has(line)) {
        ctx.commentShifts.set(line, { openLine, preserveOnly });
      }
    }
  }
}

function formatIfStatement(node: SyntaxNode, depth: number, ctx: IndentContext): void {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);

  let phase: "cond" | "then" | "else" = "cond";
  let anchorLine = openLine;

  for (const child of node.children) {
    if (child.type === "ERROR") continue;

    if (COMMENT_NODE_TYPES.has(child.type)) {
      formatComment(child, depth, ctx);
      continue;
    }

    const lowerType = child.type.toLowerCase();
    if (!child.isNamed && (lowerType === "if" || lowerType === "%if")) {
      setLineDepth(ctx, child.startPosition.row, depth);
      continue;
    }
    if (!child.isNamed && (lowerType === "then" || lowerType === "%then")) {
      setLineDepth(ctx, child.startPosition.row, depth);
      phase = "then";
      anchorLine = child.endPosition.row;
      continue;
    }
    if (!child.isNamed && (lowerType === "else" || lowerType === "%else")) {
      setLineDepth(ctx, child.startPosition.row, depth);
      phase = "else";
      anchorLine = child.endPosition.row;
      continue;
    }
    if (!child.isNamed && lowerType === ";") {
      if (child.startPosition.row > openLine) {
        setLineDepth(ctx, child.startPosition.row, depth);
      }
      continue;
    }

    if (phase === "cond") {
      if (child.startPosition.row === openLine) {
        formatStatement(child, depth, ctx);
      } else {
        formatStatement(child, depth + 1, ctx);
      }
    } else {
      const branchDepth = child.startPosition.row === anchorLine ? depth : depth + 1;
      formatNode(child, branchDepth, ctx);
    }
  }
}

function formatWhenClause(node: SyntaxNode, depth: number, ctx: IndentContext): void {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);

  let pastParen = false;
  let anchorLine = openLine;

  for (const child of node.children) {
    if (child.type === "ERROR") continue;

    if (COMMENT_NODE_TYPES.has(child.type)) {
      const cDepth = child.startPosition.row === openLine ? depth : depth + 1;
      formatComment(child, cDepth, ctx);
      continue;
    }

    if (!pastParen) {
      if (!child.isNamed && child.type === ")") {
        pastParen = true;
        anchorLine = child.endPosition.row;
        if (
          child.startPosition.row > openLine &&
          isClosingDelimiterOnlyLine(ctx.lines[child.startPosition.row] ?? "")
        ) {
          setLineDepth(ctx, child.startPosition.row, depth);
        }
      } else if (child.startPosition.row > openLine) {
        formatStatement(child, depth + 1, ctx);
      } else if (child.endPosition.row > openLine) {
        formatStatement(child, depth, ctx);
      }
      continue;
    }

    const branchDepth = child.startPosition.row === anchorLine ? depth : depth + 1;
    formatNode(child, branchDepth, ctx);
  }
}

function formatOtherwiseClause(node: SyntaxNode, depth: number, ctx: IndentContext): void {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);

  let pastKeyword = false;
  let anchorLine = openLine;

  for (const child of node.children) {
    if (child.type === "ERROR") continue;

    if (!pastKeyword) {
      if (!child.isNamed && child.type.toLowerCase() === "otherwise") {
        pastKeyword = true;
        anchorLine = child.endPosition.row;
      }
      continue;
    }

    if (COMMENT_NODE_TYPES.has(child.type)) {
      const cDepth = child.startPosition.row === openLine ? depth : depth + 1;
      formatComment(child, cDepth, ctx);
      continue;
    }

    const branchDepth = child.startPosition.row === anchorLine ? depth : depth + 1;
    formatNode(child, branchDepth, ctx);
  }
}

function formatBlock(block: SyntaxNode, depth: number, ctx: IndentContext): void {
  const openLine = block.startPosition.row;
  setLineDepth(ctx, openLine, depth);

  let headerEnded = false;

  for (const child of block.children) {
    if (child.type === "ERROR") continue;

    if (!headerEnded) {
      if (COMMENT_NODE_TYPES.has(child.type)) {
        const cDepth = child.startPosition.row === openLine ? depth : depth + 1;
        formatComment(child, cDepth, ctx);
        continue;
      }

      if (!child.isNamed && child.type === ";") {
        if (child.startPosition.row > openLine) {
          setLineDepth(ctx, child.startPosition.row, depth);
        }
        headerEnded = true;
        continue;
      }

      if (child.startPosition.row === openLine) {
        if (child.endPosition.row > openLine) {
          formatStatement(child, depth, ctx);
        }
      } else {
        formatStatement(child, depth + 1, ctx);
      }
      continue;
    }

    if (!child.isNamed && CLOSING_TOKENS.has(child.type.toLowerCase())) {
      const row = child.startPosition.row;
      if (!ctx.verbatimRanges.has(row) && !ctx.commentShifts.has(row)) {
        if (child.startPosition.column === getLeadingWhitespaceLength(ctx.lines[row] ?? "")) {
          ctx.indentMap.set(row, Math.min(depth, MAX_DEPTH));
        } else {
          setLineDepth(ctx, row, depth);
        }
      }
      continue;
    }

    if (
      child.isNamed &&
      child.startPosition.row === child.endPosition.row &&
      (child.type === "run_statement" ||
        child.type === "quit_statement" ||
        STANDALONE_TERMINATOR_RE.test(ctx.lines[child.startPosition.row] ?? "")) &&
      child.startPosition.column === getLeadingWhitespaceLength(ctx.lines[child.startPosition.row] ?? "")
    ) {
      setLineDepth(ctx, child.startPosition.row, depth);
      continue;
    }

    formatNode(child, depth + 1, ctx);
  }
}

function formatSqlStatement(node: SyntaxNode, depth: number, ctx: IndentContext): void {
  const openLine = node.startPosition.row;
  setLineDepth(ctx, openLine, depth);

  let anchorLine = openLine;

  for (const child of node.children) {
    if (child.type === "ERROR") continue;

    if (COMMENT_NODE_TYPES.has(child.type)) {
      formatComment(child, depth, ctx);
      continue;
    }

    if (BLOCK_NODE_TYPES.has(child.type)) {
      formatNode(child, depth, ctx);
      continue;
    }

    if (SQL_CLAUSE_NODE_TYPES.has(child.type)) {
      formatStatement(child, depth, ctx);
      anchorLine = child.endPosition.row;
      continue;
    }

    if (!child.isNamed && SQL_CLAUSE_KEYWORDS.has(child.type.toLowerCase())) {
      setLineDepth(ctx, child.startPosition.row, depth);
      anchorLine = child.endPosition.row;
      continue;
    }

    if (!child.isNamed && child.type === ";") {
      if (child.startPosition.row > openLine) {
        setLineDepth(ctx, child.startPosition.row, depth);
      }
      continue;
    }

    if (child.type === "sql_select_list") {
      formatSqlList(child, depth, anchorLine, ctx);
      continue;
    }

    if (child.startPosition.row === anchorLine) {
      formatStatement(child, depth, ctx);
    } else {
      formatStatement(child, depth + 1, ctx);
    }
  }
}

function formatSqlList(
  node: SyntaxNode,
  depth: number,
  anchorLine: number,
  ctx: IndentContext,
): void {
  for (const child of node.children) {
    if (child.type === "ERROR") continue;
    if (COMMENT_NODE_TYPES.has(child.type)) {
      formatComment(child, child.startPosition.row === anchorLine ? depth : depth + 1, ctx);
      continue;
    }
    if (BLOCK_NODE_TYPES.has(child.type) || SQL_STATEMENT_TYPES.has(child.type)) {
      formatNode(child, depth + 1, ctx);
      continue;
    }
    if (child.endPosition.row > child.startPosition.row) {
      formatSqlList(child, depth, anchorLine, ctx);
    } else if (child.startPosition.row > anchorLine) {
      setLineDepth(
        ctx,
        child.startPosition.row,
        isClosingDelimiterOnlyLine(ctx.lines[child.startPosition.row] ?? "") ? depth : depth + 1,
      );
    }
  }
}

function formatStatement(node: SyntaxNode, depth: number, ctx: IndentContext): void {
  if (depth > MAX_DEPTH || node.type === "ERROR") return;

  const startLine = node.startPosition.row;
  const endLine = node.endPosition.row;
  setLineDepth(ctx, startLine, depth);

  if (endLine === startLine) return;

  walkStatementChildren(node, startLine, depth, ctx);

  for (let line = startLine + 1; line <= endLine; line++) {
    const lineText = ctx.lines[line] ?? "";
    setLineDepth(ctx, line, isClosingDelimiterOnlyLine(lineText) ? depth : depth + 1);
  }
}

function walkStatementChildren(
  node: SyntaxNode,
  stmtStartLine: number,
  stmtDepth: number,
  ctx: IndentContext,
): void {
  for (const child of node.children) {
    if (child.type === "ERROR") continue;

    if (
      COMMENT_NODE_TYPES.has(child.type) ||
      BLOCK_NODE_TYPES.has(child.type) ||
      IF_NODE_TYPES.has(child.type) ||
      SQL_STATEMENT_TYPES.has(child.type)
    ) {
      const childDepth = child.startPosition.row === stmtStartLine ? stmtDepth : stmtDepth + 1;
      formatNode(child, childDepth, ctx);
      continue;
    }

    if (child.endPosition.row > child.startPosition.row && child.childCount > 0) {
      walkStatementChildren(child, stmtStartLine, stmtDepth, ctx);
    }
  }
}

function alignRunQuitPairs(ctx: IndentContext): void {
  for (let lineIdx = 0; lineIdx < ctx.lines.length; lineIdx++) {
    if (ctx.verbatimRanges.has(lineIdx) || ctx.commentShifts.has(lineIdx)) continue;
    if (!STANDALONE_RUN_RE.test(ctx.lines[lineIdx])) continue;

    let nextIdx = lineIdx + 1;
    while (nextIdx < ctx.lines.length) {
      if (ctx.commentShifts.has(nextIdx)) {
        nextIdx++;
        continue;
      }
      const nextLine = ctx.lines[nextIdx];
      if (nextLine.trim().length === 0 || COMMENT_ONLY_LINE_RE.test(nextLine)) {
        nextIdx++;
        continue;
      }
      break;
    }

    if (
      nextIdx < ctx.lines.length &&
      !ctx.verbatimRanges.has(nextIdx) &&
      STANDALONE_QUIT_RE.test(ctx.lines[nextIdx])
    ) {
      const runDepth = ctx.indentMap.get(lineIdx) ?? 0;
      const quitDepth = ctx.indentMap.get(nextIdx) ?? 0;
      const unified = Math.min(runDepth, quitDepth);
      ctx.indentMap.set(lineIdx, unified);
      ctx.indentMap.set(nextIdx, unified);
    }
  }
}

/**
 * Compute equals-sign alignment edits, merged with indentation edits.
 */
export function computeAlignmentEdits(
  rootNode: SyntaxNode,
  text: string,
  indentEdits: TextEdit[],
  _tabSize: number,
): TextEdit[] {
  const lines = text.split(/\r?\n/);
  const verbatimRanges = collectVerbatimRanges(rootNode);

  const indentAdjustments = new Map<number, number>();
  for (const edit of indentEdits) {
    indentAdjustments.set(edit.range.start.line, edit.newText.length);
  }

  const allAssignments = findNodesByType(rootNode, NODE_TYPES.assignment_statement);
  const dataStepAssignments = allAssignments.filter(node => {
    if (isInsideMacroDefinition(node)) return false;
    if (node.startPosition.row !== node.endPosition.row) return false;
    if (verbatimRanges.has(node.startPosition.row)) return false;
    const lineText = lines[node.startPosition.row] ?? "";
    const origIndent = getLeadingWhitespaceLength(lineText);
    if (node.startPosition.column !== origIndent) return false;
    const prev = node.previousNamedSibling;
    const next = node.nextNamedSibling;
    if (
      (prev && prev.endPosition.row === node.startPosition.row && !COMMENT_NODE_TYPES.has(prev.type)) ||
      (next && next.startPosition.row === node.endPosition.row && !COMMENT_NODE_TYPES.has(next.type))
    ) {
      return false;
    }
    let trailing = lineText.slice(node.endPosition.column).trim();
    if (trailing.startsWith(";")) trailing = trailing.slice(1).trim();
    if (trailing.length > 0 && !trailing.startsWith("/*")) return false;
    return true;
  });
  const groups = groupContiguousAssignments(dataStepAssignments);

  const alignmentEdits: TextEdit[] = [];
  const alignedLines = new Set<number>();

  for (const group of groups) {
    if (group.length < 2) continue;

    const items: Array<{
      line: number;
      origIndent: number;
      eqCol: number;
      trimmedLhs: string;
      lhsLen: number;
      hadSpaceBeforeEq: boolean;
    }> = [];

    for (const node of group) {
      const eqToken = findEqualsToken(node);
      if (!eqToken || eqToken.startPosition.row !== node.startPosition.row) continue;

      const line = eqToken.startPosition.row;
      const lineText = lines[line];
      const origIndent = getLeadingWhitespaceLength(lineText);
      const eqCol = eqToken.startPosition.column;
      const rawLhs = lineText.slice(origIndent, eqCol);
      const trimmedLhs = rawLhs.trimEnd();
      const hadSpaceBeforeEq = rawLhs.length > trimmedLhs.length;

      items.push({
        line,
        origIndent,
        eqCol,
        trimmedLhs,
        lhsLen: trimmedLhs.length,
        hadSpaceBeforeEq,
      });
    }

    if (items.length < 2) continue;

    const maxLhsLen = Math.max(...items.map(i => i.lhsLen));
    const gap = items.some(
      i => i.hadSpaceBeforeEq && (i.lhsLen === maxLhsLen || i.eqCol - i.origIndent !== maxLhsLen),
    )
      ? 1
      : 0;

    for (const item of items) {
      const lineText = lines[item.line];
      const finalIndent = indentAdjustments.get(item.line) ?? item.origIndent;
      const expectedPrefix =
        " ".repeat(finalIndent) +
        item.trimmedLhs +
        " ".repeat(maxLhsLen - item.lhsLen + gap) +
        "=";
      const existingPrefix = lineText.slice(0, item.eqCol + 1);
      if (existingPrefix !== expectedPrefix) {
        alignmentEdits.push({
          range: {
            start: { line: item.line, character: 0 },
            end: { line: item.line, character: lspCharCol(lineText, item.eqCol + 1) },
          },
          newText: expectedPrefix,
        });
        alignedLines.add(item.line);
      }
    }
  }

  // Align single-argument keyword `param = value` lines inside multi-line macro calls.
  const macroCalls = findNodesByType(rootNode, NODE_TYPES.macro_call_statement);
  for (const call of macroCalls) {
    if (call.endPosition.row <= call.startPosition.row) continue;

    const children = call.children;
    const eqIndicesByRow = new Map<number, number[]>();
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (!ch.isNamed && ch.type === "=") {
        const row = ch.startPosition.row;
        if (row === call.startPosition.row) continue;
        if (!eqIndicesByRow.has(row)) eqIndicesByRow.set(row, []);
        eqIndicesByRow.get(row)!.push(i);
      }
    }

    const eligible: Array<{
      line: number;
      origIndent: number;
      eqCol: number;
      trimmedLhs: string;
      hadSpaceBeforeEq: boolean;
      afterChar: string | undefined;
      hadSpaceAfterEq: boolean;
    }> = [];

    for (const [row, eqIndices] of eqIndicesByRow.entries()) {
      if (eqIndices.length !== 1) continue;
      if (verbatimRanges.has(row) || alignedLines.has(row)) continue;

      const eqIdx = eqIndices[0];
      const eqToken = children[eqIdx];
      const lineText = lines[row] ?? "";
      const origIndent = getLeadingWhitespaceLength(lineText);

      // Find the parameter identifier immediately preceding `=` (ignoring comments only for lookup check).
      let prevIdx = eqIdx - 1;
      while (prevIdx >= 0 && COMMENT_NODE_TYPES.has(children[prevIdx].type)) {
        prevIdx--;
      }
      if (prevIdx < 0) continue;
      const idNode = children[prevIdx];
      if (
        !idNode.isNamed ||
        idNode.type !== NODE_TYPES.identifier ||
        idNode.startPosition.row !== row ||
        idNode.endPosition.row !== row ||
        idNode.startPosition.column !== origIndent
      ) {
        continue;
      }

      const eqCol = eqToken.startPosition.column;
      if (!/^[ \t]*$/.test(lineText.slice(idNode.endPosition.column, eqCol))) {
        continue;
      }

      // Ensure no other argument starts on the same line after `,`.
      let seenComma = false;
      let multiArg = false;
      for (let j = eqIdx + 1; j < children.length; j++) {
        const ch = children[j];
        if (ch.startPosition.row > row) break;
        if (ch.startPosition.row !== row) continue;
        if (COMMENT_NODE_TYPES.has(ch.type)) continue;
        if (!ch.isNamed && ch.type === ",") {
          seenComma = true;
          continue;
        }
        if (!ch.isNamed && (ch.type === ")" || ch.type === ";")) {
          continue;
        }
        if (seenComma) {
          multiArg = true;
          break;
        }
      }
      if (multiArg) continue;

      const rawLhs = lineText.slice(origIndent, eqCol);
      const trimmedLhs = rawLhs.trimEnd();
      const hadSpaceBeforeEq = rawLhs.length > trimmedLhs.length;
      const afterChar = lineText[eqCol + 1];
      const hadSpaceAfterEq = afterChar === " " || afterChar === "\t";

      eligible.push({
        line: row,
        origIndent,
        eqCol,
        trimmedLhs,
        hadSpaceBeforeEq,
        afterChar,
        hadSpaceAfterEq,
      });
    }

    if (eligible.length < 2) continue;
    eligible.sort((a, b) => a.line - b.line);

    // Partition into sub-groups broken only by blank lines.
    const subGroups: typeof eligible[] = [];
    let current: typeof eligible = [eligible[0]];
    for (let i = 1; i < eligible.length; i++) {
      const prev = eligible[i - 1];
      const curr = eligible[i];
      let hasBlankBetween = false;
      for (let r = prev.line + 1; r < curr.line; r++) {
        if ((lines[r] ?? "").trim().length === 0) {
          hasBlankBetween = true;
          break;
        }
      }
      if (hasBlankBetween) {
        if (current.length >= 2) subGroups.push(current);
        current = [curr];
      } else {
        current.push(curr);
      }
    }
    if (current.length >= 2) subGroups.push(current);

    for (const subGroup of subGroups) {
      const maxLhsLen = Math.max(...subGroup.map(i => i.trimmedLhs.length));
      const gapBefore = subGroup.some(
        i =>
          i.hadSpaceBeforeEq &&
          (i.trimmedLhs.length === maxLhsLen || i.eqCol - i.origIndent !== maxLhsLen),
      )
        ? 1
        : 0;
      const groupHasSpaceAfter = subGroup.some(i => i.hadSpaceAfterEq);

      for (const item of subGroup) {
        const lineText = lines[item.line];
        const finalIndent = indentAdjustments.get(item.line) ?? item.origIndent;
        const needsSpaceAfter =
          groupHasSpaceAfter &&
          item.afterChar !== undefined &&
          !/[\s,);]/.test(item.afterChar);
        const expectedPrefix =
          " ".repeat(finalIndent) +
          item.trimmedLhs +
          " ".repeat(maxLhsLen - item.trimmedLhs.length + gapBefore) +
          "=" +
          (needsSpaceAfter ? " " : "");
        const existingPrefix = lineText.slice(0, item.eqCol + 1);
        if (existingPrefix !== expectedPrefix) {
          alignmentEdits.push({
            range: {
              start: { line: item.line, character: 0 },
              end: { line: item.line, character: lspCharCol(lineText, item.eqCol + 1) },
            },
            newText: expectedPrefix,
          });
          alignedLines.add(item.line);
        }
      }
    }
  }

  const mergedEdits: TextEdit[] = [];
  for (const edit of indentEdits) {
    if (alignedLines.has(edit.range.start.line)) continue;
    mergedEdits.push(edit);
  }
  mergedEdits.push(...alignmentEdits);

  return mergedEdits;
}

function findEqualsToken(node: SyntaxNode): SyntaxNode | null {
  for (const child of node.children) {
    if (child.type === "=") return child;
  }
  return null;
}

function isInsideMacroDefinition(node: SyntaxNode): boolean {
  let current: SyntaxNode | null = node.parent;
  while (current) {
    if (current.type === NODE_TYPES.macro_definition) return true;
    current = current.parent;
  }
  return false;
}

function groupContiguousAssignments(assignments: SyntaxNode[]): SyntaxNode[][] {
  if (assignments.length === 0) return [];

  const parentGroups = new Map<number, { parent: SyntaxNode; nodes: SyntaxNode[] }>();
  for (const node of assignments) {
    const parent = node.parent;
    if (!parent) continue;
    const parentId = parent.id as number;
    if (!parentGroups.has(parentId)) {
      parentGroups.set(parentId, { parent, nodes: [] });
    }
    parentGroups.get(parentId)!.nodes.push(node);
  }

  const result: SyntaxNode[][] = [];

  for (const { parent, nodes } of parentGroups.values()) {
    nodes.sort((a, b) => a.startIndex - b.startIndex);
    let currentGroup: SyntaxNode[] = [nodes[0]];

    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];

      const sameLine = curr.startPosition.row === prev.startPosition.row;
      const hasBlankLine = curr.startPosition.row > prev.endPosition.row + 1;
      if (!sameLine && !hasBlankLine && !hasNonAssignmentSiblingBetween(parent, prev, curr)) {
        currentGroup.push(curr);
      } else {
        if (currentGroup.length >= 2) result.push(currentGroup);
        currentGroup = [curr];
      }
    }
    if (currentGroup.length >= 2) result.push(currentGroup);
  }

  return result;
}

function hasNonAssignmentSiblingBetween(
  parent: SyntaxNode,
  prev: SyntaxNode,
  curr: SyntaxNode,
): boolean {
  const prevStart = prev.startIndex;
  const currStart = curr.startIndex;

  for (const child of parent.children) {
    if (child.startIndex > prevStart && child.startIndex < currStart) {
      if (child.type !== NODE_TYPES.assignment_statement) {
        return true;
      }
    }
  }
  return false;
}
