---
phase: 02-editor-integration
reviewed: 2026-04-25T12:27:52Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - Cargo.toml
  - extension.toml
  - languages/sas/brackets.scm
  - languages/sas/config.toml
  - languages/sas/highlights.scm
  - languages/sas/indents.scm
  - languages/sas/injections.scm
  - languages/sas/outline.scm
  - languages/sas/textobjects.scm
  - src/lib.rs
findings:
  critical: 0
  warning: 3
  info: 3
  total: 6
status: issues_found
---

# Phase 2: Code Review Report

**Reviewed:** 2026-04-25T12:27:52Z
**Depth:** standard
**Files Reviewed:** 10 (Cargo.lock excluded as generated file)
**Status:** issues_found

## Summary

Reviewed the Zed IDE extension for SAS language support. The extension includes a Rust wrapper (src/lib.rs), extension manifest (extension.toml), language configuration (config.toml), and seven tree-sitter query files for syntax highlighting, bracket matching, outline, indentation, injections, and text objects.

**Grammar cross-reference:** All 40 named node types and all 42 keyword literals used in the `.scm` query files were verified against `tree-sitter-sas/src/node-types.json`. All field names used in queries (`name`, `target`, `value`, `operator`, `body`, `options`, `condition`, etc.) were also verified. **No phantom node types were found** -- every referenced node exists in the grammar.

Three warnings were identified: a configuration inconsistency between config.toml and brackets.scm for curly braces, missing `@end` captures in indents.scm that will prevent outdentation, and a Rust edition compatibility concern.

## Warnings

### WR-01: Curly braces defined in config.toml but not matched in brackets.scm

**File:** `languages/sas/config.toml:21-25`
**Issue:** The `config.toml` defines `[[brackets]]` entries for `{` and `}` (lines 21-25), telling Zed's autoclose system that curly braces are bracket pairs. However, `brackets.scm` explicitly excludes curly braces (line 4 comment: "Curly braces { } are NOT in the grammar -- removed"). This creates an inconsistency: the editor will auto-close `{` to produce `{}` (from config.toml), but the bracket matching highlight will not pair them (since brackets.scm has no `@open`/`@close` for curly braces). More importantly, since the grammar does not produce `{` or `}` tokens, Zed's bracket matching based on the AST will never match them, making the config.toml entries misleading.
**Fix:** Remove the curly braces bracket definition from config.toml, since the grammar does not support them:
```toml
# Remove these lines from config.toml:
# [[brackets]]
# start = "{"
# end = "}"
# close = "}"
# newline = true
```

### WR-02: Missing @end captures in indents.scm will prevent outdentation

**File:** `languages/sas/indents.scm:1-9`
**Issue:** The indents.scm file defines `@indent` captures for `data_step`, `proc_step`, `macro_definition`, `do_block`, and `macro_do_block`. The comment on line 2 references `@indent/@end captures`, but no `@end` captures are defined. In Zed's indentation system, `@indent` causes the next line to indent when inside that node, and `@end` causes outdentation when the closing keyword is typed. Without `@end` captures for the closing tokens (`run`, `quit`, `end`, `%end`, `%mend`), lines containing these keywords will not outdent, causing indentation to accumulate without ever resetting.
**Fix:** Add `@end` captures for the closing keywords. These are anonymous (literal) nodes in the grammar:
```scheme
; Closing keywords that trigger outdentation
"run" @end
"quit" @end
"end" @end
"%end" @end
"%mend" @end
```

### WR-03: Rust edition 2024 requires very recent toolchain

**File:** `Cargo.toml:3`
**Issue:** `edition = "2024"` is the newest Rust edition, requiring Rust 1.85 or later (released February 2025). This limits the set of contributors and CI environments that can build the extension. The code itself (`src/lib.rs`) does not use any Rust 2024-specific features -- it uses only basic trait implementations and macro registration that work with Rust 2021.
**Fix:** Consider using `edition = "2021"` for broader compatibility, unless a specific Rust 2024 feature is needed:
```toml
edition = "2021"
```

## Info

### IN-01: textobjects.scm includes superfluous statement pattern

**File:** `languages/sas/textobjects.scm:12-15`
**Issue:** The `data_step` textobject pattern includes `(statement)*` at line 14, but since the capture is only on `name: (_) @class.inside`, the statement wildcard has no effect. The `@class.inside` capture targets the data step name, not the body statements. This is not a bug -- the query is valid -- but the extra pattern adds noise.
**Fix:** Simplify to just:
```scheme
(data_step
  name: (_) @class.inside)
```

### IN-02: config.toml word_characters includes default value

**File:** `languages/sas/config.toml:5`
**Issue:** `word_characters = "_"` is the default for most language configurations in Zed. Including it explicitly is harmless but redundant.
**Fix:** Can be removed to reduce config file size, or kept for explicitness.

### IN-03: src/lib.rs language_server_command intentionally unimplemented

**File:** `src/lib.rs:11-18`
**Issue:** The `language_server_command` method returns an error string "SAS LSP server not yet available". This is documented as Phase 3+ work in the comment on line 16. The error message is a plain string converted via `.into()`. This is acceptable for a placeholder but the error message could be more specific (e.g., mention the extension name).
**Fix:** No action required now. When Phase 3 is implemented, this method should return the actual LSP server command.

---

_Reviewed: 2026-04-25T12:27:52Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
