/* =====================================================================
   PROGRAM 9: EXTERNAL DATA I/O
   -----------------------------------------------------------------
   Purpose: exercise the everyday file-interchange procedures that
   nearly every SAS shop uses - writing/reading delimited files,
   IMPORT/EXPORT wizard-generated syntax, library-to-library copy,
   and transport (CPORT/CIMPORT) archival.

   Assumption: to keep the program runnable without any external
   dependency, it first writes its own CSV using a DATA _NULL_ FILE
   step, then reads that file back with both a manual INFILE/INPUT
   step and PROC IMPORT (the two idioms most commonly seen side by
   side in production code).

   Intended LSP coverage:
     - FILENAME statement (local path) and DATA _NULL_ FILE / PUT
       for writing delimited output
     - PROC EXPORT with DBMS=CSV, REPLACE
     - PROC IMPORT with DBMS=CSV, GUESSINGROWS, DATAROW, GETNAMES
     - PROC COPY between libraries with SELECT/EXCLUDE, MOVE
     - PROC CPORT / PROC CIMPORT transport-file archival
     - LIBNAME with the XLSX engine (SAS/ACCESS-dependent at runtime,
       syntactically standard) for reading/writing Excel workbooks
     - PROC CONTENTS to confirm round-trip structure
   ===================================================================== */

/* ---------------------------------------------------------------
   0. Source data + working library setup
   --------------------------------------------------------------- */
libname archive "%sysfunc(pathname(work))";

data work.sales;
  length region $10 product $15;
  input region $ product $15. qtr revenue units;
  format revenue dollar12.2;
  datalines;
East  Widgets    1 125000 3200
East  Widgets    2 132000 3350
West  Gadgets    1  98000 1800
West  Gadgets    2 101500 1875
South Widgets    1  76000 2100
South Gadgets    2  81250 2225
;
run;

/* ---------------------------------------------------------------
   1. Write a delimited file manually with DATA _NULL_ / FILE / PUT
   --------------------------------------------------------------- */
filename salescsv "%sysfunc(pathname(work))/sales_export.csv";

data _null_;
  file salescsv dsd dlm=',' lrecl=200;
  if _n_ = 1 then put "region,product,qtr,revenue,units";
  set work.sales;
  put region product qtr revenue units;
run;

/* ---------------------------------------------------------------
   2. Read it back manually (mirrors a common hand-rolled parser)
   --------------------------------------------------------------- */
data work.sales_manual_read;
  infile salescsv dsd dlm=',' firstobs=2 missover;
  length region $10 product $15;
  input region $ product $ qtr revenue units;
run;

/* ---------------------------------------------------------------
   3. PROC EXPORT / PROC IMPORT wizard-style syntax
   --------------------------------------------------------------- */
proc export data=work.sales
    outfile="%sysfunc(pathname(work))/sales_wizard.csv"
    dbms=csv replace;
  putnames=yes;
run;

proc import datafile="%sysfunc(pathname(work))/sales_wizard.csv"
    out=work.sales_imported
    dbms=csv replace;
  guessingrows=200;
  datarow=2;
  getnames=yes;
run;

proc contents data=work.sales_imported varnum; run;

/* ---------------------------------------------------------------
   4. Excel round-trip via the XLSX engine (SAS/ACCESS to PC Files)
      Note: requires a licensed SAS/ACCESS Interface to PC Files at
      runtime; the LIBNAME/engine syntax itself is standard SAS.
   --------------------------------------------------------------- */
libname xlout xlsx "%sysfunc(pathname(work))/sales_workbook.xlsx";

data xlout.sales_summary;
  set work.sales;
run;

libname xlout clear;

/* ---------------------------------------------------------------
   5. PROC COPY between libraries, with SELECT and MOVE options
   --------------------------------------------------------------- */
options dlcreatedir;
libname staging "%sysfunc(pathname(work))/staging";

proc copy in=work out=staging;
  select sales sales_imported;
run;

proc copy in=work out=staging move;
  select sales_manual_read;
run;

/* ---------------------------------------------------------------
   6. PROC CPORT / PROC CIMPORT transport-file archival
   --------------------------------------------------------------- */
filename xptfile "%sysfunc(pathname(work))/sales_archive.xpt";

proc cport library=work file=xptfile memtype=data;
  select sales;
run;

libname restored "%sysfunc(pathname(work))/restored";

proc cimport library=restored infile=xptfile;
run;

proc contents data=restored._all_ nods; run;

libname staging clear;
libname restored clear;
libname archive clear;
