# Requirements: Zed IDE SAS Extension

**Defined:** 2026-04-24
**Core Value:** SAS programmers can open an existing project in Zed and immediately navigate, understand, and edit their code with real-time syntax highlighting and semantic intelligence.

## v1 Requirements

### Parsing & Highlighting

- [x] **PARSE-01
**: User sees syntax highlighting for SAS keywords, strings, comments, DATA/PROC steps, and macro calls via Tree-sitter highlights.scm
- [x] **PARSE-02
**: User gets bracket matching and rainbow brackets for parentheses, brackets, and quoted strings via brackets.scm
- [x] **PARSE-03
**: User can fold DATA/PROC steps, macro definitions, and DO blocks via AST-based folding ranges
- [x] **PARSE-04
**: User can toggle block comments (`/* */`) and line comments (`* ;`) via editor commands
- [x] **PARSE-05
**: User gets auto-indentation for DO/END and DATA/PROC blocks via indents.scm
- [x] **PARSE-06
**: User sees document outline listing DATA/PROC steps and macro definitions via outline.scm
- [x] **PARSE-07
**: User sees distinct SQL syntax highlighting inside PROC SQL blocks via injections.scm
- [x] **PARSE-08
**: Vim-mode users can navigate SAS constructs with text object motions via textobjects.scm

### Diagnostics

- [x] **DIAG-01**: User sees red squiggly underlines for syntax errors (missing semicolons, unclosed constructs) from Tree-sitter error nodes
- [x] **DIAG-02
**: User sees semantic warnings for undeclared variables, macro parameter issues, and missing %MEND labels via rule-based linter
- [x] **DIAG-03**: User can apply quick fixes for common syntax errors via LSP Code Actions

### Navigation

- [x] **NAV-01**: User can navigate to definition of macros (`%MACRO`) and global variables (`%LET`) across the workspace
- [x] **NAV-02**: User can find all references to a macro or variable across the workspace
- [x] **NAV-03**: User can rename a macro or variable symbol across the entire workspace

### Completion

- [ ] **COMP-01**: User gets auto-completion for SAS keywords, top 20 PROC names, and built-in functions from static catalogs
- [ ] **COMP-02**: User sees workspace macro variable suggestions when typing `&` (both `%LET`-defined and automatic `&SYS*` variables)
- [ ] **COMP-03**: User sees parameter hints (signature help) for built-in functions when typing `(`
- [ ] **COMP-04**: User sees known dataset name suggestions when typing `.` after a library reference

### Formatting

- [x] **FMT-01
**: User can format a SAS document with proper DO/END indentation and statement alignment

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Advanced Features

- **ADV-01**: PROC-specific argument completion for 200+ PROCs (beyond the top 20)
- **ADV-02**: Advanced formatting with configurable style rules (keyword casing, comment normalization, spacing preferences)
- **ADV-03**: Advanced data flow analysis (tracking variable types through SET/MERGE/UPDATE statements)
- **ADV-04**: Workspace-wide symbol search (LSP workspace/symbol)

## Out of Scope

| Feature | Reason |
|---------|--------|
| SAS code execution / run submission | Requires proprietary SAS Viya/9.4 infrastructure, licenses, and server access — orthogonal to code intelligence |
| Full macro expansion / static evaluation | SAS macros are Turing-complete; full expansion is undecidable — treat as opaque text |
| SAS connection profiles / server integration | Requires SAS Institute backend — this extension is for offline code intelligence |
| Remote file system / SAS Content browsing | Users navigate local files only |
| SAS Notebook support (.sasnb) | Zed's notebook model differs from VS Code; separate concern |
| ODBC/external data source integration | Runtime dependency beyond scope of static code intelligence |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| PARSE-01 | Phase 2 | Pending |
| PARSE-02 | Phase 2 | Pending |
| PARSE-03 | Phase 2 | Pending |
| PARSE-04 | Phase 2 | Pending |
| PARSE-05 | Phase 2 | Pending |
| PARSE-06 | Phase 2 | Pending |
| PARSE-07 | Phase 2 | Pending |
| PARSE-08 | Phase 2 | Pending |
| DIAG-01 | Phase 3 | Complete |
| DIAG-02 | Phase 3 | Complete |
| DIAG-03 | Phase 3 | Complete |
| NAV-01 | Phase 4 | Complete |
| NAV-02 | Phase 4 | Complete |
| NAV-03 | Phase 4 | Complete |
| COMP-01 | Phase 5 | Pending |
| COMP-02 | Phase 5 | Pending |
| COMP-03 | Phase 5 | Pending |
| COMP-04 | Phase 5 | Pending |
| FMT-01 | Phase 6 | Pending |

**Coverage:**
- v1 requirements: 19 total
- Mapped to phases: 19
- Unmapped: 0

---
*Requirements defined: 2026-04-24*
*Last updated: 2026-04-24 after roadmap creation*
