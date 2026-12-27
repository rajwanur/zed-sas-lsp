import { describe, it, expect } from "vitest";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_JS = path.resolve(__dirname, "../dist/server.js");

class LspClient {
  private proc;
  private buffer = Buffer.alloc(0);
  private nextId = 1;
  private pending = new Map<number, (msg: any) => void>();

  constructor() {
    this.proc = spawn("node", [SERVER_JS, "--stdio"], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.proc.stdout.on("data", (chunk: Buffer) => {
      this.buffer = Buffer.concat([this.buffer, chunk]);
      this.drain();
    });
  }

  private drain() {
    while (true) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;
      const header = this.buffer.slice(0, headerEnd).toString("ascii");
      const m = header.match(/Content-Length:\s*(\d+)/i);
      if (!m) return;
      const len = Number.parseInt(m[1], 10);
      const total = headerEnd + 4 + len;
      if (this.buffer.length < total) return;
      const body = this.buffer.slice(headerEnd + 4, total).toString("utf8");
      this.buffer = this.buffer.slice(total);
      const msg = JSON.parse(body);
      if (typeof msg.id === "number" && this.pending.has(msg.id)) {
        const cb = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        cb(msg);
      }
    }
  }

  request(method: string, params: unknown): Promise<any> {
    const id = this.nextId++;
    const payload = JSON.stringify({ jsonrpc: "2.0", id, method, params });
    const frame = `Content-Length: ${Buffer.byteLength(payload, "utf8")}\r\n\r\n${payload}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Timeout waiting for ${method}`));
      }, 10000);
      this.pending.set(id, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      this.proc.stdin.write(frame);
    });
  }

  notify(method: string, params: unknown): void {
    const payload = JSON.stringify({ jsonrpc: "2.0", method, params });
    this.proc.stdin.write(`Content-Length: ${Buffer.byteLength(payload, "utf8")}\r\n\r\n${payload}`);
  }

  async close() {
    this.proc.kill();
  }
}

describe("E2E stdio JSON-RPC against dist/server.js", () => {
  it("negotiates utf-16, exposes all v0.4.0 capabilities, and serves requests end-to-end", async () => {
    const client = new LspClient();
    try {
      const init = await client.request("initialize", {
        processId: null,
        rootUri: null,
        capabilities: {
          general: { positionEncodings: ["utf-8", "utf-16"] },
          textDocument: {
            diagnostic: { dynamicRegistration: false },
            completion: { completionItem: { snippetSupport: true } },
          },
        },
      });
      const caps = init.result.capabilities;
      expect(caps.positionEncoding).toBe("utf-16");
      expect(caps.inlayHintProvider).toBe(true);
      expect(caps.linkedEditingRangeProvider).toBe(true);
      expect(caps.callHierarchyProvider).toBe(true);
      expect(caps.selectionRangeProvider).toBe(true);
      expect(caps.colorProvider).toBe(true);
      expect(caps.diagnosticProvider).toEqual({
        interFileDependencies: true,
        workspaceDiagnostics: true,
      });
      expect(caps.semanticTokensProvider.full).toEqual({ delta: true });
      expect(caps.semanticTokensProvider.range).toBe(true);

      client.notify("initialized", {});

      const uri = "file:///e2e.sas";
      const text = [
        "%macro greet(who);",
        "  %put &who;",
        "%mend greet;",
        "/* µ± */ %greet(world);",
        "data work.out;",
        "  x = substr('abcdef', 2, 3);",
        "run;",
      ].join("\n");
      client.notify("textDocument/didOpen", {
        textDocument: { uri, languageId: "sas", version: 1, text },
      });

      const diag1 = await client.request("textDocument/diagnostic", { textDocument: { uri } });
      expect(diag1.result.kind).toBe("full");
      expect(diag1.result.items).toHaveLength(0);

      const diag2 = await client.request("textDocument/diagnostic", {
        textDocument: { uri },
        previousResultId: diag1.result.resultId,
      });
      expect(diag2.result.kind).toBe("unchanged");

      const linked = await client.request("textDocument/linkedEditingRange", {
        textDocument: { uri },
        position: { line: 0, character: 9 },
      });
      expect(linked.result.ranges).toHaveLength(2);

      const hints = await client.request("textDocument/inlayHint", {
        textDocument: { uri },
        range: { start: { line: 0, character: 0 }, end: { line: 6, character: 0 } },
      });
      expect(hints.result.some((h: any) => h.label === "who:")).toBe(true);

      const semFull = await client.request("textDocument/semanticTokens/full", {
        textDocument: { uri },
      });
      expect(semFull.result.data.length).toBeGreaterThan(0);

      const semDelta = await client.request("textDocument/semanticTokens/full/delta", {
        textDocument: { uri },
        previousResultId: semFull.result.resultId,
      });
      expect(semDelta.result.edits).toHaveLength(0);

      const comp = await client.request("textDocument/completion", {
        textDocument: { uri },
        position: { line: 6, character: 0 },
      });
      expect(Array.isArray(comp.result.items)).toBe(true);

      // Incremental edit + shutdown
      client.notify("textDocument/didChange", {
        textDocument: { uri, version: 2 },
        contentChanges: [
          {
            range: { start: { line: 5, character: 14 }, end: { line: 5, character: 20 } },
            text: "ABCDEF",
          },
        ],
      });
      const hover = await client.request("textDocument/hover", {
        textDocument: { uri },
        position: { line: 5, character: 8 },
      });
      expect(hover.result.contents.value).toContain("SUBSTR");

      const shut = await client.request("shutdown", null);
      expect(shut.result).toBeNull();
      client.notify("exit", null);
    } finally {
      await client.close();
    }
  });
});
