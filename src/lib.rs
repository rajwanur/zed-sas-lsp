use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

// Path to the bundled LSP server, RELATIVE to the extension's own directory.
//
// zed_extension_api 0.7.0 exposes no way to query the extension's install
// directory, and the Command struct has no cwd field. The extension process's
// working directory varies by Zed version and install mode:
//   - dev extension (junction/symlink to the repo): cwd == repo root, where
//     extension.toml + lsp-server/ live.
//   - dev extension (newer Zed): cwd == the per-extension npm work dir
//     (…/extensions/work/<id>/), which only contains node_modules.
//   - published extension: cwd == the extracted tarball root.
//
// To stay robust across these, `resolve_server_path` checks the cwd and walks
// up its ancestors looking for the nearest directory containing
// `lsp-server/dist/server.js`.
//
// Requirements for the server to run (see lsp-server/README.md):
//   - lsp-server/dist/server.js must exist (built via `npm run build` and
//     committed -- it ships with the extension, there is no install-time build).
//   - web-tree-sitter (the one esbuild `external`) is installed on first run by
//     the guard below via zed::npm_install_package.
const SERVER_PATH: &str = "lsp-server/dist/server.js";
const WEB_TREE_SITTER_VERSION: &str = "0.26.8";

/// Resolve the absolute path to the bundled LSP server (`lsp-server/dist/server.js`).
///
/// The extension process's working directory is not reliably the extension
/// source root: in some Zed versions / install modes it is the per-extension
/// npm work dir (`…/extensions/work/<id>/`) which only holds `node_modules`,
/// not the extension's own assets. Walk up from the cwd looking for the first
/// ancestor that contains the server file, and also accept the cwd itself.
fn resolve_server_path() -> Option<String> {
    let cwd = std::env::current_dir().ok()?;
    let mut dir: Option<&std::path::Path> = Some(&cwd);
    while let Some(candidate) = dir {
        let server_file = candidate.join(SERVER_PATH);
        if server_file.is_file() {
            return Some(server_file.to_string_lossy().to_string());
        }
        dir = candidate.parent();
    }
    None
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

        // Resolve the bundled server. The extension process's cwd varies by Zed
        // version and install mode (repo root, per-extension npm work dir, or
        // extracted tarball). `resolve_server_path` walks up from the cwd to find
        // the nearest ancestor containing the server file.
        let server_abs = resolve_server_path().ok_or_else(|| {
            format!(
                "could not locate the bundled LSP server at {SERVER_PATH} starting from the \
                 extension working directory. Ensure dist/server.js is built \
                 (cd lsp-server && npm run build) and committed/installed alongside the extension."
            )
        })?;

        Ok(zed::Command {
            command: zed::node_binary_path()?,
            args: vec![server_abs, "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
