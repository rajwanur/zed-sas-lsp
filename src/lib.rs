use std::path::PathBuf;
use zed_extension_api::{
    self as zed, settings::LspSettings, serde_json, CodeLabel, CodeLabelSpan,
    lsp::{Completion, CompletionKind, Symbol, SymbolKind},
};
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

/// Parse a semver tuple `(major, minor, patch)` from a release directory name
/// such as `sas-lsp-server-v0.10.0` or `sas-lsp-server-0.4.0`.
fn parse_release_semver(dir_name: &str) -> Option<(u64, u64, u64)> {
    let raw = dir_name.strip_prefix(VERSION_DIR_PREFIX)?;
    let trimmed = raw.strip_prefix('v').unwrap_or(raw);
    let mut parts = trimmed.split('.');
    let major = parts.next()?.parse::<u64>().ok()?;
    let minor = parts.next()?.parse::<u64>().ok()?;
    let patch_raw = parts.next()?;
    let patch_digits: String = patch_raw.chars().take_while(|c| c.is_ascii_digit()).collect();
    let patch = patch_digits.parse::<u64>().ok()?;
    Some((major, minor, patch))
}

type ReleaseCandidate = (Option<(u64, u64, u64)>, String);

/// Find an already-extracted cached release directory inside the extension work
/// dir, preferring the highest parsed semver version.
fn find_cached_release_entry() -> Option<String> {
    let entries = std::fs::read_dir(".").ok()?;
    let mut candidates: Vec<ReleaseCandidate> = entries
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
                let ver = parse_release_semver(&name);
                Some((ver, entry_rel))
            } else {
                None
            }
        })
        .collect();
    candidates.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.cmp(&b.1)));
    candidates.pop().map(|(_, rel)| rel)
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
        let lsp_settings = LspSettings::for_worktree(language_server_id.as_ref(), worktree).ok();
        let binary_settings = lsp_settings.as_ref().and_then(|s| s.binary.as_ref());

        let env: EnvVars = binary_settings
            .and_then(|b| b.env.as_ref())
            .map(|map| map.iter().map(|(k, v)| (k.clone(), v.clone())).collect())
            .unwrap_or_default();

        if let Some(path) = binary_settings
            .and_then(|b| b.path.as_ref())
            .filter(|p| !p.is_empty())
        {
            let args = binary_settings
                .and_then(|b| b.arguments.clone())
                .unwrap_or_else(|| vec!["--stdio".to_string()]);
            return Ok(zed::Command {
                command: path.clone(),
                args,
                env,
            });
        }

        let server_abs = self.resolve_server_path(language_server_id, worktree)?;
        let mut args = vec![server_abs, "--stdio".to_string()];
        if let Some(extra) = binary_settings.and_then(|b| b.arguments.as_ref()) {
            args.extend(extra.iter().cloned());
        }

        Ok(zed::Command {
            command: zed::node_binary_path()?,
            args,
            env,
        })
    }

    fn language_server_initialization_options(
        &mut self,
        language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<Option<serde_json::Value>> {
        let opts = LspSettings::for_worktree(language_server_id.as_ref(), worktree)
            .ok()
            .and_then(|s| s.initialization_options);
        Ok(opts)
    }

    fn language_server_workspace_configuration(
        &mut self,
        language_server_id: &LanguageServerId,
        worktree: &Worktree,
    ) -> Result<Option<serde_json::Value>> {
        let settings = LspSettings::for_worktree(language_server_id.as_ref(), worktree)
            .ok()
            .and_then(|s| s.settings);
        Ok(settings)
    }

    fn label_for_completion(
        &self,
        _language_server_id: &LanguageServerId,
        completion: Completion,
    ) -> Option<CodeLabel> {
        let label = completion.label.as_str();
        let kind = completion.kind?;

        match kind {
            CompletionKind::Class => {
                // Highlight PROC names using SAS grammar: `proc <NAME>;`
                let code = format!("proc {label};");
                let start = "proc ".len();
                let end = start + label.len();
                Some(CodeLabel {
                    spans: vec![CodeLabelSpan::code_range(0..end)],
                    filter_range: (start..end).into(),
                    code,
                })
            }
            CompletionKind::Module => {
                let code = format!("libname {label};");
                let start = "libname ".len();
                let end = start + label.len();
                Some(CodeLabel {
                    spans: vec![CodeLabelSpan::code_range(start..end)],
                    filter_range: (0..label.len()).into(),
                    code,
                })
            }
            CompletionKind::Function | CompletionKind::Method => {
                let detail = completion.detail.as_deref().unwrap_or("");
                let is_macro = label.starts_with('%') || detail.starts_with('%');
                let code = if is_macro {
                    let clean = label.strip_prefix('%').unwrap_or(label);
                    format!("%{clean}();")
                } else {
                    format!("{label}();")
                };
                let display_len = if is_macro && !label.starts_with('%') {
                    label.len() + 1
                } else {
                    label.len()
                };
                let mut spans = vec![CodeLabelSpan::code_range(0..display_len)];
                if !detail.is_empty() && detail.len() <= 60 {
                    spans.push(CodeLabelSpan::literal(format!("  {detail}"), None));
                }
                let filter_start = if is_macro && !label.starts_with('%') { 1 } else { 0 };
                Some(CodeLabel {
                    spans,
                    filter_range: (filter_start..display_len).into(),
                    code,
                })
            }
            CompletionKind::Variable => {
                let is_macro_var = completion
                    .detail
                    .as_deref()
                    .is_some_and(|d| d.contains("automatic") || d.contains("macro"));
                let code = if is_macro_var && !label.starts_with('&') {
                    format!("&{label}")
                } else {
                    label.to_string()
                };
                let mut spans = vec![CodeLabelSpan::code_range(0..code.len())];
                if let Some(detail) = completion.detail.as_deref().filter(|d| !d.is_empty() && d.len() <= 48) {
                    spans.push(CodeLabelSpan::literal(format!("  {detail}"), None));
                }
                let filter_start = if is_macro_var && !label.starts_with('&') { 1 } else { 0 };
                Some(CodeLabel {
                    spans,
                    filter_range: (filter_start..code.len()).into(),
                    code,
                })
            }
            CompletionKind::Property => {
                let mut spans = vec![CodeLabelSpan::literal(label.to_string(), Some("property".to_string()))];
                if let Some(detail) = completion.detail.as_deref().filter(|d| !d.is_empty() && d.len() <= 48) {
                    spans.push(CodeLabelSpan::literal(format!("  {detail}"), None));
                }
                Some(CodeLabel {
                    spans,
                    filter_range: (0..label.len()).into(),
                    code: label.to_string(),
                })
            }
            _ => None,
        }
    }

    fn label_for_symbol(
        &self,
        _language_server_id: &LanguageServerId,
        symbol: Symbol,
    ) -> Option<CodeLabel> {
        let name = symbol.name.as_str();
        match symbol.kind {
            SymbolKind::Function => {
                let code = format!("%macro {name};");
                let start = "%macro ".len();
                let end = start + name.len();
                Some(CodeLabel {
                    spans: vec![CodeLabelSpan::code_range(0..end)],
                    filter_range: (start..end).into(),
                    code,
                })
            }
            SymbolKind::Namespace => {
                let code = format!("libname {name};");
                let start = "libname ".len();
                let end = start + name.len();
                Some(CodeLabel {
                    spans: vec![CodeLabelSpan::code_range(0..end)],
                    filter_range: (start..end).into(),
                    code,
                })
            }
            SymbolKind::Struct => {
                let code = format!("data {name};");
                let start = "data ".len();
                let end = start + name.len();
                Some(CodeLabel {
                    spans: vec![CodeLabelSpan::code_range(0..end)],
                    filter_range: (start..end).into(),
                    code,
                })
            }
            SymbolKind::File => {
                let code = format!("filename {name};");
                let start = "filename ".len();
                let end = start + name.len();
                Some(CodeLabel {
                    spans: vec![CodeLabelSpan::code_range(0..end)],
                    filter_range: (start..end).into(),
                    code,
                })
            }
            SymbolKind::Method => {
                let code = format!("start {name};");
                let start = "start ".len();
                let end = start + name.len();
                Some(CodeLabel {
                    spans: vec![CodeLabelSpan::code_range(0..end)],
                    filter_range: (start..end).into(),
                    code,
                })
            }
            _ => None,
        }
    }
}

zed::register_extension!(SasExtension);
