; SAS Document Outline for Zed
; Source: tree-sitter-sas field definitions + Zed outline captures
; D-11: Include steps, macros, and global statements

; DATA steps
(data_step
  name: (data_name) @name) @item

; PROC steps — proc_step wraps a single proc_generic_step child. The per-proc
; step rules were collapsed into proc_generic_step (aggressive refactor to
; shrink parser.c), so every PROC's name lives in the 'name' field and is
; captured here uniformly.
(proc_generic_step
  name: (proc_name) @name) @item

; Macro definitions
(macro_definition
  name: (identifier) @name) @item

; --- Nested structure (Phase 2 — 2D enrichment) ---
; DO blocks surface as outline entries (node text used as the label since the
; grammar has no name: field on do_block).
(do_block) @item
(macro_do_block) @item

; label / format / informat statements bind their target identifier
; positionally (these statement nodes have no named field in the grammar).
(label_statement
  (identifier) @name) @item

(format_statement
  (identifier) @name) @item

(informat_statement
  (identifier) @name) @item

; Global statements (D-11: show these in outline)
(global_statement
  (libname_statement
    name: (identifier) @name)) @item

(global_statement
  (filename_statement
    name: (identifier) @name)) @item

(global_statement
  (options_statement) @context) @item

(global_statement
  (title_statement) @context) @item

(global_statement
  (footnote_statement) @context) @item

(global_statement
  (x_statement) @context) @item
