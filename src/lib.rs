use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

// Path to the bundled LSP server, RELATIVE to the extension's own directory.
//
// zed_extension_api 0.7.0 exposes no way to query the extension's install
// directory, and the Command struct has no cwd field. Worse, none of the
// usual process-level path APIs are reliable under Zed's wasm runtime:
//   - std::env::var is documented by Zed as "not yield[ing] the expected
//     results" for wasm extensions.
//   - current_dir() typically points at the per-extension npm work dir
//     (`…/extensions/work/zed-sas/`), which only holds node_modules -- not
//     the extension's own assets.
//   - current_exe() under WASI reflects the host runtime, not the wasm.
//
// The one thing that IS stable across install modes is the on-disk layout:
// the extension's own directory always contains extension.toml and (for a
// dev extension) a symlink to the repo that holds lsp-server/dist/server.js.
// So `resolve_server_path` searches a broad set of candidate anchors --
// current_exe, current_dir, and the standard Zed extension roots derived
// from LOCALAPPDATA / XDG / HOME -- walking each up to the filesystem root,
// and returns the first ancestor that actually contains the server file.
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

/// Standard Zed per-user extension roots, derived from the platform's usual
/// env vars. Zed places dev/installed extensions under `<root>/installed/<id>`
/// and npm staging under `<root>/work/<id>`. Returning these lets the search
/// reach the extension even when current_exe/current_dir both miss.
fn zed_extension_roots() -> Vec<std::path::PathBuf> {
    let mut roots = Vec::new();

    // Windows: %LOCALAPPDATA%\Zed\extensions
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        roots.push(std::path::PathBuf::from(&local).join("Zed").join("extensions"));
        // Also accept the roaming AppData variant just in case.
        roots.push(std::path::PathBuf::from(local));
    }
    if let Ok(home) = std::env::var("USERPROFILE") {
        roots.push(
            std::path::PathBuf::from(&home)
                .join("AppData")
                .join("Local")
                .join("Zed")
                .join("extensions"),
        );
    }

    // macOS: ~/Library/Application Support/Zed/extensions
    if let Ok(home) = std::env::var("HOME") {
        let h = std::path::PathBuf::from(&home);
        roots.push(
            h.join("Library")
                .join("Application Support")
                .join("Zed")
                .join("extensions"),
        );
        // Linux: $XDG_CONFIG_HOME/zed/extensions or ~/.config/zed/extensions
        let xdg = std::env::var("XDG_CONFIG_HOME")
            .map(std::path::PathBuf::from)
            .unwrap_or_else(|_| h.join(".config"));
        roots.push(xdg.join("zed").join("extensions"));
        roots.push(xdg.join("Zed").join("extensions"));
    }

    roots
}

/// Resolve the absolute path to the bundled LSP server (`lsp-server/dist/server.js`).
///
/// Returns `Ok(path)` for the first filesystem location that actually contains
/// the server file, or `Err(tried)` listing every directory examined so the
/// failure mode is self-diagnosing. Anchors searched (each walked up to the
/// filesystem root): current_exe's parent, current_dir, and for each Zed
/// extension root its `installed/<id>` and `work/<id>` subdirectories.
fn resolve_server_path() -> std::result::Result<String, Vec<String>> {
    // Build the ordered list of search anchors.
    let mut anchors: Vec<std::path::PathBuf> = Vec::new();
    if let Ok(exe) = std::env::current_exe() {
        if let Some(parent) = exe.parent() {
            anchors.push(parent.to_path_buf());
        }
    }
    if let Ok(cwd) = std::env::current_dir() {
        anchors.push(cwd);
    }
    for root in zed_extension_roots() {
        anchors.push(root.join("installed").join(EXTENSION_ID));
        anchors.push(root.join("work").join(EXTENSION_ID));
        anchors.push(root);
    }

    let mut tried: Vec<String> = Vec::new();
    let mut seen = std::collections::HashSet::new();
    for start in &anchors {
        let mut dir: Option<&std::path::Path> = Some(start.as_path());
        while let Some(candidate) = dir {
            if seen.insert(candidate.to_path_buf()) {
                let server_file = candidate.join(SERVER_PATH);
                let display = server_file.to_string_lossy().to_string();
                if server_file.is_file() {
                    return Ok(display);
                }
                tried.push(display);
            }
            dir = candidate.parent();
        }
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

        // Resolve the bundled server. None of current_exe / current_dir / env
        // vars are fully reliable under Zed's wasm runtime, so resolve_server_path
        // searches current_exe's parent, current_dir, and the standard Zed
        // extension roots (installed/<id>, work/<id>), walking each up to the
        // filesystem root. On failure it returns every path it examined.
        let server_abs = match resolve_server_path() {
            Ok(p) => p,
            Err(tried) => {
                return Err(format!(
                    "could not locate the bundled LSP server at {SERVER_PATH}. \
                     Searched {} location(s) (current_exe parent, current_dir, and the \
                     standard Zed extension roots), none contained the file:\n  - {}\n\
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
