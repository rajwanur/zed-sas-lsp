import { customMacroRegistry, type CustomMacroEntry } from "./custom-macros.js";

export type RuleSeveritySetting = "off" | "hint" | "info" | "warning" | "error";

export interface SasLspConfig {
  customMacros: CustomMacroEntry[];
  sasautos: string[];
  workspace: {
    maxIndexedFiles: number;
    maxFileSizeBytes: number;
    excludeGlobs: string[];
  };
  diagnostics: {
    debounceMs: number;
    enabled: boolean;
    rules: Record<string, RuleSeveritySetting>;
  };
  inlayHints: {
    parameterNames: boolean;
    blockClosingLabels: boolean;
    blockClosingMinLines: number;
    dataVariableTypes: boolean;
    macroValues: boolean;
  };
  formatting: {
    alignEquals: boolean;
    keywordCase: "preserve" | "upper" | "lower";
  };
}

export const DEFAULT_CONFIG: SasLspConfig = {
  customMacros: [],
  sasautos: [],
  workspace: {
    maxIndexedFiles: 1000,
    maxFileSizeBytes: 2 * 1024 * 1024,
    excludeGlobs: [],
  },
  diagnostics: {
    debounceMs: 300,
    enabled: true,
    rules: {},
  },
  inlayHints: {
    parameterNames: true,
    blockClosingLabels: true,
    blockClosingMinLines: 25,
    dataVariableTypes: false,
    macroValues: false,
  },
  formatting: {
    alignEquals: true,
    keywordCase: "preserve",
  },
};

const VALID_SEVERITIES = new Set<RuleSeveritySetting>([
  "off",
  "hint",
  "info",
  "warning",
  "error",
]);

const VALID_KEYWORD_CASE = new Set<"preserve" | "upper" | "lower">([
  "preserve",
  "upper",
  "lower",
]);

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.min(Math.max(Math.round(val), min), max);
}

function asStringArray(val: unknown): string[] | undefined {
  if (!Array.isArray(val)) return undefined;
  return val.filter((v): v is string => typeof v === "string" && v.trim().length > 0).map(v => v.trim());
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function cloneDefaultConfig(): SasLspConfig {
  return {
    customMacros: [],
    sasautos: [],
    workspace: { ...DEFAULT_CONFIG.workspace, excludeGlobs: [] },
    diagnostics: { ...DEFAULT_CONFIG.diagnostics, rules: {} },
    inlayHints: { ...DEFAULT_CONFIG.inlayHints },
    formatting: { ...DEFAULT_CONFIG.formatting },
  };
}

export interface ConfigUpdateResult {
  sasautosChanged: boolean;
  diagnosticsChanged: boolean;
}

export class ConfigManager {
  private config: SasLspConfig = cloneDefaultConfig();
  private epoch = 0;

  get(): SasLspConfig {
    return this.config;
  }

  getEpoch(): number {
    return this.epoch;
  }

  reset(): void {
    this.config = cloneDefaultConfig();
    this.epoch++;
    customMacroRegistry.clear();
  }

  update(raw: unknown): ConfigUpdateResult {
    const prevSasautos = JSON.stringify(this.config.sasautos);
    const prevDiagnostics = JSON.stringify(this.config.diagnostics);

    // Accept either `{ sas: { ... } }` or a flat config object.
    const root = isPlainObject(raw) && isPlainObject(raw.sas)
      ? raw.sas
      : isPlainObject(raw)
        ? raw
        : null;

    if (!root) {
      return { sasautosChanged: false, diagnosticsChanged: false };
    }

    const next = cloneDefaultConfig();
    // Preserve previous values for omitted keys
    next.customMacros = [...this.config.customMacros];
    next.sasautos = [...this.config.sasautos];
    next.workspace = {
      ...this.config.workspace,
      excludeGlobs: [...this.config.workspace.excludeGlobs],
    };
    next.diagnostics = {
      ...this.config.diagnostics,
      rules: { ...this.config.diagnostics.rules },
    };
    next.inlayHints = { ...this.config.inlayHints };
    next.formatting = { ...this.config.formatting };

    if ("customMacros" in root) {
      customMacroRegistry.set(root.customMacros);
      next.customMacros = customMacroRegistry.list();
    }

    if ("sasautos" in root) {
      const dirs = asStringArray(root.sasautos);
      if (dirs !== undefined) next.sasautos = dirs;
    }

    if (isPlainObject(root.workspace)) {
      const ws = root.workspace;
      next.workspace.maxIndexedFiles = clampInt(
        ws.maxIndexedFiles,
        next.workspace.maxIndexedFiles,
        10,
        20_000,
      );
      next.workspace.maxFileSizeBytes = clampInt(
        ws.maxFileSizeBytes,
        next.workspace.maxFileSizeBytes,
        1024,
        20 * 1024 * 1024,
      );
      const globs = asStringArray(ws.excludeGlobs);
      if (globs !== undefined) next.workspace.excludeGlobs = globs;
    }

    if (isPlainObject(root.diagnostics)) {
      const diag = root.diagnostics;
      next.diagnostics.debounceMs = clampInt(
        diag.debounceMs,
        next.diagnostics.debounceMs,
        50,
        5000,
      );
      if (typeof diag.enabled === "boolean") {
        next.diagnostics.enabled = diag.enabled;
      }
      if (isPlainObject(diag.rules)) {
        const mergedRules: Record<string, RuleSeveritySetting> = { ...next.diagnostics.rules };
        for (const [ruleId, sev] of Object.entries(diag.rules)) {
          if (typeof sev === "string" && VALID_SEVERITIES.has(sev as RuleSeveritySetting)) {
            mergedRules[ruleId] = sev as RuleSeveritySetting;
          }
        }
        next.diagnostics.rules = mergedRules;
      }
    }

    if (isPlainObject(root.inlayHints)) {
      const ih = root.inlayHints;
      if (typeof ih.parameterNames === "boolean") next.inlayHints.parameterNames = ih.parameterNames;
      if (typeof ih.blockClosingLabels === "boolean") next.inlayHints.blockClosingLabels = ih.blockClosingLabels;
      next.inlayHints.blockClosingMinLines = clampInt(
        ih.blockClosingMinLines,
        next.inlayHints.blockClosingMinLines,
        5,
        500,
      );
      if (typeof ih.dataVariableTypes === "boolean") next.inlayHints.dataVariableTypes = ih.dataVariableTypes;
      if (typeof ih.macroValues === "boolean") next.inlayHints.macroValues = ih.macroValues;
    }

    if (isPlainObject(root.formatting)) {
      const fmt = root.formatting;
      if (typeof fmt.alignEquals === "boolean") next.formatting.alignEquals = fmt.alignEquals;
      if (
        typeof fmt.keywordCase === "string" &&
        VALID_KEYWORD_CASE.has(fmt.keywordCase as "preserve" | "upper" | "lower")
      ) {
        next.formatting.keywordCase = fmt.keywordCase as "preserve" | "upper" | "lower";
      }
    }

    this.config = next;
    this.epoch++;

    return {
      sasautosChanged: prevSasautos !== JSON.stringify(next.sasautos),
      diagnosticsChanged: prevDiagnostics !== JSON.stringify(next.diagnostics),
    };
  }
}

export const configManager = new ConfigManager();
