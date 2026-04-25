; SAS Document Outline for Zed
; Source: tree-sitter-sas field definitions + Zed outline captures
; D-11: Include steps, macros, and global statements

; DATA steps
(data_step
  name: (data_name) @name) @item

; PROC steps
(proc_step
  name: (proc_name) @name) @item

; Macro definitions
(macro_definition
  name: (identifier) @name) @item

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
