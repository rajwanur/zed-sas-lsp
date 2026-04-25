; SAS Bracket Matching for Zed
; Source: Zed @open/@close captures
; Only punctuation brackets present in the grammar.
; Note: Curly braces { } are NOT in the grammar -- removed.
; Note: DO/END and %DO/%END are structural brackets matched via
;   AST node containment by Zed, not via brackets.scm.

; Parentheses
"(" @open
")" @close

; Square brackets (used in array declarations)
"[" @open
"]" @close
