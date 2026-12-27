import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const LSP_DIR = path.join(REPO_ROOT, "lsp-server");

function parseOutArg(argv) {
  let outPath = path.join(REPO_ROOT, "sas-lsp-server.tar.gz");
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out") {
      if (!argv[i + 1]) {
        throw new Error("--out requires a file path argument");
      }
      outPath = path.resolve(argv[i + 1]);
      i++;
    } else if (argv[i].startsWith("--out=")) {
      outPath = path.resolve(argv[i].slice("--out=".length));
    } else {
      throw new Error(`Unknown argument: ${argv[i]}`);
    }
  }
  return outPath;
}

function assertFile(filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new Error(`Required file missing: ${filePath}`);
  }
}

function assertDir(dirPath) {
  if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
    throw new Error(`Required directory missing: ${dirPath}`);
  }
}

function collectFilesRecursive(dirPath, archivePrefix, entries) {
  const items = fs.readdirSync(dirPath, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const item of items) {
    const fullPath = path.join(dirPath, item.name);
    const archivePath = `${archivePrefix}/${item.name}`;
    if (item.isDirectory()) {
      collectFilesRecursive(fullPath, archivePath, entries);
    } else if (item.isFile()) {
      entries.push({ archivePath, data: fs.readFileSync(fullPath) });
    }
  }
}

function splitUstarPath(archivePath) {
  const clean = archivePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const totalBytes = Buffer.byteLength(clean, "utf8");
  if (totalBytes <= 100) {
    return { name: clean, prefix: "" };
  }
  // Find the rightmost '/' where prefix <= 155 bytes and name <= 100 bytes.
  let splitIdx = clean.lastIndexOf("/");
  while (splitIdx > 0) {
    const prefix = clean.slice(0, splitIdx);
    const name = clean.slice(splitIdx + 1);
    if (
      Buffer.byteLength(prefix, "utf8") <= 155 &&
      Buffer.byteLength(name, "utf8") <= 100
    ) {
      return { name, prefix };
    }
    splitIdx = clean.lastIndexOf("/", splitIdx - 1);
  }
  throw new Error(
    `Archive path exceeds POSIX ustar limits (155 prefix + 100 name): ${clean}`
  );
}

function writeAscii(buf, offset, length, str) {
  const bytes = Buffer.from(str, "utf8");
  if (bytes.length > length) {
    throw new Error(`Field overflow at offset ${offset}: ${str}`);
  }
  bytes.copy(buf, offset);
}

function createTarHeader(archivePath, size, mtimeSec) {
  const { name, prefix } = splitUstarPath(archivePath);
  const header = Buffer.alloc(512, 0);

  writeAscii(header, 0, 100, name);
  writeAscii(header, 100, 8, "0000644\0");
  writeAscii(header, 108, 8, "0000000\0");
  writeAscii(header, 116, 8, "0000000\0");
  writeAscii(header, 124, 12, `${size.toString(8).padStart(11, "0")}\0`);
  writeAscii(header, 136, 12, `${mtimeSec.toString(8).padStart(11, "0")}\0`);
  header.fill(0x20, 148, 156); // checksum placeholder (8 spaces)
  writeAscii(header, 156, 1, "0"); // regular file
  writeAscii(header, 257, 6, "ustar\0");
  writeAscii(header, 263, 2, "00");
  if (prefix) {
    writeAscii(header, 345, 155, prefix);
  }

  let checksum = 0;
  for (let i = 0; i < 512; i++) {
    checksum += header[i];
  }
  writeAscii(header, 148, 8, `${checksum.toString(8).padStart(6, "0")}\0 `);
  return header;
}

function buildTarGz(entries) {
  const mtimeSec = Math.floor(Date.now() / 1000);
  const chunks = [];
  for (const entry of entries) {
    chunks.push(createTarHeader(entry.archivePath, entry.data.length, mtimeSec));
    chunks.push(entry.data);
    const remainder = entry.data.length % 512;
    if (remainder !== 0) {
      chunks.push(Buffer.alloc(512 - remainder, 0));
    }
  }
  // Two 512-byte zero blocks terminate a tar archive.
  chunks.push(Buffer.alloc(1024, 0));
  return zlib.gzipSync(Buffer.concat(chunks), { level: 9 });
}

function main() {
  const outPath = parseOutArg(process.argv.slice(2));
  const pkgPath = path.join(LSP_DIR, "package.json");
  assertFile(pkgPath);
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

  const serverJs = path.join(LSP_DIR, "dist", "server.js");
  const grammarWasm = path.join(LSP_DIR, "grammars", "tree-sitter-sas.wasm");
  const dataDir = path.join(LSP_DIR, "src", "data");
  const webTreeSitterDir = path.join(LSP_DIR, "node_modules", "web-tree-sitter");

  assertFile(serverJs);
  assertFile(grammarWasm);
  assertDir(path.join(dataDir, "server-data"));
  assertDir(path.join(dataDir, "pubsdata"));
  assertFile(path.join(dataDir, "proc-options.generated.json"));
  assertFile(path.join(dataDir, "proc-options-overlay.json"));
  assertFile(path.join(dataDir, "procedures-overlay.json"));
  assertFile(path.join(dataDir, "extensions-overlay.json"));
  assertFile(path.join(dataDir, "iml-catalog.json"));
  assertFile(path.join(dataDir, "ods-suboptions-overlay.json"));
  assertFile(path.join(dataDir, "LICENSE.apache"));
  assertFile(path.join(dataDir, "README.md"));
  assertDir(webTreeSitterDir);

  for (const wtsFile of [
    "package.json",
    "web-tree-sitter.js",
    "web-tree-sitter.wasm",
    "LICENSE",
  ]) {
    assertFile(path.join(webTreeSitterDir, wtsFile));
  }

  const runtimePkg = {
    name: pkg.name ?? "sas-lsp-server",
    version: pkg.version ?? "0.1.0",
    type: "module",
    main: "dist/server.js",
    license: pkg.license ?? "MIT",
  };

  const entries = [
    {
      archivePath: "package.json",
      data: Buffer.from(`${JSON.stringify(runtimePkg, null, 2)}\n`, "utf8"),
    },
    {
      archivePath: "dist/server.js",
      data: fs.readFileSync(serverJs),
    },
    {
      archivePath: "grammars/tree-sitter-sas.wasm",
      data: fs.readFileSync(grammarWasm),
    },
    {
      archivePath: "src/data/proc-options.generated.json",
      data: fs.readFileSync(path.join(dataDir, "proc-options.generated.json")),
    },
    {
      archivePath: "src/data/proc-options-overlay.json",
      data: fs.readFileSync(path.join(dataDir, "proc-options-overlay.json")),
    },
    {
      archivePath: "src/data/procedures-overlay.json",
      data: fs.readFileSync(path.join(dataDir, "procedures-overlay.json")),
    },
    {
      archivePath: "src/data/extensions-overlay.json",
      data: fs.readFileSync(path.join(dataDir, "extensions-overlay.json")),
    },
    {
      archivePath: "src/data/iml-catalog.json",
      data: fs.readFileSync(path.join(dataDir, "iml-catalog.json")),
    },
    {
      archivePath: "src/data/ods-suboptions-overlay.json",
      data: fs.readFileSync(path.join(dataDir, "ods-suboptions-overlay.json")),
    },
    {
      archivePath: "src/data/LICENSE.apache",
      data: fs.readFileSync(path.join(dataDir, "LICENSE.apache")),
    },
    {
      archivePath: "src/data/README.md",
      data: fs.readFileSync(path.join(dataDir, "README.md")),
    },
  ];

  collectFilesRecursive(path.join(dataDir, "server-data"), "src/data/server-data", entries);
  collectFilesRecursive(path.join(dataDir, "pubsdata"), "src/data/pubsdata", entries);

  for (const wtsFile of [
    "package.json",
    "web-tree-sitter.js",
    "web-tree-sitter.wasm",
    "LICENSE",
  ]) {
    entries.push({
      archivePath: `node_modules/web-tree-sitter/${wtsFile}`,
      data: fs.readFileSync(path.join(webTreeSitterDir, wtsFile)),
    });
  }

  entries.sort((a, b) => a.archivePath.localeCompare(b.archivePath));
  const archive = buildTarGz(entries);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, archive);
  console.log(
    `Packaged ${entries.length} files into ${outPath} (${archive.length} bytes)`
  );
}

main();
