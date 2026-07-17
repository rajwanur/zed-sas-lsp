/* =====================================================================
   PROGRAM 6: SYNTAX EDGE CASES & LESS-COMMON CONSTRUCTS
   -----------------------------------------------------------------
   Purpose: hit the corner cases that break naive parsers - name
   literals, mixed comment styles, DOSUBL, CALL EXECUTE, PRX with
   embedded delimiters, negative array bounds, multiple statements
   per line, RUN CANCEL, and various global OPTIONS forms.

   Intended LSP coverage:
     - Comment styles: star-slash-star, single-line *, macro %*  (incl. one
       nested inside a macro definition)
     - Name literals 'my var'n with VALIDVARNAME=ANY
     - OPTIONS statement with many switches on one line
     - PROC OPTIONS
     - %PUT variants (_all_, _user_, _global_), %ABORT
     - %sysfunc(dosubl(...)) and CALL EXECUTE for dynamic step gen
     - PRX functions with regex containing semicolons/quotes
     - Hash iterator "first/next" combined with negative array bounds
     - FILENAME PIPE
     - RUN CANCEL
     - Multiple statements per source line
     - Long/wrapped statement continued across lines with comments
       interleaved
   ===================================================================== */

/* Assumption: this program targets a Unix-like host for FILENAME PIPE;
   swap 'echo' for a Windows-safe command if run on a Windows SAS session. */

options validvarname=any mprint mlogic linesize=100 pagesize=60
        dsoptions=note2err compress=yes;

proc options option=work; run;   /* PROC OPTIONS smoke test */

/* ---------------------------------------------------------------
   1. Name literals with VALIDVARNAME=ANY
   --------------------------------------------------------------- */
data work.'weird names'n;
  length 'subject id'n $10 'lab (mg/dL)'n 8;
  'subject id'n = 'S001'; 'lab (mg/dL)'n = 95.4; output;
  'subject id'n = 'S002'; 'lab (mg/dL)'n = 88.1; output;
run;

proc print data=work.'weird names'n label; run;   /* multiple statements, one line */

/* ---------------------------------------------------------------
   2. Mixed comment styles, including inside a macro
   --------------------------------------------------------------- */
* This is a classic single-line comment terminated by semicolon;
/* Block comment
   spanning multiple
   physical lines */
%macro commented_demo;
  %* This macro-comment should not leak into generated code;
  %put NOTE: inside commented_demo;         /* trailing block comment */
%mend commented_demo;
%commented_demo;

/* ---------------------------------------------------------------
   3. %PUT variants and %ABORT guard
   --------------------------------------------------------------- */
%let alpha = 1;
%let beta  = 2;
%put _user_;
%put _global_;

%macro guarded(val);
  %if &val = %then %do;
    %put ERROR: val must not be missing - aborting;
    %abort return;
  %end;
  %put NOTE: val=&val is fine;
%mend guarded;
%guarded(42);

/* ---------------------------------------------------------------
   4. DOSUBL and CALL EXECUTE for dynamic step generation
   --------------------------------------------------------------- */
%let rc = %sysfunc(dosubl(%str(
  proc sql noprint;
    select count(*) into :nobs from work.'weird names'n;
  quit;
)));
%put NOTE: nobs=&nobs (dosubl rc=&rc);

data _null_;
  set work.'weird names'n end=eof;
  length stmt $200;
  if _n_ = 1 then stmt = 'data work.exec_gen; length id $10; ';
  else stmt = ' ';
  call execute(stmt);
  call execute(catt('id="', 'subject id'n, '"; output;'));
  if eof then call execute('run;');
run;

/* ---------------------------------------------------------------
   5. PRX functions with tricky embedded delimiters/quotes
   --------------------------------------------------------------- */
data work.prx_demo;
  length src $50 cleaned $50;
  src = 'Subject: 001; Visit: 2; Note: "ok; proceed"';
  if _n_ = 1 then re = prxparse('/Visit:\s*(\d+)/');
  if prxmatch(re, src) then
    visitnum = input(prxposn(re, 1, src), best.);
  cleaned = prxchange('s/[;:"]/ /', -1, src);
run;

/* ---------------------------------------------------------------
   6. Negative-index temporary array + hash iterator first/next
   --------------------------------------------------------------- */
data _null_;
  array offsets{-2:2} _temporary_ (10 20 30 40 50);
  do i = -2 to 2;
    put 'offset ' i= offsets{i}=;
  end;

  if _n_ = 1 then do;
    declare hash hh(dataset: 'work.trt_or_default');
    declare hiter ih('hh');
  end;
run;

/* supporting dataset referenced above must exist before the DOW loop runs */
data work.trt_or_default;
  length k $8 v $8;
  input k $ v $;
  datalines;
A one
B two
C three
;
run;

data _null_;
  if _n_ = 1 then do;
    declare hash hh(dataset: 'work.trt_or_default');
    hh.defineKey('k');
    hh.defineData('k','v');
    hh.defineDone();
    declare hiter ih('hh');
  end;
  rc = ih.first();
  do while (rc = 0);
    put k= v=;
    rc = ih.next();
  end;
run;

/* ---------------------------------------------------------------
   7. FILENAME PIPE + RUN CANCEL demonstration
   --------------------------------------------------------------- */
filename syspipe pipe 'echo hello-from-pipe';
data _null_;
  infile syspipe;
  input line $char40.;
  put 'Piped line: ' line;
run;

data work.intentional_issue;
  set work.'weird names'n;
  if _n_ = 999 then do;  /* never true; illustrates RUN CANCEL pattern */
    put 'ERROR: unreachable branch triggering cancel';
    stop;
  end;
run cancel;

/* ---------------------------------------------------------------
   8. Long statement wrapped across lines with an inline comment
   --------------------------------------------------------------- */
proc print data=work.prx_demo
           label                       /* keep labels */
           noobs;                      /* suppress obs column */
  var src cleaned visitnum;
  label src='Raw Source' cleaned='Cleaned' visitnum='Visit Number';
run;

%put NOTE: === end of edge-case program ===;
