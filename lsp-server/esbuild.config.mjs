import { build } from "esbuild";

// Banner that defines `require` in the ESM output.
//
// vscode-languageserver (and its transitive deps) are CommonJS and call
// require("node:util"), require("path"), etc. When esbuild bundles CJS into
// our ESM output (format: "esm"), it rewrites those calls to a __require2
// shim that throws "Dynamic require of X is not supported" under Node's ESM
// loader (package.json has "type": "module", so dist/server.js is ESM).
//
// We can't switch to format: "cjs" because src/server.ts uses import.meta.url
// (ESM-only) to derive __dirname for the grammar WASM path. The canonical fix
// is to provide a real require() via createRequire at the top of the bundle.
const createRequireBanner = `import { createRequire as __createRequire } from "node:module";
const require = __createRequire(import.meta.url);`;

await build({
  entryPoints: ["src/server.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  outfile: "dist/server.js",
  banner: {
    js: createRequireBanner,
  },
  external: [
    "web-tree-sitter", // WASM module -- cannot be bundled
  ],
  sourcemap: true,
  minify: false, // Keep readable for debugging
  logLevel: "info",
});
