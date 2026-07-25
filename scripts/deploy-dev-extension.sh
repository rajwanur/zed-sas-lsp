#!/usr/bin/env bash
# Deploy the SAS dev extension's runtime assets into Zed's per-extension work
# directory so the language server can locate them.
#
# Problem: in newer Zed versions the extension process runs with its working
# directory set to …/extensions/work/zed-sas/ (the per-extension npm staging
# dir), which only contains node_modules -- NOT the extension's own bundled
# assets (lsp-server/dist/server.js, the grammar WASM). The Rust shim in
# src/lib.rs resolves the server path by walking up from that cwd, so the
# server + grammar must be present at …/work/zed-sas/lsp-server/.
#
# This script copies lsp-server/dist/server.js and lsp-server/grammars/*.wasm
# into the Zed work dir. Re-run it after every `npm run build` / grammar
# rebuild / `cargo build --target wasm32-wasip2`.
#
# Usage: bash scripts/deploy-dev-extension.sh
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Locate the Zed extensions dir. Default Windows layout first, then macOS/Linux.
ZED_EXT_DIR=""
for candidate in \
  "$LOCALAPPDATA/Zed/extensions" \
  "$HOME/AppData/Local/Zed/extensions" \
  "$HOME/.config/zed/extensions" \
  "$HOME/.local/share/zed/extensions"; do
  if [[ -n "${candidate:-}" && -d "$candidate/work/zed-sas" ]]; then
    ZED_EXT_DIR="$candidate"
    break
  fi
done

if [[ -z "$ZED_EXT_DIR" ]]; then
  echo "ERROR: could not find a Zed extensions/work/zed-sas directory." >&2
  echo "       Reinstall the dev extension in Zed first (it: install dev extension" >&2
  echo "       -> select this repo), then re-run this script." >&2
  exit 1
fi

WORK_DIR="$ZED_EXT_DIR/work/zed-sas"
echo "Zed work dir: $WORK_DIR"

# Copy the bundled server + grammar into the work dir.
mkdir -p "$WORK_DIR/lsp-server/dist" "$WORK_DIR/lsp-server/grammars"

if [[ -f "$REPO_ROOT/lsp-server/dist/server.js" ]]; then
  cp "$REPO_ROOT/lsp-server/dist/server.js" "$WORK_DIR/lsp-server/dist/server.js"
  echo "  copied lsp-server/dist/server.js"
else
  echo "  WARN: lsp-server/dist/server.js missing -- run 'cd lsp-server && npm run build' first" >&2
fi

if [[ -d "$REPO_ROOT/lsp-server/grammars" ]]; then
  cp "$REPO_ROOT"/lsp-server/grammars/*.wasm "$WORK_DIR/lsp-server/grammars/" 2>/dev/null && \
    echo "  copied lsp-server/grammars/*.wasm" || \
    echo "  (no grammar wasm to copy)"
fi

echo "Done. Reload Zed (or restart the SAS language server) to pick up the changes."
