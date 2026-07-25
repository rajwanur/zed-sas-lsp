use std::path::PathBuf;
use zed_extension_api as zed;
use zed::{EnvVars, LanguageServerId, Result, Worktree};

// The SAS LSP server is delivered to Zed as an npm package (`sas-lsp-server`)
// installed from a LOCAL TARBALL into the extension's `node_modules`. This
// mirrors Zed's official HTML extension, which installs its JS server from npm
// into node_modules and references it there.
//
// WHY A LOCAL TARBALL (and not a manual file copy, or a public npm publish):
// Zed runs the wasm extension inside a WASI sandbox whose only visible
// directory is the per-extension npm work dir (`…/extensions/work/zed-sas/`).
//   - Manually copying server.js into the work dir does NOT survive: Zed wipes
//     the work dir (except node_modules) on every reinstall.
//   - `node_modules` is the only durable location, and `npm_install_package` is
//     the only API that writes there.
//   - `npm_install_package` takes (name, version); empirically a `file:` URL as
//     the name installs a local tarball. The tarball lives in the repo and is
//     referenced by ABSOLUTE path (the host npm process runs outside the WASI
//     sandbox and can read the real filesystem).
//
// The repo path is derived from the Worktree's REAL shell environment (not the
// sandboxed std::env, which returns empty under wasm): LOCALAPPDATA / HOME /
// etc. → Zed extensions root → `installed/zed-sas`, which is a symlink to the
// repo for a dev extension.

const PACKAGE_NAME: &str = "sas-lsp-server";
const PACKAGE_VERSION: &str = "0.1.0";
const EXTENSION_ID: &str = "zed-sas";

// Where the installed server lives inside the work dir's node_modules.
const SERVER_PATH: &str = "node_modules/sas-lsp-server/dist/server.js";
// Where the tarball is expected to live in the repo, relative to the repo root.
const TARBALL_REL: &str = "lsp-server/sas-lsp-server-0.1.0.tgz";

/// Look up a key in an EnvVars (which is a Vec<(String, String)>, not a map).
fn env_get<'a>(env: &'a EnvVars, key: &str) -> Option<&'a str> {
    env.iter()
        .find_map(|(k, v)| if k == key { Some(v.as_str()) } else { None })
}

/// Standard Zed per-user extension roots, derived from a REAL environment
/// (the Worktree's shell_env, not the sandboxed std::env). Zed places dev /
/// installed extensions under `<root>/installed/<id>` (a symlink to the repo
/// for a dev extension; an extracted tarball for a published one).
fn zed_extension_roots(shell_env: &EnvVars) -> Vec<PathBuf> {
    let mut roots = Vec::new();
    let mut push = |p: PathBuf| roots.push(p);

    // Windows: %LOCALAPPDATA%\Zed\extensions and the roaming AppData variant.
    if let Some(local) = env_get(shell_env, "LOCALAPPDATA") {
        push(PathBuf::from(local).join("Zed").join("extensions"));
    }
    if let Some(profile) = env_get(shell_env, "USERPROFILE") {
        push(
            PathBuf::from(profile)
                .join("AppData")
                .join("Local")
                .join("Zed")
                .join("extensions"),
        );
    }
    // macOS: ~/Library/Application Support/Zed/extensions
    // Linux: $XDG_CONFIG_HOME/zed/extensions or ~/.config/zed/extensions
    if let Some(home) = env_get(shell_env, "HOME") {
        let h = PathBuf::from(home);
        push(
            h.join("Library")
                .join("Application Support")
                .join("Zed")
                .join("extensions"),
        );
        let xdg = env_get(shell_env, "XDG_CONFIG_HOME")
            .map(PathBuf::from)
            .unwrap_or_else(|| h.join(".config"));
        push(xdg.join("zed").join("extensions"));
        push(xdg.join("Zed").join("extensions"));
    }
    roots
}

/// Resolve the repo root for a DEV extension by locating the `installed/<id>`
/// symlink path via the Worktree's real shell environment.
///
/// Returns the path to the `installed/<id>` entry (a symlink to the repo for a
/// dev extension). Does NOT canonicalize or stat the path: the WASI sandbox
/// hides paths outside the work dir, so any fs check would falsely fail. We
/// only construct the path string here; the host npm process (which runs
/// OUTSIDE the sandbox) follows the symlink and reads the tarball.
fn resolve_repo_root(shell_env: &EnvVars) -> std::result::Result<PathBuf, String> {
    let roots = zed_extension_roots(shell_env);
    if roots.is_empty() {
        let env_keys: Vec<&str> = shell_env.iter().map(|(k, _)| k.as_str()).collect();
        return Err(format!(
            "shell_env() exposed no path env vars (LOCALAPPDATA / USERPROFILE / HOME), so the \
             Zed extension root cannot be derived. shell_env keys seen ({}): [{}]. \
             This delivery mode needs the real shell environment to locate the repo.",
            env_keys.len(),
            env_keys.join(", ")
        ));
    }
    // Return the first candidate installed/<id> path. We cannot verify it from
    // inside the sandbox (fs calls on out-of-work-dir paths fail), so we trust
    // the standard layout and let the host npm fail loudly if it's wrong.
    Ok(roots[0].join("installed").join(EXTENSION_ID))
}

struct SasExtension {
    /// Cached flag: whether the server package has been installed into
    /// node_modules during this extension instance. Avoids re-running npm on
    /// every language_server_command call.
    installed_server: bool,
}

impl SasExtension {
    /// Ensure the server package is installed into the work dir's node_modules
    /// from the local tarball in the repo. Idempotent: skips if already done.
    fn ensure_server_installed(&mut self, worktree: &Worktree) -> Result<()> {
        if self.installed_server {
            return Ok(());
        }

        // node_modules/sas-lsp-server/dist/server.js already present? Then an
        // earlier install (this session or a prior one) left it in place.
        if std::fs::metadata(SERVER_PATH).is_ok_and(|s| s.is_file()) {
            self.installed_server = true;
            return Ok(());
        }

        // Locate the local tarball in the repo via the Worktree's real shell env.
        // NOTE: we cannot stat the tarball from inside the WASI sandbox (it's
        // outside the work dir), so we construct the path and let the host npm
        // process read it. If the tarball is missing, npm_install_package below
        // returns an error that names the path.
        let shell_env = worktree.shell_env();
        let repo_root = resolve_repo_root(&shell_env)?;
        let tarball = repo_root.join(TARBALL_REL);

        // Install from the local tarball via a file: URL. The host npm process
        // runs outside the WASI sandbox and can read the absolute tarball path
        // (following the installed/<id> symlink); it installs into the work
        // dir's node_modules, which IS sandbox-visible.
        let file_url = format!("file:{}", tarball.display());
        match zed::npm_install_package(&file_url, PACKAGE_VERSION) {
            Ok(()) => {}
            Err(err) => {
                return Err(format!(
                    "npm_install_package failed for the local server tarball ({file_url}): \
                     {err}. Verify the tarball exists at that path (cd lsp-server && npm run build \
                     && npm pack) and that the extension API accepts file: URLs. If it rejects \
                     them, the fallback is to publish {PACKAGE_NAME} to the npm registry and \
                     install by name."
                ));
            }
        }

        // Verify the install placed the server where we expect. This path IS
        // inside the work dir, so the sandbox can see it.
        if !std::fs::metadata(SERVER_PATH).is_ok_and(|s| s.is_file()) {
            return Err(format!(
                "npm_install_package reported success but {SERVER_PATH} is not present in \
                 node_modules. The tarball may have an unexpected layout."
            ));
        }
        self.installed_server = true;
        Ok(())
    }
}

impl zed::Extension for SasExtension {
    fn new() -> Self {
        Self {
            installed_server: false,
        }
    }

    fn language_server_command(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        self.ensure_server_installed(worktree)?;

        // SERVER_PATH is relative to the work dir (current_dir), which is the
        // only sandbox-visible location. Absolutize it for the node command.
        let server_abs = std::env::current_dir()
            .map_err(|e| format!("failed to resolve work dir: {e}"))?
            .join(SERVER_PATH)
            .to_string_lossy()
            .into_owned();

        Ok(zed::Command {
            command: zed::node_binary_path()?,
            args: vec![server_abs, "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
