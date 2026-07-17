---
status: resolved
trigger: "Extension installs without error but doesn't appear in extension list and SAS features don't work"
created: 2026-04-27
updated: 2026-04-27
---

# Debug: Extension Not Appearing in Zed

## Symptoms
- **Expected:** Extension appears in Zed extension list, SAS language features work for .sas files
- **Actual:** Extension installs silently (no error), but doesn't appear in extension list. No SAS features work.
- **Error messages:** None visible to user (silent failure in Zed log)
- **Reproduction:** Install dev extension via Zed UI pointing to D:/Work/MIC

## Evidence

- 2026-04-27: Symlink exists at `C:/Users/rajwanur/AppData/Local/Zed/extensions/installed/zed-sas -> /d/Work/MIC`
- 2026-04-27: Extension NOT in Zed index.json (no "zed-sas" key in extensions object)
- 2026-04-27: Earlier Zed log: grammar compilation failed with `failed to fetch revision 83a5d1e74d7241487f5f97a7dcbe7e59510164b9` (old wrong SHA)
- 2026-04-27: After SHA fix, grammar compiled successfully at 02:40
- 2026-04-27: **BLOCKING ERROR** in Zed.log line 5931:
  ```
  TOML parse error at line 5, column 19
    |
  5 | word_characters = "_"
    |                   ^^^
  invalid type: string "_", expected a sequence
  ```
  This is in `D:/Work/MIC/languages/sas/config.toml`
- 2026-04-27: `extension.toml` uses `commit =` but all working Zed extensions use `rev =`
- 2026-04-27: `extension.toml` missing `[lib]` section (working extensions have `[lib] kind = "Rust" version = "0.7.0"`)
- 2026-04-27: `config.toml` uses `[[brackets]]` sections; working extensions use inline arrays

## Root Cause

### Primary: `word_characters` type mismatch in config.toml (BLOCKING)

**File:** `D:/Work/MIC/languages/sas/config.toml` line 5
**Current:** `word_characters = "_"` (string)
**Required:** `word_characters = ["_"]` (array/sequence)

Zed's TOML parser rejects the entire language config because `word_characters` must be a sequence, not a string. This prevents the extension from registering in the index.

### Secondary: extension.toml format issues

1. Grammar reference uses `commit` key instead of `rev`
2. Missing `[lib]` section for Rust WASM extension
3. Missing top-level `languages` declaration

## Current Focus

- hypothesis: CONFIRMED - word_characters type mismatch prevents extension loading
- next_action: Fix config.toml and extension.toml, rebuild extension

## Resolution

- root_cause: `word_characters` in languages/sas/config.toml is a string instead of an array, causing Zed to reject the extension manifest with a TOML parse error
- fix: Change word_characters to array format and correct extension.toml to match Zed extension schema
