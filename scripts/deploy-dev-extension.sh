#!/usr/bin/env bash
#
# Copies the built SAS LSP server assets into Zed's per-extension work directory.
#
# Zed runs the sas-language-server wasm extension inside a WASI sandbox whose
# only visible directory is the per-extension npm work dir
# (…/Zed/extensions/work/zed-sas/), which by default contains only node_modules.
# The bundled server.js, the grammar WASM, and the catalog data live in the repo
# (lsp-server/...) and are INVISIBLE to the sandbox, so the server cannot be
# located from inside the extension. This script copies those assets into the
# work dir's lsp-server/ subtree so resolve_server_path() (which resolves
# lsp-server/dist/server.js relative to current_dir) can find them.
#
# Run this AFTER every:
#   - cd lsp-server && npm run build                 (rebuilds dist/server.js)
#   - grammar rebuild                                (rebuilds grammars/*.wasm)
#   - cargo build --target wasm32-wasip2 --release   (rebuilds extension.wasm)
#
# Then reload Zed (or restart the SAS language server) to pick up the changes.
#
# Usage:
#   bash scripts/deploy-dev-extension.sh            # full deploy (with data)
#   bash scripts/deploy-dev-extension.sh --quick    # skip ~22 MB catalog data
#   bash scripts/deploy-dev-extension.sh --work-dir /path/to/work/zed-sas

set -euo pipefail

QUICK=0
WORK_DIR=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --quick|-q) QUICK=1; shift ;;
    --work-dir) WORK_DIR="$2"; shift 2 ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LSP_SERVER="$REPO_ROOT/lsp-server"

for required in \
  "$LSP_SERVER/dist/server.js" \
  "$LSP_SERVER/grammars/tree-sitter-sas.wasm"; do
  [[ -f "$required" ]] || { echo "Missing required asset: $required" >&2; \
    echo "Build it first (cd lsp-server && npm run build)." >&2; exit 1; }
done

# Locate the Zed per-extension work dir.
if [[ -z "$WORK_DIR" ]]; then
  candidates=()
  [[ -n "${LOCALAPPDATA:-}" ]] && candidates+=("$LOCALAPPDATA/Zed/extensions/work/zed-sas")
  [[ -n "${USERPROFILE:-}" ]] && candidates+=("$USERPROFILE/AppData/Local/Zed/extensions/work/zed-sas")
  if [[ -n "${HOME:-}" ]]; then
    candidates+=("$HOME/Library/Application Support/Zed/extensions/work/zed-sas")
    XDG="${XDG_CONFIG_HOME:-$HOME/.config}"
    candidates+=("$XDG/zed/extensions/work/zed-sas")
    candidates+=("$XDG/Zed/extensions/work/zed-sas")
  fi
  for c in "${candidates[@]}"; do
    if [[ -d "$c" ]]; then WORK_DIR="$c"; break; fi
  done
  if [[ -z "$WORK_DIR" ]]; then
    echo "Could not auto-detect the Zed work dir. Looked for:" >&2
    printf '  %s\n' "${candidates[@]}" >&2
    echo "Reinstall the dev extension in Zed first, then re-run." >&2
    echo "Or pass --work-dir <path>." >&2
    exit 1
  fi
fi

echo "Repo source:  $LSP_SERVER"
echo "Zed work dir: $WORK_DIR"
echo ""

copy_asset() {
  local src="$1" rel_dest="$2"
  local dest="$WORK_DIR/$rel_dest"
  mkdir -p "$(dirname "$dest")"
  cp -f "$src" "$dest"
  echo "  copied $rel_dest"
}

echo "Deploying server + grammar:"
copy_asset "$LSP_SERVER/dist/server.js"                    "lsp-server/dist/server.js"
[[ -f "$LSP_SERVER/dist/server.js.map" ]] && \
  copy_asset "$LSP_SERVER/dist/server.js.map"              "lsp-server/dist/server.js.map"
copy_asset "$LSP_SERVER/grammars/tree-sitter-sas.wasm"     "lsp-server/grammars/tree-sitter-sas.wasm"

if [[ "$QUICK" -eq 1 ]]; then
  echo
  echo "Skipping catalog data (--quick). Hover/completion docs will be empty."
else
  echo
  echo "Deploying catalog data (~22 MB, this takes a moment):"
  rm -rf "$WORK_DIR/lsp-server/src/data"
  mkdir -p "$WORK_DIR/lsp-server/src"
  cp -R "$LSP_SERVER/src/data" "$WORK_DIR/lsp-server/src/data"
  echo "  copied src/data (server-data + pubsdata)"
fi

echo
echo "Done. Reload Zed (or restart the SAS language server) to pick up changes."
