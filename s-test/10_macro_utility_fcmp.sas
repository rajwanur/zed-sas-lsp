/* =====================================================================
   PROGRAM 10: MACRO UTILITY LIBRARY & PROC FCMP
   -----------------------------------------------------------------
   Purpose: exercise the "utility macro library" pattern common in
   production SAS environments - reusable macros that inspect
   metadata and generate code - plus PROC FCMP for real user-defined
   functions callable from ordinary DATA step code.

   Assumption: self-contained; builds a small dataset with numeric
   and character variables so the dynamic metadata-driven macros
   have real columns to iterate over.

   Intended LSP coverage:
     - PROC FCMP: FUNCTION/ENDSUB, SUBROUTINE, OUTLIB=, PROC OPTIONS
       CMPLIB= wiring, calling a custom function from a DATA step
     - Dynamic metadata-driven code generation: PROC SQL against
       dictionary.columns, %DO loop over a delimited macro-variable
       list, CALL EXECUTE for per-variable PROC step generation
     - %macro with PARMBUFF collecting a variable argument list
     - Building macro-variable "arrays" via CALL SYMPUTX in a loop
       and consuming them in a later %DO loop
     - %sysfunc(ifc(...)) conditional expression
     - PROC FORMAT built and applied entirely from macro-derived values
   ===================================================================== */

/* ---------------------------------------------------------------
   1. PROC FCMP: custom numeric function + subroutine, then use them
   --------------------------------------------------------------- */
options cmplib=work.funcs;

proc fcmp outlib=work.funcs.trial;
  function bmi_calc(weight_kg, height_m);
    if height_m <= 0 then return (.);
    return (weight_kg / (height_m ** 2));
  endsub;

  function bmi_class(bmi_value) $12;
    length result $12;
    if missing(bmi_value)   then result = 'Unknown';
    else if bmi_value < 18.5 then result = 'Underweight';
    else if bmi_value < 25.0 then result = 'Normal';
    else if bmi_value < 30.0 then result = 'Overweight';
    else                          result = 'Obese';
    return (result);
  endsub;

  subroutine flag_outlier(value, lo, hi, outflag);
    outargs outflag;
    if not missing(value) and (value < lo or value > hi) then outflag = 1;
    else outflag = 0;
  endsub;
run;

data work.subjects;
  length usubjid $10;
  input usubjid $ weight_kg height_m;
  bmi = bmi_calc(weight_kg, height_m);
  bmicat = bmi_class(bmi);
  call flag_outlier(bmi, 15, 40, is_outlier);
  datalines;
0001 72 1.75
0002 95 1.68
0003 55 1.60
0004 130 1.72
;
run;

/* ---------------------------------------------------------------
   2. Metadata-driven macro: dynamically freq every character var
   --------------------------------------------------------------- */
%macro freq_all_char(ds=);
  %local dsid rc varlist n i v;

  proc sql noprint;
    select name into :varlist separated by '|'
    from dictionary.columns
    where libname = 'WORK' and memname = upcase("%scan(&ds, -1, %str(.))")
      and type = 'char';
  quit;

  %let n = %sysfunc(countw(&varlist, %str(|)));
  %if &n = 0 %then %do;
    %put NOTE: No character variables found in &ds;
    %return;
  %end;

  %do i = 1 %to &n;
    %let v = %scan(&varlist, &i, %str(|));
    proc freq data=&ds;
      tables &v / missing;
      title "Frequency of &v in &ds";
    run;
    title;
  %end;
%mend freq_all_char;

%freq_all_char(ds=work.subjects);

/* ---------------------------------------------------------------
   3. PARMBUFF macro collecting a variable-length argument list
   --------------------------------------------------------------- */
%macro sum_vars / parmbuff;
  %local arglist n i term total;
  /* SYSPBUFF includes the surrounding parentheses; strip them */
  %let arglist = %substr(&syspbuff, 2, %length(&syspbuff) - 2);
  %let n = %sysfunc(countw(&arglist, %str(,)));
  %let total = 0;
  %do i = 1 %to &n;
    %let term = %scan(&arglist, &i, %str(,));
    %let total = %eval(&total + &term);
  %end;
  &total
%mend sum_vars;

%put NOTE: sum_vars result = %sum_vars(3, 5, 7, 11);

/* ---------------------------------------------------------------
   4. CALL SYMPUTX building a macro-variable "array", consumed later
   --------------------------------------------------------------- */
data _null_;
  set work.subjects end=eof;
  call symputx(cats('subj_', _n_), usubjid, 'L');
  call symputx(cats('cat_',  _n_), bmicat,  'L');
  if eof then call symputx('nsubj', _n_, 'L');
run;

%macro echo_subject_categories;
  %local i;
  %do i = 1 %to &nsubj;
    %put NOTE: Subject &&subj_&i has BMI category &&cat_&i;
  %end;
%mend echo_subject_categories;

%echo_subject_categories;

/* ---------------------------------------------------------------
   5. %sysfunc(ifc(...)) inline conditional + dynamic PROC FORMAT
   --------------------------------------------------------------- */
%macro build_flag_format;
  %local i lbl;
  proc format;
    value outlierfmt
      %do i = 1 %to &nsubj;
        %let lbl = %sysfunc(ifc(&&cat_&i = Obese, High Risk, Standard));
        &i = "&lbl"
      %end;
      other = 'N/A';
  run;
%mend build_flag_format;

%build_flag_format;

proc print data=work.subjects; format is_outlier best.; run;
