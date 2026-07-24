use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

// Path to the bundled LSP server, RELATIVE to the extension's own directory.
//
// zed_extension_api 0.7.0 exposes no way to query the extension's install
// directory, and the Command struct has no cwd field. However, Zed runs every
// extension method (including language_server_command) with the process working
// directory set to the extension's own directory -- verified by Zed's official
// test-extension, which asserts current_dir().file_name() == the extension id.
// This holds for BOTH dev extensions (a junction/symlink to the repo, so cwd is
// the repo root) and published extensions (an extracted tarball). So we store a
// relative path and absolutize it at call time via std::env::current_dir().
//
// Requirements for the server to run (see lsp-server/README.md):
//   - lsp-server/dist/server.js must exist (built via `npm run build` and
//     committed -- it ships with the extension, there is no install-time build).
//   - web-tree-sitter (the one esbuild `external`) is installed on first run by
//     the guard below via zed::npm_install_package.
const SERVER_PATH: &str = "lsp-server/dist/server.js";
const WEB_TREE_SITTER_VERSION: &str = "0.26.8";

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

        // Absolutize the relative server path against the extension's directory.
        let server_abs = std::env::current_dir()
            .map_err(|e| format!("failed to resolve extension directory: {e}"))?
            .join(SERVER_PATH)
            .to_string_lossy()
            .to_string();

        Ok(zed::Command {
            command: zed::node_binary_path()?,
            args: vec![server_abs, "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
