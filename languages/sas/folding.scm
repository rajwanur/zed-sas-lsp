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
(gtl_begingraph_block) @fold
(gtl_layout_block) @fold
(gtl_attrmap_block) @fold
(gtl_container_block) @fold
(template_define_block) @fold
(report_compute_statement) @fold
(rsubmit_block) @fold
(submit_block) @fold
(ds2_block) @fold
(iml_module_block) @fold

; Comments (multi-line folds cleanly; single-line is a no-op)
(block_comment) @fold
(macro_comment) @fold
