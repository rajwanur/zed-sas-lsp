use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

// DEV-ONLY: absolute path to the bundled LSP server.
//
// zed_extension_api 0.7.0 (the latest published version as of 2025-09) exposes
// no way for an extension to discover its own install directory at runtime --
// the Worktree type only knows the *user's project* root (via root-path), and
// the Command struct has no cwd field. Zed spawns the language server with its
// working directory set to the worktree root, so a relative server path resolves
// against whatever project the user opened (e.g. D:/Work/SAS), not the
// extension's directory -- producing "Cannot find module .../lsp-server/dist/server.js".
//
// This extension is installed as a dev extension whose install dir is a
// junction to this repo, so the path below is fixed on this machine. If the
// repo is moved/renamed or the extension is published, update this constant
// (or refactor to the language_server_installation + download_file pattern).
const SERVER_PATH: &str = "D:/Work/zed-sas-lsp/lsp-server/dist/server.js";

struct SasExtension;

impl zed::Extension for SasExtension {
    fn new() -> Self {
        Self
    }

    fn language_server_command(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        let path = worktree.which("node").ok_or("node not found in PATH")?;
        Ok(zed::Command {
            command: path,
            args: vec![SERVER_PATH.to_string(), "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
