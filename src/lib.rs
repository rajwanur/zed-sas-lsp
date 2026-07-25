use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

// Path to the bundled LSP server, RELATIVE to the extension's working
// directory (the only directory the WASI sandbox can actually see).
//
// zed_extension_api 0.7.0 exposes no way to query the extension's install
// directory, and the Command struct has no cwd field. Under Zed's wasm
// runtime the filesystem is SANDBOXED to a preopened directory -- the
// per-extension npm work dir (`…/extensions/work/zed-sas/`). Empirically:
//   - std::env::var comes back empty (LOCALAPPDATA / HOME / etc. all blank),
//     so env-var-derived anchors are useless.
//   - current_exe() under WASI reflects the host runtime, not the wasm.
//   - current_dir() DOES work and points at the work dir, BUT the sandbox
//     hides everything outside it: Path::is_file() returns false for files
//     that genuinely exist on the real filesystem (e.g. the `installed/zed-sas`
//     symlink sibling, or the repo at D:\Work\zed-sas-lsp). A walk-up search
//     therefore cannot reach the server even when the path is correct.
//   - There is no read/copy API in zed_extension_api 0.7.0, so the extension
//     cannot relocate assets into the work dir at runtime.
//
// The only reliable layout is therefore: the built `lsp-server/dist/server.js`
// and grammar WASM are COPIED INTO the work dir (by the deploy script,
// scripts/deploy-dev-extension.{ps1,sh}, run after every rebuild), and
// resolve_server_path resolves SERVER_PATH relative to current_dir -- which is
// always inside the sandbox. The walk-up + installed/<id>/work/<id> sibling
// probe is kept as a fallback for published-extension mode (extracted tarball,
// where the cwd IS the extension root and the whole tree is preopened).
//
// Requirements for the server to run (see lsp-server/README.md):
//   - lsp-server/dist/server.js must be built (cd lsp-server && npm run build).
//   - For a DEV extension, also run scripts/deploy-dev-extension.{ps1,sh} to
//     copy server.js + the grammar WASM into Zed's work dir.
//   - web-tree-sitter (the one esbuild `external`) is installed on first run by
//     the guard below via zed::npm_install_package.
const SERVER_PATH: &str = "lsp-server/dist/server.js";
const EXTENSION_ID: &str = "zed-sas";
const WEB_TREE_SITTER_VERSION: &str = "0.26.8";

/// Probe `dir` and its `installed/<id>` / `work/<id>` siblings for the server
/// file. Returns the first hit. `tried` accumulates every path examined (for
/// the failure diagnostic). `seen` dedupes across the whole search.
fn probe_dir(
    dir: &std::path::Path,
    tried: &mut Vec<String>,
    seen: &mut std::collections::HashSet<std::path::PathBuf>,
) -> Option<String> {
    // The directory itself (handles cwd == extension root, e.g. published ext).
    let candidates = [
        dir.to_path_buf(),
        dir.join("installed").join(EXTENSION_ID),
        dir.join("work").join(EXTENSION_ID),
    ];
    for candidate in candidates {
        if !seen.insert(candidate.clone()) {
            continue;
        }
        let server_file = candidate.join(SERVER_PATH);
        let display = server_file.to_string_lossy().to_string();
        if server_file.is_file() {
            return Some(display);
        }
        tried.push(display);
    }
    None
}

/// Resolve the absolute path to the bundled LSP server (`lsp-server/dist/server.js`).
///
/// Primary: resolve SERVER_PATH relative to `current_dir()` (the work dir). This
/// is the only location visible inside the WASI sandbox for a dev extension, so
/// the deploy script must copy the built server.js + grammar WASM there.
/// Fallback: walk up from current_dir probing each ancestor and its
/// `installed/<id>` / `work/<id>` siblings (for published-extension mode where
/// the cwd is the extension root and the whole tree is preopened).
///
/// Returns `Err(tried)` listing every path examined so a failure is
/// self-diagnosing.
fn resolve_server_path() -> std::result::Result<String, Vec<String>> {
    let mut tried: Vec<String> = Vec::new();
    let mut seen = std::collections::HashSet::new();

    let start = std::env::current_dir().map_err(|_| {
        tried.push("<current_dir unavailable>".to_string());
        tried.clone()
    })?;

    // Primary: cwd-relative (in-sandbox). The deploy script ensures this exists.
    if let Some(hit) = probe_dir(&start, &mut tried, &mut seen) {
        return Ok(hit);
    }

    // Fallback: walk up probing ancestors + siblings (published-tarball mode).
    let mut dir: Option<&std::path::Path> = start.parent();
    while let Some(candidate) = dir {
        if let Some(hit) = probe_dir(candidate, &mut tried, &mut seen) {
            return Ok(hit);
        }
        dir = candidate.parent();
    }
    Err(tried)
}

struct SasExtension;

impl zed::Extension for SasExtension {
    fn new() -> Self {
        Self
    }

    fn language_server_command(
        &mut self,
        _language_server_id: &LanguageServerId,
        _worktree: &Worktree,
    ) -> Result<zed::Command> {
        // web-tree-sitter is marked `external` in esbuild.config.mjs (it loads
        // its own WASM and cannot be bundled), so it must be resolvable from the
        // extension's node_modules at runtime. Install it on first run; this is
        // a no-op when already present. Mirrors the official html extension's
        // server_script_path() pattern.
        if zed::npm_package_installed_version("web-tree-sitter")?.is_none() {
            zed::npm_install_package("web-tree-sitter", WEB_TREE_SITTER_VERSION)?;
        }

        // Resolve the bundled server. The WASI sandbox only exposes the
        // per-extension npm work dir (current_dir), so the built server.js +
        // grammar WASM must be COPIED into that work dir by
        // scripts/deploy-dev-extension.{ps1,sh} (run after every rebuild).
        // resolve_server_path then resolves SERVER_PATH relative to current_dir
        // (in-sandbox), with a walk-up fallback for published-extension mode.
        // On failure it returns every path it examined.
        let server_abs = match resolve_server_path() {
            Ok(p) => p,
            Err(tried) => {
                return Err(format!(
                    "could not locate the bundled LSP server at {SERVER_PATH}. \
                     Searched {} location(s) (current_dir-relative first, then walking up \
                     probing each ancestor plus its installed/{EXTENSION_ID} and \
                     work/{EXTENSION_ID} siblings), none were readable -- none contained the \
                     file:\n  - {}\n\
                     For a DEV extension, run scripts/deploy-dev-extension.ps1 (Windows) or \
                     scripts/deploy-dev-extension.sh (macOS/Linux) to copy the built server.js \
                     + grammar WASM into Zed's work dir, then reload Zed. The WASI sandbox only \
                     exposes the per-extension npm work dir, so assets must be deployed there.",
                    tried.len(),
                    tried.join("\n  - ")
                ));
            }
        };

        Ok(zed::Command {
            command: zed::node_binary_path()?,
            args: vec![server_abs, "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
