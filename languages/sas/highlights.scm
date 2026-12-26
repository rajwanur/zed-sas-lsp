; SAS Syntax Highlighting for Zed
; Ordered general -> specific (Zed resolves overlapping captures last-wins).
; IMPORTANT: Never capture container blocks (macro_definition, macro_do_block, etc.)
; or else last-wins overrides nested SAS/SQL/DATA highlighting inside macros!

; --- Punctuation & Brackets ---
";" @punctuation.delimiter
"." @punctuation.delimiter
"," @punctuation.delimiter
":" @punctuation.delimiter

"(" @punctuation.bracket
")" @punctuation.bracket
"[" @punctuation.bracket
"]" @punctuation.bracket
"{" @punctuation.bracket
"}" @punctuation.bracket

; --- Operators ---
"=" @operator
(binary_expression operator: _ @operator)
(unary_expression operator: _ @operator)
(macro_binary_expression operator: _ @operator)
(comparison_operator) @operator

; --- Keywords: Step & Control Flow ---
"data" @keyword
"proc" @keyword
"run" @keyword
"quit" @keyword
"cancel" @keyword
"if" @keyword
"then" @keyword
"else" @keyword
"do" @keyword
"end" @keyword
"to" @keyword
"by" @keyword
"while" @keyword
"until" @keyword
"over" @keyword
"select" @keyword
"when" @keyword
"otherwise" @keyword
"leave" @keyword
"continue" @keyword
"return" @keyword
"goto" @keyword
"link" @keyword
"stop" @keyword
"abort" @keyword

; --- Keywords: DATA Step ---
"set" @keyword
"merge" @keyword
"update" @keyword
"modify" @keyword
"where" @keyword
"also" @keyword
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
"infile" @keyword
"file" @keyword
"call" @keyword
"cards" @keyword
"cards4" @keyword
"datalines" @keyword
"datalines4" @keyword
"declare" @keyword
"hash" @keyword
"hiter" @keyword
"descending" @keyword
"notsorted" @keyword
"of" @keyword

; --- Keywords: Logical, Expressions & PROC SQL ---
"and" @keyword
"or" @keyword
"not" @keyword
"in" @keyword
"between" @keyword
"is" @keyword
"missing" @keyword
"null" @keyword
"exists" @keyword
"calculated" @keyword
"distinct" @keyword
"all" @keyword
"as" @keyword
"on" @keyword
"asc" @keyword
"desc" @keyword
"case" @keyword
"from" @keyword
"join" @keyword
"inner" @keyword
"left" @keyword
"right" @keyword
"full" @keyword
"outer" @keyword
"cross" @keyword
"group" @keyword
"having" @keyword
"order" @keyword
"create" @keyword
"table" @keyword
"view" @keyword
"insert" @keyword
"into" @keyword
"values" @keyword
"alter" @keyword
"connect" @keyword
"disconnect" @keyword
"reset" @keyword
"describe" @keyword
"validate" @keyword
"union" @keyword
"intersect" @keyword
"except" @keyword
"corr" @keyword
"trimmed" @keyword
"separated" @keyword

; --- Keywords: Global Statements ---
"libname" @keyword
"filename" @keyword
"options" @keyword
"option" @keyword
"title" @keyword
"footnote" @keyword
"goptions" @keyword
"axis" @keyword
"legend" @keyword
"pattern" @keyword
"symbol" @keyword
"note" @keyword
"ods" @keyword
"dm" @keyword
"cas" @keyword
"caslib" @keyword
"signon" @keyword
"signoff" @keyword
"rsubmit" @keyword
"endrsubmit" @keyword
"rget" @keyword
"rdisplay" @keyword
"systask" @keyword
"waitfor" @keyword
"listtask" @keyword
"killtask" @keyword
"lock" @keyword

; --- Keywords: Specialized PROCs & Consolidated PROC Statements ---
"copy" @keyword
"out" @keyword
"model" @keyword
"tables" @keyword
"value" @keyword
"invalue" @keyword
"picture" @keyword
"statgraph" @keyword
"begingraph" @keyword
"endgraph" @keyword
"layout" @keyword
"endlayout" @keyword
"discreteattrmap" @keyword
"enddiscreteattrmap" @keyword
"rangeattrmap" @keyword
"endrangeattrmap" @keyword
"cell" @keyword
"endcell" @keyword
"cellheader" @keyword
"endcellheader" @keyword
"sidebar" @keyword
"endsidebar" @keyword
"columnaxes" @keyword
"endcolumnaxes" @keyword
"rowaxes" @keyword
"endrowaxes" @keyword
"innermargin" @keyword
"endinnermargin" @keyword
"tagset" @keyword
"event" @keyword
"header" @keyword
"footer" @keyword
"crosstabs" @keyword
"column" @keyword
"columns" @keyword
"define" @keyword
"compute" @keyword
"endcomp" @keyword
"break" @keyword
"rbreak" @keyword
"line" @keyword
"before" @keyword
"after" @keyword
"display" @keyword
"analysis" @keyword
"across" @keyword
"computed" @keyword
"style" @keyword
"function" @keyword
"subroutine" @keyword
"endsub" @keyword
"outargs" @keyword
"index" @keyword
"transcode" @keyword
"submit" @keyword
"endsubmit" @keyword
"enddata" @keyword
"package" @keyword
"endpackage" @keyword
"thread" @keyword
"endthread" @keyword
"method" @keyword
"dcl" @keyword
"start" @keyword
"finish" @keyword

(proc_statement_keyword) @keyword
(report_usage_keyword) @keyword
(x_statement) @keyword

; --- Macro Directives (token-level only) ---
"%macro" @preproc
"%mend" @preproc
"%do" @preproc
"%end" @preproc
"%to" @preproc
"%by" @preproc
"%while" @preproc
"%until" @preproc
"%if" @preproc
"%then" @preproc
"%else" @preproc
"%let" @preproc
"%global" @preproc
"%local" @preproc
"%put" @preproc
"%goto" @preproc
"%return" @preproc
"%abort" @preproc
"%symdel" @preproc
"%include" @preproc

; --- Variables, Parameters, Properties, Constructors, Types, Functions & Labels ---
(assignment_statement
  target: (identifier) @variable)
(sum_statement
  target: (identifier) @variable)
(macro_let_statement
  name: (identifier) @variable)
(macro_parameter
  name: (identifier) @variable.parameter)

(proc_option_key) @property
(data_set_option_key) @property
(style_override_block "style" @property)

(data_step
  name: (data_name) @constructor)
(proc_generic_step
  name: (proc_name) @constructor)

(ods_destination) @type.builtin
(ods_option_key) @property
(graph_option_key) @property

(gtl_define_block
  name: (_) @type)
(template_define_block
  name: (_) @type)

(macro_definition
  name: (identifier) @function)
(fcmp_function_block
  name: (identifier) @function)
(fcmp_subroutine_block
  name: (identifier) @function)
(function_call
  name: (identifier) @function)
(call_statement
  name: (identifier) @function)
(method_call
  method: (identifier) @function.method)
(macro_function_call
  name: (macro_function_name) @function)
(macro_quoting_function
  name: (macro_function_name) @function)
(macro_call_statement
  name: (macro_call_name) @function)

(macro_label_statement
  name: (macro_call_name) @label)
(macro_goto_statement
  (identifier) @label)
(goto_statement
  (identifier) @label)
(link_statement
  (identifier) @label)

; --- Formats, Literals, Constants, Strings & Comments (highest precedence) ---
(format_specifier) @attribute
(missing_value) @constant.builtin
(number) @number

(date_literal) @string.special
(time_literal) @string.special
(datetime_literal) @string.special
(hex_literal) @string.special

(name_literal) @variable
(quoted_string) @string
(macro_variable_reference) @constant

(block_comment) @comment
(line_comment) @comment
(macro_comment) @comment
(separator_comment) @comment
