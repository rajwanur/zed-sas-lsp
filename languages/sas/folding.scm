; SAS Folding Ranges for Zed

; Structural blocks
(data_step) @fold
(proc_step) @fold
(macro_definition) @fold
(do_block) @fold
(macro_do_block) @fold
(select_statement) @fold
(fcmp_function_block) @fold
(fcmp_subroutine_block) @fold
(gtl_define_block) @fold
(template_define_block) @fold
(report_compute_statement) @fold

; Comments (multi-line folds cleanly; single-line is a no-op)
(block_comment) @fold
(macro_comment) @fold
