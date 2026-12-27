import {
  InlayHint,
  InlayHintKind,
  type InlayHintParams,
  type Position,
  type Range,
} from "vscode-languageserver/node.js";
import type { Node as SyntaxNode } from "web-tree-sitter";
import type { TextDocuments, TextDocument } from "vscode-languageserver/node.js";
import { NODE_TYPES, SYMBOL_KINDS } from "./analysis/node-types.js";
import { findNodesByType } from "./analysis/ast-helpers.js";
import { resolveMacroVarInScope, resolveDataStepVariable } from "./analysis/local-symbols.js";
import type { DatasetSchemaIndex } from "./analysis/dataset-schema.js";
import { FUNCTION_CATALOG } from "./catalogs.js";
import { customMacroRegistry } from "./custom-macros.js";
import { configManager, type SasLspConfig } from "./config.js";
import { withDocTree, type ParseSource } from "./document-store.js";
import { nodeToRange } from "./utils/position.js";
import type { SymbolIndex } from "./symbol-index.js";

function posInRange(pos: Position, range: Range): boolean {
  if (pos.line < range.start.line || pos.line > range.end.line) return false;
  if (pos.line === range.start.line && pos.character < range.start.character) return false;
  if (pos.line === range.end.line && pos.character > range.end.character) return false;
  return true;
}

/** Extract top-level comma-separated argument slices inside a node's `(...)`. */
function extractArgNodes(callNode: SyntaxNode): SyntaxNode[][] {
  const args: SyntaxNode[][] = [];
  let inParens = false;
  let depth = 0;
  let current: SyntaxNode[] = [];
  for (const ch of callNode.children) {
    if (!inParens) {
      if (ch.type === "(") inParens = true;
      continue;
    }
    if (ch.type === "(") {
      depth++;
      current.push(ch);
      continue;
    }
    if (ch.type === ")") {
      if (depth === 0) {
        if (current.length > 0 || args.length > 0) args.push(current);
        break;
      }
      depth--;
      current.push(ch);
      continue;
    }
    if (ch.type === "," && depth === 0) {
      args.push(current);
      current = [];
      continue;
    }
    current.push(ch);
  }
  return args;
}

/** Compute macro/function/FCMP parameter hints and long-block closing labels. */
export function computeInlayHints(
  rootNode: SyntaxNode,
  sourceText: string,
  range: Range,
  symbolIndex: SymbolIndex,
  datasetSchemaIndex?: DatasetSchemaIndex,
  cfg?: SasLspConfig["inlayHints"],
): InlayHint[] {
  const opts = cfg ?? configManager.get().inlayHints;
  const hints: InlayHint[] = [];

  if (opts.parameterNames) {
    // 1. User %MACRO calls & configured custom macros
    for (const call of findNodesByType(rootNode, NODE_TYPES.macro_call_statement)) {
      const nameNode = call.childForFieldName("name");
      if (!nameNode) continue;
      const callName = nameNode.text.trim().replace(/^%+/, "");
      if (!callName) continue;

      const userDef = symbolIndex
        .lookup(callName)
        .find(e => e.kind === SYMBOL_KINDS.MACRO);
      const customDef = customMacroRegistry.get(callName);
      const paramNames = userDef?.params?.map(p => p.name)
        ?? customDef?.parameters?.map(p => p.name)
        ?? [];
      if (paramNames.length === 0) continue;

      const args = extractArgNodes(call);
      for (let i = 0; i < args.length && i < paramNames.length; i++) {
        const argTokens = args[i];
        if (argTokens.length === 0) continue;
        // Skip keyword args (`name=val`)
        if (argTokens.some(t => t.type === "=")) continue;
        const first = argTokens[0];
        const argText = argTokens.map(t => t.text).join("").trim().replace(/^&+|\.$/g, "");
        if (argText.toLowerCase() === paramNames[i].toLowerCase()) continue;
        const pos = nodeToRange(first, sourceText).start;
        if (!posInRange(pos, range)) continue;
        hints.push({
          position: pos,
          label: `${paramNames[i]}:`,
          kind: InlayHintKind.Parameter,
          paddingRight: true,
        });
      }
    }

    // 2. PROC FCMP & multi-arg built-in SAS function calls
    for (const fc of findNodesByType(rootNode, NODE_TYPES.function_call)) {
      const nameNode = fc.childForFieldName("name");
      if (!nameNode) continue;
      const fnName = nameNode.text.trim();
      const fcmpDef = symbolIndex
        .lookup(fnName)
        .find(e => e.kind === SYMBOL_KINDS.FCMP_FUNCTION);
      const builtin = FUNCTION_CATALOG[fnName.toUpperCase()];

      let paramNames: string[] = [];
      if (fcmpDef?.params && fcmpDef.params.length >= 2) {
        paramNames = fcmpDef.params.map(p => p.name);
      } else if (builtin && builtin.params.length >= 2) {
        paramNames = builtin.params.map(p => p.name);
      }
      if (paramNames.length === 0) continue;

      const args = extractArgNodes(fc);
      if (args.length < 2) continue;
      for (let i = 0; i < args.length && i < paramNames.length; i++) {
        const argTokens = args[i];
        if (argTokens.length === 0) continue;
        const first = argTokens[0];
        const argText = argTokens.map(t => t.text).join("").trim();
        if (argText.toLowerCase() === paramNames[i].toLowerCase()) continue;
        const pos = nodeToRange(first, sourceText).start;
        if (!posInRange(pos, range)) continue;
        hints.push({
          position: pos,
          label: `${paramNames[i]}:`,
          kind: InlayHintKind.Parameter,
          paddingRight: true,
        });
      }
    }
  }

  // 3. Closing labels on long blocks (END;, %END;, %MEND;, RUN;, QUIT;)
  if (opts.blockClosingLabels) {
    const minLines = opts.blockClosingMinLines;
    const maybeAddClosingLabel = (
      block: SyntaxNode,
      label: string,
      closingTokenTypes: string[],
      skipIfLabeled = false,
    ): void => {
      const span = block.endPosition.row - block.startPosition.row;
      if (span < minLines) return;
      let closingIdx = -1;
      for (let i = block.childCount - 1; i >= 0; i--) {
        const ch = block.child(i);
        if (ch && !ch.isNamed && closingTokenTypes.includes(ch.type.toLowerCase())) {
          closingIdx = i;
          break;
        }
      }
      if (closingIdx < 0) return;
      if (skipIfLabeled) {
        for (let j = closingIdx + 1; j < block.childCount; j++) {
          const sib = block.child(j);
          if (sib?.type === ";") break;
          if (sib?.type === NODE_TYPES.identifier) return;
        }
      }
      let anchor = block.child(closingIdx)!;
      for (let j = closingIdx + 1; j < block.childCount; j++) {
        const sib = block.child(j);
        if (sib?.type === ";") {
          anchor = sib;
          break;
        }
      }
      const pos = nodeToRange(anchor, sourceText).end;
      if (!posInRange(pos, range)) return;
      hints.push({
        position: pos,
        label: `/* ${label} */`,
        paddingLeft: true,
      });
    };

    for (const mac of findNodesByType(rootNode, NODE_TYPES.macro_definition)) {
      const name = mac.childForFieldName("name")?.text;
      if (name) maybeAddClosingLabel(mac, `%macro ${name}`, ["%mend"], true);
    }
    for (const ds of findNodesByType(rootNode, NODE_TYPES.data_step)) {
      const names = ds.childrenForFieldName("name").map(n => n.text).join(" ");
      maybeAddClosingLabel(ds, names ? `DATA ${names}` : "DATA", ["run"]);
    }
    for (const ps of findNodesByType(rootNode, NODE_TYPES.proc_generic_step)) {
      const name = ps.childForFieldName("name")?.text?.toUpperCase();
      if (name) maybeAddClosingLabel(ps, `PROC ${name}`, ["run", "quit"]);
    }
    for (const db of findNodesByType(rootNode, NODE_TYPES.do_block)) {
      const ch = db.children;
      const loopVar =
        ch.length >= 3 && ch[1]?.type === NODE_TYPES.identifier && ch[2]?.type === "="
          ? `DO ${ch[1].text}`
          : "DO";
      maybeAddClosingLabel(db, loopVar, ["end"]);
    }
    for (const mdb of findNodesByType(rootNode, NODE_TYPES.macro_do_block)) {
      const ch = mdb.children;
      const loopVar =
        ch.length >= 3 && ch[1]?.type === NODE_TYPES.identifier && ch[2]?.type === "="
          ? `%DO ${ch[1].text}`
          : "%DO";
      maybeAddClosingLabel(mdb, loopVar, ["%end"]);
    }
    for (const gtl of findNodesByType(rootNode, NODE_TYPES.gtl_define_block)) {
      const name = gtl.childForFieldName("name")?.text;
      if (name) maybeAddClosingLabel(gtl, `DEFINE STATGRAPH ${name}`, ["end"]);
    }
    for (const tmpl of findNodesByType(rootNode, NODE_TYPES.template_define_block)) {
      const kind = tmpl.childForFieldName("kind")?.text?.toUpperCase() ?? "TEMPLATE";
      const name = tmpl.childForFieldName("name")?.text;
      if (name) maybeAddClosingLabel(tmpl, `DEFINE ${kind} ${name}`, ["end"]);
    }
  }

  // 4. Optional inferred DATA step variable type/format hints
  if (opts.dataVariableTypes) {
    for (const assign of findNodesByType(rootNode, NODE_TYPES.assignment_statement)) {
      const target = assign.childForFieldName("target") ?? assign.children.find(c => c.type === NODE_TYPES.identifier);
      if (!target || target.type !== NODE_TYPES.identifier) continue;
      const pos = nodeToRange(target, sourceText).end;
      if (!posInRange(pos, range)) continue;
      const info = resolveDataStepVariable(target, target.text);
      const labelText = info?.format || info?.length || (
        info?.varType ? info.varType : undefined
      );
      if (labelText) {
        hints.push({
          position: pos,
          label: `: ${labelText}`,
          kind: InlayHintKind.Type,
        });
      } else if (datasetSchemaIndex) {
        const ds = datasetSchemaIndex.resolveActiveDatasetForNode(rootNode, target);
        const col = ds ? datasetSchemaIndex.getColumn(ds.dataset, target.text, ds.library) : undefined;
        const colLabel = col?.format || col?.length || col?.type;
        if (colLabel) {
          hints.push({
            position: pos,
            label: `: ${colLabel}`,
            kind: InlayHintKind.Type,
          });
        }
      }
    }
  }

  // 5. Optional static macro variable value hints
  if (opts.macroValues) {
    for (const ref of findNodesByType(rootNode, NODE_TYPES.macro_variable_reference)) {
      const nameNode = ref.childForFieldName("name");
      if (!nameNode) continue;
      const pos = nodeToRange(ref, sourceText).end;
      if (!posInRange(pos, range)) continue;
      const res = resolveMacroVarInScope(rootNode, ref, nameNode.text, sourceText);
      const val = res?.value ?? res?.defaultValue;
      if (val && val.length <= 30 && !val.includes("&")) {
        hints.push({
          position: pos,
          label: `= ${val}`,
          paddingLeft: true,
        });
      }
    }
  }

  return hints;
}

export function handleInlayHints(
  params: InlayHintParams,
  documents: TextDocuments<TextDocument>,
  parseSource: ParseSource,
  symbolIndex: SymbolIndex,
  datasetSchemaIndex?: DatasetSchemaIndex,
  cfg?: SasLspConfig["inlayHints"],
): InlayHint[] {
  const doc = documents.get(params.textDocument.uri);
  if (!doc) return [];
  const text = doc.getText();
  return (
    withDocTree(doc, parseSource, (tree) =>
      computeInlayHints(tree.rootNode, text, params.range, symbolIndex, datasetSchemaIndex, cfg),
    ) ?? []
  );
}
