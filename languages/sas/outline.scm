; SAS Document Outline for Zed
; Source: tree-sitter-sas field definitions + Zed outline captures
; D-11: Include steps, macros, and global statements

; DATA steps
(data_step
  name: (data_name) @name) @item

; PROC steps — proc_step is a dispatcher (Phase 3 B); the name lives on the
; inner child. proc_generic_step has a name field; per-proc steps emit the
; name as a keyword alias token (copy/cport/cimport/...) with no name field,
; so we capture the step node itself and let Zed render the keyword text as
; the label (same convention as do_block/macro_do_block below).
(proc_generic_step
  name: (proc_name) @name) @item
(proc_copy_step) @item
(proc_cport_step) @item
(proc_cimport_step) @item
; Phase 3 C1-C3 — the 12 converted PROCs. Each per-proc step node emits the
; PROC name as a keyword alias token, so @item on the step node lets Zed render
; the keyword text as the outline label.
(proc_sort_step) @item
(proc_datasets_step) @item
(proc_append_step) @item
(proc_standard_step) @item
(proc_printto_step) @item
(proc_transpose_step) @item
(proc_contents_step) @item
(proc_compare_step) @item
(proc_options_step) @item
(proc_print_step) @item
(proc_means_step) @item
(proc_freq_step) @item
; Phase 3 D — the 19 converted STAT/GRAPH PROCs.
(proc_reg_step) @item
(proc_glm_step) @item
(proc_mixed_step) @item
(proc_anova_step) @item
(proc_phreg_step) @item
(proc_genmod_step) @item
(proc_factor_step) @item
(proc_princomp_step) @item
(proc_logistic_step) @item
(proc_ttest_step) @item
(proc_lifetest_step) @item
(proc_univariate_step) @item
(proc_sgplot_step) @item
(proc_gplot_step) @item
(proc_format_step) @item
(proc_fcmp_step) @item
(proc_sql_step) @item
(proc_report_step) @item
(proc_tabulate_step) @item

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
