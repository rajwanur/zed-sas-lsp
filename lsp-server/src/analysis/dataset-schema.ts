import type { Node as SyntaxNode } from "web-tree-sitter";
import type { Range } from "vscode-languageserver/node.js";
import { NODE_TYPES } from "./node-types.js";
import { findNodesByType } from "./ast-helpers.js";
import { nodeToRange } from "../utils/position.js";
import { normalizeUri } from "../utils/uri.js";

export interface ColumnInfo {
  name: string;
  type?: "Character" | "Numeric";
  length?: string;
  format?: string;
  informat?: string;
  label?: string;
  uri: string;
  range: Range;
  datasetKey: string; // normalized "lib.dataset" lowercase
}

interface DatasetOptionFilters {
  keep?: Set<string>;
  drop?: Set<string>;
  rename: Map<string, string>;
}

interface DatasetRecord {
  library: string; // lowercase, e.g. "work"
  dataset: string; // lowercase
  displayLib: string;
  displayName: string;
  uri: string;
  columns: Map<string, ColumnInfo>; // lowercase col name -> info
}

function makeDatasetKey(library: string | undefined, dataset: string): string {
  const lib = (library || "work").toLowerCase();
  return `${lib}.${dataset.toLowerCase()}`;
}

function splitDataName(node: SyntaxNode): { library: string; dataset: string; displayLib: string; displayName: string } | null {
  if (node.type === NODE_TYPES.data_name) {
    const libField = node.childForFieldName("library");
    const dsField = node.childForFieldName("dataset");
    if (libField && dsField) {
      return {
        library: libField.text.toLowerCase(),
        dataset: dsField.text.toLowerCase(),
        displayLib: libField.text,
        displayName: dsField.text,
      };
    }
    const first = node.children.find(c => c.type === NODE_TYPES.identifier);
    if (first && first.text.toUpperCase() !== "_NULL_") {
      return {
        library: "work",
        dataset: first.text.toLowerCase(),
        displayLib: "work",
        displayName: first.text,
      };
    }
    return null;
  }

  if (node.type === NODE_TYPES.data_reference) {
    const ch = node.children;
    if (ch.length >= 3 && ch[1].type === "." && ch[0].type === NODE_TYPES.identifier && ch[2].type === NODE_TYPES.identifier) {
      return {
        library: ch[0].text.toLowerCase(),
        dataset: ch[2].text.toLowerCase(),
        displayLib: ch[0].text,
        displayName: ch[2].text,
      };
    }
    if (ch[0]?.type === NODE_TYPES.identifier && ch[0].text.toUpperCase() !== "_NULL_") {
      return {
        library: "work",
        dataset: ch[0].text.toLowerCase(),
        displayLib: "work",
        displayName: ch[0].text,
      };
    }
    return null;
  }

  if (node.type === "dotted_identifier") {
    const base = node.childForFieldName("base");
    const member = node.childForFieldName("member");
    if (base && member) {
      return {
        library: base.text.toLowerCase(),
        dataset: member.text.toLowerCase(),
        displayLib: base.text,
        displayName: member.text,
      };
    }
  }

  if (node.type === NODE_TYPES.identifier && node.text.toUpperCase() !== "_NULL_") {
    return {
      library: "work",
      dataset: node.text.toLowerCase(),
      displayLib: "work",
      displayName: node.text,
    };
  }

  return null;
}

/** Parse `(keep=a b drop=c rename=(old=new))` dataset options attached to a data_name/data_reference. */
function parseDatasetOptionFilters(dsNode: SyntaxNode): DatasetOptionFilters {
  const filters: DatasetOptionFilters = { rename: new Map() };
  const optNodes: SyntaxNode[] = [];
  for (const ch of dsNode.children) {
    if (ch.type === NODE_TYPES.data_set_option) optNodes.push(ch);
  }
  if (optNodes.length === 0) {
    let sib = dsNode.nextSibling;
    while (sib && (sib.type === NODE_TYPES.data_set_option || sib.type === "(" || sib.type === ")")) {
      if (sib.type === NODE_TYPES.data_set_option) optNodes.push(sib);
      sib = sib.nextSibling;
    }
  }
  for (const opt of optNodes) {
    let activeKey = "";
    for (const ch of opt.children) {
      if (ch.type === NODE_TYPES.data_set_option_key && ch.nextSibling?.type === "=") {
        activeKey = ch.text.replace(/=+$/, "").trim().toLowerCase();
        continue;
      }
      if (ch.type === "=" || ch.type === "(" || ch.type === ")" || ch.type === ",") {
        continue;
      }
      if (activeKey === "keep") {
        if (ch.type === NODE_TYPES.identifier || ch.type === NODE_TYPES.data_set_option_key) {
          filters.keep = filters.keep ?? new Set();
          filters.keep.add(ch.text.trim().toLowerCase());
        }
      } else if (activeKey === "drop") {
        if (ch.type === NODE_TYPES.identifier || ch.type === NODE_TYPES.data_set_option_key) {
          filters.drop = filters.drop ?? new Set();
          filters.drop.add(ch.text.trim().toLowerCase());
        }
      } else if (activeKey === "rename") {
        if (ch.type === "binary_expression") {
          const left = ch.childForFieldName("left");
          const right = ch.childForFieldName("right");
          if (left?.type === NODE_TYPES.identifier && right?.type === NODE_TYPES.identifier) {
            filters.rename.set(left.text.toLowerCase(), right.text);
          }
        } else {
          const m = ch.text.match(/([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([a-zA-Z_][a-zA-Z0-9_]*)/);
          if (m) filters.rename.set(m[1].toLowerCase(), m[2]);
        }
      }
    }
  }
  return filters;
}

function applyFilters(cols: Map<string, ColumnInfo>, filters: DatasetOptionFilters, targetDatasetKey: string): Map<string, ColumnInfo> {
  const out = new Map<string, ColumnInfo>();
  for (const [low, col] of cols.entries()) {
    if (filters.keep && !filters.keep.has(low)) continue;
    if (filters.drop && filters.drop.has(low)) continue;
    const renamed = filters.rename.get(low);
    if (renamed) {
      out.set(renamed.toLowerCase(), { ...col, name: renamed, datasetKey: targetDatasetKey });
    } else {
      out.set(low, { ...col, datasetKey: targetDatasetKey });
    }
  }
  return out;
}

const SQL_NOISE_WORDS = new Set([
  "select", "distinct", "all", "as", "from", "case", "when", "then", "else", "end",
  "and", "or", "not", "in", "is", "null", "missing", "calculated", "sum", "mean",
  "avg", "count", "min", "max", "std", "var", "coalesce", "put", "input", "substr",
  "scan", "trim", "strip", "upcase", "lowcase", "catx", "cats", "catt", "cat", "n",
  "nmiss", "int", "round", "floor", "ceil", "abs", "date", "today", "datetime",
  "format", "label", "length", "informat", "descending", "ascending", "like",
  "between", "exists", "true", "false", "monotonic",
]);

function extractSqlSelectColumns(
  stmt: SyntaxNode,
  uri: string,
  sourceText: string,
  datasetKey: string,
): Map<string, ColumnInfo> {
  const cols = new Map<string, ColumnInfo>();
  const selectLists = findNodesByType(stmt, "sql_select_list");
  const selectList = selectLists[0];
  if (!selectList) return cols;

  const addCol = (node: SyntaxNode): void => {
    const clean = node.text.trim();
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(clean)) return;
    if (SQL_NOISE_WORDS.has(clean.toLowerCase())) return;
    const low = clean.toLowerCase();
    if (!cols.has(low)) {
      cols.set(low, {
        name: clean,
        uri,
        range: nodeToRange(node, sourceText),
        datasetKey,
      });
    }
  };

  // Split select list items by top-level commas
  let depth = 0;
  let current: SyntaxNode[] = [];
  const items: SyntaxNode[][] = [];
  for (const ch of selectList.children) {
    if (ch.type === "(") depth++;
    else if (ch.type === ")") depth = Math.max(0, depth - 1);
    else if (ch.type === "," && depth === 0) {
      if (current.length > 0) items.push(current);
      current = [];
      continue;
    }
    current.push(ch);
  }
  if (current.length > 0) items.push(current);

  for (const item of items) {
    // Check `... AS alias`
    const asIdx = item.findIndex(n => !n.isNamed && n.type.toLowerCase() === "as");
    if (asIdx >= 0) {
      const aliasNode = item.slice(asIdx + 1).find(n => n.type === NODE_TYPES.identifier);
      if (aliasNode) {
        addCol(aliasNode);
        continue;
      }
    }
    // Check bare `col` or `tbl.col` (ignore `*`)
    if (item.some(n => n.type === "*")) continue;
    const lastNode = item[item.length - 1];
    if (lastNode?.type === NODE_TYPES.identifier) {
      addCol(lastNode);
    } else if (lastNode?.type === "dotted_identifier") {
      const member = lastNode.childForFieldName("member");
      if (member) addCol(member);
    } else {
      // Check nested expression containing an identifier after `.` or bare
      const ids = item.flatMap(n =>
        n.type === NODE_TYPES.identifier ? [n] : findNodesByType(n, NODE_TYPES.identifier),
      );
      if (ids.length === 1) {
        addCol(ids[0]);
      } else if (ids.length === 2 && item.some(n => n.type === "." || n.text.includes("."))) {
        addCol(ids[1]);
      }
    }
  }
  return cols;
}

/**
 * Workspace-wide SAS dataset column schema and lineage index.
 *
 * Extracts columns from:
 *  - `DATA` steps (inheriting from `SET`/`MERGE`/`UPDATE`, merging `LENGTH`,
 *    `ATTRIB`, `FORMAT`, `INFORMAT`, `LABEL`, `RETAIN`, `INPUT`, `ARRAY`,
 *    assignments, sum statements, and iterative `DO`, plus `KEEP`/`DROP`/`RENAME`)
 *  - `PROC SQL` `CREATE TABLE` / `CREATE VIEW ... AS SELECT ...`
 *  - `PROC MEANS`/`SUMMARY` `OUTPUT OUT=ds` and `PROC FREQ` `TABLES ... / OUT=ds`
 */
export class DatasetSchemaIndex {
  private byUri = new Map<string, DatasetRecord[]>();
  private byKey = new Map<string, DatasetRecord[]>();

  updateFile(uri: string, rootNode: SyntaxNode, sourceText: string): void {
    const key = normalizeUri(uri);
    this.removeFile(key);
    const records = this.extractFileDatasets(key, rootNode, sourceText);
    if (records.length === 0) return;
    this.byUri.set(key, records);
    for (const rec of records) {
      const dsKey = makeDatasetKey(rec.library, rec.dataset);
      const list = this.byKey.get(dsKey) ?? [];
      list.push(rec);
      this.byKey.set(dsKey, list);
    }
  }

  removeFile(uri: string): void {
    const key = normalizeUri(uri);
    const records = this.byUri.get(key);
    if (!records) return;
    for (const rec of records) {
      const dsKey = makeDatasetKey(rec.library, rec.dataset);
      const list = this.byKey.get(dsKey);
      if (!list) continue;
      const filtered = list.filter(r => r !== rec);
      if (filtered.length === 0) {
        this.byKey.delete(dsKey);
      } else {
        this.byKey.set(dsKey, filtered);
      }
    }
    this.byUri.delete(key);
  }

  /** Return known columns for a dataset (matching `library.dataset` or fallback by dataset name). */
  getColumns(datasetName: string, library?: string): ColumnInfo[] {
    const dsLow = datasetName.toLowerCase();
    const out = new Map<string, ColumnInfo>();

    const collectFromRecords = (records: DatasetRecord[]) => {
      for (const rec of records) {
        for (const [colLow, col] of rec.columns.entries()) {
          if (!out.has(colLow)) {
            out.set(colLow, col);
          } else {
            // Enrich missing metadata from later/additional records
            const prev = out.get(colLow)!;
            out.set(colLow, {
              ...prev,
              type: prev.type ?? col.type,
              length: prev.length ?? col.length,
              format: prev.format ?? col.format,
              informat: prev.informat ?? col.informat,
              label: prev.label ?? col.label,
            });
          }
        }
      }
    };

    if (library) {
      const exact = this.byKey.get(makeDatasetKey(library, dsLow));
      if (exact && exact.length > 0) {
        collectFromRecords(exact);
        return Array.from(out.values());
      }
    }

    const workRecs = this.byKey.get(makeDatasetKey("work", dsLow));
    if (workRecs && workRecs.length > 0) {
      collectFromRecords(workRecs);
      return Array.from(out.values());
    }

    // Fallback: match dataset name across any library
    const suffix = `.${dsLow}`;
    for (const [k, recs] of this.byKey.entries()) {
      if (k.endsWith(suffix)) {
        collectFromRecords(recs);
      }
    }
    return Array.from(out.values());
  }

  getColumn(datasetName: string, columnName: string, library?: string): ColumnInfo | undefined {
    const colLow = columnName.toLowerCase();
    return this.getColumns(datasetName, library).find(c => c.name.toLowerCase() === colLow);
  }

  /**
   * Resolve the active input dataset for a cursor node inside a `DATA` step
   * (its `SET`/`MERGE`/`UPDATE` input) or a `PROC` step (its `DATA=` option,
   * `PROC SQL` `FROM` table, or SAS `_LAST_` fallback — most recently created
   * dataset earlier in the same file).
   */
  resolveActiveDatasetForNode(
    rootNode: SyntaxNode,
    node: SyntaxNode | null,
  ): { library?: string; dataset: string } | null {
    if (!node) return null;

    let procStep: SyntaxNode | null = null;
    let dataStep: SyntaxNode | null = null;
    let cur: SyntaxNode | null = node;
    while (cur) {
      if (!dataStep && cur.type === NODE_TYPES.data_step) dataStep = cur;
      if (!procStep && cur.type === NODE_TYPES.proc_generic_step) procStep = cur;
      if (!procStep && cur.type === NODE_TYPES.proc_step) {
        const inner = cur.children.find(c => c.type === NODE_TYPES.proc_generic_step);
        if (inner) procStep = inner;
      }
      cur = cur.parent;
    }

    if (procStep) {
      const procName = procStep.childForFieldName("name")?.text?.toUpperCase() ?? "";
      // Check DATA= option in proc_options
      const opts = procStep.childForFieldName("options");
      if (opts) {
        for (const po of findNodesByType(opts, NODE_TYPES.proc_option)) {
          const key = po.children[0]?.text?.toLowerCase() ?? "";
          if (key === "data" || key === "base") {
            const dotted = po.children.find(c => c.type === "dotted_identifier");
            if (dotted) {
              const base = dotted.childForFieldName("base");
              const member = dotted.childForFieldName("member");
              if (member) {
                return {
                  library: base?.text,
                  dataset: member.text,
                };
              }
            }
            const eqIdx = po.children.findIndex(c => c.type === "=");
            const val = eqIdx >= 0 ? po.children[eqIdx + 1] : undefined;
            if (val?.type === NODE_TYPES.identifier) {
              return { dataset: val.text };
            }
          }
        }
      }

      // PROC SQL: read first FROM table ref
      if (procName === "SQL") {
        const tableRefs = findNodesByType(procStep, "sql_table_ref");
        for (const tr of tableRefs) {
          const ids = tr.children.filter(c => c.type === NODE_TYPES.identifier);
          if (ids.length >= 2 && tr.children.some(c => c.type === ".")) {
            return { library: ids[0].text, dataset: ids[1].text };
          }
          if (ids.length === 1) {
            return { dataset: ids[0].text };
          }
        }
      }

      // Fallback: SAS _LAST_ (most recently created dataset earlier in file)
      return this.findMostRecentDatasetBefore(rootNode, procStep.startIndex);
    }

    if (dataStep) {
      for (const stmtType of [NODE_TYPES.set_statement, NODE_TYPES.merge_statement, "update_statement"]) {
        for (const st of findNodesByType(dataStep, stmtType)) {
          for (const ref of st.children) {
            const parsed = splitDataName(ref);
            if (parsed) {
              return { library: parsed.displayLib, dataset: parsed.displayName };
            }
          }
        }
      }
    }

    return null;
  }

  /** Return all input datasets referenced by a DATA step (`SET`/`MERGE`/`UPDATE`). */
  resolveDataStepInputs(dataStep: SyntaxNode): Array<{ library: string; dataset: string }> {
    const out: Array<{ library: string; dataset: string }> = [];
    for (const stmtType of [NODE_TYPES.set_statement, NODE_TYPES.merge_statement, "update_statement"]) {
      for (const st of findNodesByType(dataStep, stmtType)) {
        for (const ref of st.children) {
          const parsed = splitDataName(ref);
          if (parsed) out.push({ library: parsed.library, dataset: parsed.dataset });
        }
      }
    }
    return out;
  }

  private findMostRecentDatasetBefore(
    rootNode: SyntaxNode,
    beforeIndex: number,
  ): { library?: string; dataset: string } | null {
    let best: { index: number; library: string; dataset: string } | null = null;
    for (const ds of findNodesByType(rootNode, NODE_TYPES.data_step)) {
      if (ds.startIndex >= beforeIndex) continue;
      for (const nameNode of ds.childrenForFieldName("name")) {
        const parsed = splitDataName(nameNode);
        if (parsed && (!best || ds.startIndex > best.index)) {
          best = { index: ds.startIndex, library: parsed.displayLib, dataset: parsed.displayName };
        }
      }
    }
    for (const ct of [
      ...findNodesByType(rootNode, NODE_TYPES.sql_create_table),
      ...findNodesByType(rootNode, NODE_TYPES.sql_create_view),
    ]) {
      if (ct.startIndex >= beforeIndex) continue;
      const ch = ct.children;
      if (ch.length >= 3 && ch[2]?.type === NODE_TYPES.identifier) {
        if (ch[3]?.type === "." && ch[4]?.type === NODE_TYPES.identifier) {
          if (!best || ct.startIndex > best.index) {
            best = { index: ct.startIndex, library: ch[2].text, dataset: ch[4].text };
          }
        } else if (!best || ct.startIndex > best.index) {
          best = { index: ct.startIndex, library: "work", dataset: ch[2].text };
        }
      }
    }
    return best ? { library: best.library, dataset: best.dataset } : null;
  }

  private extractFileDatasets(uri: string, rootNode: SyntaxNode, sourceText: string): DatasetRecord[] {
    const records: DatasetRecord[] = [];
    const localMap = new Map<string, DatasetRecord>();

    const lookupColsForInput = (lib: string, ds: string): Map<string, ColumnInfo> => {
      const dsKey = makeDatasetKey(lib, ds);
      const localRec = localMap.get(dsKey);
      if (localRec) return new Map(localRec.columns);
      const existing = this.getColumns(ds, lib);
      const m = new Map<string, ColumnInfo>();
      for (const c of existing) m.set(c.name.toLowerCase(), c);
      return m;
    };

    const registerRecord = (rec: DatasetRecord): void => {
      records.push(rec);
      localMap.set(makeDatasetKey(rec.library, rec.dataset), rec);
    };

    // Walk top-level statements in source order so sequential DATA steps inherit upstream columns.
    const stepNodes = [
      ...findNodesByType(rootNode, NODE_TYPES.data_step).map(n => ({ kind: "data" as const, node: n })),
      ...findNodesByType(rootNode, NODE_TYPES.sql_create_table).map(n => ({ kind: "sql" as const, node: n })),
      ...findNodesByType(rootNode, NODE_TYPES.sql_create_view).map(n => ({ kind: "sql" as const, node: n })),
      ...findNodesByType(rootNode, NODE_TYPES.proc_generic_step).map(n => ({ kind: "proc" as const, node: n })),
    ].sort((a, b) => a.node.startIndex - b.node.startIndex);

    for (const item of stepNodes) {
      if (item.kind === "data") {
        const dsNode = item.node;
        const outputNames = dsNode.childrenForFieldName("name");
        if (outputNames.length === 0) continue;

        // Collect inherited columns from SET / MERGE / UPDATE
        const baseCols = new Map<string, ColumnInfo>();
        for (const stmtType of [NODE_TYPES.set_statement, NODE_TYPES.merge_statement, "update_statement"]) {
          for (const st of findNodesByType(dsNode, stmtType)) {
            for (const ch of st.children) {
              const parsed = splitDataName(ch);
              if (!parsed) continue;
              const inCols = lookupColsForInput(parsed.library, parsed.dataset);
              const filters = parseDatasetOptionFilters(ch);
              const filtered = applyFilters(inCols, filters, makeDatasetKey(parsed.library, parsed.dataset));
              for (const [k, v] of filtered.entries()) {
                if (!baseCols.has(k)) baseCols.set(k, v);
              }
            }
          }
        }

        // Collect local declarations & assignments
        const stepKeep = new Set<string>();
        const stepDrop = new Set<string>();
        let hasKeep = false;
        let hasDrop = false;

        const upsertCol = (nameNode: SyntaxNode, patch: Partial<ColumnInfo>) => {
          const low = nameNode.text.toLowerCase();
          if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(nameNode.text)) return;
          const prev = baseCols.get(low);
          baseCols.set(low, {
            name: prev?.name ?? nameNode.text,
            type: patch.type ?? prev?.type,
            length: patch.length ?? prev?.length,
            format: patch.format ?? prev?.format,
            informat: patch.informat ?? prev?.informat,
            label: patch.label ?? prev?.label,
            uri: prev?.uri ?? uri,
            range: prev?.range ?? nodeToRange(nameNode, sourceText),
            datasetKey: prev?.datasetKey ?? "",
          });
        };

        const walkData = (n: SyntaxNode): void => {
          if (n !== dsNode && (n.type === NODE_TYPES.macro_definition || n.type === NODE_TYPES.data_step)) return;

          switch (n.type) {
            case NODE_TYPES.length_statement: {
              const pending: SyntaxNode[] = [];
              const ch = n.children;
              for (let i = 0; i < ch.length; i++) {
                if (ch[i].type === NODE_TYPES.identifier) {
                  pending.push(ch[i]);
                } else if (ch[i].type === "$" && ch[i + 1]?.type === NODE_TYPES.number) {
                  const len = `$${ch[i + 1].text}`;
                  for (const p of pending) upsertCol(p, { type: "Character", length: len });
                  pending.length = 0;
                  i++;
                } else if (ch[i].type === NODE_TYPES.number) {
                  for (const p of pending) upsertCol(p, { type: "Numeric", length: ch[i].text });
                  pending.length = 0;
                } else if (ch[i].type === NODE_TYPES.format_specifier) {
                  const spec = ch[i].text.trim();
                  for (const p of pending) {
                    upsertCol(p, { type: spec.startsWith("$") ? "Character" : "Numeric", length: spec });
                  }
                  pending.length = 0;
                }
              }
              return;
            }
            case NODE_TYPES.format_statement:
            case NODE_TYPES.informat_statement: {
              const isInf = n.type === NODE_TYPES.informat_statement;
              const pending: SyntaxNode[] = [];
              for (const ch of n.children) {
                if (ch.type === NODE_TYPES.identifier) pending.push(ch);
                else if (
                  ch.type === NODE_TYPES.format_specifier ||
                  (ch.type === NODE_TYPES.number && ch.text.includes("."))
                ) {
                  const spec = ch.text.trim();
                  for (const p of pending) {
                    upsertCol(p, {
                      ...(isInf ? { informat: spec } : { format: spec }),
                      type: spec.startsWith("$") ? "Character" : "Numeric",
                    });
                  }
                  pending.length = 0;
                }
              }
              return;
            }
            case NODE_TYPES.label_statement: {
              const ch = n.children;
              for (let i = 0; i < ch.length - 2; i++) {
                if (ch[i].type === NODE_TYPES.identifier && ch[i + 1].type === "=" && ch[i + 2].type === NODE_TYPES.quoted_string) {
                  upsertCol(ch[i], { label: ch[i + 2].text });
                }
              }
              return;
            }
            case NODE_TYPES.attrib_statement: {
              let pending: SyntaxNode[] = [];
              let inAttrs = false;
              const ch = n.children;
              for (let i = 1; i < ch.length; i++) {
                if (ch[i].type === ";") break;
                const low = ch[i].text.toLowerCase();
                if (!ch[i].isNamed && (low === "length" || low === "format" || low === "informat" || low === "label") && ch[i + 1]?.type === "=") {
                  inAttrs = true;
                  if (low === "length" && ch[i + 2]?.type === "$" && ch[i + 3]?.type === NODE_TYPES.number) {
                    const len = `$${ch[i + 3].text}`;
                    for (const p of pending) upsertCol(p, { type: "Character", length: len });
                    i += 3;
                  } else if (ch[i + 2]) {
                    const val = ch[i + 2].text;
                    for (const p of pending) {
                      if (low === "length") upsertCol(p, { length: val, type: val.startsWith("$") ? "Character" : "Numeric" });
                      else if (low === "format") upsertCol(p, { format: val, type: val.startsWith("$") ? "Character" : "Numeric" });
                      else if (low === "informat") upsertCol(p, { informat: val, type: val.startsWith("$") ? "Character" : "Numeric" });
                      else upsertCol(p, { label: val });
                    }
                    i += 2;
                  }
                  continue;
                }
                if (ch[i].type === NODE_TYPES.identifier) {
                  if (inAttrs) {
                    pending = [ch[i]];
                    inAttrs = false;
                  } else {
                    pending.push(ch[i]);
                  }
                }
              }
              return;
            }
            case NODE_TYPES.retain_statement:
            case "input_statement": {
              for (const ch of n.children) {
                if (ch.type === NODE_TYPES.identifier) upsertCol(ch, {});
              }
              return;
            }
            case NODE_TYPES.keep_statement: {
              hasKeep = true;
              for (const ch of n.children) {
                if (ch.type === NODE_TYPES.identifier) stepKeep.add(ch.text.toLowerCase());
              }
              return;
            }
            case NODE_TYPES.drop_statement: {
              hasDrop = true;
              for (const ch of n.children) {
                if (ch.type === NODE_TYPES.identifier) stepDrop.add(ch.text.toLowerCase());
              }
              return;
            }
            case NODE_TYPES.assignment_statement:
            case "sum_statement": {
              const target = n.childForFieldName("target") ?? n.children.find(c => c.type === NODE_TYPES.identifier);
              if (target?.type === NODE_TYPES.identifier) upsertCol(target, {});
              break;
            }
            case NODE_TYPES.do_block: {
              const ch = n.children;
              if (ch.length >= 3 && !ch[0].isNamed && ch[0].text.toLowerCase() === "do" && ch[1].type === NODE_TYPES.identifier && ch[2].type === "=") {
                upsertCol(ch[1], { type: "Numeric" });
              }
              break;
            }
          }
          for (const c of n.children) walkData(c);
        };

        walkData(dsNode);

        for (const outNode of outputNames) {
          const parsed = splitDataName(outNode);
          if (!parsed) continue;
          const dsKey = makeDatasetKey(parsed.library, parsed.dataset);
          const outFilters = parseDatasetOptionFilters(outNode);
          const combinedFilters: DatasetOptionFilters = {
            keep: outFilters.keep ?? (hasKeep ? stepKeep : undefined),
            drop: outFilters.drop
              ? new Set([...(hasDrop ? stepDrop : []), ...outFilters.drop])
              : hasDrop
                ? stepDrop
                : undefined,
            rename: outFilters.rename,
          };
          const cols = applyFilters(baseCols, combinedFilters, dsKey);
          registerRecord({
            library: parsed.library,
            dataset: parsed.dataset,
            displayLib: parsed.displayLib,
            displayName: parsed.displayName,
            uri,
            columns: cols,
          });
        }
      } else if (item.kind === "sql") {
        const stmt = item.node;
        const ch = stmt.children;
        let parsed: { library: string; dataset: string; displayLib: string; displayName: string } | null = null;
        if (ch.length >= 3 && ch[2]?.type === NODE_TYPES.identifier) {
          if (ch[3]?.type === "." && ch[4]?.type === NODE_TYPES.identifier) {
            parsed = {
              library: ch[2].text.toLowerCase(),
              dataset: ch[4].text.toLowerCase(),
              displayLib: ch[2].text,
              displayName: ch[4].text,
            };
          } else {
            parsed = {
              library: "work",
              dataset: ch[2].text.toLowerCase(),
              displayLib: "work",
              displayName: ch[2].text,
            };
          }
        }
        if (!parsed) continue;
        const dsKey = makeDatasetKey(parsed.library, parsed.dataset);
        const cols = extractSqlSelectColumns(stmt, uri, sourceText, dsKey);
        registerRecord({
          library: parsed.library,
          dataset: parsed.dataset,
          displayLib: parsed.displayLib,
          displayName: parsed.displayName,
          uri,
          columns: cols,
        });
      } else if (item.kind === "proc") {
        const procStep = item.node;
        const procName = procStep.childForFieldName("name")?.text?.toUpperCase() ?? "";
        if (procName === "MEANS" || procName === "SUMMARY") {
          for (const outStmt of findNodesByType(procStep, NODE_TYPES.proc_output_statement)) {
            const ref = outStmt.children.find(c => c.type === NODE_TYPES.data_reference);
            const parsed = ref ? splitDataName(ref) : null;
            if (!parsed) continue;
            const dsKey = makeDatasetKey(parsed.library, parsed.dataset);
            const cols = new Map<string, ColumnInfo>();
            const eqIdx = outStmt.children.findIndex(c => c.type === "=");
            if (eqIdx >= 0) {
              for (let i = eqIdx + 1; i < outStmt.children.length; i++) {
                const c = outStmt.children[i];
                if (c.type === "/") break;
                if (c.type === NODE_TYPES.identifier && c.previousSibling?.type === "=") {
                  cols.set(c.text.toLowerCase(), {
                    name: c.text,
                    type: "Numeric",
                    uri,
                    range: nodeToRange(c, sourceText),
                    datasetKey: dsKey,
                  });
                }
              }
            }
            registerRecord({
              library: parsed.library,
              dataset: parsed.dataset,
              displayLib: parsed.displayLib,
              displayName: parsed.displayName,
              uri,
              columns: cols,
            });
          }
        } else if (procName === "FREQ") {
          for (const tStmt of findNodesByType(procStep, "freq_tables_statement")) {
            const outOpts = findNodesByType(tStmt, NODE_TYPES.proc_option).filter(
              po => (po.children[0]?.text?.toLowerCase() ?? "") === "out",
            );
            for (const po of outOpts) {
              const target =
                po.children.find(c => c.type === "dotted_identifier") ??
                po.children[po.children.findIndex(c => c.type === "=") + 1];
              const parsed = target ? splitDataName(target) : null;
              if (!parsed) continue;
              const dsKey = makeDatasetKey(parsed.library, parsed.dataset);
              const cols = new Map<string, ColumnInfo>();
              const baseRange = nodeToRange(target, sourceText);
              cols.set("count", { name: "COUNT", type: "Numeric", uri, range: baseRange, datasetKey: dsKey });
              cols.set("percent", { name: "PERCENT", type: "Numeric", uri, range: baseRange, datasetKey: dsKey });
              for (const ch of tStmt.children) {
                if (ch.type === "/") break;
                if (ch.type === NODE_TYPES.identifier && ch.startIndex > tStmt.children[0].startIndex) {
                  cols.set(ch.text.toLowerCase(), {
                    name: ch.text,
                    uri,
                    range: nodeToRange(ch, sourceText),
                    datasetKey: dsKey,
                  });
                }
              }
              registerRecord({
                library: parsed.library,
                dataset: parsed.dataset,
                displayLib: parsed.displayLib,
                displayName: parsed.displayName,
                uri,
                columns: cols,
              });
            }
          }
        }
      }
    }

    return records;
  }
}
