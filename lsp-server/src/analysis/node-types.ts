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
