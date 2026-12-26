; Embedded language injections for PROC PYTHON, PROC LUA, and PROC R submit blocks
; Uses Zed's built-in tree-sitter grammars for python, lua, and r.

(proc_generic_step
  name: (proc_name) @_proc
  body: (proc_body
    (submit_block
      body: (embedded_code) @injection.content))
  (#match? @_proc "^[Pp][Yy][Tt][Hh][Oo][Nn]$")
  (#set! injection.language "python"))

(proc_generic_step
  name: (proc_name) @_proc
  body: (proc_body
    (submit_block
      body: (embedded_code) @injection.content))
  (#match? @_proc "^[Ll][Uu][Aa]$")
  (#set! injection.language "lua"))

(proc_generic_step
  name: (proc_name) @_proc
  body: (proc_body
    (submit_block
      body: (embedded_code) @injection.content))
  (#match? @_proc "^[Rr]$")
  (#set! injection.language "r"))
