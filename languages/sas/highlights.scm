; SAS Syntax Highlighting for Zed
; Source: tree-sitter-sas/src/node-types.json + Zed verified capture names
; Ordered lowest priority (left) to highest (right) per Zed resolution rules

; --- Comments ---
(block_comment) @comment
(line_comment) @comment
(macro_comment) @comment

; --- Strings ---
(quoted_string) @string

; --- Numbers ---
(number) @number

; --- Punctuation ---
";" @punctuation.delimiter
"." @punctuation.delimiter
"," @punctuation.delimiter

; --- Operators (from binary_expression field) ---
(binary_expression operator: _ @operator)

; --- Keywords: SAS control flow (anonymous nodes) ---
; These are anonymous (un-named) nodes in the grammar, matched by literal.
; Verified against tree-sitter-sas/src/node-types.json anonymous types.
"if" @keyword
"then" @keyword
"else" @keyword
"do" @keyword
"end" @keyword
"run" @keyword
"quit" @keyword
"to" @keyword
"by" @keyword
"while" @keyword
"until" @keyword
"return" @keyword
"goto" @keyword
"where" @keyword
"set" @keyword
"merge" @keyword
"update" @keyword
"modify" @keyword
"output" @keyword
"delete" @keyword
"retain" @keyword
"keep" @keyword
"drop" @keyword
"rename" @keyword
"array" @keyword
"attrib" @keyword
"format" @keyword
"informat" @keyword
"length" @keyword
"label" @keyword
"input" @keyword
"put" @keyword
"call" @keyword
"select" @keyword
"when" @keyword
"otherwise" @keyword
"not" @keyword
"and" @keyword
"or" @keyword
"in" @keyword

; --- Section markers ---
"data" @keyword
"proc" @keyword

; --- PROC REPORT keywords (column/define/compute/endcomp/break/rbreak/order/line) ---
"column" @keyword
"define" @keyword
"compute" @keyword
"endcomp" @keyword
"break" @keyword
"rbreak" @keyword
"order" @keyword
"line" @keyword
; DEFINE usage keywords (display/group/analysis/across/order/computed)
(report_usage_keyword) @keyword

; --- PROC MEANS / FREQ / UNIVARIATE statement keywords ---
; Keyed off keyword literals (not node types) because GLR conflict resolution
; routes some statements to differently-named nodes (e.g. 'var' -> tabulate_var_statement,
; 'histogram' -> sgplot_histogram_statement). The keyword token is always present
; regardless of which statement rule wins, so literal keying is robust.
"var" @keyword
"class" @keyword
"freq" @keyword
"weight" @keyword
"id" @keyword
"types" @keyword
"ways" @keyword
"tables" @keyword
"exact" @keyword
"test" @keyword
"histogram" @keyword
"probplot" @keyword
"qqplot" @keyword
"cdfplot" @keyword
"inset" @keyword

; --- Function calls (base SAS) ---
(function_call
  name: (identifier) @function)

; --- Assignment targets (variable context) ---
(assignment_statement
  target: (identifier) @variable)

; --- ODS statements ---
(ods_statement) @keyword

; --- Macro language constructs (D-02: @preproc for visual distinction) ---
(macro_definition) @preproc
(macro_do_block) @preproc
(macro_let_statement) @preproc
(macro_global_statement) @preproc
(macro_if_statement) @preproc
(macro_local_statement) @preproc

; --- Macro functions (distinct from base SAS functions) ---
(macro_function_call
  name: _ @function)

; --- Macro variable references (D-01: @constant) ---
(macro_variable_reference) @constant

; --- Section headers (D-03: @constructor for DATA/PROC names) ---
(data_step
  name: (data_name) @constructor)
(proc_step
  name: (proc_name) @constructor)

; --- SQL clauses (D-08: @type for visual distinction) ---
(sql_select_list) @type
(sql_from_clause) @type
(sql_where_clause) @type
(sql_join_clause) @type
(sql_group_by_clause) @type
(sql_having_clause) @type
(sql_order_by_clause) @type

; --- Format/Informat statements (D-01: @attribute) ---
(format_statement) @attribute
(informat_statement) @attribute

; --- Global statement keywords (highlight the container) ---
(global_statement) @keyword
