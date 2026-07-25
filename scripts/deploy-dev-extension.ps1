<#
.SYNOPSIS
  Copies the built SAS LSP server assets into Zed's per-extension work directory.

.DESCRIPTION
  Zed runs the sas-language-server wasm extension inside a WASI sandbox whose
  only visible directory is the per-extension npm work dir
  (…/Zed/extensions/work/zed-sas/), which by default contains only node_modules.
  The bundled server.js, the grammar WASM, and the catalog data live in the repo
  (lsp-server/...) and are INVISIBLE to the sandbox, so the server cannot be
  located from inside the extension. This script copies those assets into the
  work dir's lsp-server/ subtree so resolve_server_path() (which resolves
  lsp-server/dist/server.js relative to current_dir) can find them.

  Run this AFTER every:
    - cd lsp-server; npm run build        (rebuilds dist/server.js)
    - grammar rebuild                     (rebuilds grammars/tree-sitter-sas.wasm)
    - cargo build --target wasm32-wasip2 --release   (rebuilds extension.wasm)

  Then reload Zed (or restart the SAS language server) to pick up the changes.

  NOTE: uses only 2-argument Join-Path calls so it runs on Windows PowerShell
  5.1 (Join-Path gained multi-arg support only in PowerShell 6+).

.PARAMETER Quick
  Skip copying the ~22 MB catalog data dir (lsp-server/src/data). Use this during
  rapid server.js iteration when you only need the server to LOAD, not full hover
  docs. Omit it for a complete deploy.

.PARAMETER WorkDir
  Override the target work dir. Defaults to the auto-detected Zed work dir.
#>

[CmdletBinding()]
param(
    [switch]$Quick,
    [string]$WorkDir
)

$ErrorActionPreference = "Stop"

# Join any number of path elements. Windows PowerShell 5.1's Join-Path only
# accepts two arguments, so fold across them.
function Join-Paths($elements) {
    $acc = [string]$elements[0]
    for ($i = 1; $i -lt $elements.Count; $i++) {
        $acc = Join-Path $acc ([string]$elements[$i])
    }
    return $acc
}

# --- Locate the repo root (this script lives in <repo>/scripts/) ---
$RepoRoot = Split-Path -Parent $PSScriptRoot
$LspServer = Join-Path $RepoRoot "lsp-server"

$ServerJs     = Join-Paths @($LspServer, "dist", "server.js")
$ServerJsMap  = Join-Paths @($LspServer, "dist", "server.js.map")
$GrammarWasm  = Join-Paths @($LspServer, "grammars", "tree-sitter-sas.wasm")

foreach ($p in @($ServerJs, $GrammarWasm)) {
    if (-not (Test-Path $p)) {
        Write-Error "Missing required asset: $p. Build it first (cd lsp-server; npm run build)."
        exit 1
    }
}

# --- Locate the Zed per-extension work dir ---
if (-not $WorkDir) {
    $Candidates = @()
    if ($env:LOCALAPPDATA) {
        $Candidates += (Join-Paths @($env:LOCALAPPDATA, "Zed", "extensions", "work", "zed-sas"))
    }
    if ($env:USERPROFILE) {
        $Candidates += (Join-Paths @($env:USERPROFILE, "AppData", "Local", "Zed", "extensions", "work", "zed-sas"))
    }
    # macOS / Linux paths (in case PowerShell Core runs there)
    if ($env:HOME) {
        $Candidates += (Join-Paths @($env:HOME, "Library", "Application Support", "Zed", "extensions", "work", "zed-sas"))
        $Xdg = if ($env:XDG_CONFIG_HOME) { $env:XDG_CONFIG_HOME } else { (Join-Path $env:HOME ".config") }
        $Candidates += (Join-Paths @($Xdg, "zed", "extensions", "work", "zed-sas"))
        $Candidates += (Join-Paths @($Xdg, "Zed", "extensions", "work", "zed-sas"))
    }
    $WorkDir = $Candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $WorkDir) {
        $msg = "Could not auto-detect the Zed work dir. Looked for: " + ($Candidates -join "; ") + ". " +
               "Reinstall the dev extension in Zed first (so Zed creates the work dir and its " +
               "node_modules), then re-run. Or pass -WorkDir <path> explicitly."
        Write-Error $msg
        exit 1
    }
}

Write-Host "Repo source:  $LspServer" -ForegroundColor Cyan
Write-Host "Zed work dir: $WorkDir" -ForegroundColor Cyan
Write-Host ""

# --- Copy a single asset into a relative destination under the work dir ---
function Copy-Asset($src, $relDest) {
    $dest = Join-Paths @($WorkDir, $relDest)
    $destParent = Split-Path -Parent $dest
    if (-not (Test-Path $destParent)) { New-Item -ItemType Directory -Force -Path $destParent | Out-Null }
    Copy-Item -LiteralPath $src -Destination $dest -Force
    Write-Host "  copied $relDest" -ForegroundColor Green
}

Write-Host "Deploying server + grammar:" -ForegroundColor Yellow
Copy-Asset $ServerJs    "lsp-server/dist/server.js"
if (Test-Path $ServerJsMap) { Copy-Asset $ServerJsMap "lsp-server/dist/server.js.map" }
Copy-Asset $GrammarWasm "lsp-server/grammars/tree-sitter-sas.wasm"

if ($Quick) {
    Write-Host ""
    Write-Host "Skipping catalog data (-Quick). Hover/completion docs will be empty." -ForegroundColor DarkYellow
} else {
    Write-Host ""
    Write-Host "Deploying catalog data (~22 MB, this takes a moment):" -ForegroundColor Yellow
    $DataSrc  = Join-Paths @($LspServer, "src", "data")
    $DataDest = Join-Paths @($WorkDir, "lsp-server", "src", "data")
    if (Test-Path $DataDest) { Remove-Item -Recurse -Force $DataDest }
    Copy-Item -Recurse -LiteralPath $DataSrc -Destination $DataDest -Force
    Write-Host "  copied src/data (server-data + pubsdata)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done. Reload Zed (or restart the SAS language server) to pick up changes." -ForegroundColor Cyan
