use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

// Path to the bundled LSP server, RELATIVE to the extension's own directory.
//
// zed_extension_api 0.7.0 exposes no way to query the extension's install
// directory, and the Command struct has no cwd field. Under Zed's wasm
// runtime the usual path APIs are NOT reliable:
//   - std::env::var is documented by Zed as "not yield[ing] the expected
//     results" -- empirically LOCALAPPDATA / USERPROFILE / HOME all come back
//     empty, so any env-var-derived anchor is useless.
//   - current_exe() under WASI reflects the host runtime, not the wasm.
//   - current_dir() DOES work, but points at the per-extension npm work dir
//     (`…/extensions/work/zed-sas/`), which only holds node_modules -- not
//     the extension's own assets. Walking UP from it never reaches the server.
//
// The one reliable signal is current_dir + the on-disk Zed layout: the work
// dir's ancestors include the Zed extensions root (`…/Zed/extensions`), under
// which `installed/<id>` holds the extension's real directory (a symlink to
// the repo for a dev extension; an extracted tarball for a published one).
// So resolve_server_path walks up from current_dir and, at EACH ancestor,
// probes both the ancestor itself AND its `installed/<id>` / `work/<id>`
// siblings for the server file. When the walk reaches the Zed root, the
// `installed/zed-sas` sibling resolves the symlink and the server is found.
//
// On failure it reports every path it examined so the next failure is
// self-diagnosing.
//
// Requirements for the server to run (see lsp-server/README.md):
//   - lsp-server/dist/server.js must exist (built via `npm run build` and
//     committed -- it ships with the extension, there is no install-time build).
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
/// Walks up from `current_dir()` (the only reliable path signal under Zed's
/// wasm runtime), probing each ancestor -- and that ancestor's `installed/<id>`
/// and `work/<id>` siblings -- for the server file. This finds the server via
/// the Zed extensions root (`…/Zed/extensions/installed/zed-sas`, a symlink to
/// the repo for a dev extension) regardless of which per-extension subdir the
/// cwd happens to point at.
///
/// Returns `Err(tried)` listing every path examined so a failure is
/// self-diagnosing.
fn resolve_server_path() -> std::result::Result<String, Vec<String>> {
    let mut tried: Vec<String> = Vec::new();
    let mut seen = std::collections::HashSet::new();

    let start = std::env::current_dir().map_err(|_| {
        // current_dir itself failed -- nothing else to try.
        tried.push("<current_dir unavailable>".to_string());
        tried.clone()
    })?;

    let mut dir: Option<&std::path::Path> = Some(&start);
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

        // Resolve the bundled server. Under Zed's wasm runtime, current_dir is
        // the only reliable path signal (env vars come back empty, current_exe
        // reflects the host). It points at the per-extension npm work dir, so
        // resolve_server_path walks UP from it and probes each ancestor plus its
        // installed/<id> and work/<id> siblings -- hitting the Zed extensions
        // root, where installed/zed-sas is a symlink to the repo. On failure it
        // returns every path it examined.
        let server_abs = match resolve_server_path() {
            Ok(p) => p,
            Err(tried) => {
                return Err(format!(
                    "could not locate the bundled LSP server at {SERVER_PATH}. \
                     Searched {} location(s) by walking up from the extension working \
                     directory and probing each ancestor plus its installed/{EXTENSION_ID} \
                     and work/{EXTENSION_ID} siblings, none contained the file:\n  - {}\n\
                     Ensure dist/server.js is built (cd lsp-server && npm run build) and \
                     committed/installed alongside the extension.",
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
