; SAS Bracket Matching for Zed
; Note: DO/END and %DO/%END are structural blocks matched via AST containment.

; Parentheses
"(" @open
")" @close

; Square brackets (array subscripts, PROC REPORT style attributes, etc.)
"[" @open
"]" @close

; Curly braces (array subscripts, PROC statement options, etc.)
"{" @open
"}" @close
