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
const EXTENSION_ID: &str = "zed-sas";

// Where the installed server lives inside the work dir's node_modules.
const SERVER_PATH: &str = "node_modules/sas-lsp-server/dist/server.js";
// Where the tarball is expected to live in the repo, relative to the repo root.
const TARBALL_REL: &str = "lsp-server/sas-lsp-server-0.1.0.tgz";
// Direct bundled server entry point under installed/<id>/ when npm cannot run.
const DIRECT_SERVER_REL: &str = "lsp-server/dist/server.js";
const STAMP_PATH: &str = "node_modules/.sas-lsp-stamp";
// Bump whenever the bundled LSP server or grammar WASM changes so Zed
// reinstalls the refreshed local tarball instead of reusing stale node_modules/.
const BUILD_STAMP: &str = "0.1.0-2026.11.22-v4";

/// Look up a key in an EnvVars (which is a Vec<(String, String)>, not a map),
/// preferring an exact match and falling back to ASCII case-insensitive match.
fn env_get<'a>(env: &'a EnvVars, key: &str) -> Option<&'a str> {
    env.iter()
        .find_map(|(k, v)| if k == key { Some(v.as_str()) } else { None })
        .or_else(|| {
            env.iter().find_map(|(k, v)| {
                if k.eq_ignore_ascii_case(key) {
                    Some(v.as_str())
                } else {
                    None
                }
            })
        })
}

/// Standard Zed per-user extension roots, derived from a REAL environment
/// (the Worktree's shell_env, not the sandboxed std::env) and scoped to the
/// host OS. Zed places dev / installed extensions under `<root>/installed/<id>`
/// (a symlink to the repo for a dev extension; an extracted tarball for a
/// published one).
fn zed_extension_roots(shell_env: &EnvVars) -> Vec<PathBuf> {
    let mut roots = Vec::new();
    let (os, _arch) = zed::current_platform();

    match os {
        zed::Os::Windows => {
            if let Some(local) = env_get(shell_env, "LOCALAPPDATA").filter(|v| !v.is_empty()) {
                roots.push(PathBuf::from(local).join("Zed").join("extensions"));
            }
            if let Some(profile) = env_get(shell_env, "USERPROFILE").filter(|v| !v.is_empty()) {
                roots.push(
                    PathBuf::from(profile)
                        .join("AppData")
                        .join("Local")
                        .join("Zed")
                        .join("extensions"),
                );
            }
        }
        zed::Os::Mac => {
            if let Some(home) = env_get(shell_env, "HOME").filter(|v| !v.is_empty()) {
                roots.push(
                    PathBuf::from(home)
                        .join("Library")
                        .join("Application Support")
                        .join("Zed")
                        .join("extensions"),
                );
            }
        }
        zed::Os::Linux => {
            if let Some(xdg_data) = env_get(shell_env, "XDG_DATA_HOME").filter(|v| !v.is_empty()) {
                roots.push(PathBuf::from(xdg_data).join("zed").join("extensions"));
            } else if let Some(home) = env_get(shell_env, "HOME").filter(|v| !v.is_empty()) {
                roots.push(
                    PathBuf::from(home)
                        .join(".local")
                        .join("share")
                        .join("zed")
                        .join("extensions"),
                );
            }

            if let Some(xdg_cfg) = env_get(shell_env, "XDG_CONFIG_HOME").filter(|v| !v.is_empty()) {
                roots.push(PathBuf::from(xdg_cfg).join("zed").join("extensions"));
            } else if let Some(home) = env_get(shell_env, "HOME").filter(|v| !v.is_empty()) {
                roots.push(
                    PathBuf::from(home)
                        .join(".config")
                        .join("zed")
                        .join("extensions"),
                );
            }
        }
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

/// Normalize a host filesystem path for the current platform (ensuring clean
/// backslashes on Windows even when joining slash-separated relative segments).
fn normalize_host_path(path: PathBuf) -> String {
    let raw = path.to_string_lossy();
    let (os, _arch) = zed::current_platform();
    match os {
        zed::Os::Windows => raw.replace('/', "\\"),
        _ => raw.into_owned(),
    }
}

struct SasExtension {
    /// Cached host path to the LSP server script (`dist/server.js`), avoiding
    /// re-probing or re-running npm on every `language_server_command` call.
    resolved_server_path: Option<String>,
}

impl SasExtension {
    /// Resolve the runnable host path to `dist/server.js`. Prefers the durable
    /// tarball extract inside `node_modules/sas-lsp-server/dist/server.js`, and
    /// falls back to the dev extension's `installed/<id>/lsp-server/dist/server.js`
    /// entry point if `npm_install_package` fails (e.g. broken or offline host npm).
    fn resolve_server_path(&mut self, worktree: &Worktree) -> Result<String> {
        if let Some(ref cached) = self.resolved_server_path {
            return Ok(cached.clone());
        }

        let work_dir =
            std::env::current_dir().map_err(|e| format!("failed to resolve work dir: {e}"))?;
        let work_server_abs = normalize_host_path(work_dir.join(SERVER_PATH));

        // Skip reinstall only when both the server bundle and matching build
        // stamp are present inside the work dir's durable node_modules/.
        let server_present = std::fs::metadata(SERVER_PATH).is_ok_and(|s| s.is_file());
        let stamp_matches = std::fs::read_to_string(STAMP_PATH)
            .ok()
            .is_some_and(|s| s.trim() == BUILD_STAMP);
        if server_present && stamp_matches {
            self.resolved_server_path = Some(work_server_abs.clone());
            return Ok(work_server_abs);
        }

        // Clear any prior extracted package and lockfile so npm cleanly unpacks
        // the refreshed local tarball for the same package version.
        let _ = std::fs::remove_dir_all("node_modules/sas-lsp-server");
        let _ = std::fs::remove_file("package-lock.json");

        // Locate the repo / installed extension root via the Worktree's real shell env.
        let shell_env = worktree.shell_env();
        let repo_root = resolve_repo_root(&shell_env)?;
        let tarball_path = normalize_host_path(repo_root.join(TARBALL_REL));
        let version_slot = format!("file:{tarball_path}");

        if zed::npm_install_package(PACKAGE_NAME, &version_slot).is_ok()
            && std::fs::metadata(SERVER_PATH).is_ok_and(|s| s.is_file())
        {
            let _ = std::fs::write(STAMP_PATH, BUILD_STAMP);
            self.resolved_server_path = Some(work_server_abs.clone());
            return Ok(work_server_abs);
        }

        // Fallback when system npm fails or tarball isn't unpacked: launch the
        // bundled ESM server directly from `<extensions>/installed/zed-sas/lsp-server/dist/server.js`.
        let direct_server_abs = normalize_host_path(repo_root.join(DIRECT_SERVER_REL));
        self.resolved_server_path = Some(direct_server_abs.clone());
        Ok(direct_server_abs)
    }
}

impl zed::Extension for SasExtension {
    fn new() -> Self {
        Self {
            resolved_server_path: None,
        }
    }

    fn language_server_command(
        &mut self,
        _language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        let server_abs = self.resolve_server_path(worktree)?;

        Ok(zed::Command {
            command: zed::node_binary_path()?,
            args: vec![server_abs, "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
