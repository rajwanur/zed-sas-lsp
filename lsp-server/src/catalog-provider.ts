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

/** A `server/data/*.json` keyword entry: `{ Name, Type, Help: { "#cdata" } }`. */
interface ServerDataKeyword {
  Name: string;
  Type?: string;
  Help?: { "#cdata"?: string };
}

/** The `{ Keywords: { Keyword: [...] | {...} } }` envelope used by server/data. */
interface ServerDataFile {
  Keywords?: { Keyword?: ServerDataKeyword[] | ServerDataKeyword; "#comment"?: unknown };
}

/** A `server/data/Procedures/*.json` file: `{ Procedure: { ... } }`. */
interface ServerDataProcedureFile {
  Procedure?: {
    Name?: string;
    ProcedureHelp?: { "#cdata"?: string };
    ProcedureStatements?: {
      ProcedureStatement?: ServerDataProcStatement[] | ServerDataProcStatement;
    };
  };
}
interface ServerDataProcStatement {
  StatementName?: string;
  StatementHelp?: { "#cdata"?: string };
}

/** A recursive pubsdata argument (procedures, statements, function syntax). */
export interface PubsdataArg {
  name?: string;
  description?: string;
  help?: string;
  optional?: boolean;
  type?: string;
  dataTypes?: string[];
  placeholder?: boolean;
  arguments?: PubsdataArg[];
}

/** A `pubsdata/Statements/en/*.json` or `pubsdata/Procedures/en/*.json` item. */
export interface PubsdataStatement {
  name?: string;
  description?: string;
  help?: string;
  arguments?: PubsdataArg[];
}

/** A `pubsdata/Procedures/en/*.json` file (single object, not a list). */
export interface PubsdataProcedureFile {
  name?: string;
  statements?: PubsdataStatement[];
}

/** A `pubsdata/Functions/en/base.json|macro.json` (bare array). */
export interface PubsdataFunction {
  name?: string;
  description?: string;
  syntax?: { help?: string; arguments?: PubsdataArg[] };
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

  // DATA-step options span two files (SASDataStepOptions.json +
  // SASDataStepOptions2.json); merge them into one map. Keys are stored WITH a
  // trailing '=' (e.g. "DATA=", "OBS=") in the source, so they are preserved
  // verbatim (upper-cased) and the hover lookup appends '=' to the cursor
  // keyword to match.
  const dataStepOptions = indexServerData("SASDataStepOptions.json");
  for (const [k, v] of indexServerData("SASDataStepOptions2.json")) {
    if (!dataStepOptions.has(k)) dataStepOptions.set(k, v);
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
    callRoutines: indexServerData("SASCallRoutines.json"),
    sqlKeywords: indexServerData("SQLKeywords.json"),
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
