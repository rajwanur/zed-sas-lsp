/* =====================================================================
   PROGRAM 8: DATA VALIDATION / QC FRAMEWORK
   -----------------------------------------------------------------
   Purpose: mimic a real-world QC/edit-check utility program - the
   kind that loops over metadata (via SASHELP/DICTIONARY views),
   generates checks dynamically, and consolidates results into a
   single issues log. Very common in production SAS environments.

   Assumption: builds a small "raw" dataset with deliberately seeded
   data issues (missing, out-of-range, duplicate keys) plus a specs
   dataset describing validation rules, so the checks have real
   findings to report.

   Intended LSP coverage:
     - SASHELP / DICTIONARY views accessed through PROC SQL
     - PROC CONTENTS with OUT=, VARNUM, SHORT
     - Macro-driven dynamic check generation via CALL EXECUTE
     - PROC COMPARE (two dataset versions) with OUT=/OUTNOEQUAL
     - Generic range/missing check macro invoked in a %do loop
     - PROC SORT NODUPKEY for duplicate-key detection
     - SET ... POINT= / direct-access random reads with STOP
     - PROC APPEND for consolidating issue logs
     - PROC REPORT-based issues summary
   ===================================================================== */

/* ---------------------------------------------------------------
   0. Mock raw dataset with seeded issues + validation specs
   --------------------------------------------------------------- */
data work.raw_labs;
  length usubjid $10 paramcd $8;
  input usubjid $ paramcd $ visitnum aval;
  datalines;
0001 ALT 1 25
0001 ALT 2 .
0001 AST 1 30
0002 ALT 1 999
0002 AST 1 28
0002 AST 1 28
0003 ALT 1 -5
0003 AST 1 35
0004 ALT 1 22
0004 AST 1 .
;
run;

data work.range_specs;
  length paramcd $8;
  input paramcd $ lo hi;
  datalines;
ALT 0 200
AST 0 200
;
run;

/* ---------------------------------------------------------------
   1. Metadata inspection via PROC CONTENTS and DICTIONARY views
   --------------------------------------------------------------- */
proc contents data=work.raw_labs out=work.raw_labs_meta(keep=name type length varnum)
               varnum short;
run;

proc sql;
  create table work.libcontents as
  select memname, name, type, length
  from dictionary.columns
  where libname = 'WORK' and memname = 'RAW_LABS'
  order by varnum;
quit;

/* ---------------------------------------------------------------
   2. Generic missing-value check macro, looped over variable list
   --------------------------------------------------------------- */
%macro check_missing(ds=, var=, keyvars=);
  proc sql;
    insert into work.issues
    select "&ds" as dataset_nm length=32,
           "&var" as check_var length=32,
           'MISSING' as issue_type length=20,
           catx(' ', &keyvars) as key_value length=100
    from &ds
    where missing(&var);
  quit;
%mend check_missing;

%macro check_range(ds=, var=, paramvar=, keyvars=, specds=);
  %local n i pcode lo hi codelist lolist hilist;

  proc sql noprint;
    select paramcd, lo, hi
      into :codelist separated by '|', :lolist separated by '|', :hilist separated by '|'
    from &specds;
  quit;

  %let n = %sysfunc(countw(&codelist, %str(|)));

  %do i = 1 %to &n;
    %let pcode = %scan(&codelist, &i, %str(|));
    %let lo    = %scan(&lolist,   &i, %str(|));
    %let hi    = %scan(&hilist,   &i, %str(|));

    proc sql;
      insert into work.issues
      select "&ds" as dataset_nm length=32,
             "&var" as check_var length=32,
             'RANGE' as issue_type length=20,
             catx(' ', &keyvars) as key_value length=100
      from &ds
      where &paramvar = "&pcode" and not missing(&var)
        and (&var < &lo or &var > &hi);
    quit;
  %end;
%mend check_range;

proc sql;
  create table work.issues
    (dataset_nm char(32), check_var char(32), issue_type char(20), key_value char(100));
quit;

%check_missing(ds=work.raw_labs, var=aval, keyvars=usubjid,paramcd,visitnum);
%check_range(ds=work.raw_labs, var=aval, paramvar=paramcd,
             keyvars=usubjid,paramcd,visitnum, specds=work.range_specs);

/* ---------------------------------------------------------------
   3. Duplicate-key detection via PROC SORT NODUPKEY
   --------------------------------------------------------------- */
proc sort data=work.raw_labs out=work.raw_labs_sorted;
  by usubjid paramcd visitnum;
run;

proc sort data=work.raw_labs_sorted out=work.raw_labs_nodup
          dupout=work.raw_labs_dups nodupkey;
  by usubjid paramcd visitnum;
run;

data work.dup_issues;
  set work.raw_labs_dups;
  length dataset_nm check_var issue_type $32 key_value $100;
  dataset_nm = 'WORK.RAW_LABS';
  check_var  = 'usubjid/paramcd/visitnum';
  issue_type = 'DUPLICATE_KEY';
  key_value  = catx(' ', usubjid, paramcd, visitnum);
  keep dataset_nm check_var issue_type key_value;
run;

proc append base=work.issues data=work.dup_issues force; run;

/* ---------------------------------------------------------------
   4. Direct-access read via SET ... POINT= (random access pattern)
   --------------------------------------------------------------- */
data _null_;
  length usubjid $10 paramcd $8;
  do pointnum = 1, 3, 5;
    set work.raw_labs_sorted point=pointnum nobs=totobs;
    put 'Direct read @' pointnum= usubjid= paramcd= aval=;
    if pointnum >= totobs then leave;
  end;
  stop;
run;

/* ---------------------------------------------------------------
   5. PROC COMPARE between "before fix" and "after fix" versions
   --------------------------------------------------------------- */
data work.raw_labs_fixed;
  set work.raw_labs_sorted;
  if aval < 0 then aval = .;
  if aval = 999 then aval = .;
run;

proc compare base=work.raw_labs_sorted compare=work.raw_labs_fixed
             out=work.compare_out outnoequal listall method=absolute criterion=0.0001;
  id usubjid paramcd visitnum;
  var aval;
run;

/* ---------------------------------------------------------------
   6. Final consolidated issues report
   --------------------------------------------------------------- */
proc sort data=work.issues; by dataset_nm issue_type check_var; run;

proc report data=work.issues nowd;
  column dataset_nm issue_type check_var key_value;
  define dataset_nm / group 'Dataset';
  define issue_type / group 'Issue Type';
  define check_var  / group 'Variable';
  define key_value  / display 'Key' style(column)=[cellwidth=2.5in];
  break after dataset_nm / summarize skip;
run;

%put NOTE: Total QC issues found = %sysfunc(attrn(%sysfunc(open(work.issues)), nobs));
