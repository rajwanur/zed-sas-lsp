/**
 * SAS data catalogs for completion and signature help.
 *
 * Phase 1: this module is now a thin consumer of `catalog-provider.ts`, which
 * loads the adopted JSON assets (from `sassoftware/vscode-sas-extension`
 * v1.20.0, Apache-2.0 — see `src/data/README.md`) and merges them with the
 * MIC-curated overlay defined below.
 *
 * Public API is unchanged from the original D-03 design: the same exported
 * names (`ParamInfo`, `FunctionEntry`, `ProcEntry`, `SAS_KEYWORDS`,
 * `PROC_CATALOG`, `FUNCTION_CATALOG`, `AUTO_MACRO_VARS`) with the same shapes.
 * What changed is the source of the breadth — the adopted JSON contributes
 * hundreds of additional entries, while the hand-curated data below is the
 * high-fidelity overlay (typed params, curated descriptions) that takes
 * precedence on conflicts.
 *
 * Historical notes preserved:
 * - Per D-02: Function catalog entries have label+kind for initial completion;
 *   detail+documentation are added by resolve handler.
 * - Per D-04, D-05: the interface shapes below.
 */

import {
  buildCatalog,
  type ParamInfo,
  type FunctionEntry,
  type ProcEntry,
} from "./catalog-provider.js";

// Re-export the typed contract so consumers can keep importing from here.
export { type ParamInfo, type FunctionEntry, type ProcEntry };

// ---------------------------------------------------------------------------
// MIC-curated overlay (high-fidelity layer).
//
// These literals are the data MIC hand-authored before Phase 1. They carry
// typed parameter detail (`ParamInfo[]`) that the adopted JSON lacks, so they
// win on conflicts during the merge. The breadth (every other entry) comes
// from the adopted JSON via catalog-provider.
//
// Prefixing these with MIC_ keeps them private to this module; the public
// exports (SAS_KEYWORDS etc.) are derived from the merged catalog below.
// ---------------------------------------------------------------------------

// -- Interfaces (D-04, D-05) are re-exported from catalog-provider above. --

// -- SAS Keywords (~100) — overlay only --

const MIC_KEYWORDS_OVERLAY: readonly string[] = [
  "DATA",
  "PROC",
  "RUN",
  "QUIT",
  "SET",
  "MERGE",
  "UPDATE",
  "MODIFY",
  "BY",
  "WHERE",
  "IF",
  "THEN",
  "ELSE",
  "DO",
  "END",
  "ARRAY",
  "KEEP",
  "DROP",
  "RENAME",
  "RETAIN",
  "FORMAT",
  "INFORMAT",
  "LABEL",
  "LENGTH",
  "ATTRIB",
  "INPUT",
  "PUT",
  "RETURN",
  "OUTPUT",
  "DELETE",
  "SELECT",
  "WHEN",
  "OTHERWISE",
  "GOPTIONS",
  "OPTIONS",
  "LIBNAME",
  "FILENAME",
  "TITLE",
  "FOOTNOTE",
  "ODS",
  "INFILE",
  "CARDS",
  "DATALINES",
  "CALL",
  "MISSING",
  "STOP",
  "ABORT",
  "LIST",
  "FIRST",
  "LAST",
  "_ALL_",
  "_CHARACTER_",
  "_NUMERIC_",
  "_IN_",
  "_N_",
  "_ERROR_",
  "SUM",
  "OF",
  "NOT",
  "AND",
  "OR",
  "IN",
  "IS",
  "LIKE",
  "BETWEEN",
  "CONTAINS",
  "VAR",
  "CLASS",
  "MODEL",
  "TABLE",
  "CREATE",
  "ALTER",
  "INSERT",
  "FROM",
  "INTO",
  "VALUES",
  "VIEW",
  "CONNECT",
  "DISCONNECT",
  "EXECUTE",
  "RESET",
  "VALIDATE",
  "MEANS",
  "PRINT",
  "SORT",
  "TRANSPOSE",
  "FREQ",
  "TABULATE",
  "REG",
  "GLM",
  "MIXED",
  "SQL",
  "DATASETS",
  "CONTENTS",
  "EXPORT",
  "IMPORT",
  "REPORT",
  "GPLOT",
  "GCHART",
  "UNIVARIATE",
  "CORR",
  "COMPARE",
  "APPEND",
  "SURVEYMEANS",
  "SURVEYFREQ",
  "SURVEYREG",
  "SURVEYLOGISTIC",
  "LOGISTIC",
  "PHREG",
  "LIFETEST",
  "STANDARD",
  "RANK",
  "SCORE",
  "OPTLOAD",
];

// -- PROC Catalog (Top 20) --

const MIC_PROC_OVERLAY: Record<string, ProcEntry> = {
  MEANS: {
    name: "MEANS",
    statements: ["VAR", "CLASS", "BY", "OUTPUT", "WAYS", "TYPES", "FREQ", "WEIGHT"],
    description: "Computes descriptive statistics (mean, std, min, max) for numeric variables",
  },
  PRINT: {
    name: "PRINT",
    statements: ["VAR", "WHERE", "BY", "SUM", "ID", "PAGEBY", "SUMBY", "TITLE"],
    description: "Prints observations from a SAS dataset in a formatted listing",
  },
  SORT: {
    name: "SORT",
    statements: ["BY", "WHERE", "OUT", "NODUPKEY", "NODUP", "DUPOUT"],
    description: "Sorts observations in a SAS dataset by one or more variables",
  },
  TRANSPOSE: {
    name: "TRANSPOSE",
    statements: ["VAR", "BY", "ID", "COPY", "PREFIX", "NAME", "LABEL"],
    description: "Transposes SAS datasets, converting observations to variables or vice versa",
  },
  FREQ: {
    name: "FREQ",
    statements: ["TABLES", "WEIGHT", "BY", "EXACT", "OUTPUT", "TEST"],
    description: "Computes frequency counts and cross-tabulations with chi-square tests",
  },
  TABULATE: {
    name: "TABULATE",
    statements: ["TABLE", "CLASS", "VAR", "BY", "FREQ", "WEIGHT", "KEYLABEL", "FORMAT"],
    description: "Produces summary tables with multidimensional data presentation",
  },
  REG: {
    name: "REG",
    statements: ["MODEL", "BY", "OUTPUT", "PLOT", "TEST", "RESTRICT", "WEIGHT", "ID"],
    description: "Performs linear regression analysis with diagnostic plots and statistics",
  },
  GLM: {
    name: "GLM",
    statements: ["MODEL", "CLASS", "BY", "MEANS", "LSMEANS", "CONTRAST", "ESTIMATE", "OUTPUT"],
    description: "General linear model for ANOVA, ANCOVA, and regression analysis",
  },
  MIXED: {
    name: "MIXED",
    statements: ["MODEL", "CLASS", "RANDOM", "REPEATED", "BY", "LSMEANS", "ESTIMATE", "CONTRAST"],
    description: "Fits linear mixed models with random and repeated effects",
  },
  SQL: {
    name: "SQL",
    statements: ["SELECT", "FROM", "WHERE", "GROUP BY", "HAVING", "ORDER BY", "CREATE", "JOIN"],
    description: "Executes SQL queries against SAS datasets for data manipulation",
  },
  DATASETS: {
    name: "DATASETS",
    statements: ["COPY", "DELETE", "CHANGE", "RENAME", "SAVE", "CONTENTS", "APPEND"],
    description: "Manages SAS datasets: copy, delete, rename, and list library members",
  },
  CONTENTS: {
    name: "CONTENTS",
    statements: ["DATA", "OUT", "SHORT", "POSITION", "NODS", "DIRECTORY"],
    description: "Displays metadata about SAS datasets: variables, formats, labels, and attributes",
  },
  EXPORT: {
    name: "EXPORT",
    statements: ["DATA", "OUTFILE", "DBMS", "REPLACE", "LABEL", "SHEET"],
    description: "Exports SAS datasets to external file formats (CSV, Excel, etc.)",
  },
  IMPORT: {
    name: "IMPORT",
    statements: ["DATAFILE", "OUT", "DBMS", "REPLACE", "GETNAMES", "SHEET", "RANGE"],
    description: "Imports external files (CSV, Excel, etc.) into SAS datasets",
  },
  REPORT: {
    name: "REPORT",
    statements: ["COLUMN", "DEFINE", "COMPUTE", "BREAK", "RBREAK", "WHERE", "BY"],
    description: "Produces detailed and summary reports with customizable layouts",
  },
  GPLOT: {
    name: "GPLOT",
    statements: ["PLOT", "PLOT2", "BY", "WHERE", "SYMBOL", "TITLE", "FOOTNOTE", "LABEL"],
    description: "Creates scatter plots and line plots using SAS/GRAPH",
  },
  GCHART: {
    name: "GCHART",
    statements: ["HBAR", "VBAR", "BLOCK", "PIE", "STAR", "BY", "WHERE", "PATTERN"],
    description: "Creates bar charts, pie charts, and block charts using SAS/GRAPH",
  },
  UNIVARIATE: {
    name: "UNIVARIATE",
    statements: ["VAR", "HISTOGRAM", "PROBPLOT", "QQPLOT", "BY", "CLASS", "FREQ", "WEIGHT"],
    description: "Computes detailed descriptive statistics and distributional plots",
  },
  CORR: {
    name: "CORR",
    statements: ["VAR", "WITH", "BY", "FREQ", "WEIGHT", "PARTIAL", "PLOT"],
    description: "Computes Pearson and Spearman correlation coefficients between variables",
  },
  LOGISTIC: {
    name: "LOGISTIC",
    statements: ["MODEL", "CLASS", "BY", "STRATA", "EXACT", "OUTPUT", "ROC", "UNITS"],
    description: "Fits logistic regression models for binary and ordinal response data",
  },
};

// -- Function Catalog (~80 built-in functions) --

const MIC_FUNCTION_OVERLAY: Record<string, FunctionEntry> = {
  SUBSTR: {
    name: "SUBSTR",
    params: [
      { name: "string", type: "string", required: true },
      { name: "position", type: "number", required: true },
      { name: "length", type: "number", required: false },
    ],
    returnType: "string",
    description: "Extracts a substring from a character string",
  },
  SCAN: {
    name: "SCAN",
    params: [
      { name: "string", type: "string", required: true },
      { name: "count", type: "number", required: true },
      { name: "delimiters", type: "string", required: false },
    ],
    returnType: "string",
    description: "Returns the nth word from a character string",
  },
  TRIM: {
    name: "TRIM",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Removes trailing blanks from a character string",
  },
  LEFT: {
    name: "LEFT",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Left-aligns a character string by removing leading blanks",
  },
  RIGHT: {
    name: "RIGHT",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Right-aligns a character string by removing trailing blanks",
  },
  COMPRESS: {
    name: "COMPRESS",
    params: [
      { name: "source", type: "string", required: true },
      { name: "characters", type: "string", required: false },
      { name: "modifiers", type: "string", required: false },
    ],
    returnType: "string",
    description: "Removes specified characters from a character string",
  },
  COMPBL: {
    name: "COMPBL",
    params: [{ name: "source", type: "string", required: true }],
    returnType: "string",
    description: "Replaces multiple blanks with a single blank in a character string",
  },
  UPCASE: {
    name: "UPCASE",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Converts all letters in a character string to uppercase",
  },
  LOWCASE: {
    name: "LOWCASE",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Converts all letters in a character string to lowercase",
  },
  PROPCASE: {
    name: "PROPCASE",
    params: [
      { name: "string", type: "string", required: true },
      { name: "delimiters", type: "string", required: false },
    ],
    returnType: "string",
    description: "Converts a character string to proper case (first letter capitalized)",
  },
  CAT: {
    name: "CAT",
    params: [
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true },
    ],
    returnType: "string",
    description: "Concatenates character strings without removing trailing blanks",
  },
  CATS: {
    name: "CATS",
    params: [
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true },
    ],
    returnType: "string",
    description: "Concatenates character strings after stripping trailing and leading blanks",
  },
  CATT: {
    name: "CATT",
    params: [
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true },
    ],
    returnType: "string",
    description: "Concatenates character strings after removing trailing blanks",
  },
  CATX: {
    name: "CATX",
    params: [
      { name: "delimiter", type: "string", required: true },
      { name: "string1", type: "string", required: true },
      { name: "string2", type: "string", required: true },
    ],
    returnType: "string",
    description: "Concatenates character strings with a delimiter, stripping leading/trailing blanks",
  },
  LENGTH: {
    name: "LENGTH",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "number",
    description: "Returns the length of a character string, excluding trailing blanks",
  },
  LENGTHN: {
    name: "LENGTHN",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "number",
    description: "Returns the length of a character string, including trailing blanks",
  },
  FIND: {
    name: "FIND",
    params: [
      { name: "string", type: "string", required: true },
      { name: "substring", type: "string", required: true },
      { name: "modifiers", type: "string", required: false },
      { name: "startpos", type: "number", required: false },
    ],
    returnType: "number",
    description: "Searches for a substring within a string and returns its position",
  },
  INDEX: {
    name: "INDEX",
    params: [
      { name: "source", type: "string", required: true },
      { name: "target", type: "string", required: true },
    ],
    returnType: "number",
    description: "Returns the starting position of the first occurrence of a substring",
  },
  VERIFY: {
    name: "VERIFY",
    params: [
      { name: "source", type: "string", required: true },
      { name: "verifylist", type: "string", required: true },
    ],
    returnType: "number",
    description: "Returns the position of the first character not in the verify list",
  },
  REPEAT: {
    name: "REPEAT",
    params: [
      { name: "string", type: "string", required: true },
      { name: "n", type: "number", required: true },
    ],
    returnType: "string",
    description: "Repeats a character string n times",
  },
  REVERSE: {
    name: "REVERSE",
    params: [{ name: "string", type: "string", required: true }],
    returnType: "string",
    description: "Reverses a character string",
  },
  TRANSLATE: {
    name: "TRANSLATE",
    params: [
      { name: "source", type: "string", required: true },
      { name: "to", type: "string", required: true },
      { name: "from", type: "string", required: true },
    ],
    returnType: "string",
    description: "Replaces specific characters in a character string",
  },
  TRANWRD: {
    name: "TRANWRD",
    params: [
      { name: "source", type: "string", required: true },
      { name: "target", type: "string", required: true },
      { name: "replacement", type: "string", required: true },
    ],
    returnType: "string",
    description: "Replaces all occurrences of a substring with another substring",
  },
  INPUT: {
    name: "INPUT",
    params: [
      { name: "source", type: "string", required: true },
      { name: "informat", type: "string", required: true },
    ],
    returnType: "any",
    description: "Converts a character string to a different type using an informat",
  },
  PUT: {
    name: "PUT",
    params: [
      { name: "source", type: "any", required: true },
      { name: "format", type: "string", required: true },
    ],
    returnType: "string",
    description: "Converts a value to a character string using a format",
  },
  ABS: {
    name: "ABS",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the absolute value of a numeric value",
  },
  INT: {
    name: "INT",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the integer portion of a numeric value",
  },
  ROUND: {
    name: "ROUND",
    params: [
      { name: "argument", type: "number", required: true },
      { name: "roundingunit", type: "number", required: false },
    ],
    returnType: "number",
    description: "Rounds a numeric value to the nearest specified unit",
  },
  FLOOR: {
    name: "FLOOR",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the largest integer less than or equal to a numeric value",
  },
  CEIL: {
    name: "CEIL",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the smallest integer greater than or equal to a numeric value",
  },
  LOG: {
    name: "LOG",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the natural logarithm (base e) of a numeric value",
  },
  LOG10: {
    name: "LOG10",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the common logarithm (base 10) of a numeric value",
  },
  EXP: {
    name: "EXP",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the value of the exponential function (e raised to a power)",
  },
  SQRT: {
    name: "SQRT",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the square root of a numeric value",
  },
  MAX: {
    name: "MAX",
    params: [
      { name: "value1", type: "number", required: true },
      { name: "value2", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the largest of one or more numeric values",
  },
  MIN: {
    name: "MIN",
    params: [
      { name: "value1", type: "number", required: true },
      { name: "value2", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the smallest of one or more numeric values",
  },
  SUM: {
    name: "SUM",
    params: [
      { name: "argument", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the sum of non-missing numeric values",
  },
  MEAN: {
    name: "MEAN",
    params: [
      { name: "argument", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the arithmetic mean of non-missing numeric values",
  },
  STD: {
    name: "STD",
    params: [
      { name: "argument", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the standard deviation of non-missing numeric values",
  },
  VAR: {
    name: "VAR",
    params: [
      { name: "argument", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the variance of non-missing numeric values",
  },
  N: {
    name: "N",
    params: [
      { name: "argument", type: "any", required: true },
    ],
    returnType: "number",
    description: "Returns the number of non-missing numeric values",
  },
  NMISS: {
    name: "NMISS",
    params: [
      { name: "argument", type: "any", required: true },
    ],
    returnType: "number",
    description: "Returns the number of missing numeric values",
  },
  LAG: {
    name: "LAG",
    params: [{ name: "argument", type: "any", required: true }],
    returnType: "any",
    description: "Returns the value of the argument from the previous observation",
  },
  DIF: {
    name: "DIF",
    params: [{ name: "argument", type: "number", required: true }],
    returnType: "number",
    description: "Returns the difference between the current and previous value",
  },
  TODAY: {
    name: "TODAY",
    params: [],
    returnType: "number",
    description: "Returns the current date as a SAS date value",
  },
  DATE: {
    name: "DATE",
    params: [],
    returnType: "number",
    description: "Returns the current date as a SAS date value",
  },
  TIME: {
    name: "TIME",
    params: [],
    returnType: "number",
    description: "Returns the current time of day as a SAS time value",
  },
  DATETIME: {
    name: "DATETIME",
    params: [],
    returnType: "number",
    description: "Returns the current date and time as a SAS datetime value",
  },
  DATEPART: {
    name: "DATEPART",
    params: [{ name: "datetime", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the date portion from a SAS datetime value",
  },
  TIMEPART: {
    name: "TIMEPART",
    params: [{ name: "datetime", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the time portion from a SAS datetime value",
  },
  YEAR: {
    name: "YEAR",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the year from a SAS date value",
  },
  MONTH: {
    name: "MONTH",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the month from a SAS date value",
  },
  DAY: {
    name: "DAY",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the day of the month from a SAS date value",
  },
  HOUR: {
    name: "HOUR",
    params: [{ name: "time", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the hour from a SAS time or datetime value",
  },
  MINUTE: {
    name: "MINUTE",
    params: [{ name: "time", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the minute from a SAS time or datetime value",
  },
  SECOND: {
    name: "SECOND",
    params: [{ name: "time", type: "number", required: true }],
    returnType: "number",
    description: "Extracts the second from a SAS time or datetime value",
  },
  QTR: {
    name: "QTR",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Returns the quarter of the year (1-4) from a SAS date value",
  },
  WEEKDAY: {
    name: "WEEKDAY",
    params: [{ name: "date", type: "number", required: true }],
    returnType: "number",
    description: "Returns the day of the week (1=Sunday to 7=Saturday) from a SAS date value",
  },
  MDY: {
    name: "MDY",
    params: [
      { name: "month", type: "number", required: true },
      { name: "day", type: "number", required: true },
      { name: "year", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns a SAS date value from month, day, and year values",
  },
  HMS: {
    name: "HMS",
    params: [
      { name: "hour", type: "number", required: true },
      { name: "minute", type: "number", required: true },
      { name: "second", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns a SAS time value from hour, minute, and second values",
  },
  DHMS: {
    name: "DHMS",
    params: [
      { name: "date", type: "number", required: true },
      { name: "hour", type: "number", required: true },
      { name: "minute", type: "number", required: true },
      { name: "second", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns a SAS datetime value from date, hour, minute, and second",
  },
  YYQ: {
    name: "YYQ",
    params: [
      { name: "year", type: "number", required: true },
      { name: "quarter", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns a SAS date value for the first day of the specified quarter",
  },
  INTNX: {
    name: "INTNX",
    params: [
      { name: "interval", type: "string", required: true },
      { name: "start", type: "number", required: true },
      { name: "increment", type: "number", required: true },
      { name: "alignment", type: "string", required: false },
    ],
    returnType: "number",
    description: "Advances a date or time value by a given interval",
  },
  INTCK: {
    name: "INTCK",
    params: [
      { name: "interval", type: "string", required: true },
      { name: "start", type: "number", required: true },
      { name: "end", type: "number", required: true },
      { name: "method", type: "string", required: false },
    ],
    returnType: "number",
    description: "Returns the number of intervals between two date or time values",
  },
  COALESCE: {
    name: "COALESCE",
    params: [
      { name: "argument1", type: "any", required: true },
      { name: "argument2", type: "any", required: false },
    ],
    returnType: "any",
    description: "Returns the first non-missing value from a list of arguments",
  },
  MISSING: {
    name: "MISSING",
    params: [{ name: "argument", type: "any", required: true }],
    returnType: "boolean",
    description: "Returns true if the argument contains a missing value",
  },
  NOTNULL: {
    name: "NOTNULL",
    params: [{ name: "argument", type: "any", required: true }],
    returnType: "boolean",
    description: "Returns true if the argument does not contain a null or missing value",
  },
  IFC: {
    name: "IFC",
    params: [
      { name: "condition", type: "boolean", required: true },
      { name: "trueValue", type: "string", required: true },
      { name: "falseValue", type: "string", required: true },
    ],
    returnType: "string",
    description: "Returns a character value based on whether a condition is true or false",
  },
  IFN: {
    name: "IFN",
    params: [
      { name: "condition", type: "boolean", required: true },
      { name: "trueValue", type: "number", required: true },
      { name: "falseValue", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns a numeric value based on whether a condition is true or false",
  },
  CHOOSE: {
    name: "CHOOSE",
    params: [
      { name: "index", type: "number", required: true },
      { name: "value1", type: "any", required: true },
      { name: "value2", type: "any", required: false },
    ],
    returnType: "any",
    description: "Returns a value from a list based on an index number",
  },
  RANUNI: {
    name: "RANUNI",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a uniform distribution",
  },
  RANNOR: {
    name: "RANNOR",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a normal distribution",
  },
  NORMAL: {
    name: "NORMAL",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a standard normal distribution",
  },
  UNIFORM: {
    name: "UNIFORM",
    params: [{ name: "seed", type: "number", required: true }],
    returnType: "number",
    description: "Generates a random number from a uniform distribution",
  },
  PROBNORM: {
    name: "PROBNORM",
    params: [{ name: "x", type: "number", required: true }],
    returnType: "number",
    description: "Returns the probability from the standard normal distribution",
  },
  PROBT: {
    name: "PROBT",
    params: [
      { name: "t", type: "number", required: true },
      { name: "df", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the probability from the Student t distribution",
  },
  PROBCHI: {
    name: "PROBCHI",
    params: [
      { name: "x", type: "number", required: true },
      { name: "df", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the probability from the chi-squared distribution",
  },
  PROBF: {
    name: "PROBF",
    params: [
      { name: "x", type: "number", required: true },
      { name: "ndf", type: "number", required: true },
      { name: "ddf", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the probability from the F distribution",
  },
  CDF: {
    name: "CDF",
    params: [
      { name: "distribution", type: "string", required: true },
      { name: "quantile", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the cumulative distribution function value for a distribution",
  },
  PDF: {
    name: "PDF",
    params: [
      { name: "distribution", type: "string", required: true },
      { name: "x", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the probability density function value for a distribution",
  },
  QUANTILE: {
    name: "QUANTILE",
    params: [
      { name: "distribution", type: "string", required: true },
      { name: "probability", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the quantile from a distribution for a given probability",
  },
  VTYPE: {
    name: "VTYPE",
    params: [{ name: "variable", type: "any", required: true }],
    returnType: "string",
    description: "Returns the type (C or N) of a SAS dataset variable",
  },
  VLENGTH: {
    name: "VLENGTH",
    params: [{ name: "variable", type: "any", required: true }],
    returnType: "number",
    description: "Returns the length of a SAS dataset variable",
  },
  VNAME: {
    name: "VNAME",
    params: [{ name: "variable", type: "any", required: true }],
    returnType: "string",
    description: "Returns the name of a SAS dataset variable",
  },
  GETVARC: {
    name: "GETVARC",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "varnum", type: "number", required: true },
    ],
    returnType: "string",
    description: "Returns the value of a character variable from an open SAS dataset",
  },
  GETVARN: {
    name: "GETVARN",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "varnum", type: "number", required: true },
    ],
    returnType: "number",
    description: "Returns the value of a numeric variable from an open SAS dataset",
  },
  OPEN: {
    name: "OPEN",
    params: [{ name: "dataset", type: "string", required: true }],
    returnType: "number",
    description: "Opens a SAS dataset and returns a dataset identifier",
  },
  CLOSE: {
    name: "CLOSE",
    params: [{ name: "dsid", type: "number", required: true }],
    returnType: "number",
    description: "Closes an open SAS dataset",
  },
  FETCH: {
    name: "FETCH",
    params: [{ name: "dsid", type: "number", required: true }],
    returnType: "number",
    description: "Reads the next observation from an open SAS dataset",
  },
  FETCHOBS: {
    name: "FETCHOBS",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "obsnum", type: "number", required: true },
    ],
    returnType: "number",
    description: "Reads a specific observation by number from an open SAS dataset",
  },
  ATTRN: {
    name: "ATTRN",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "attribute", type: "string", required: true },
    ],
    returnType: "number",
    description: "Returns the value of a numeric attribute of an open SAS dataset",
  },
  VARNUM: {
    name: "VARNUM",
    params: [
      { name: "dsid", type: "number", required: true },
      { name: "varname", type: "string", required: true },
    ],
    returnType: "number",
    description: "Returns the variable number for a variable name in an open SAS dataset",
  },
  SYSMSG: {
    name: "SYSMSG",
    params: [],
    returnType: "string",
    description: "Returns the error message from the last SAS dataset function",
  },
  SYSRC: {
    name: "SYSRC",
    params: [],
    returnType: "number",
    description: "Returns the return code from the last SAS dataset function",
  },
  SYMGET: {
    name: "SYMGET",
    params: [{ name: "name", type: "string", required: true }],
    returnType: "string",
    description: "Returns the value of a macro variable during DATA step execution",
  },
  SYMPUT: {
    name: "SYMPUT",
    params: [
      { name: "name", type: "string", required: true },
      { name: "value", type: "any", required: true },
    ],
    returnType: "void",
    description: "Assigns a value to a macro variable during DATA step execution",
  },
  RESOLVE: {
    name: "RESOLVE",
    params: [{ name: "argument", type: "string", required: true }],
    returnType: "string",
    description: "Resolves a macro expression and returns the resulting text",
  },
  EXECUTE: {
    name: "EXECUTE",
    params: [{ name: "argument", type: "string", required: true }],
    returnType: "void",
    description: "Executes a macro expression during DATA step execution",
  },
};

// -- Automatic Macro Variables (~30) --

const MIC_AUTO_MACRO_VARS_OVERLAY: ReadonlyArray<{ name: string; description: string }> = [
  { name: "SYSDATE", description: "Current date as DDMMMYY (e.g., 26APR26)" },
  { name: "SYSDATE9", description: "Current date as DDMMMYYYY (e.g., 26APR2026)" },
  { name: "SYSTIME", description: "Current time as HH:MM" },
  { name: "SYSDAY", description: "Current day of the week as a name" },
  { name: "SYSERR", description: "Return code from the last DATA or PROC step" },
  { name: "SYSLAST", description: "Name of the most recently created SAS dataset" },
  { name: "SYSMSG", description: "Message from the last SAS/CONNECT operation" },
  { name: "SYSPARM", description: "Value specified in the SYSPARM= system option" },
  { name: "SYSRC", description: "Return code from a macro RETURN statement" },
  { name: "SYSSCP", description: "Abbreviation for the operating system" },
  { name: "SYSVER", description: "Version and release number of SAS software" },
  { name: "SYSAUTOREVAL", description: "Indicates automatic macro variable re-evaluation" },
  { name: "SYSINFO", description: "Return code from PROC COMPARE" },
  { name: "SYSJOBID", description: "Identifier for the current SAS session or job" },
  { name: "SYSPROCESSID", description: "Unique identifier for the current SAS process" },
  { name: "SYSPROCESSNAME", description: "Name of the current SAS process" },
  { name: "SYSMACRONAME", description: "Name of the currently executing macro" },
  { name: "SYSSCPENGINIT", description: "Whether engine initialization scripts were run" },
  { name: "SYSCC", description: "Overall condition code for the SAS session" },
  { name: "SYSENCODING", description: "Current session encoding value" },
  { name: "SYSERRCNT", description: "Count of errors in the current SAS session" },
  { name: "SYSFILRC", description: "Return code from the last FILENAME statement" },
  { name: "SYSINDEX", description: "Number of macro iterations in the current session" },
  { name: "SYSLIBRC", description: "Return code from the last LIBNAME statement" },
  { name: "SYSLOGAPPLNAME", description: "Application name for the SAS log" },
  { name: "SYSMENVIRONMENT", description: "SAS execution environment (FORE or BACK)" },
  { name: "SYSNCPU", description: "Number of available CPUs" },
  { name: "SYSPROCESSMODE", description: "Mode of the current SAS process" },
  { name: "SYSSITE", description: "Site number for the SAS installation" },
  { name: "SYSSIZEOFPTR", description: "Size of a pointer in bytes for the SAS session" },
  { name: "SYSNOBS", description: "Number of observations in the most recently processed dataset" },
  { name: "SYSPBUFF", description: "Text of parameter values supplied to a macro defined with / PARMBUFF" },
  { name: "SQLOBS", description: "Number of rows processed by the previous PROC SQL statement" },
  { name: "SQLRC", description: "Return code from the previous PROC SQL statement" },
  { name: "SQLOOPS", description: "Number of iterations performed in the inner loop of a PROC SQL query" },
  { name: "SQLXOBS", description: "Number of DBMS rows processed by a PROC SQL pass-through query" },
  { name: "SYSERRORTEXT", description: "Text of the last error message generated in the SAS log" },
  { name: "SYSWARNINGTEXT", description: "Text of the last warning message generated in the SAS log" },
  { name: "SYSDSN", description: "Library and member name of the most recently created dataset" },
  { name: "SYSUSERID", description: "User ID or login of the current SAS process" },
  { name: "SYSVLONG", description: "Full release number and maintenance level of SAS" },
  { name: "SYSVLONG4", description: "Release number of SAS with a four-digit year" },
  { name: "SYSSCPL", description: "Name of the host operating environment" },
  { name: "SYSHOSTNAME", description: "Host name of the computer running SAS" },
  { name: "SYSENV", description: "Execution mode indicator (FORE or BACK)" },
  { name: "SYSENDIAN", description: "Byte ordering of the host platform (LITTLE or BIG)" },
  { name: "SYSMAXLONG", description: "Largest signed 4-byte integer supported on the host" },
  { name: "SYSPROCNAME", description: "Name of the procedure currently executing" },
  { name: "SYSSTARTID", description: "ID generated by the STARTSAS statement" },
  { name: "SYSSTARTNAME", description: "Name of the session started by STARTSAS" },
  { name: "SYSDBRC", description: "Return code from the last DBMS operation" },
  { name: "SYSDBMSG", description: "Error message from the last DBMS operation" },
  { name: "SYSBUFFR", description: "Text entered in response to a %INPUT statement" },
  { name: "SYSCMD", description: "Last unrecognized command from the command line" },
  { name: "SYSDEVIC", description: "Name of the current graphics device" },
];

// ---------------------------------------------------------------------------
// Public catalog — merged from the MIC overlay above + adopted JSON.
//
// `buildCatalog` (catalog-provider.ts) loads the JSON assets once and merges:
// overlay wins on conflict (typed params, curated descriptions); JSON fills
// in every entry MIC never curated. The result is memoized at the provider
// level, so this top-level call happens exactly once per process.
//
// Shape contract preserved verbatim:
//   - SAS_KEYWORDS: string[] (iterable, overlay order first)
//   - PROC_CATALOG: Record<string, ProcEntry> keyed by UPPERCASE name
//   - FUNCTION_CATALOG: Record<string, FunctionEntry> keyed by UPPERCASE name
//   - AUTO_MACRO_VARS: Array<{ name, description }> (overlay-first order)
// ---------------------------------------------------------------------------

const __merged = buildCatalog({
  keywords: MIC_KEYWORDS_OVERLAY,
  procedures: MIC_PROC_OVERLAY,
  functions: MIC_FUNCTION_OVERLAY,
  autoMacroVars: MIC_AUTO_MACRO_VARS_OVERLAY,
});

export const SAS_KEYWORDS: string[] = __merged.keywords;
export const PROC_CATALOG: Record<string, ProcEntry> = __merged.procedures;
export const FUNCTION_CATALOG: Record<string, FunctionEntry> = __merged.functions;
export const AUTO_MACRO_VARS: Array<{ name: string; description: string }> =
  __merged.autoMacroVars;
