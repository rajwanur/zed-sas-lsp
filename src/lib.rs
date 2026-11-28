use std::path::PathBuf;
use zed_extension_api as zed;
use zed::{EnvVars, LanguageServerId, Result, Worktree};

const EXTENSION_ID: &str = "sas";
const GITHUB_REPO: &str = "rajwanur/zed-sas-lsp";
const ASSET_NAME: &str = "sas-lsp-server.tar.gz";
const VERSION_DIR_PREFIX: &str = "sas-lsp-server-";
const DIRECT_SERVER_REL: &str = "lsp-server/dist/server.js";

/// Look up a key in an `EnvVars` slice, preferring an exact match and falling
/// back to an ASCII case-insensitive match (needed for Windows environment keys).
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

/// Standard Zed per-user extension roots derived from the worktree's real
/// shell environment, used as a fallback when running as a local dev extension
/// before a GitHub Release exists or while offline.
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

/// Remove older extracted `sas-lsp-server-*` directories after a newer version
/// has been verified on disk.
fn prune_old_release_dirs(keep_dir: &str) {
    let Ok(entries) = std::fs::read_dir(".") else {
        return;
    };
    for entry in entries.flatten() {
        let name = entry.file_name();
        let Some(name_str) = name.to_str() else {
            continue;
        };
        if name_str.starts_with(VERSION_DIR_PREFIX)
            && name_str != keep_dir
            && entry.file_type().is_ok_and(|ft| ft.is_dir())
        {
            let _ = std::fs::remove_dir_all(entry.path());
        }
    }
}

/// Find an already-extracted cached release directory inside the extension work
/// dir, returning the relative path to `dist/server.js` if present.
fn find_cached_release_entry() -> Option<String> {
    let entries = std::fs::read_dir(".").ok()?;
    let mut candidates: Vec<String> = entries
        .flatten()
        .filter_map(|entry| {
            let name = entry.file_name().into_string().ok()?;
            if !name.starts_with(VERSION_DIR_PREFIX)
                || !entry.file_type().is_ok_and(|ft| ft.is_dir())
            {
                return None;
            }
            let entry_rel = format!("{name}/dist/server.js");
            if std::fs::metadata(&entry_rel).is_ok_and(|m| m.is_file()) {
                Some(entry_rel)
            } else {
                None
            }
        })
        .collect();
    candidates.sort();
    candidates.pop()
}

struct SasExtension {
    /// Cached host path to `dist/server.js` across `language_server_command` calls.
    resolved_server_path: Option<String>,
}

impl SasExtension {
    fn download_latest_release(
        &self,
        language_server_id: &LanguageServerId,
        work_dir: &std::path::Path,
    ) -> Result<String> {
        zed::set_language_server_installation_status(
            language_server_id,
            &zed::LanguageServerInstallationStatus::CheckingForUpdate,
        );

        let release = zed::latest_github_release(
            GITHUB_REPO,
            zed::GithubReleaseOptions {
                require_assets: true,
                pre_release: false,
            },
        )?;

        let version_dir = format!("{VERSION_DIR_PREFIX}{}", release.version);
        let entry_rel = format!("{version_dir}/dist/server.js");

        if !std::fs::metadata(&entry_rel).is_ok_and(|m| m.is_file()) {
            let asset = release
                .assets
                .iter()
                .find(|a| a.name == ASSET_NAME)
                .ok_or_else(|| {
                    format!(
                        "GitHub release {} for {GITHUB_REPO} is missing asset {ASSET_NAME}",
                        release.version
                    )
                })?;

            zed::set_language_server_installation_status(
                language_server_id,
                &zed::LanguageServerInstallationStatus::Downloading,
            );

            zed::download_file(
                &asset.download_url,
                &version_dir,
                zed::DownloadedFileType::GzipTar,
            )?;

            if !std::fs::metadata(&entry_rel).is_ok_and(|m| m.is_file()) {
                return Err(format!(
                    "Downloaded {ASSET_NAME} into {version_dir}, but {entry_rel} was not found"
                ));
            }
            prune_old_release_dirs(&version_dir);
        }

        zed::set_language_server_installation_status(
            language_server_id,
            &zed::LanguageServerInstallationStatus::None,
        );

        Ok(normalize_host_path(work_dir.join(entry_rel)))
    }

    fn resolve_server_path(
        &mut self,
        language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<String> {
        if let Some(ref cached) = self.resolved_server_path {
            return Ok(cached.clone());
        }

        let shell_env = worktree.shell_env();

        // 1. Explicit developer override.
        if let Some(override_path) =
            env_get(&shell_env, "ZED_SAS_LSP_PATH").filter(|v| !v.is_empty())
        {
            let resolved = override_path.to_string();
            self.resolved_server_path = Some(resolved.clone());
            return Ok(resolved);
        }

        let work_dir =
            std::env::current_dir().map_err(|e| format!("failed to resolve work dir: {e}"))?;

        // 2. Primary delivery: self-contained bundle from GitHub Releases.
        let github_err = match self.download_latest_release(language_server_id, &work_dir) {
            Ok(path) => {
                self.resolved_server_path = Some(path.clone());
                return Ok(path);
            }
            Err(err) => err,
        };

        // 3. Offline fallback: reuse any previously downloaded release in work dir.
        if let Some(cached_rel) = find_cached_release_entry() {
            zed::set_language_server_installation_status(
                language_server_id,
                &zed::LanguageServerInstallationStatus::None,
            );
            let path = normalize_host_path(work_dir.join(cached_rel));
            self.resolved_server_path = Some(path.clone());
            return Ok(path);
        }

        // 4. Local dev-extension fallback: `<extensions>/installed/sas/lsp-server/dist/server.js`.
        let roots = zed_extension_roots(&shell_env);
        if let Some(root) = roots.first() {
            zed::set_language_server_installation_status(
                language_server_id,
                &zed::LanguageServerInstallationStatus::None,
            );
            let direct_path = normalize_host_path(
                root.join("installed")
                    .join(EXTENSION_ID)
                    .join(DIRECT_SERVER_REL),
            );
            self.resolved_server_path = Some(direct_path.clone());
            return Ok(direct_path);
        }

        let err = format!(
            "Failed to locate SAS Language Server (GitHub release download failed: {github_err}; \
             and shell_env() exposed no path env vars to locate a local dev extension)."
        );
        zed::set_language_server_installation_status(
            language_server_id,
            &zed::LanguageServerInstallationStatus::Failed(err.clone()),
        );
        Err(err)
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
        language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<zed::Command> {
        let server_abs = self.resolve_server_path(language_server_id, worktree)?;

        Ok(zed::Command {
            command: zed::node_binary_path()?,
            args: vec![server_abs, "--stdio".to_string()],
            env: Default::default(),
        })
    }
}

zed::register_extension!(SasExtension);
