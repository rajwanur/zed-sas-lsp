; SAS Document Outline for Zed

; DATA and PROC steps (anchor . prevents duplicate items on multi-dataset DATA steps)
(data_step
  "data" @context .
  name: (data_name) @name) @item

(proc_generic_step
  "proc" @context .
  name: (proc_name) @name) @item

; Macro definitions (anchor . prevents duplicate item from closing %mend name)
(macro_definition
  "%macro" @context .
  name: (identifier) @name) @item

; FCMP and GTL definitions
(fcmp_function_block
  "function" @context .
  name: (identifier) @name) @item

(fcmp_subroutine_block
  "subroutine" @context .
  name: (identifier) @name) @item

(gtl_define_block
  "define" @context
  name: (_) @name) @item

(template_define_block
  "define" @context
  name: (_) @name) @item

(ds2_block
  "method" @context .
  name: (_) @name) @item

(ds2_block
  "data" @context
  (data_name) @name) @item

(iml_module_block
  "start" @context .
  (identifier) @name) @item

(rsubmit_block
  "rsubmit" @context) @item

; Nested control blocks
(do_block) @item
(macro_do_block) @item
(select_statement) @item

; DATA-step declarations
(label_statement
  (identifier) @name) @item

(format_statement
  (identifier) @name) @item

(informat_statement
  (identifier) @name) @item

; Global statements
(global_statement
  (libname_statement
    "libname" @context .
    name: (identifier) @name)) @item

(global_statement
  (filename_statement
    "filename" @context .
    name: (identifier) @name)) @item

(global_statement
  (include_statement) @context) @item

(global_statement
  (options_statement) @context) @item

(global_statement
  (title_statement) @context) @item

(global_statement
  (footnote_statement) @context) @item

(global_statement
  (goptions_statement) @context) @item

(global_statement
  (axis_statement) @context) @item

(global_statement
  (legend_statement) @context) @item

(global_statement
  (pattern_statement) @context) @item

(global_statement
  (symbol_statement) @context) @item

(global_statement
  (x_statement) @context) @item

(global_statement
  (cas_statement) @context) @item

(global_statement
  (caslib_statement) @context) @item

(global_statement
  (misc_global_statement
    keyword: (global_statement_keyword) @context)) @item
