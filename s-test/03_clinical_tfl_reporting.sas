/* =====================================================================
   PROGRAM 3: CLINICAL TFL (TABLES / FIGURES / LISTINGS) REPORTING
   -----------------------------------------------------------------
   Purpose: exercise ODS destinations/options, PROC REPORT compute
   blocks, PROC TABULATE nesting, and macro-driven TFL shells - the
   syntax patterns most common in clinical biostatistics output.

   Assumption: builds a small ADAE/ADSL-like mock dataset in-line so
   the program is runnable standalone.

   Intended LSP coverage:
     - ODS RTF / PDF / EXCEL destinations with destination options
       (STYLE=, BODYTITLE, STARTPAGE=, SHEET_NAME=, TAGATTR=)
     - ODS ESCAPECHAR=, ODS graphics on/off
     - TITLE/FOOTNOTE with #byval, style overrides, justify
     - PROC REPORT: COLUMN, DEFINE (order/group/analysis/display),
       spanning headers, COMPUTE block with CALL DEFINE, BREAK AFTER,
       RBREAK, LINE statement, inline STYLE=
     - PROC TABULATE: CLASS, VAR, TABLE nesting with ALL/keylabel
     - BY-group processing with PAGEBY
     - Macro-parameterized TFL shell pattern
   ===================================================================== */

/* ---------------------------------------------------------------
   0. Mock ADSL / ADAE-like analysis data
   --------------------------------------------------------------- */
data work.adsl;
  length usubjid $10 trt01p $20;
  input usubjid $ trt01p $20. age sex $1;
  datalines;
0001 Placebo             34 M
0002 Placebo             45 F
0003 Xanomeline High Dose 51 F
0004 Xanomeline High Dose 60 M
0005 Xanomeline Low Dose  38 M
0006 Xanomeline Low Dose  47 F
;
run;

data work.adae;
  length usubjid $10 aedecod $30 aesev $10 aeser $1;
  input usubjid $ aedecod $30. aesev $10. aeser $1.;
  datalines;
0001 Headache                     MILD     N
0001 Nausea                       MODERATE N
0003 Headache                     SEVERE   Y
0003 Dizziness                    MODERATE N
0004 Nausea                       MILD     N
0005 Headache                     MODERATE N
0006 Rash                         SEVERE   Y
;
run;

proc sql;
  create table work.adae_full as
  select a.*, b.trt01p, b.age, b.sex
  from work.adae as a
  inner join work.adsl as b
  on a.usubjid = b.usubjid;
quit;

proc sort data=work.adae_full; by trt01p aedecod; run;

/* ---------------------------------------------------------------
   1. ODS setup: ESCAPECHAR, multiple destinations with options
   --------------------------------------------------------------- */
ods escapechar='^';
options orientation=landscape nodate nonumber missing=' ';

ods rtf file="%sysfunc(pathname(work))/ae_summary.rtf"
        style=journal bodytitle startpage=no;
ods pdf  file="%sysfunc(pathname(work))/ae_summary.pdf" style=journal notoc;
ods excel file="%sysfunc(pathname(work))/ae_summary.xlsx"
          options(sheet_name="AE Summary" tagattr="ItalicSuppress:1");

title1 justify=left "Protocol XYZ-123";
title2 "Table 14.3.1  Summary of Adverse Events by Treatment Group";
footnote1 "^{unicode 2020} Serious adverse events flagged with *";
footnote2 "Page #byval(trt01p) of #byval(trt01p)";

/* ---------------------------------------------------------------
   2. PROC REPORT: spanning header, COMPUTE block, BREAK, RBREAK
   --------------------------------------------------------------- */
proc report data=work.adae_full nowd split='~' spanrows;
  column trt01p aedecod aesev n aeser_flag;
  define trt01p   / group   'Treatment~Group' style(column)=[cellwidth=1.5in];
  define aedecod  / group   'Preferred Term'  style(column)=[cellwidth=2in];
  define aesev    / group   'Max~Severity';
  define n        / analysis 'N' format=3.0;
  define aeser_flag / computed 'Serious?' style(column)={just=center};

  compute aeser_flag / character length=10;
    if aesev = 'SEVERE' then do;
      aeser_flag = '*';
      call define(_col_, 'style', 'style={foreground=red fontweight=bold}');
    end;
    else aeser_flag = '';
  endcomp;

  break after trt01p / summarize suppress skip;
  rbreak after / summarize style=[fontweight=bold];

  line 'Generated: ' "&sysdate9" $9.;
run;

/* ---------------------------------------------------------------
   3. PROC TABULATE: nested CLASS/VAR, ALL, keylabel formatting
   --------------------------------------------------------------- */
proc tabulate data=work.adae_full;
  class trt01p aesev / order=data;
  var age;
  table (trt01p all='Total'),
        (aesev all='Any AE')*n=' '*f=3.0
        age*(mean='Mean Age' std='SD')*f=8.1
        / rts=25 misstext='0';
  keylabel n='n' mean='Mean' std='SD';
run;

/* ---------------------------------------------------------------
   4. PAGEBY-driven by-group listing (subject-level listing)
   --------------------------------------------------------------- */
proc sort data=work.adae_full out=work.listing; by trt01p usubjid; run;

proc report data=work.listing nowd;
  by trt01p;
  pageby trt01p;
  column usubjid age sex aedecod aesev aeser;
  define usubjid / order 'Subject';
  define age     / display 'Age';
  define sex     / display 'Sex';
  define aedecod / display 'Adverse Event';
  define aesev   / display 'Severity';
  define aeser   / display 'Serious';
run;

ods rtf close;
ods pdf close;
ods excel close;
title; footnote;

/* ---------------------------------------------------------------
   5. Macro-parameterized TFL shell pattern (common in prod code)
   --------------------------------------------------------------- */
%macro tfl_shell(outname=, tflno=, title=, dsin=, byvar=, colvar=, rowvar=);
  ods listing close;
  ods rtf file="%sysfunc(pathname(work))/&outname..rtf" style=journal;
  title1 "&tflno";
  title2 "&title";

  proc freq data=&dsin;
    %if %length(&byvar) %then by &byvar;;
    tables &rowvar * &colvar / norow nocol nopercent missing;
  run;

  ods rtf close;
  ods listing;
%mend tfl_shell;

%tfl_shell(outname=t_ae_by_sev, tflno=Table 14.3.2,
           title=%str(AE Occurrence by Severity and Treatment),
           dsin=work.adae_full, byvar=, colvar=trt01p, rowvar=aesev);
