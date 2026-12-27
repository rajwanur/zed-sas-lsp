/**
 * Centralized grammar node type constants for the SAS tree-sitter grammar.
 * Per Anti-Pattern 4: ALL grammar node type strings must be referenced from here,
 * never hardcoded as string literals elsewhere.
 */

export const NODE_TYPES = {
  // Top-level structures
  source_file: "source_file",
  data_step: "data_step",
  proc_step: "proc_step",

  // Macro language
  macro_definition: "macro_definition",
  macro_parameters: "macro_parameters",
  macro_parameter: "macro_parameter",
  macro_parameter_default: "macro_parameter_default",
  macro_let_statement: "macro_let_statement",
  macro_variable_reference: "macro_variable_reference",
  macro_do_block: "macro_do_block",
  macro_global_statement: "macro_global_statement",
  macro_local_statement: "macro_local_statement",
  macro_statement: "macro_statement",
  macro_if_statement: "macro_if_statement",
  macro_expression: "macro_expression",
  macro_function_call: "macro_function_call",
  macro_function_name: "macro_function_name",
  macro_quoting_function: "macro_quoting_function",
  macro_call_statement: "macro_call_statement",
  macro_call_name: "macro_call_name",
  macro_label_statement: "macro_label_statement",
  macro_goto_statement: "macro_goto_statement",
  macro_return_statement: "macro_return_statement",
  macro_abort_statement: "macro_abort_statement",
  macro_symdel_statement: "macro_symdel_statement",
  macro_compound_name: "macro_compound_name",
  macro_text: "macro_text",
  macro_text_token: "macro_text_token",
  macro_quoted_text: "macro_quoted_text",
  macro_quoted_text_token: "macro_quoted_text_token",
  macro_comment: "macro_comment",

  // DATA step
  do_block: "do_block",
  select_statement: "select_statement",
  when_clause: "when_clause",
  otherwise_clause: "otherwise_clause",
  statement: "statement",
  assignment_statement: "assignment_statement",
  call_statement: "call_statement",
  cards_statement: "cards_statement",
  cards4_statement: "cards4_statement",
  if_statement: "if_statement",
  set_statement: "set_statement",
  merge_statement: "merge_statement",
  length_statement: "length_statement",
  format_statement: "format_statement",
  informat_statement: "informat_statement",
  label_statement: "label_statement",
  attrib_statement: "attrib_statement",
  retain_statement: "retain_statement",
  array_statement: "array_statement",
  keep_statement: "keep_statement",
  drop_statement: "drop_statement",
  var_range: "var_range",
  bare_statement: "bare_statement",
  identifier: "identifier",
  expression: "expression",
  function_call: "function_call",
  comparison_operator: "comparison_operator",
  format_specifier: "format_specifier",
  quoted_string: "quoted_string",
  double_quoted_string: "double_quoted_string",
  single_quoted_string: "single_quoted_string",
  number: "number",

  // PROC step
  proc_generic_step: "proc_generic_step",
  proc_body: "proc_body",
  proc_name: "proc_name",
  proc_options: "proc_options",
  proc_option: "proc_option",
  proc_option_key: "proc_option_key",
  proc_option_flag: "proc_option_flag",
  proc_statement: "proc_statement",
  proc_statement_keyword: "proc_statement_keyword",
  proc_select_statement: "proc_select_statement",
  proc_output_statement: "proc_output_statement",
  style_override_block: "style_override_block",
  fcmp_function_block: "fcmp_function_block",
  fcmp_subroutine_block: "fcmp_subroutine_block",
  gtl_define_block: "gtl_define_block",
  gtl_begingraph_block: "gtl_begingraph_block",
  gtl_layout_block: "gtl_layout_block",
  gtl_attrmap_block: "gtl_attrmap_block",
  gtl_container_block: "gtl_container_block",
  gtl_block_keyword: "gtl_block_keyword",
  gtl_end_keyword: "gtl_end_keyword",
  template_define_block: "template_define_block",
  ds2_block: "ds2_block",
  ds2_dcl_statement: "ds2_dcl_statement",
  iml_module_block: "iml_module_block",
  iml_expression: "iml_expression",
  new_expression: "new_expression",
  calculated_expression: "calculated_expression",
  statement_label: "statement_label",
  submit_block: "submit_block",
  embedded_code: "embedded_code",
  report_compute_statement: "report_compute_statement",
  sql_into_clause: "sql_into_clause",
  sql_select_statement: "sql_select_statement",
  sql_create_table: "sql_create_table",
  sql_create_view: "sql_create_view",
  // Per-proc structs were collapsed into the single proc_generic_step /
  // proc_option_key / proc_option_flag rules (aggressive refactor to shrink
  // parser.c STATE_COUNT). The proc name is read from the generic step's
  // 'name' field; option keys/flags are matched by node type + suffix. No
  // per-proc node-type constants remain.

  // Global statements
  global_statement: "global_statement",
  libname_statement: "libname_statement",
  filename_statement: "filename_statement",
  include_statement: "include_statement",
  options_statement: "options_statement",
  title_statement: "title_statement",
  footnote_statement: "footnote_statement",
  goptions_statement: "goptions_statement",
  axis_statement: "axis_statement",
  legend_statement: "legend_statement",
  pattern_statement: "pattern_statement",
  symbol_statement: "symbol_statement",
  note_statement: "note_statement",
  graph_option_key: "graph_option_key",
  ods_statement: "ods_statement",
  ods_destination: "ods_destination",
  ods_option: "ods_option",
  ods_option_key: "ods_option_key",
  x_statement: "x_statement",
  cas_statement: "cas_statement",
  caslib_statement: "caslib_statement",
  signon_statement: "signon_statement",
  signoff_statement: "signoff_statement",
  rsubmit_block: "rsubmit_block",
  misc_global_statement: "misc_global_statement",
  global_statement_keyword: "global_statement_keyword",

  // Comments
  line_comment: "line_comment",
  block_comment: "block_comment",

  // Data references
  data_name: "data_name",
  data_reference: "data_reference",
  data_set_option: "data_set_option",
  data_set_option_key: "data_set_option_key",
} as const;

export type NodeType = (typeof NODE_TYPES)[keyof typeof NODE_TYPES];

/**
 * Diagnostic codes following sas.{category}.{specific} convention.
 * Used for code action linkage and diagnostic categorization.
 */
export const DIAGNOSTIC_CODES = {
  // Syntax errors (from tree-sitter ERROR/MISSING nodes)
  SYNTAX_ERROR: "sas.syntax.error",
  MISSING_SEMICOLON: "sas.syntax.missing-semicolon",
  MISSING_RUN: "sas.syntax.missing-run",
  MISSING_QUIT: "sas.syntax.missing-quit",
  MISSING_END: "sas.syntax.missing-end",
  MISSING_MACRO_END: "sas.syntax.missing-mend",
  UNCLOSED_CONSTRUCT: "sas.syntax.unclosed-construct",

  // Semantic warnings (from rule-based linter)
  UNDECLARED_VARIABLE: "sas.semantic.undeclared-variable",
  MISSING_MEND_LABEL: "sas.semantic.missing-mend-label",
  UNUSED_PARAM: "sas.semantic.unused-param",
  UNMATCHED_DO: "sas.semantic.unmatched-do",
  UNMATCHED_END: "sas.semantic.unmatched-end",
  // Phase 2 (2C) — new semantic rules
  UNBALANCED_PROC_RUN: "sas.semantic.unbalanced-proc-run",
  DEPRECATED_SYNTAX: "sas.semantic.deprecated-syntax",
  NAMING_CONVENTION: "sas.semantic.naming-convention",
  UNREACHABLE_AFTER_RUN: "sas.semantic.unreachable-after-run",
  // Phase 3 (per-proc options) — invalid option for the proc it appears in.
  INVALID_PROC_OPTION: "sas.semantic.invalid-proc-option",
  // v0.4.0 — additional high-signal SAS semantic rules
  SINGLE_QUOTED_MACRO_REF: "sas.semantic.single-quoted-macro-ref",
  INTERACTIVE_PROC_RUN: "sas.semantic.interactive-proc-run",
  MISSING_DATA_RUN: "sas.semantic.missing-data-run",
  MERGE_WITHOUT_BY: "sas.semantic.merge-without-by",
  IMPLICIT_GLOBAL_LET: "sas.semantic.implicit-global-let",
  DUPLICATE_MACRO: "sas.semantic.duplicate-macro",
} as const;

export type DiagnosticCode = (typeof DIAGNOSTIC_CODES)[keyof typeof DIAGNOSTIC_CODES];

export const SYMBOL_KINDS = {
  MACRO: "macro",
  VARIABLE: "variable",
  PARAMETER: "parameter",
  DATASET: "dataset",
  LIBRARY: "library",
  // Phase 2 additions — cursor-symbol kinds for hover/completion classification.
  // These are not stored in SymbolIndex (only the 5 above are); they classify
  // the token under the cursor for lookup against the catalog data layer.
  PROC: "proc",
  FUNCTION: "function",
  MACRO_FUNCTION: "macro-function",
  KEYWORD: "keyword",
  STATEMENT: "statement",
  FORMAT: "format",
  // A PROC/data-set option keyword (e.g. data=, out=, keep=, where=) classified
  // by its syntactic context (ancestor proc_option/proc_option_key/
  // data_set_option) rather than its text. Distinct from KEYWORD/STATEMENT so
  // the hover renderer can look up option-specific documentation.
  OPTION: "option",
  COLOR: "color",
  DATA_VARIABLE: "data-variable",
  FCMP_FUNCTION: "fcmp-function",
  TEMPLATE: "template",
  FILENAME: "filename",
  IML_MODULE: "iml-module",
} as const;

export type SymbolKind = (typeof SYMBOL_KINDS)[keyof typeof SYMBOL_KINDS];
