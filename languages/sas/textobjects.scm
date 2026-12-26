; SAS Vim Text Objects for Zed

; Macro and FCMP callables -> function
(macro_definition) @function.around
(macro_definition
  ";"
  (_)+ @function.inside
  "%mend")

(fcmp_function_block) @function.around
(fcmp_function_block
  ";"
  (_)+ @function.inside
  "endsub")

(fcmp_subroutine_block) @function.around
(fcmp_subroutine_block
  ";"
  (_)+ @function.inside
  "endsub")

; Steps and scoping blocks -> class
(data_step) @class.around
(data_step
  (statement)+ @class.inside)

(proc_step) @class.around
(proc_generic_step
  body: (proc_body) @class.inside)

(do_block) @class.around
(do_block
  ";"
  (_)+ @class.inside
  "end")

(macro_do_block) @class.around
(macro_do_block
  ";"
  (_)+ @class.inside
  "%end")

(select_statement) @class.around
(select_statement
  ";"
  (_)+ @class.inside
  "end")

(gtl_define_block) @class.around
(gtl_define_block
  ";"
  (_)+ @class.inside
  "end")

(gtl_begingraph_block) @class.around
(gtl_layout_block) @class.around

(template_define_block) @class.around
(template_define_block
  ";"
  (_)+ @class.inside
  "end")

(rsubmit_block) @class.around
(submit_block) @class.around
(ds2_block) @class.around
(iml_module_block) @class.around

; Comments -> comment
(block_comment) @comment.around
(block_comment) @comment.inside
(line_comment) @comment.around
(line_comment) @comment.inside
(macro_comment) @comment.around
(macro_comment) @comment.inside
