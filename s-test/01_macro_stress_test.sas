/* =====================================================================
   PROGRAM 1: MACRO LANGUAGE STRESS TEST
   -----------------------------------------------------------------
   Purpose: exercise the SAS macro processor as heavily as possible -
   parameter styles, conditional/iterative macro logic, macro
   functions, quoting functions, macro variable scope, macro-generated
   code, and macro-to-data-step communication (SYMPUT/SYMGET).

   Intended LSP coverage:
     - %macro / %mend with positional, keyword, and default params
     - /minoperator /parmbuff style options on %macro
     - %local / %global scoping
     - %do / %end (%to, %by, %while, %until) including nested loops
     - %if / %then / %do; ... %end; / %else %if / %else
     - Macro quoting functions: %str %nrstr %bquote %nrbquote %superq %quote
     - Macro text functions: %scan %qscan %substr %length %index %upcase
       %left %trim %cmpres %sysfunc %qsysfunc %sysevalf %eval
     - CALL SYMPUT / SYMPUTX / SYMGET, %sysfunc(exist()), %sysmacexist
     - Macro-generated PROC SQL / DATA step code
     - Recursive macro invocation
     - Comment styles: pct-star, star-slash-star, star
   ===================================================================== */

options mprint mlogic symbolgen minoperator mindelimiter=',' ls=132 ps=60;

%let gVersion = 1.0;                 /* global macro var via %let        */
%global gDatasetList gRunDate;
%let gDatasetList = alpha,beta,gamma,delta;
%let gRunDate = %sysfunc(today(), yymmdd10.);

/* ---------------------------------------------------------------
   1. Simple macro with positional + keyword params, default value
   --------------------------------------------------------------- */
%macro mk_header(title, subtitle=%str( ), boxchar=*);
  %local rule;
  %let rule = %sysfunc(repeat(&boxchar, 60));
  %put NOTE: &rule;
  %put NOTE: &title (&subtitle);
  %put NOTE: &rule;
%mend mk_header;

%mk_header(Clinical Study Report, subtitle=Interim Analysis);

/* ---------------------------------------------------------------
   2. Recursive macro - factorial via %eval and recursion
   --------------------------------------------------------------- */
%macro factorial(n);
  %if &n <= 1 %then 1;
  %else %eval(&n * %factorial(%eval(&n - 1)));
%mend factorial;

%put NOTE: 5! = %factorial(5);

/* ---------------------------------------------------------------
   3. %do loop variants: %to/%by, %while, %until, nested
   --------------------------------------------------------------- */
%macro loop_demo;
  %local i j;
  %do i = 1 %to 10 %by 3;
    %put Iterate-to: i=&i;
  %end;

  %let i = 0;
  %do %while (&i < 3);
    %let i = %eval(&i + 1);
    %do j = 1 %to 2;
      %put Nested while/to: i=&i j=&j;
    %end;
  %end;

  %let i = 0;
  %do %until (&i >= 3);
    %let i = %eval(&i + 1);
    %put Until-loop: i=&i;
  %end;
%mend loop_demo;

%loop_demo;

/* ---------------------------------------------------------------
   4. %if / %then / %else if / %else chains, %sysfunc, %qsysfunc
   --------------------------------------------------------------- */
%macro check_env(mode);
  %if %upcase(&mode) = PROD %then %do;
    %put NOTE: Running in PRODUCTION mode as of &gRunDate;
  %end;
  %else %if %upcase(&mode) = QC %then %do;
    %put NOTE: Running in QC mode;
  %end;
  %else %if %upcase(&mode) = DEV %then %do;
    %put WARNING: DEV mode - outputs are not validated;
  %end;
  %else %do;
    %put ERROR: Unknown mode &mode;
    %abort cancel;
  %end;
%mend check_env;

%check_env(qc);

/* ---------------------------------------------------------------
   5. Quoting functions: %str %nrstr %bquote %superq %quote
   --------------------------------------------------------------- */
%let phrase = %str(Adverse Events (Grade >= 3) & Serious);
%put NOTE: phrase=&phrase;

%macro show_quoted;
  %local txt;
  %let txt = %nrstr(This has a %macro-looking token and && ampersands);
  %put NOTE: txt=&txt;
  %put NOTE: bquote-example=%bquote(50% > 25%);
%mend show_quoted;

%show_quoted;

/* ---------------------------------------------------------------
   6. Text scanning / manipulation functions over a comma list
   --------------------------------------------------------------- */
%macro list_walk(list);
  %local n i word;
  %let n = %sysfunc(countw(&list, %str(,)));
  %do i = 1 %to &n;
    %let word = %scan(&list, &i, %str(,));
    %put NOTE: item &i = %upcase(&word) (len=%length(&word));
  %end;
%mend list_walk;

%list_walk(&gDatasetList);

/* ---------------------------------------------------------------
   7. Macro-generated PROC SQL driven by the macro list above
   --------------------------------------------------------------- */
%macro build_union(list);
  %local n i ds;
  %let n = %sysfunc(countw(&list, %str(,)));

  proc sql noprint;
    %do i = 1 %to &n;
      %let ds = %scan(&list, &i, %str(,));
      %if not %sysfunc(exist(work.&ds)) %then %do;
        create table work.&ds (dsname char(20));
        insert into work.&ds values ("&ds");
      %end;
    %end;

    create table work.combined as
      %do i = 1 %to &n;
        %let ds = %scan(&list, &i, %str(,));
        select dsname, "&ds" as source_ds length=20 from work.&ds
        %if &i < &n %then outer union corr;
      %end;
    ;
  quit;
%mend build_union;

%build_union(&gDatasetList);

/* ---------------------------------------------------------------
   8. CALL SYMPUT / SYMPUTX / SYMGET bridging data step <-> macro
   --------------------------------------------------------------- */
data _null_;
  set work.combined end=eof;
  retain n 0;
  n + 1;
  call symputx(cats('row_', n), dsname, 'L');
  if eof then call symputx('total_rows', n, 'G');
run;

%macro echo_rows;
  %do i = 1 %to &total_rows;
    %put NOTE: row &i -> %symget(cats('row_', &i));
  %end;
%mend echo_rows;

%echo_rows;

/* ---------------------------------------------------------------
   9. %sysmacexist / conditional macro definition guard
   --------------------------------------------------------------- */
%macro ensure_util;
  %if not %sysmacexist(util_trim) %then %do;
    %macro util_trim(x);%sysfunc(trim(%sysfunc(left(&x))))%mend util_trim;
  %end;
%mend ensure_util;
%ensure_util;

%put NOTE: trimmed=[%util_trim(   padded value   )];

%* This is a macro comment and should be tokenized distinctly;
/* Standard block comment for contrast */
