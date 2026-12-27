import { describe, it, expect } from "vitest";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadCatalogData,
  synthesizeFunctionEntry,
  synthesizeProcEntry,
  buildCatalog,
  __resetCatalogCacheForTests,
  __resetMergedCatalogCacheForTests,
} from "../src/catalog-provider.js";

// The real adopted data dir. Tests load the actual JSON (not fixtures) so they
// catch upstream schema drift on a re-sync.
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_ROOT = path.resolve(__dirname, "../src/data");

// Loading is memoized at the module level with an injectable override. Each
// test that needs a fresh load resets the cache first.
function freshLoad() {
  __resetCatalogCacheForTests();
  return loadCatalogData(DATA_ROOT);
}
function freshBuild(overlay: Parameters<typeof buildCatalog>[0]) {
  __resetMergedCatalogCacheForTests();
  return buildCatalog(overlay, DATA_ROOT);
}

describe("catalog-provider — loading", () => {
  it("loads every adopted JSON family into a non-empty index", () => {
    const data = freshLoad();
    // server-data flat catalogs
    expect(data.procedures.size).toBeGreaterThan(0); // SASProcedures.json
    expect(data.functions.size).toBeGreaterThan(0); // SASFunctions.json
    expect(data.formats.size).toBeGreaterThan(0); // SASFormats.json
    expect(data.informats.size).toBeGreaterThan(0); // SASInformats.json
    expect(data.globalStatements.size).toBeGreaterThan(0);
    expect(data.dataStepStatements.size).toBeGreaterThan(0);
    expect(data.macroFunctions.size).toBeGreaterThan(0);
    expect(data.macroStatements.size).toBeGreaterThan(0);
    expect(data.autocallMacros.size).toBeGreaterThan(0);
    expect(data.autoVariables.size).toBeGreaterThan(0);
    expect(data.callRoutines.size).toBeGreaterThan(0);
    expect(data.sqlKeywords.size).toBeGreaterThan(0);
    // pubsdata docs
    expect(data.pubsdataFunctions.size).toBeGreaterThan(0);
    expect(data.pubsdataProcedures.size).toBeGreaterThan(0);
    expect(data.pubsdataStatements.size).toBeGreaterThan(0);
  });

  it("unwraps the Help/#cdata wrapper to a bare string", () => {
    const data = freshLoad();
    // SYSDATE lives in SASAutoVariables.json with Help: { "#cdata": "..." }.
    const help = data.autoVariables.get("SYSDATE");
    expect(typeof help).toBe("string");
    expect(help!.length).toBeGreaterThan(0);
    // Sanity: the unwrapped text should not still contain the wrapper key.
    expect(help!).not.toContain("#cdata");
  });

  it("indexes keys case-insensitively (UPPER-CASE)", () => {
    const data = freshLoad();
    // Every server-data flat key is uppercased by the loader.
    for (const key of data.functions.keys()) {
      expect(key).toBe(key.toUpperCase());
    }
    for (const key of data.pubsdataProcedures.keys()) {
      expect(key).toBe(key.toUpperCase());
    }
  });
});

describe("catalog-provider — synthesis (function)", () => {
  it("synthesizes SUBSTR (flat-only) with description containing 'substring'", () => {
    const data = freshLoad();
    const substr = synthesizeFunctionEntry("SUBSTR", data);
    expect(substr).toBeDefined();
    expect(substr!.name).toBe("SUBSTR");
    expect(substr!.description.toLowerCase()).toContain("substring");
  });

  it("synthesizes SCAN (pubsdata) with typed params derived from arguments", () => {
    const data = freshLoad();
    const scan = synthesizeFunctionEntry("SCAN", data);
    expect(scan).toBeDefined();
    expect(scan!.params.length).toBeGreaterThan(0);
    // pubsdata args: string, count, ... — each maps to a ParamInfo.
    const firstParam = scan!.params[0];
    expect(firstParam).toHaveProperty("name");
    expect(firstParam).toHaveProperty("type");
    expect(firstParam).toHaveProperty("required");
    expect(typeof firstParam.required).toBe("boolean");
  });

  it("returns undefined for an unknown function name (miss behavior)", () => {
    const data = freshLoad();
    expect(synthesizeFunctionEntry("NOT_A_REAL_FUNCTION_ZZZ", data)).toBeUndefined();
  });

  it("resolves case-insensitively (lowercase input)", () => {
    const data = freshLoad();
    const lower = synthesizeFunctionEntry("substr", data);
    expect(lower).toBeDefined();
    expect(lower!.name).toBe("SUBSTR");
  });
});

describe("catalog-provider — synthesis (proc)", () => {
  it("synthesizes MEANS with 'descriptive statistics' in the description", () => {
    const data = freshLoad();
    const means = synthesizeProcEntry("MEANS", data);
    expect(means).toBeDefined();
    expect(means!.description.toLowerCase()).toContain("descriptive statistics");
    // pubsdata procedure files carry a statements[] tree; synthesis surfaces
    // statement names (stripped of the leading "PROC " prefix).
    expect(means!.statements.length).toBeGreaterThan(0);
  });

  it("returns undefined for an unknown procedure name", () => {
    const data = freshLoad();
    expect(synthesizeProcEntry("NOT_A_REAL_PROC_ZZZ", data)).toBeUndefined();
  });
});

describe("catalog-provider — buildCatalog merge", () => {
  // A minimal overlay carrying one typed function with params (the high-
  // fidelity shape the JSON lacks) and one keyword. Used to verify precedence.
  const overlay = {
    keywords: ["DATA", "DROP", "DATA"] as const, // intentional dup
    procedures: {
      MEANS: {
        name: "MEANS",
        statements: ["VAR", "CLASS"],
        description: "OVERLAY-ONLY MEANS description",
      },
    } as Record<string, { name: string; statements: string[]; description: string }>,
    functions: {
      SUBSTR: {
        name: "SUBSTR",
        params: [
          { name: "string", type: "string", required: true },
          { name: "position", type: "number", required: true },
        ],
        returnType: "string",
        description: "OVERLAY-ONLY SUBSTR description",
      },
    } as Record<string, { name: string; params: { name: string; type: string; required: boolean }[]; returnType: string; description: string }>,
    autoMacroVars: [{ name: "SYSDATE", description: "OVERLAY-ONLY" }],
  };

  it("overlay wins over JSON on conflict (MEANS, SUBSTR)", () => {
    const merged = freshBuild(overlay);
    expect(merged.procedures.MEANS.description).toBe("OVERLAY-ONLY MEANS description");
    expect(merged.functions.SUBSTR.description).toBe("OVERLAY-ONLY SUBSTR description");
    expect(merged.functions.SUBSTR.params.length).toBe(2); // overlay shape preserved
  });

  it("JSON fills in entries the overlay lacks (SQL proc, ABS function)", () => {
    const merged = freshBuild(overlay);
    expect(merged.procedures.SQL).toBeDefined();
    expect(merged.functions.ABS).toBeDefined();
  });

  it("keywords preserve overlay order first, then JSON-only additions", () => {
    const merged = freshBuild(overlay);
    // DATA appears first (overlay), duplicate is dropped.
    const firstData = merged.keywords.indexOf("DATA");
    expect(firstData).toBe(0);
    expect(merged.keywords.indexOf("DATA", firstData + 1)).toBe(-1); // no dup
    // DROP from overlay is present before JSON-only keywords.
    expect(merged.keywords).toContain("DROP");
    // JSON-only additions from globalStatements/dataStepStatements/sqlKeywords.
    expect(merged.keywords.length).toBeGreaterThan(overlay.keywords.length);
  });

  it("auto macro variables keep overlay entries then append JSON-only ones", () => {
    const merged = freshBuild(overlay);
    const sysdate = merged.autoMacroVars.find(v => v.name === "SYSDATE");
    expect(sysdate?.description).toBe("OVERLAY-ONLY"); // overlay wins
    // JSON contributes additional auto vars beyond the overlay's single entry.
    expect(merged.autoMacroVars.length).toBeGreaterThan(1);
  });

  it("merged catalog is memoized across calls (same reference without override)", () => {
    __resetMergedCatalogCacheForTests();
    const a = buildCatalog(overlay);
    const b = buildCatalog(overlay);
    expect(b).toBe(a); // same object — memoized
  });
});

describe("catalog-provider — pinned regression entries", () => {
  // The specific entries that completion.test.ts, signature-help.test.ts, and
  // integration.test.ts assert. These must resolve correctly or the existing
  // suite fails — pinned here at the provider level for fast feedback.
  it("MEANS proc resolves with 'descriptive statistics'", () => {
    const data = freshLoad();
    const means = synthesizeProcEntry("MEANS", data);
    expect(means!.description.toLowerCase()).toContain("descriptive statistics");
  });

  it("SUBSTR function resolves with 'substring'", () => {
    const data = freshLoad();
    const substr = synthesizeFunctionEntry("SUBSTR", data);
    expect(substr!.description.toLowerCase()).toContain("substring");
  });

  it("SYSDATE auto variable is present in the flat autoVariables index", () => {
    const data = freshLoad();
    expect(data.autoVariables.has("SYSDATE")).toBe(true);
  });

  it("loads all 484 procedures (including SASProcedures-only entries) and Stage 1 catalogs", () => {
    const data = freshLoad();
    expect(data.globalProcedureStatements.size).toBeGreaterThanOrEqual(20);
    expect(data.statisticsKeywords.size).toBeGreaterThanOrEqual(40);
    expect(data.statementOptions.has("OPTIONS")).toBe(true);
    expect(data.statementOptions.has("LIBNAME")).toBe(true);
    expect(data.interactiveProcs.has("GPLOT")).toBe(true);
    expect(data.interactiveProcs.has("GLM")).toBe(true);

    const merged = freshBuild({
      keywords: [],
      procedures: {},
      functions: {},
      autoMacroVars: [],
    });
    expect(Object.keys(merged.procedures).length).toBeGreaterThanOrEqual(480);
    for (const procName of ["GAREABAR", "SGDESIGN", "OLAP", "NLP", "TIMEPLOT"]) {
      expect(merged.procedures[procName], procName).toBeDefined();
    }
  });

  it("loads Stage 2 catalogs (CALL routines, Hash methods, DS2, ARM macros, MacroDefinitionOptions)", () => {
    const data = freshLoad();
    expect(data.callRoutines.size).toBeGreaterThanOrEqual(100);
    expect(data.hashPackageMethods.size).toBe(30);
    expect(data.ds2Functions.size).toBeGreaterThanOrEqual(130);
    expect(data.ds2Keywords.size).toBeGreaterThanOrEqual(20);
    expect(data.armMacros.size).toBeGreaterThanOrEqual(13);
    expect(data.macroDefOptions.size).toBeGreaterThanOrEqual(10);
  });

  it("loads Stage 3 ODS, Tagsets, Style, DEFINE_TAGSET, and DEFINE_EVENT catalogs", () => {
    const data = freshLoad();
    expect(data.odsTagsets.size).toBeGreaterThanOrEqual(30);
    expect(data.styleAttributes.size).toBeGreaterThanOrEqual(100);
    expect(data.styleElements.size).toBeGreaterThanOrEqual(170);
    expect(data.styleLocations.size).toBeGreaterThanOrEqual(14);
    expect(data.serverDataProcedures.get("ODS")?.size).toBeGreaterThanOrEqual(35);
    expect(data.serverDataProcedures.get("DEFINE_TAGSET")?.size).toBeGreaterThanOrEqual(20);
    expect(data.serverDataProcedures.get("DEFINE_EVENT")?.size).toBeGreaterThanOrEqual(25);
  });

  it("loads Stage 4 SASColorValues (408 colors) and normalizes numbered statements", async () => {
    const { normalizeNumberedStatement } = await import("../src/catalog-provider.js");
    const data = freshLoad();
    expect(data.sasColors.length).toBeGreaterThanOrEqual(400);
    expect(data.statementOptions.get("GOPTIONS")?.size).toBeGreaterThanOrEqual(150);
    expect(data.statementOptions.get("AXIS")?.size).toBeGreaterThanOrEqual(20);
    expect(normalizeNumberedStatement("axis1")).toBe("AXIS");
    expect(normalizeNumberedStatement("symbol255")).toBe("SYMBOL");
    expect(normalizeNumberedStatement("title10")).toBe("TITLE");
  });

  it("loads Stage 5 STATGRAPH (GTL) catalog (79 statements)", () => {
    const data = freshLoad();
    const sg = data.serverDataProcedures.get("STATGRAPH");
    expect(sg).toBeDefined();
    expect(sg!.size).toBeGreaterThanOrEqual(75);
    expect(sg!.has("LAYOUT OVERLAY")).toBe(true);
    expect(sg!.has("SERIESPLOT")).toBe(true);
  });

  it("loads Stage 10 upstream v1.22.0 parity & procedures-overlay.json while preserving Help URLs", () => {
    const data = freshLoad();
    for (const proc of [
      "HYPERTUNE", "QRUN", "R",
      "GPRINT", "GKEYMAP", "GTESTIT", "GAREABAR", "GIMPORT", "SGDESIGN", "GDEVICE",
      "PLOT", "CHART", "TIMEPLOT", "CALENDAR", "FORMS", "EXPLODE", "CONVERT",
      "DBF", "DBLOAD", "METADATA", "OLAP", "SOAP", "STP", "PMENU",
      "FSBROWSE", "FSEDIT", "FSVIEW", "PRODUCT_STATUS", "PRESENV",
      "FORECAST", "NLP", "NETFLOW", "LP", "INTPOINT", "ISHIKAWA",
      "TCALIS", "HPLSO", "HPNLIN", "HPTMINE", "HPTMSCORE",
    ]) {
      expect(data.pubsdataProcedures.has(proc), `missing proc ${proc}`).toBe(true);
    }
    expect(data.pubsdataFunctions.has("SUBSTR")).toBe(true);
    expect(data.pubsdataProcedures.get("ERUPSERT")?.statements?.some(s => s.name?.toUpperCase() === "DELETEDOCUMENTLINK")).toBe(true);
    expect(data.pubsdataProcedures.get("OPTGRAPH")?.statements?.some(s => s.name?.toUpperCase() === "NETFLOW_MINCOST")).toBe(true);
    expect(data.interactiveProcs.has("GDEVICE")).toBe(true);
    expect(data.interactiveProcs.has("PLOT")).toBe(true);

    // Ensure all 415+ existing top-level supportSiteInformation Help URLs are preserved.
    let ssiCount = 0;
    for (const doc of data.pubsdataProcedures.values()) {
      if (doc.supportSiteInformation?.docsetTargetFile) ssiCount++;
    }
    expect(ssiCount).toBeGreaterThanOrEqual(415);

    const gprint = data.pubsdataProcedures.get("GPRINT");
    expect(gprint?.statements?.[0]?.arguments?.some(a => a.name === "FILEREF=")).toBe(true);
  });
});
