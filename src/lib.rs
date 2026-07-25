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
//
// HOW THE INSTALL SPEC IS BUILT (critical, learned the hard way):
// `npm_install_package(name, version)` internally concatenates `{name}@{version}`
// and passes the whole thing to `npm install <that string>`. It ALWAYS appends
// an `@` between the two args, even if version is empty — so the tarball path
// can NEVER live in the `name` slot (it would produce `path.tgz@` or
// `path.tgz@0.1.0`, neither of which npm recognizes as a valid file).
//
// The correct form is npm's native local-tarball specifier:
//     <package-name>@file:<absolute-path-to-tgz>
// e.g. sas-lsp-server@file:C:\Users\...\lsp-server\sas-lsp-server-0.1.0.tgz
//
// So we call:
//     npm_install_package(PACKAGE_NAME, &format!("file:{tarball_path}"))
// and the API's `{name}@{version}` concatenation produces the exact string
// `npm install` expects for a local tarball install.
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

        // Build the install spec per npm's local-tarball syntax:
        //     <package-name>@file:<absolute-path-to-tgz>
        //
        // The API call below concatenates `{name}@{version}` so we deliberately
        // put the package name in `name` and `file:<tarball>` in `version`.
        // The result handed to `npm install` is:
        //     sas-lsp-server@file:C:\...\lsp-server\sas-lsp-server-0.1.0.tgz
        // which is a first-class npm specifier (equivalent to
        // `npm install sas-lsp-server@file:<path>` on the command line).
        //
        // Using backslashes in the file: spec is fine on Windows — npm accepts
        // both `file:C:\path` and `file:C:/path`.
        let tarball_path = tarball.to_string_lossy().into_owned();
        let version_slot = format!("file:{tarball_path}");
        match zed::npm_install_package(PACKAGE_NAME, &version_slot) {
            Ok(()) => {}
            Err(err) => {
                let install_spec = format!("{PACKAGE_NAME}@{version_slot}");
                return Err(format!(
                    "npm_install_package failed for install spec ({install_spec}): \
                     {err}. Verify the tarball exists at {tarball_path} \
                     (cd lsp-server && npm run build && npm pack). The install \
                     uses npm's native file:-tarball syntax, so the concatenated \
                     spec must be valid for `npm install <spec>`. If file:-URL \
                     tarball installs are still rejected by the Zed extension \
                     host, the fallback is to publish {PACKAGE_NAME} \
                     v{PACKAGE_VERSION} to the npm registry and install by name \
                     (npm_install_package(PACKAGE_NAME, PACKAGE_VERSION))."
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
