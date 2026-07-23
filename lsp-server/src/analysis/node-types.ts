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
  macro_comment: "macro_comment",

  // DATA step
  do_block: "do_block",
  statement: "statement",
  assignment_statement: "assignment_statement",
  cards_statement: "cards_statement",
  cards4_statement: "cards4_statement",
  if_statement: "if_statement",
  set_statement: "set_statement",
  merge_statement: "merge_statement",
  identifier: "identifier",
  expression: "expression",
  function_call: "function_call",
  quoted_string: "quoted_string",
  number: "number",

  // PROC step
  proc_body: "proc_body",
  proc_name: "proc_name",
  proc_options: "proc_options",
  proc_option: "proc_option",
  proc_option_key: "proc_option_key",
  proc_option_flag: "proc_option_flag",
  // Per-proc structs (Phase 3 B-D). proc_step is now a choice() dispatcher
  // routing on the proc-name token; these are the per-proc step + option nodes.
  proc_copy_step: "proc_copy_step",
  copy_option: "copy_option",
  copy_option_key: "copy_option_key",
  // PROC CPORT per-proc struct (Phase 3 B2).
  proc_cport_step: "proc_cport_step",
  cport_option: "cport_option",
  cport_option_key: "cport_option_key",
  // PROC CIMPORT per-proc struct (Phase 3 B3).
  proc_cimport_step: "proc_cimport_step",
  cimport_option: "cimport_option",
  cimport_option_key: "cimport_option_key",
  // PROC SORT per-proc struct (Phase 3 C1).
  proc_sort_step: "proc_sort_step",
  sort_option: "sort_option",
  sort_option_key: "sort_option_key",
  // PROC DATASETS per-proc struct (Phase 3 C2 / Task 12).
  proc_datasets_step: "proc_datasets_step",
  datasets_option: "datasets_option",
  datasets_option_key: "datasets_option_key",
  // PROC APPEND per-proc struct (Phase 3 C3 / Task 13).
  proc_append_step: "proc_append_step",
  append_option: "append_option",
  append_option_key: "append_option_key",
  // PROC STANDARD per-proc struct (Phase 3 C3 / Task 14).
  proc_standard_step: "proc_standard_step",
  standard_option: "standard_option",
  standard_option_key: "standard_option_key",
  // PROC PRINTTO per-proc struct (Phase 3 C3 / Task 15).
  proc_printto_step: "proc_printto_step",
  printto_option: "printto_option",
  printto_option_key: "printto_option_key",
  // PROC TRANSPOSE per-proc struct (Phase 3 C3 / Task 16).
  proc_transpose_step: "proc_transpose_step",
  transpose_option: "transpose_option",
  transpose_option_key: "transpose_option_key",
  // PROC CONTENTS per-proc struct (Phase 3 C3 / Task 17).
  proc_contents_step: "proc_contents_step",
  contents_option: "contents_option",
  contents_option_key: "contents_option_key",
  // PROC COMPARE per-proc struct (Phase 3 C3 / Task 18).
  proc_compare_step: "proc_compare_step",
  compare_option: "compare_option",
  compare_option_key: "compare_option_key",
  // PROC FREQ per-proc struct (Phase 3 C3 / Task 22).
  proc_freq_step: "proc_freq_step",
  freq_option: "freq_option",
  freq_option_key: "freq_option_key",
  // PROC OPTIONS per-proc struct (Phase 3 C3 / Task 19).
  proc_options_step: "proc_options_step",
  options_option: "options_option",
  options_option_key: "options_option_key",
  // PROC PRINT per-proc struct (Phase 3 C3 / Task 20).
  proc_print_step: "proc_print_step",
  print_option: "print_option",
  print_option_key: "print_option_key",
  // PROC MEANS per-proc struct (Phase 3 C3 / Task 21).
  proc_means_step: "proc_means_step",
  means_option: "means_option",
  means_option_key: "means_option_key",
  // PROC REG per-proc struct (Phase 3 D).
  proc_reg_step: "proc_reg_step",
  reg_option: "reg_option",
  reg_option_key: "reg_option_key",
  // PROC GLM per-proc struct (Phase 3 D).
  proc_glm_step: "proc_glm_step",
  glm_option: "glm_option",
  glm_option_key: "glm_option_key",
  // PROC MIXED per-proc struct (Phase 3 D).
  proc_mixed_step: "proc_mixed_step",
  mixed_option: "mixed_option",
  mixed_option_key: "mixed_option_key",
  // PROC ANOVA per-proc struct (Phase 3 D).
  proc_anova_step: "proc_anova_step",
  anova_option: "anova_option",
  anova_option_key: "anova_option_key",
  // PROC PHREG per-proc struct (Phase 3 D).
  proc_phreg_step: "proc_phreg_step",
  phreg_option: "phreg_option",
  phreg_option_key: "phreg_option_key",
  // PROC GENMOD per-proc struct (Phase 3 D).
  proc_genmod_step: "proc_genmod_step",
  genmod_option: "genmod_option",
  genmod_option_key: "genmod_option_key",
  // PROC FACTOR per-proc struct (Phase 3 D).
  proc_factor_step: "proc_factor_step",
  factor_option: "factor_option",
  factor_option_key: "factor_option_key",
  // PROC PRINCOMP per-proc struct (Phase 3 D).
  proc_princomp_step: "proc_princomp_step",
  princomp_option: "princomp_option",
  princomp_option_key: "princomp_option_key",
  // PROC LOGISTIC per-proc struct (Phase 3 D).
  proc_logistic_step: "proc_logistic_step",
  logistic_option: "logistic_option",
  logistic_option_key: "logistic_option_key",
  // PROC TTEST per-proc struct (Phase 3 D).
  proc_ttest_step: "proc_ttest_step",
  ttest_option: "ttest_option",
  ttest_option_key: "ttest_option_key",
  // PROC LIFETEST per-proc struct (Phase 3 D).
  proc_lifetest_step: "proc_lifetest_step",
  lifetest_option: "lifetest_option",
  lifetest_option_key: "lifetest_option_key",
  // PROC UNIVARIATE per-proc struct (Phase 3 D).
  proc_univariate_step: "proc_univariate_step",
  univariate_option: "univariate_option",
  univariate_option_key: "univariate_option_key",
  // PROC SGPLOT per-proc struct (Phase 3 D).
  proc_sgplot_step: "proc_sgplot_step",
  sgplot_option: "sgplot_option",
  sgplot_option_key: "sgplot_option_key",
  // PROC GPLOT per-proc struct (Phase 3 D).
  proc_gplot_step: "proc_gplot_step",
  gplot_option: "gplot_option",
  gplot_option_key: "gplot_option_key",
  // PROC FORMAT per-proc struct (Phase 3 D).
  proc_format_step: "proc_format_step",
  format_option: "format_option",
  format_option_key: "format_option_key",
  // PROC FCMP per-proc struct (Phase 3 D).
  proc_fcmp_step: "proc_fcmp_step",
  fcmp_option: "fcmp_option",
  fcmp_option_key: "fcmp_option_key",
  // PROC SQL per-proc struct (Phase 3 D).
  proc_sql_step: "proc_sql_step",
  sql_option: "sql_option",
  sql_option_key: "sql_option_key",
  // PROC REPORT per-proc struct (Phase 3 D).
  proc_report_step: "proc_report_step",
  report_option: "report_option",
  report_option_key: "report_option_key",
  // PROC TABULATE per-proc struct (Phase 3 D).
  proc_tabulate_step: "proc_tabulate_step",
  tabulate_option: "tabulate_option",
  tabulate_option_key: "tabulate_option_key",

  // Global statements
  global_statement: "global_statement",
  libname_statement: "libname_statement",
  filename_statement: "filename_statement",
  options_statement: "options_statement",
  title_statement: "title_statement",
  footnote_statement: "footnote_statement",

  // Comments
  line_comment: "line_comment",
  block_comment: "block_comment",

  // Data references
  data_name: "data_name",
  data_reference: "data_reference",
  data_set_option: "data_set_option",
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
} as const;

export type SymbolKind = (typeof SYMBOL_KINDS)[keyof typeof SYMBOL_KINDS];
