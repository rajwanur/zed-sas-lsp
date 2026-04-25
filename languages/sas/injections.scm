; SAS Language Injection for Zed
; D-07: Use grammar's own SQL nodes, no external SQL grammar
; SQL highlighting is handled by highlights.scm mapping SQL nodes to @type captures
;
; If an external tree-sitter-sql grammar is added in the future,
; uncomment the injection below to switch grammar inside PROC SQL:
;
; (proc_step
;   body: (proc_body
;     (sql_select_statement) @injection.content)
;   (#set! injection.language "sql"))
;
; For now, SQL regions are highlighted by highlights.scm @type captures
; on sql_select_list, sql_from_clause, sql_where_clause, etc.
