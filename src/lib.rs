use zed_extension_api as zed;
use zed::{LanguageServerId, Result, Worktree};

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
        let server_path = "lsp-server/dist/server.js";
        Ok(zed::Command {
            command: path,
            args: vec![server_path.to_string(), "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
