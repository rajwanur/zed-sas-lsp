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

; DO blocks -> class (Zed recognizes class/function/comment; "block" is not a
; recognized textobject prefix and emits WARN logs. DO blocks are scoping
; constructs like DATA steps, so class.around/inside is the closest recognized
; category — vim cac/cic selects the nearest enclosing scope.)
(do_block) @class.around
(do_block
  (statement)* @class.inside)

; %DO blocks -> class (same rationale as DO blocks above)
(macro_do_block) @class.around
(macro_do_block
  (statement)* @class.inside)

; Comments -> comment
(block_comment) @comment.around
(block_comment) @comment.inside
(line_comment) @comment.around
(line_comment) @comment.inside
(macro_comment) @comment.around
(macro_comment) @comment.inside
