; SAS folding ranges for Zed (Phase 2 — 2D)
;
; Zed consumes folding.scm directly (auto-discovered; no extension.toml change).
; Each captured node becomes a foldable range spanning the node's full extent.
;
; The foldable block types mirror indents.scm's INDENT_NODE_TYPES (the same
; structural blocks that increase indentation), plus multi-line comments.
; Node-type spellings verified against grammars/sas/src/node-types.json.

; --- Structural blocks ---
(data_step) @fold
(proc_step) @fold
(macro_definition) @fold
(do_block) @fold
(macro_do_block) @fold

; --- Comments (fold only when multi-line; single-line folds are no-ops) ---
(block_comment) @fold
(macro_comment) @fold
