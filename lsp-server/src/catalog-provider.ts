/**
 * Catalog data provider — loads and indexes the adopted SAS catalog JSON.
 *
 * Phase 1 of the SAS-extension-improvement plan. The JSON assets under
 * `src/data/` are adopted verbatim from `sassoftware/vscode-sas-extension`
 * v1.20.0 (Apache-2.0); see `src/data/README.md` for provenance.
 *
 * This module is the bridge between those raw JSON assets (two schema families
 * with XML-derived quirks) and MIC's typed catalog contract
 * (`ParamInfo` / `FunctionEntry` / `ProcEntry`). It:
 *
 *   1. Reads and parses the JSON once (memoized).
 *   2. Normalizes the upstream schema quirks:
 *        - `Help: { "#cdata": "..." }` → the bare help string.
 *        - `{ Keywords: { Keyword: [...] | {...} } }` → a flat array (the
 *          `server/data/Statements/` files store a single object, not a list,
 *          when a statement has only one option).
 *        - lowerCamelCase pubsdata docs vs. PascalCase server/data catalogs.
 *   3. Merges adopted JSON with MIC's hand-typed overlay: the overlay wins on
 *      conflicts (it carries typed param detail the JSON lacks), and the JSON
 *      fills in entries MIC never curated. This is the three-way merge the
 *      design spec endorses ("adopted data authoritative; MIC-only entries
 *      folded in" — the overlay is the "MIC-only" side, preserved verbatim).
 *
 * The public surface mirrors what `catalogs.ts` re-exports, so consumers
 * (`completion.ts`, `signature-help.ts`) are unchanged.
 */

import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

// The typed contract types live in catalogs.ts (the existing public module).
// Importing them here would create a cycle, so we declare the minimal shapes
// the merge layer needs; catalogs.ts re-exports the canonical definitions.
export interface ParamInfo {
  name: string;
  type: string;
  required: boolean;
}
export interface FunctionEntry {
  name: string;
  params: ParamInfo[];
  returnType: string;
  description: string;
}
export interface ProcEntry {
  name: string;
  statements: string[];
  description: string;
}

// ---------------------------------------------------------------------------
// Upstream JSON schema types (read-only mirrors of the adopted files).
//
// These model only what we actually read. Fields present in the JSON but
// unused by MIC (e.g. `supportSiteTargetFragment`, `Attributes`, `States`)
// are left untyped rather than discarded — we never touch them.
// ---------------------------------------------------------------------------

/** A `server/data/*.json` keyword entry: `{ Name, Type, Help: { "#cdata" }, Values, ToolTips, SubOptionsKeywords }`. */
interface ServerDataKeyword {
  Name: string;
  Type?: string;
  Help?: { "#cdata"?: string };
  Values?: Record<string, string>;
  ToolTips?: Record<string, string>;
  SubOptionsKeywords?: string;
}

/** Normalized option/statement entry from `server/data/Statements/*.json` or `Procedures/*.json`. */
export interface ServerOptionEntry {
  name: string;
  aliases: string[];
  type?: string;
  help: string;
  values: Array<{ name: string; help?: string }>;
  subOptions: string[];
}

export interface ServerProcedureStatement {
  name: string;
  help: string;
  options: Map<string, ServerOptionEntry>;
}

/** The `{ Keywords: { Keyword: [...] | {...} } }` envelope used by server/data. */
interface ServerDataFile {
  Keywords?: { Keyword?: ServerDataKeyword[] | ServerDataKeyword; "#comment"?: unknown };
}

/** A `server/data/Procedures/*.json` file: `{ Procedure: { ... } }`. */
interface ServerDataProcedureOption {
  StatementOptionName?: string;
  StatementOptionType?: string;
  StatementOptionHelp?: { "#cdata"?: string };
  StatementOptionValues?: Record<string, string>;
  StatementOptionToolTips?: Record<string, string>;
  SubOptionsKeywords?: string;
}
interface ServerDataProcStatement {
  StatementName?: string;
  StatementHelp?: { "#cdata"?: string };
  StatementOptions?: {
    StatementOption?: ServerDataProcedureOption[] | ServerDataProcedureOption;
  };
}
interface ServerDataProcedureFile {
  Procedure?: {
    Name?: string;
    ProcedureHelp?: { "#cdata"?: string };
    ProcedureStatements?: {
      ProcedureStatement?: ServerDataProcStatement[] | ServerDataProcStatement;
    };
  };
}

export interface ContextPromptParam {
  name: string;
  description: string;
}

export interface ContextPromptEntry {
  name: string;
  definition: string;
  parameters: ContextPromptParam[];
}

interface RawContextPromptFile {
  ContextPrompt?: {
    Function?: Array<Record<string, unknown>> | Record<string, unknown>;
  };
}

interface ExtensionsOverlayFile {
  hashMethods?: Array<{ name: string; syntax: string; description: string }>;
  javaobjMethods?: Array<{ name: string; syntax: string; description: string }>;
  ds2Functions?: Array<{ name: string; syntax: string; description: string }>;
  ds2Keywords?: Array<{ name: string; description: string }>;
  callRoutines?: Array<{ name: string; syntax: string; description: string }>;
}

interface ImlCatalogFile {
  functions?: Array<{ name: string; syntax: string; description: string }>;
  callRoutines?: Array<{ name: string; syntax: string; description: string }>;
  statements?: Array<{ name: string; description: string }>;
}

interface OdsSuboptionsOverlayFile {
  destinations?: Array<{
    name: string;
    description: string;
    options?: Array<{ name: string; description: string }>;
  }>;
  optionsSuboptions?: Record<string, Array<{ name: string; description: string }>>;
}

/** Upstream SAS Help Center link metadata present in pubsdata JSON. */
export interface SupportSiteInformation {
  docsetId?: string;
  docsetVersion?: string;
  docsetTargetFile?: string;
}

/** A recursive pubsdata argument (procedures, statements, function syntax). */
export interface PubsdataArg {
  name?: string;
  aliases?: string[];
  description?: string;
  help?: string;
  optional?: boolean;
  type?: string;
  dataTypes?: string[];
  followsDelimiter?: string;
  placeholder?: boolean;
  arguments?: PubsdataArg[];
  supportSiteTargetFragment?: string;
}

/** A `pubsdata/Statements/en/*.json` or `pubsdata/Procedures/en/*.json` item. */
export interface PubsdataStatement {
  name?: string;
  aliases?: string[];
  description?: string;
  help?: string;
  arguments?: PubsdataArg[];
  supportSiteInformation?: SupportSiteInformation;
  supportSiteTargetFile?: string;
}

/** A `pubsdata/Procedures/en/*.json` file (single object, not a list). */
export interface PubsdataProcedureFile {
  name?: string;
  interactive?: boolean;
  statements?: PubsdataStatement[];
  supportSiteInformation?: SupportSiteInformation;
}

/** A `pubsdata/Functions/en/base.json|macro.json` (bare array). */
export interface PubsdataFunction {
  name?: string;
  description?: string;
  syntax?: { help?: string; arguments?: PubsdataArg[] };
  supportSiteInformation?: SupportSiteInformation;
}

// ---------------------------------------------------------------------------
// Loading.
// ---------------------------------------------------------------------------

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Resolve the data root. At runtime (bundled to `dist/server.js`) `__dirname`
 * is `lsp-server/dist`, so `../src/data` reaches the source-of-truth assets.
 * Under vitest (running `src/*.ts` directly) `__dirname` is `lsp-server/src`,
 * so `./data` reaches the same directory. The override is for unit tests.
 */
function resolveDataRoot(override?: string): string {
  if (override) return override;
  // dist/server.js → ../src/data ; src/x.ts → ./data
  const candidate = path.resolve(__dirname, "../src/data");
  if (fs.existsSync(candidate)) return candidate;
  return path.resolve(__dirname, "./data");
}

function readJSON<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

/** Normalize the `Keyword` field that may be a single object or an array. */
function keywordList(file: ServerDataFile): ServerDataKeyword[] {
  const kw = file?.Keywords?.Keyword;
  if (!kw) return [];
  return Array.isArray(kw) ? kw : [kw];
}

/** Extract the help string from a `Help: { "#cdata": "..." }` wrapper. */
function cdataHelp(help: unknown): string {
  if (typeof help === "string") return help;
  if (help && typeof help === "object" && "#cdata" in help) {
    const v = (help as { "#cdata"?: unknown })["#cdata"];
    return typeof v === "string" ? v : "";
  }
  return "";
}

export interface LoadedCatalogData {
  /** server-data top-level keyword catalogs, keyed by UPPER-CASE name. */
  procedures: Map<string, string>; // SASProcedures.json: name → help text
  functions: Map<string, string>; // SASFunctions.json: name → help text
  formats: Map<string, string>; // SASFormats.json
  informats: Map<string, string>; // SASInformats.json
  globalStatements: Map<string, string>; // SASGlobalStatements.json
  dataStepStatements: Map<string, string>; // SASDataStepStatements.json
  macroFunctions: Map<string, string>; // SASMacroFunctions.json
  macroStatements: Map<string, string>; // SASMacroStatements.json
  autocallMacros: Map<string, string>; // SASAutocallMacros.json
  autoVariables: Map<string, string>; // SASAutoVariables.json: name → help
  callRoutines: Map<string, string>; // SASCallRoutines.json
  sqlKeywords: Map<string, string>; // SQLKeywords.json
  globalProcedureStatements: Map<string, string>; // SASGlobalProcedureStatements.json
  statisticsKeywords: Map<string, string>; // StatisticsKeywords.json
  hashPackageMethods: Map<string, string>; // HashPackageMethods.json + overlay
  hashMethodDocs: Map<string, { syntax: string; description: string }>;
  javaobjMethods: Map<string, { syntax: string; description: string }>;
  ds2Functions: Map<string, string>; // DS2Functions.json + overlay
  ds2Keywords: Map<string, string>; // DS2Keywords.json + overlay
  sasContextPrompts: Map<string, ContextPromptEntry[]>; // SASContextPrompt.json (970 entries)
  ds2ContextPrompts: Map<string, ContextPromptEntry[]>; // DS2ContextPrompt.json (708 entries)
  imlFunctions: Map<string, { syntax: string; description: string }>;
  imlCallRoutines: Map<string, { syntax: string; description: string }>;
  imlStatements: Map<string, string>;
  odsOptionsSuboptions: Map<string, Array<{ name: string; description: string }>>;
  armMacros: Map<string, string>; // SASARMMacros.json
  macroDefOptions: Map<string, ServerOptionEntry>; // MacroDefinitionOptions.json
  odsTagsets: Map<string, string>; // ODS_Tagsets.json
  styleAttributes: Map<string, ServerOptionEntry>; // StyleAttributes.json
  styleElements: Map<string, string>; // StyleElements.json
  styleLocations: Map<string, string>; // StyleLocations.json
  sasColors: Array<{ name: string; hex: string }>; // SASColorValues.json
  /**
   * server-data/Statements/<NAME>.json: uppercase statement name →
   * map of UPPERCASE option name (without trailing '=') → ServerOptionEntry.
   */
  statementOptions: Map<string, Map<string, ServerOptionEntry>>;
  /**
   * server-data/Procedures/<NAME>.json: uppercase proc/context name →
   * map of UPPERCASE statement name → ServerProcedureStatement.
   */
  serverDataProcedures: Map<string, Map<string, ServerProcedureStatement>>;
  /** Procedures marked interactive (`QUIT;` terminator), from pubsdata + SQL/GMAP. */
  interactiveProcs: Set<string>;
  /**
   * DATA-step options (SASDataStepOptions.json + SASDataStepOptions2.json),
   * keyed by UPPER-CASE name WITH the trailing `=` preserved (e.g. "DATA=").
   * Used to render option hovers for `data=`/`out=` in PROC and DATA steps.
   */
  dataStepOptions: Map<string, string>;
  /**
   * Data-set options (SASDataSetOptions.json), keyed by UPPER-CASE name WITH
   * the trailing `=` preserved (e.g. "KEEP=", "RENAME=", "WHERE=").
   */
  dataSetOptions: Map<string, string>;
  /** pubsdata/Functions/en/base.json + macro.json: name → function doc. */
  pubsdataFunctions: Map<string, PubsdataFunction>;
  /** pubsdata/Procedures/en/<NAME>.json: name → procedure doc. */
  pubsdataProcedures: Map<string, PubsdataProcedureFile>;
  /** pubsdata/Statements/en/*.json aggregated: name → statement doc. */
  pubsdataStatements: Map<string, PubsdataStatement>;
}

let cached: LoadedCatalogData | null = null;

/**
 * Load and index every adopted JSON asset. Memoized: the first call reads and
 * parses everything once; subsequent calls return the same indexed structure.
 *
 * @param dataRootOverride absolute path to the `data/` directory (tests only).
 */
export function loadCatalogData(dataRootOverride?: string): LoadedCatalogData {
  if (cached && !dataRootOverride) return cached;

  const root = resolveDataRoot(dataRootOverride);
  const serverData = path.join(root, "server-data");
  const pubsdata = path.join(root, "pubsdata");

  const indexServerData = (rel: string): Map<string, string> => {
    const file = readJSON<ServerDataFile>(path.join(serverData, rel));
    const map = new Map<string, string>();
    for (const item of keywordList(file)) {
      const name = item.Name?.toUpperCase();
      if (name) map.set(name, cdataHelp(item.Help));
    }
    return map;
  };

  // pubsdata functions: base.json + macro.json are bare arrays.
  const pubsdataFunctions = new Map<string, PubsdataFunction>();
  for (const rel of ["Functions/en/base.json", "Functions/en/macro.json"]) {
    const arr = readJSON<PubsdataFunction[]>(path.join(pubsdata, rel));
    for (const fn of arr) {
      const name = fn.name?.toUpperCase();
      if (name) pubsdataFunctions.set(name, fn);
    }
  }

  // pubsdata procedures: one file per procedure, named <NAME>.json.
  const pubsdataProcedures = new Map<string, PubsdataProcedureFile>();
  const procDir = path.join(pubsdata, "Procedures/en");
  if (fs.existsSync(procDir)) {
    for (const entry of fs.readdirSync(procDir)) {
      if (!entry.endsWith(".json")) continue;
      const doc = readJSON<PubsdataProcedureFile>(path.join(procDir, entry));
      const name = doc.name?.toUpperCase();
      if (name) pubsdataProcedures.set(name, doc);
    }
  }

  // Stage 10 overlay: procedures missing from pubsdata (or extra interactive statements).
  const overlayProcPath = path.join(root, "procedures-overlay.json");
  if (fs.existsSync(overlayProcPath)) {
    const overlayProcs = readJSON<PubsdataProcedureFile[]>(overlayProcPath);
    for (const doc of overlayProcs) {
      const name = doc.name?.toUpperCase();
      if (!name) continue;
      const existing = pubsdataProcedures.get(name);
      if (!existing) {
        pubsdataProcedures.set(name, doc);
      } else {
        const mergedStmts = [...(existing.statements ?? [])];
        const stmtMap = new Map(
          mergedStmts.map(s => [(s.name ?? "").toUpperCase(), s]),
        );
        for (const s of doc.statements ?? []) {
          const sk = (s.name ?? "").toUpperCase();
          if (!sk) continue;
          const curStmt = stmtMap.get(sk);
          if (!curStmt) {
            mergedStmts.push(s);
            stmtMap.set(sk, s);
          } else {
            const existingArgs = new Set(
              (curStmt.arguments ?? []).map(a => (a.name ?? "").toUpperCase()),
            );
            const mergedArgs = [...(curStmt.arguments ?? [])];
            for (const a of s.arguments ?? []) {
              const ak = (a.name ?? "").toUpperCase();
              if (ak && !existingArgs.has(ak)) {
                mergedArgs.push(a);
                existingArgs.add(ak);
              }
            }
            curStmt.arguments = mergedArgs;
          }
        }
        pubsdataProcedures.set(name, {
          ...existing,
          interactive: existing.interactive || doc.interactive,
          supportSiteInformation:
            existing.supportSiteInformation ?? doc.supportSiteInformation,
          statements: mergedStmts,
        });
      }
    }
  }

  // pubsdata statements: 4 files, each a bare array.
  const pubsdataStatements = new Map<string, PubsdataStatement>();
  for (const rel of [
    "Statements/en/datastep.json",
    "Statements/en/global.json",
    "Statements/en/macro.json",
    "Statements/en/standalone.json",
  ]) {
    const arr = readJSON<PubsdataStatement[]>(path.join(pubsdata, rel));
    for (const stmt of arr) {
      const name = stmt.name?.toUpperCase();
      if (name) pubsdataStatements.set(name, stmt);
    }
  }

  const parseOptionValues = (
    values?: Record<string, string>,
    tooltips?: Record<string, string>,
  ): Array<{ name: string; help?: string }> => {
    if (!values) return [];
    const out: Array<{ name: string; help?: string }> = [];
    let i = 1;
    while (values[`@Value${i}`]) {
      const tip = tooltips?.[`@ToolTip${i}`];
      for (const raw of values[`@Value${i}`].split("|")) {
        const trimmed = raw.trim();
        if (trimmed) out.push({ name: trimmed, help: tip });
      }
      i++;
    }
    return out;
  };

  const parseServerOptionEntry = (
    primaryName: string,
    aliases: string[],
    type: string | undefined,
    help: unknown,
    values?: Record<string, string>,
    tooltips?: Record<string, string>,
    subOpts?: string,
  ): ServerOptionEntry => ({
    name: primaryName,
    aliases,
    type,
    help: cdataHelp(help),
    values: parseOptionValues(values, tooltips),
    subOptions: subOpts
      ? subOpts.split("|").map(s => s.trim()).filter(Boolean)
      : [],
  });

  const indexStatementOptionsFile = (filePath: string): Map<string, ServerOptionEntry> => {
    const file = readJSON<ServerDataFile>(filePath);
    const map = new Map<string, ServerOptionEntry>();
    for (const item of keywordList(file)) {
      if (!item.Name) continue;
      const parts = item.Name.split("|").map(s => s.trim()).filter(Boolean);
      if (parts.length === 0) continue;
      const primary = parts[0];
      const aliases = parts.slice(1);
      const entry = parseServerOptionEntry(
        primary,
        aliases,
        item.Type,
        item.Help,
        item.Values,
        item.ToolTips,
        item.SubOptionsKeywords,
      );
      for (const p of parts) {
        const key = p.replace(/=+$/, "").toUpperCase();
        if (key && !map.has(key)) map.set(key, entry);
      }
    }
    return map;
  };

  // Load all server-data/Statements/*.json files.
  const statementOptions = new Map<string, Map<string, ServerOptionEntry>>();
  const stmtDir = path.join(serverData, "Statements");
  if (fs.existsSync(stmtDir)) {
    for (const entry of fs.readdirSync(stmtDir)) {
      if (!entry.endsWith(".json")) continue;
      const stmtName = entry.replace(/\.json$/i, "").toUpperCase();
      statementOptions.set(stmtName, indexStatementOptionsFile(path.join(stmtDir, entry)));
    }
  }

  // Helper to load a server-data/Procedures/<NAME>.json file.
  const loadServerDataProc = (fileName: string): Map<string, ServerProcedureStatement> => {
    const out = new Map<string, ServerProcedureStatement>();
    const full = path.join(serverData, "Procedures", fileName);
    if (!fs.existsSync(full)) return out;
    const doc = readJSON<ServerDataProcedureFile>(full);
    const rawStmts = doc?.Procedure?.ProcedureStatements?.ProcedureStatement;
    const stmts = !rawStmts ? [] : Array.isArray(rawStmts) ? rawStmts : [rawStmts];
    for (const s of stmts) {
      if (!s.StatementName) continue;
      const optMap = new Map<string, ServerOptionEntry>();
      const rawOpts = s.StatementOptions?.StatementOption;
      const opts = !rawOpts ? [] : Array.isArray(rawOpts) ? rawOpts : [rawOpts];
      for (const o of opts) {
        if (!o.StatementOptionName) continue;
        const parts = o.StatementOptionName.split("|").map(x => x.trim()).filter(Boolean);
        if (parts.length === 0) continue;
        const entry = parseServerOptionEntry(
          parts[0],
          parts.slice(1),
          o.StatementOptionType,
          o.StatementOptionHelp,
          o.StatementOptionValues,
          o.StatementOptionToolTips,
          o.SubOptionsKeywords,
        );
        for (const p of parts) {
          const key = p.replace(/=+$/, "").toUpperCase();
          if (key && !optMap.has(key)) optMap.set(key, entry);
        }
      }
      const stmtNames = s.StatementName.split("|").map(x => x.trim()).filter(Boolean);
      for (const sn of stmtNames) {
        out.set(sn.toUpperCase(), {
          name: sn,
          help: cdataHelp(s.StatementHelp),
          options: optMap,
        });
      }
    }
    return out;
  };

  const serverDataProcedures = new Map<string, Map<string, ServerProcedureStatement>>();
  serverDataProcedures.set("DATA", loadServerDataProc("DATA.json"));
  serverDataProcedures.set("MACRO", loadServerDataProc("MACRO.json"));
  serverDataProcedures.set("ODS", loadServerDataProc("ODS.json"));
  serverDataProcedures.set("STATGRAPH", loadServerDataProc("STATGRAPH.json"));
  serverDataProcedures.set("DEFINE_TAGSET", loadServerDataProc("DEFINE_TAGSET.json"));
  serverDataProcedures.set("DEFINE_EVENT", loadServerDataProc("DEFINE_EVENT.json"));

  const indexServerDataSplit = (rel: string): Map<string, string> => {
    const file = readJSON<ServerDataFile>(path.join(serverData, rel));
    const map = new Map<string, string>();
    for (const item of keywordList(file)) {
      if (!item.Name) continue;
      const help = cdataHelp(item.Help);
      for (const part of item.Name.split("|")) {
        const key = part.trim().toUpperCase();
        if (key && !map.has(key)) map.set(key, help);
      }
    }
    return map;
  };

  const styleAttributes = indexStatementOptionsFile(
    path.join(serverData, "StyleAttributes.json"),
  );

  const sasColors: Array<{ name: string; hex: string }> = [];
  const colorFile = readJSON<{ Color?: { Values?: Record<string, string> } }>(
    path.join(serverData, "SASColorValues.json"),
  );
  if (colorFile?.Color?.Values) {
    for (const [k, raw] of Object.entries(colorFile.Color.Values)) {
      if (!k.startsWith("@Value") || typeof raw !== "string") continue;
      const eq = raw.indexOf("=");
      if (eq > 0) {
        sasColors.push({ name: raw.slice(0, eq).trim(), hex: raw.slice(eq + 1).trim() });
      } else {
        sasColors.push({ name: raw.trim(), hex: "" });
      }
    }
  }

  const macroDefOptions = indexStatementOptionsFile(
    path.join(serverData, "MacroDefinitionOptions.json"),
  );

  // Interactive PROCs from pubsdata + SQL/GMAP.
  const interactiveProcs = new Set<string>(["SQL", "GMAP"]);
  for (const [name, doc] of pubsdataProcedures) {
    if (doc.interactive) interactiveProcs.add(name);
  }

  // DATA-step options span two files (SASDataStepOptions.json +
  // SASDataStepOptions2.json); merge them into one map. Keys are stored WITH a
  // trailing '=' (e.g. "DATA=", "OBS=") in the source, so they are preserved
  // verbatim (upper-cased) and the hover lookup appends '=' to the cursor
  // keyword to match.
  const dataStepOptions = indexServerData("SASDataStepOptions.json");
  for (const [k, v] of indexServerData("SASDataStepOptions2.json")) {
    if (!dataStepOptions.has(k)) dataStepOptions.set(k, v);
  }

  // Stage 11: ContextPrompt structured signatures (preserving *1/*2 overloads).
  const loadContextPrompts = (rel: string): Map<string, ContextPromptEntry[]> => {
    const map = new Map<string, ContextPromptEntry[]>();
    const full = path.join(serverData, rel);
    if (!fs.existsSync(full)) return map;
    const raw = readJSON<RawContextPromptFile>(full);
    const list = raw?.ContextPrompt?.Function;
    const arr = !list ? [] : Array.isArray(list) ? list : [list];
    for (const item of arr) {
      const rawName = typeof item.Name === "string" ? item.Name.trim() : "";
      if (!rawName) continue;
      const name = rawName.replace(/\*\d+$/, "");
      const key = name.toUpperCase();
      const definition = typeof item.Definition === "string" ? item.Definition : "";
      const parameters: ContextPromptParam[] = [];
      for (let i = 1; i <= 25; i++) {
        const pName = item[`Parameter${i}`];
        if (typeof pName !== "string" || !pName.trim()) break;
        const pDesc = item[`Description${i}`];
        parameters.push({
          name: pName.trim(),
          description: typeof pDesc === "string" ? pDesc : "",
        });
      }
      const bucket = map.get(key) ?? [];
      bucket.push({ name, definition, parameters });
      map.set(key, bucket);
    }
    return map;
  };

  const sasContextPrompts = loadContextPrompts("SASContextPrompt.json");
  const ds2ContextPrompts = loadContextPrompts("DS2ContextPrompt.json");

  const hashPackageMethods = indexServerData("HashPackageMethods.json");
  const hashMethodDocs = new Map<string, { syntax: string; description: string }>();
  const javaobjMethods = new Map<string, { syntax: string; description: string }>();
  const ds2Functions = indexServerData("DS2Functions.json");
  const ds2Keywords = indexServerData("DS2Keywords.json");
  const callRoutines = indexServerData("SASCallRoutines.json");

  // Stage 11: extensions-overlay.json (Hash/Hiter, JAVAOBJ, DS2, CALL routines).
  const extOverlayPath = path.join(root, "extensions-overlay.json");
  if (fs.existsSync(extOverlayPath)) {
    const ext = readJSON<ExtensionsOverlayFile>(extOverlayPath);
    for (const m of ext.hashMethods ?? []) {
      const k = m.name.toUpperCase();
      hashMethodDocs.set(k, { syntax: m.syntax, description: m.description });
      if (!hashPackageMethods.has(k)) {
        hashPackageMethods.set(k, `${m.description}\nSyntax: ${m.syntax}`);
      }
    }
    for (const m of ext.javaobjMethods ?? []) {
      javaobjMethods.set(m.name.toUpperCase(), { syntax: m.syntax, description: m.description });
    }
    for (const f of ext.ds2Functions ?? []) {
      const k = f.name.toUpperCase();
      if (!ds2Functions.has(k)) {
        ds2Functions.set(k, `${f.description}\nSyntax: ${f.syntax}`);
      }
    }
    for (const kw of ext.ds2Keywords ?? []) {
      const k = kw.name.toUpperCase();
      if (!ds2Keywords.has(k)) ds2Keywords.set(k, kw.description);
    }
    for (const cr of ext.callRoutines ?? []) {
      const k = cr.name.toUpperCase();
      if (!callRoutines.has(k)) {
        callRoutines.set(k, `${cr.description}\nSyntax: ${cr.syntax}`);
      }
    }
  }

  // Stage 11: iml-catalog.json (167 functions, 147 CALL routines, 33 statements).
  const imlFunctions = new Map<string, { syntax: string; description: string }>();
  const imlCallRoutines = new Map<string, { syntax: string; description: string }>();
  const imlStatements = new Map<string, string>();
  const imlPath = path.join(root, "iml-catalog.json");
  if (fs.existsSync(imlPath)) {
    const iml = readJSON<ImlCatalogFile>(imlPath);
    for (const f of iml.functions ?? []) {
      imlFunctions.set(f.name.toUpperCase(), { syntax: f.syntax, description: f.description });
    }
    for (const c of iml.callRoutines ?? []) {
      imlCallRoutines.set(c.name.toUpperCase(), { syntax: c.syntax, description: c.description });
    }
    for (const s of iml.statements ?? []) {
      imlStatements.set(s.name.toUpperCase(), s.description);
    }
  }

  // Stage 12: ods-suboptions-overlay.json (ODS destinations + OPTIONS(...) sub-options).
  const odsOptionsSuboptions = new Map<string, Array<{ name: string; description: string }>>();
  const odsOverlayPath = path.join(root, "ods-suboptions-overlay.json");
  if (fs.existsSync(odsOverlayPath)) {
    const odsOv = readJSON<OdsSuboptionsOverlayFile>(odsOverlayPath);
    const sdOds = serverDataProcedures.get("ODS") ?? new Map<string, ServerProcedureStatement>();
    for (const dest of odsOv.destinations ?? []) {
      const key = `ODS ${dest.name.toUpperCase()}`;
      const existing = sdOds.get(key);
      const optMap = existing?.options ?? new Map<string, ServerOptionEntry>();
      for (const opt of dest.options ?? []) {
        const oKey = opt.name.replace(/=+$/, "").toUpperCase();
        if (oKey && !optMap.has(oKey)) {
          optMap.set(oKey, {
            name: opt.name,
            aliases: [],
            help: opt.description,
            values: [],
            subOptions: [],
          });
        }
      }
      sdOds.set(key, {
        name: existing?.name ?? key,
        help: existing?.help || dest.description,
        options: optMap,
      });
    }
    serverDataProcedures.set("ODS", sdOds);
    for (const [dest, opts] of Object.entries(odsOv.optionsSuboptions ?? {})) {
      odsOptionsSuboptions.set(dest.toUpperCase(), opts);
    }
  }

  const loaded: LoadedCatalogData = {
    procedures: indexServerData("SASProcedures.json"),
    functions: indexServerData("SASFunctions.json"),
    formats: indexServerData("SASFormats.json"),
    informats: indexServerData("SASInformats.json"),
    globalStatements: indexServerData("SASGlobalStatements.json"),
    dataStepStatements: indexServerData("SASDataStepStatements.json"),
    macroFunctions: indexServerData("SASMacroFunctions.json"),
    macroStatements: indexServerData("SASMacroStatements.json"),
    autocallMacros: indexServerData("SASAutocallMacros.json"),
    autoVariables: indexServerData("SASAutoVariables.json"),
    callRoutines,
    sqlKeywords: indexServerData("SQLKeywords.json"),
    globalProcedureStatements: indexServerData("SASGlobalProcedureStatements.json"),
    statisticsKeywords: indexServerData("StatisticsKeywords.json"),
    hashPackageMethods,
    hashMethodDocs,
    javaobjMethods,
    ds2Functions,
    ds2Keywords,
    sasContextPrompts,
    ds2ContextPrompts,
    imlFunctions,
    imlCallRoutines,
    imlStatements,
    odsOptionsSuboptions,
    armMacros: indexServerData("SASARMMacros.json"),
    macroDefOptions,
    odsTagsets: indexServerData("ODS_Tagsets.json"),
    styleAttributes,
    styleElements: indexServerData("StyleElements.json"),
    styleLocations: indexServerDataSplit("StyleLocations.json"),
    sasColors,
    statementOptions,
    serverDataProcedures,
    interactiveProcs,
    dataStepOptions,
    dataSetOptions: indexServerData("SASDataSetOptions.json"),
    pubsdataFunctions,
    pubsdataProcedures,
    pubsdataStatements,
  };

  if (!dataRootOverride) cached = loaded;
  return loaded;
}

/** Test-only: reset the memoized cache (e.g. to force a reload). */
export function __resetCatalogCacheForTests(): void {
  cached = null;
}

// ---------------------------------------------------------------------------
// MIC overlay → typed merge layer.
//
// The overlay is defined in `catalogs-overlay.ts` (the data MIC previously
// hand-curated). It carries typed param detail (`ParamInfo[]`) that the adopted
// JSON does not have, so it takes precedence; the JSON fills in everything the
// overlay never covered.
// ---------------------------------------------------------------------------

/** Convert a recursive pubsdata argument into MIC's flat `ParamInfo`. */
function argToParamInfo(arg: PubsdataArg): {
  name: string;
  type: string;
  required: boolean;
} {
  const type = arg.type ?? (arg.dataTypes && arg.dataTypes[0]) ?? "any";
  return {
    name: arg.name ?? "argument",
    type,
    required: arg.optional === false,
  };
}

/**
 * Synthesize a `FunctionEntry` from pubsdata when the overlay has no entry.
 * Maps the recursive `syntax.arguments[]` onto MIC's flat `params`, falling
 * back to the flat `server/data/SASFunctions.json` help text when pubsdata has
 * no entry either (e.g. SUBSTR, which is absent from pubsdata).
 */
export function synthesizeFunctionEntry(
  name: string,
  data: LoadedCatalogData,
): FunctionEntry | undefined {
  const upper = name.toUpperCase();
  const pub = data.pubsdataFunctions.get(upper);
  if (pub) {
    const params = (pub.syntax?.arguments ?? []).map(argToParamInfo);
    return {
      name: pub.name ?? upper,
      params,
      returnType: "any",
      description: pub.description ?? cdataHelp(pub.syntax?.help),
    };
  }
  const flatHelp = data.functions.get(upper);
  if (flatHelp) {
    return {
      name: upper,
      params: [],
      returnType: "any",
      // The flat catalog help often starts with a one-line summary; keep it
      // whole rather than truncating, so hover (Phase 2) can show full text.
      description: flatHelp,
    };
  }
  return undefined;
}

/**
 * Synthesize a `ProcEntry` from pubsdata when the overlay has no entry.
 * Uses the `PROC <NAME>` statement's description if present (matching the
 * shape of MIC's hand-curated entries), else the procedure's first statement.
 */
export function synthesizeProcEntry(
  name: string,
  data: LoadedCatalogData,
): ProcEntry | undefined {
  const upper = name.toUpperCase();
  const pub = data.pubsdataProcedures.get(upper);
  if (pub) {
    const stmts = pub.statements ?? [];
    const procHeader = stmts.find(s => /PROC\b/i.test(s.name ?? ""));
    const description =
      procHeader?.description ?? stmts[0]?.description ?? "";
    const statements = stmts
      .map(s => (s.name ?? "").replace(/^PROC\s+/i, "").trim())
      .filter(s => s.length > 0);
    return {
      name: pub.name ?? upper,
      statements,
      description,
    };
  }
  const flatHelp = data.procedures.get(upper);
  if (flatHelp) {
    return {
      name: upper,
      statements: [],
      description: flatHelp,
    };
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Catalog builder + merged accessors.
//
// `CatalogOverlay` carries MIC's hand-curated typed data (params, statement
// lists, keyword ordering, auto-variable descriptions). It is the high-fidelity
// layer; the adopted JSON is the breadth layer. Where both cover an item, the
// overlay wins. Where only the JSON covers it, it is synthesized on demand.
// ---------------------------------------------------------------------------

export interface CatalogOverlay {
  keywords: readonly string[];
  procedures: Record<string, ProcEntry>;
  functions: Record<string, FunctionEntry>;
  autoMacroVars: ReadonlyArray<{ name: string; description: string }>;
}

export interface MergedCatalog {
  /** Keywords: overlay set first (preserving order), then JSON-only additions. */
  keywords: string[];
  /** PROC catalog keyed by UPPERCASE name: overlay + synthesized JSON entries. */
  procedures: Record<string, ProcEntry>;
  /** Function catalog keyed by UPPERCASE name: overlay + synthesized entries. */
  functions: Record<string, FunctionEntry>;
  /** Auto macro variables: overlay (authoritative) + JSON-only additions. */
  autoMacroVars: Array<{ name: string; description: string }>;
}

let mergedCache: MergedCatalog | null = null;

/**
 * Build the merged catalog from the overlay + adopted JSON. Memoized.
 *
 * @param overlay MIC's hand-curated typed data (passed by catalogs.ts).
 * @param dataRootOverride absolute path to `data/` (tests only).
 */
export function buildCatalog(
  overlay: CatalogOverlay,
  dataRootOverride?: string,
): MergedCatalog {
  if (mergedCache && !dataRootOverride) return mergedCache;
  const data = loadCatalogData(dataRootOverride);

  // --- Keywords: overlay first (order matters for completion display), then
  // any keyword-shaped names from the JSON that the overlay didn't include.
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const kw of overlay.keywords) {
    const upper = kw.toUpperCase();
    if (!seen.has(upper)) {
      seen.add(upper);
      keywords.push(kw);
    }
  }
  // Fold in well-known keyword families from the adopted JSON that read as
  // statement/option keywords (global statements, data-step statements, SQL
  // keywords). These are additive — they don't displace overlay entries.
  const keywordSources: Array<Map<string, string>> = [
    data.globalStatements,
    data.dataStepStatements,
    data.sqlKeywords,
  ];
  for (const src of keywordSources) {
    for (const name of src.keys()) {
      if (!seen.has(name)) {
        seen.add(name);
        keywords.push(name);
      }
    }
  }

  // --- Procedures: overlay wins; JSON fills in the rest. Overlay keys are
  // already uppercase by MIC's convention; synthesize from pubsdata/flat JSON
  // for any name not in the overlay.
  const procedures: Record<string, ProcEntry> = { ...overlay.procedures };
  for (const name of data.pubsdataProcedures.keys()) {
    if (!(name in procedures)) {
      const synth = synthesizeProcEntry(name, data);
      if (synth) procedures[name] = synth;
    }
  }
  for (const name of data.procedures.keys()) {
    if (!(name in procedures)) {
      const synth = synthesizeProcEntry(name, data);
      if (synth) procedures[name] = synth;
    }
  }

  // --- Functions: overlay wins (it has typed params); JSON fills the rest.
  const functions: Record<string, FunctionEntry> = { ...overlay.functions };
  for (const name of data.pubsdataFunctions.keys()) {
    if (!(name in functions)) {
      const synth = synthesizeFunctionEntry(name, data);
      if (synth) functions[name] = synth;
    }
  }
  // Also fold in any flat-catalog functions (server/data/SASFunctions.json)
  // that neither the overlay nor pubsdata covered.
  for (const name of data.functions.keys()) {
    if (!(name in functions)) {
      const synth = synthesizeFunctionEntry(name, data);
      if (synth) functions[name] = synth;
    }
  }

  // --- Auto macro variables: overlay authoritative; add JSON-only entries
  // from SASAutoVariables.json (the flat catalog lists ~60, MIC curated ~31).
  const autoMacroVars: Array<{ name: string; description: string }> = [
    ...overlay.autoMacroVars,
  ];
  const autoSeen = new Set(
    overlay.autoMacroVars.map(v => v.name.toUpperCase()),
  );
  for (const [name, help] of data.autoVariables) {
    if (!autoSeen.has(name)) {
      autoSeen.add(name);
      // Prefer the first line of the JSON help as a terse description.
      const firstLine = help.split(/\r?\n/)[0]?.trim() || help;
      autoMacroVars.push({ name, description: firstLine });
    }
  }

  const merged: MergedCatalog = {
    keywords,
    procedures,
    functions,
    autoMacroVars,
  };
  if (!dataRootOverride) mergedCache = merged;
  return merged;
}

/** Test-only: reset the merged-catalog cache. */
export function __resetMergedCatalogCacheForTests(): void {
  mergedCache = null;
  __resetCatalogCacheForTests();
}

/**
 * Normalize numbered SAS/GRAPH & TITLE/FOOTNOTE statement names
 * (e.g. `AXIS1` -> `AXIS`, `SYMBOL12` -> `SYMBOL`, `TITLE2` -> `TITLE`).
 */
export function normalizeNumberedStatement(raw: string): string {
  const upper = raw.trim().toUpperCase();
  const m = upper.match(/^(TITLE|FOOTNOTE|AXIS|LEGEND|PATTERN|SYMBOL)(\d+)$/);
  if (!m) return upper;
  const n = Number.parseInt(m[2], 10);
  const limits: Record<string, number> = {
    TITLE: 10,
    FOOTNOTE: 10,
    AXIS: 99,
    LEGEND: 99,
    PATTERN: 255,
    SYMBOL: 255,
  };
  return n >= 1 && n <= limits[m[1]] ? m[1] : upper;
}

/**
 * Find a statement inside a pubsdata procedure doc by canonical name or alias
 * (case-insensitive).
 */
export function findPubsdataStatement(
  procDoc: PubsdataProcedureFile | undefined,
  stmtName: string,
): PubsdataStatement | undefined {
  if (!procDoc?.statements) return undefined;
  const upper = stmtName.trim().toUpperCase();
  return procDoc.statements.find(s => {
    if ((s.name ?? "").toUpperCase() === upper) return true;
    return (s.aliases ?? []).some(a => a.toUpperCase() === upper);
  });
}

/**
 * Recursively search a pubsdata argument tree by option name or alias
 * (ignoring trailing `=` and placeholders).
 */
export function findPubsdataArg(
  args: PubsdataArg[] | undefined,
  optionName: string,
): PubsdataArg | undefined {
  if (!args) return undefined;
  const upper = optionName.replace(/=+$/, "").trim().toUpperCase();
  for (const arg of args) {
    if (!arg.placeholder) {
      const clean = (arg.name ?? "").replace(/=+$/, "").toUpperCase();
      if (clean === upper) return arg;
      if ((arg.aliases ?? []).some(a => a.replace(/=+$/, "").toUpperCase() === upper)) {
        return arg;
      }
    }
    const nested = findPubsdataArg(arg.arguments, upper);
    if (nested) return nested;
  }
  return undefined;
}

/**
 * Collect option entries for a statement inside a PROC (combining pubsdata
 * statement arguments + aliases with server-data/Procedures/<PROC>.json).
 */
export function getProcStatementOptions(
  procName: string,
  stmtName: string,
  data: LoadedCatalogData,
): Array<{ name: string; description: string; isAlias?: boolean; arg?: PubsdataArg }> {
  const out: Array<{ name: string; description: string; isAlias?: boolean; arg?: PubsdataArg }> = [];
  const seen = new Set<string>();
  const procUpper = procName.toUpperCase();
  const stmtUpper = stmtName.toUpperCase();

  const pubProc = data.pubsdataProcedures.get(procUpper);
  const pubStmt = findPubsdataStatement(pubProc, stmtUpper);
  if (pubStmt?.arguments) {
    for (const arg of pubStmt.arguments) {
      if (arg.name && !arg.placeholder) {
        const key = arg.name.replace(/=+$/, "").toUpperCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push({ name: arg.name, description: arg.description ?? "", arg });
        }
      }
      for (const alias of arg.aliases ?? []) {
        const aKey = alias.replace(/=+$/, "").toUpperCase();
        if (aKey && !seen.has(aKey)) {
          seen.add(aKey);
          out.push({ name: alias, description: arg.description ?? "", isAlias: true, arg });
        }
      }
    }
  }

  const sdProc = data.serverDataProcedures.get(procUpper);
  const sdStmt = sdProc?.get(stmtUpper);
  if (sdStmt) {
    for (const [key, opt] of sdStmt.options) {
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ name: opt.name, description: opt.help });
      }
    }
  }

  return out;
}

/**
 * Collect option entries for a global or DATA step statement (merging
 * `server-data/Statements/<NAME>.json` and `pubsdataStatements`).
 */
export function getGlobalStatementOptions(
  stmtName: string,
  data: LoadedCatalogData,
): Array<{ name: string; description: string; serverEntry?: ServerOptionEntry; pubArg?: PubsdataArg }> {
  const out: Array<{ name: string; description: string; serverEntry?: ServerOptionEntry; pubArg?: PubsdataArg }> = [];
  const seen = new Set<string>();
  const upper = stmtName.toUpperCase();

  const pubStmt = data.pubsdataStatements.get(upper);
  if (pubStmt?.arguments) {
    for (const arg of pubStmt.arguments) {
      if (!arg.name || arg.placeholder) continue;
      const key = arg.name.replace(/=+$/, "").toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ name: arg.name, description: arg.description ?? "", pubArg: arg });
      }
    }
  }

  const sdMap = data.statementOptions.get(upper);
  if (sdMap) {
    for (const [key, entry] of sdMap) {
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ name: entry.name, description: entry.help, serverEntry: entry });
      }
    }
  }

  return out;
}
