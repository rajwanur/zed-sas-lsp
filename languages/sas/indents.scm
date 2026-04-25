; SAS Auto-Indentation for Zed
; Source: grammar container nodes + Zed @indent/@end captures
; D-09: Full nesting -- DATA, PROC, macro definitions, DO blocks all indented

(data_step) @indent
(proc_step) @indent
(macro_definition) @indent
(do_block) @indent
(macro_do_block) @indent
