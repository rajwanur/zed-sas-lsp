---
status: investigating
trigger: "Extension installs without error but doesn't appear in extension list and SAS features don't work"
created: 2026-04-27
updated: 2026-04-27
---

# Debug: Extension Silent Install (Post extension.toml Fix)

## Symptoms
- **Expected:** Extension appears in Zed extension list, SAS syntax highlighting and LSP features work for .sas files
- **Actual:** Extension installs silently (no UI error, no Zed log error), but doesn't appear in extension list. No SAS features work.
- **Error messages:** None — no errors in Zed UI or Zed log
- **Reproduction:** Install dev extension via Zed UI pointing to D:/Work/MIC

## Context (from previous debug session and recent changes)

This is a recurrence of the "extension not appearing" issue. The previous session (extension-not-appearing, resolved) found two root causes:
1. `word_characters` type mismatch in languages/sas/config.toml (fixed: changed from string to array)
2. extension.toml format issues (fixed multiple times)

The extension.toml was just changed from:
```toml
[[languages]]
name = "SAS"
grammar = "sas"
language_servers = ["sas-language-server"]

[[language_servers]]
name = "SAS Language Server"
languages = ["SAS"]

[grammars.sas]
repository = "https://github.com/rajwanur/tree-sitter-sas"
rev = "77fa7222dbc3b7fa88635f895ea55fc72e702b48"
```

To:
```toml
[language_servers.sas-language-server]
name = "SAS Language Server"
languages = ["SAS"]

[grammars.sas]
repository = "https://github.com/rajwanur/tree-sitter-sas"
commit = "77fa7222dbc3b7fa88635f895ea55fc72e702b48"
```

The `[[languages]]` section was removed entirely (Zed auto-discovers languages/*/config.toml). The `[[language_servers]]` was changed to `[language_servers.sas-language-server]` format (matching real Zed extensions). The `rev` key was changed to `commit`.

The [lib] section was kept: `[lib] kind = "Rust" version = "0.7.0"`

Key files:
- D:/Work/MIC/extension.toml — just modified
- D:/Work/MIC/languages/sas/config.toml — fixed previously
- D:/Work/MIC/src/lib.rs — Rust extension code
- D:/Work/MIC/Cargo.toml — Rust dependencies
- Grammar repo: https://github.com/rajwanur/tree-sitter-sas (commit 77fa7222)
- Symlink: C:/Users/rajwanur/AppData/Local/Zed/extensions/installed/zed-sas -> /d/Work/MIC

## Evidence

## Eliminated

## Current Focus

- hypothesis: TBD — need to gather evidence from Zed log and extension directory
- next_action: gather initial evidence
