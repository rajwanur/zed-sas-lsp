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

; --- PROC FCMP / TTEST / LIFETEST statement keywords (Phase 3 G15-G17) ---
; Literal-keyword captures, valid only for keywords that the grammar registers
; as anonymous token types. NOT all PROC statement keywords qualify: `paired`,
; `time`, `strata` use grammar rules that get GLR-routed away at runtime (no
; anonymous token is registered), and `outlib`/`cmplib` are consumed by
; proc_option_key (never standalone tokens) — capturing those here makes Zed's
; query loader reject the ENTIRE highlights query with "Invalid node type",
; disabling all SAS highlighting. Only capture validated anonymous tokens.
"function" @keyword
"subroutine" @keyword
"endsub" @keyword
"outargs" @keyword
"return" @keyword

; --- PROC IMPORT / EXPORT wizard body-statement keywords (Phase 3 G19) ---
; These were previously only recognized on the header line via proc_options;
; G19 added them as body statements (the SAS-wizard multi-line style), so they
; now appear as leading keywords in the proc body and need their own capture.
"getnames" @keyword
"datarow" @keyword
"guessingrows" @keyword
"putnames" @keyword
"sheet" @keyword
"range" @keyword

; --- Shared PROC option keywords (Phase 3 — baseline set) ---
; Each literal here is a registered anonymous token (aliased in proc_option_key),
; validated by the highlights.test.ts guard to prevent the "one bad literal
; disables all highlighting" failure. Note: "in" is already captured at the
; logical-operator group above (line 66) and is the same anonymous token, so it
; is not repeated here.
"library" @keyword
"file" @keyword
"memtype" @keyword

; --- Function calls (base SAS) ---
(function_call
  name: (identifier) @function)

; --- Assignment targets (variable context) ---
(assignment_statement
  target: (identifier) @variable)

; --- ODS statements ---
(ods_statement) @keyword

; --- Macro language constructs (D-02: @preproc for visual distinction) ---
; These container captures tint the whole macro block. The individual % keyword
; tokens are captured as @keyword in the macro-keywords section at the end of
; this file, which takes precedence at their exact token ranges (Zed resolves
; overlapping captures last-wins) so the keywords stand out against the tint.
(macro_definition) @preproc
(macro_do_block) @preproc
(macro_let_statement) @preproc
(macro_global_statement) @preproc
(macro_if_statement) @preproc
(macro_local_statement) @preproc
(macro_call_statement) @preproc
(macro_put_statement) @preproc

; --- Macro functions (distinct from base SAS functions) ---
; The individual %function keyword tokens are captured by the explicit literal
; captures in the macro-keywords section at the end of this file (which fire on
; every built-in macro function regardless of whether the name field binds).

; --- Macro variable references (D-01: @constant) ---
(macro_variable_reference) @constant

; --- Section headers (D-03: @constructor for DATA/PROC names) ---
(data_step
  name: (data_name) @constructor)
; proc_step is a choice() dispatcher: the name field lives on the inner
; per-proc *_step child (proc_generic_step keeps the proc_name field; per-proc
; structs like proc_copy_step emit the name as a keyword alias with no name
; field). Capture the generic-step name; per-proc steps are highlighted via
; their keyword alias token (e.g. "copy" @keyword below).
(proc_generic_step
  name: (proc_name) @constructor)
; The PROC name keywords for per-proc structs are registered anonymous tokens
; (aliased in each per-proc *_step rule). Phase 3 B1-C3 (COPY/CPORT/CIMPORT +
; the 12 Phase C PROCs: SORT/DATASETS/APPEND/STANDARD/PRINTTO/TRANSPOSE/
; CONTENTS/COMPARE/OPTIONS/PRINT/MEANS/FREQ). Each literal is a registered
; anonymous token (validated by the highlights.test.ts guard).
"copy" @keyword
"cport" @keyword
"cimport" @keyword
"sort" @keyword
"datasets" @keyword
"append" @keyword
"standard" @keyword
"printto" @keyword
"transpose" @keyword
"contents" @keyword
"compare" @keyword
"options" @keyword
"print" @keyword
"means" @keyword
"freq" @keyword
; Phase 3 D — the 19 converted STAT/GRAPH PROCs.
"reg" @keyword
"glm" @keyword
"mixed" @keyword
"anova" @keyword
"phreg" @keyword
"genmod" @keyword
"factor" @keyword
"princomp" @keyword
"logistic" @keyword
"ttest" @keyword
"lifetest" @keyword
"univariate" @keyword
"sgplot" @keyword
"gplot" @keyword
; "format" @keyword already captured at line 53 (data-step _format_keyword aliases
; to the same anonymous 'format' token as _proc_format_keyword).
"fcmp" @keyword
"sql" @keyword
"report" @keyword
"tabulate" @keyword

; --- PROC option keys (Phase 3) — node-capture baseline.
; Every recognized option key (aliased in proc_option_key) gets keyword color.
; This layer always loads (node-type captures never trigger "invalid node type")
; and guarantees highlighting even before per-proc literal captures are validated.
(proc_option_key) @keyword
; Per-proc option keys (Phase 3 B1-B3): copy/cport/cimport_option_key.
; Same node-capture approach so COPY's in/out/memtype/index/... and the
; equivalent CPORT/CIMPORT keys highlight uniformly regardless of which
; alias arm the parser took.
(copy_option_key) @keyword
(cport_option_key) @keyword
(cimport_option_key) @keyword
; Per-proc option keys (Phase 3 C1-C3): one option_key node type per converted
; PROC. Node-type captures always load (no anon-token registration risk), so
; these are the robust layer regardless of literal-keyword coverage above.
(sort_option_key) @keyword
(datasets_option_key) @keyword
(append_option_key) @keyword
(standard_option_key) @keyword
(printto_option_key) @keyword
(transpose_option_key) @keyword
(contents_option_key) @keyword
(compare_option_key) @keyword
(options_option_key) @keyword
(print_option_key) @keyword
(means_option_key) @keyword
(freq_option_key) @keyword
; Phase 3 D — one option_key node type per converted STAT/GRAPH PROC. Phase D
; structs use a SINGLE <name>_option_key rule (no flag/key split), so only
; option_key captures are needed here (unlike Phase B/C's flag captures).
(reg_option_key) @keyword
(glm_option_key) @keyword
(mixed_option_key) @keyword
(anova_option_key) @keyword
(phreg_option_key) @keyword
(genmod_option_key) @keyword
(factor_option_key) @keyword
(princomp_option_key) @keyword
(logistic_option_key) @keyword
(ttest_option_key) @keyword
(lifetest_option_key) @keyword
(univariate_option_key) @keyword
(sgplot_option_key) @keyword
(gplot_option_key) @keyword
(format_option_key) @keyword
(fcmp_option_key) @keyword
(sql_option_key) @keyword
(report_option_key) @keyword
(tabulate_option_key) @keyword
; Per-proc boolean flags (move/force/clone/...) — captured as a named node so
; they highlight without depending on per-keyword anon-token registration.
(copy_option_flag) @keyword
(cport_option_flag) @keyword
(cimport_option_flag) @keyword
; Phase 3 C1-C3 per-proc boolean flags — same node-capture approach.
(sort_option_flag) @keyword
(datasets_option_flag) @keyword
(append_option_flag) @keyword
(standard_option_flag) @keyword
(printto_option_flag) @keyword
(transpose_option_flag) @keyword
(contents_option_flag) @keyword
(compare_option_flag) @keyword
(options_option_flag) @keyword
(print_option_flag) @keyword
(means_option_flag) @keyword
(freq_option_flag) @keyword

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

; --- Macro keywords (SAS macro language: %macro/%mend/%do/%end/...) ---
; These are anonymous (un-named) nodes in the grammar, matched by literal -- the
; same pattern as the base-SAS control-flow keywords above. Placed last so they
; win over the @preproc container captures at each keyword's exact token range,
; making the macro keywords visually distinct from the tinted macro body.
"%macro" @keyword
"%mend" @keyword
"%do" @keyword
"%end" @keyword
"%to" @keyword
"%by" @keyword
"%while" @keyword
"%until" @keyword
"%if" @keyword
"%then" @keyword
"%else" @keyword
"%let" @keyword
"%global" @keyword
"%local" @keyword
"%put" @keyword

; --- Macro function names (%sysfunc/%scan/%eval/...) ---
; Anonymous keyword tokens for SAS built-in macro functions. Captured as
; @function to match the named-node capture in macro_function_call above, so
; all macro function references -- whether the named field binds or the bare
; keyword appears -- share the function color.
"%sysfunc" @function
"%scan" @function
"%substr" @function
"%upcase" @function
"%lowcase" @function
"%length" @function
"%index" @function
"%eval" @function
"%sysevalf" @function
"%str" @function
"%nrstr" @function
"%bquote" @function
"%nrbquote" @function
"%unquote" @function
