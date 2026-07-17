---
slug: sas-macro-syntax-errors
status: investigating
trigger: SAS extension shows "Syntax error: unexpected construct (sas sas.syntax.error)" on valid SAS macro calls like %local, %let, %upcase, %eval, %length, %substr. Macro calls break the rest of the program parsing.
created: 2026-04-27
updated: 2026-04-27
---

## Symptoms

- **Expected**: Zero syntax errors on valid SAS programs with macro statements
- **Actual**: Macro calls (%local, %let, %upcase, %eval, %length, %substr) trigger "Syntax error: unexpected construct (sas sas.syntax.error)". After a macro call, the rest of the program shows errors.
- **Error**: `Syntax error: unexpected construct (sas sas.syntax.error)`
- **Timeline**: First time testing the extension — macros have never parsed correctly
- **Scope**: Specific macro patterns fail — macro calls and macro functions break parsing of subsequent code
- **Reproduction**: Open any SAS program containing %local, %let, or nested macro functions like %eval(%length(&var.) gt 0)

## Example failing code

```sas
%local macroname err debug_mode has_liverfat has_mace5 has_adintdt used_adis_flag
       main_progname compare_mode weight_label liverfat_label rds treatn_var;
%let macroname = l_ada_base_only_qc;
%let err = 0;
%let debug_mode = %upcase(%substr(&debug.,1,1));
%let has_liverfat = %eval(%length(&inadzi.) gt 0);
%let has_mace5 = %eval(%length(&inadevent.) gt 0);
```

Also `%x_util_gmlstart;` at program start shows same error.

## Current Focus

- hypothesis: Tree-sitter SAS grammar is missing or has incomplete rules for SAS macro statements (%local, %let, %macro, macro functions like %upcase, %substr, %eval, %length)
- next_action: gather initial evidence — inspect grammar.js for macro statement rules and test parsing

## Evidence

## Eliminated

## Resolution
