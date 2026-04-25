; SAS Vim Text Objects for Zed
; Source: grammar container nodes + Zed text object captures
; D-10: Standard Vim mappings

; %MACRO definitions -> function
(macro_definition) @function.around
(macro_definition
  name: (_) @function.inside)

; DATA steps -> class
(data_step) @class.around
(data_step
  name: (_) @class.inside
  (statement)*)

; DO blocks -> block
(do_block) @block.around
(do_block
  (statement)* @block.inside)

; %DO blocks -> block
(macro_do_block) @block.around
(macro_do_block
  (statement)* @block.inside)

; Comments -> comment
(block_comment) @comment.around
(block_comment) @comment.inside
(line_comment) @comment.around
(line_comment) @comment.inside
(macro_comment) @comment.around
(macro_comment) @comment.inside
