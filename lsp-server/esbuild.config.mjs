import { build } from "esbuild";

await build({
  entryPoints: ["src/server.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  outfile: "dist/server.js",
  external: [
    "web-tree-sitter", // WASM module -- cannot be bundled
  ],
  sourcemap: true,
  minify: false, // Keep readable for debugging
  logLevel: "info",
});
