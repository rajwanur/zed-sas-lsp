#include "tree_sitter/parser.h"
#include "tree_sitter/alloc.h"

// External scanner stub for CARDS/DATALINES blocks.
// Returns false from scan() -- full implementation in Plan 03.

enum TokenType {
  _CARDS_BLOCK,
  _CARDS4_BLOCK,
};

void *tree_sitter_sas_external_scanner_create(void) {
  return ts_calloc(1, 1);
}

void tree_sitter_sas_external_scanner_destroy(void *payload) {
  ts_free(payload);
}

unsigned tree_sitter_sas_external_scanner_serialize(void *payload, char *buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_sas_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_sas_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  (void)payload;
  (void)lexer;
  (void)valid_symbols;
  return false;
}
