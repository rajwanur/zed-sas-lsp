// D:\Work\MIC\lsp-server\tests\proc-options.test.ts
import { describe, it, expect } from "vitest";
import { getValidOptionsForProc, UNION_OPTIONS } from "../src/analysis/proc-options.js";

describe("proc-options loader", () => {
  it("returns COPY options including in/out/memtype", () => {
    const opts = getValidOptionsForProc("copy");
    expect(opts.has("in")).toBe(true);
    expect(opts.has("out")).toBe(true);
    expect(opts.has("memtype")).toBe(true);
  });

  it("is case-insensitive on proc name", () => {
    expect(getValidOptionsForProc("COPY")).toEqual(getValidOptionsForProc("copy"));
    expect(getValidOptionsForProc("Copy")).toEqual(getValidOptionsForProc("copy"));
  });

  it("applies overlay additions", () => {
    // Overlay should add 'lib' to DATASETS (pubsdata uses library=, real SAS header uses lib=).
    const opts = getValidOptionsForProc("datasets");
    expect(opts.has("lib")).toBe(true);
  });

  it("returns empty set for unknown proc (no false positives)", () => {
    expect(getValidOptionsForProc("totallyunknownproc")).toEqual(new Set());
  });

  it("UNION_OPTIONS is a non-empty Set of lowercase keywords", () => {
    expect(UNION_OPTIONS.size).toBeGreaterThan(100);
    for (const k of UNION_OPTIONS) expect(k).toBe(k.toLowerCase());
  });
});
