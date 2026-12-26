/**
 * Registry for user-configured custom macros passed via `initializationOptions.customMacros`
 * or the `sas/setCustomMacros` notification (matching upstream vscode-sas-extension v1.22.0).
 */

export interface CustomMacroParameter {
  name: string;
  defaultValue?: string;
  description?: string;
}

export interface CustomMacroEntry {
  name: string;
  description?: string;
  parameters?: CustomMacroParameter[];
}

export class CustomMacroRegistry {
  private macros = new Map<string, CustomMacroEntry>();

  set(payload: unknown): void {
    this.macros.clear();
    const rawList = Array.isArray(payload)
      ? payload
      : payload && typeof payload === "object" && Array.isArray((payload as { macros?: unknown[] }).macros)
        ? (payload as { macros: unknown[] }).macros
        : [];

    for (const item of rawList) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const rawName = typeof obj.name === "string" ? obj.name.trim().replace(/^%+/, "") : "";
      if (!rawName) continue;

      const description = typeof obj.description === "string" ? obj.description : undefined;
      const rawParams = Array.isArray(obj.parameters)
        ? obj.parameters
        : Array.isArray(obj.params)
          ? obj.params
          : [];
      const parameters: CustomMacroParameter[] = [];
      for (const p of rawParams) {
        if (typeof p === "string") {
          const clean = p.trim();
          if (clean) parameters.push({ name: clean });
        } else if (p && typeof p === "object") {
          const pObj = p as Record<string, unknown>;
          const pName = typeof pObj.name === "string" ? pObj.name.trim() : "";
          if (!pName) continue;
          parameters.push({
            name: pName,
            ...(typeof pObj.defaultValue === "string" ? { defaultValue: pObj.defaultValue } : {}),
            ...(typeof pObj.description === "string" ? { description: pObj.description } : {}),
          });
        }
      }

      this.macros.set(rawName.toUpperCase(), {
        name: rawName,
        ...(description ? { description } : {}),
        ...(parameters.length > 0 ? { parameters } : {}),
      });
    }
  }

  get(name: string): CustomMacroEntry | undefined {
    return this.macros.get(name.replace(/^%+/, "").toUpperCase());
  }

  list(): CustomMacroEntry[] {
    return Array.from(this.macros.values());
  }

  clear(): void {
    this.macros.clear();
  }
}

export const customMacroRegistry = new CustomMacroRegistry();
