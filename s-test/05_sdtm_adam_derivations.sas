/* =====================================================================
   PROGRAM 5: CLINICAL DOMAIN (SDTM -> ADaM) DERIVATION
   -----------------------------------------------------------------
   Purpose: mimic a real ADaM/SDTM programming workflow - LENGTH/LABEL
   metadata handling, date/time derivations, treatment-emergent flag
   logic, PROC FREQ statistical options, and PROC COMPARE validation,
   which are the day-to-day backbone of clinical SAS programming.

   Assumption: mock SDTM DM/AE/VS-style domains are built in-line;
   ISO 8601 date literals and informats are used to reflect common
   CDISC conventions.

   Intended LSP coverage:
     - LENGTH with attribute lists, LABEL statement, FORMAT/INFORMAT
       assignment blocks
     - Date/time functions: INTCK, INTNX, YRDIF, DATEPART, is8601da.
       informat, 'DATE'd literal
     - Treatment-emergent flag derivation pattern (typical ADaM logic)
     - PROC FREQ: TABLES with CHISQ, EXACT, RISKDIFF, MISSING, OUT=
     - PROC MEANS/SUMMARY: CLASS, output stats, autoname vs custom
     - PROC TRANSPOSE ADSL-to-wide pattern
     - PROC COMPARE for QC/validation
     - PROC SORT NODUPKEY dedup pattern
   ===================================================================== */

/* ---------------------------------------------------------------
   0. Mock SDTM domains: DM (demographics), AE, VS (vital signs)
   --------------------------------------------------------------- */
data work.dm;
  length usubjid $10 arm $20 sex $1 race $20 country $3;
  informat rfstdtc rfendtc is8601da.;
  format   rfstdtc rfendtc yymmdd10.;
  input usubjid $ arm $20. sex $1 race $20. country $3 rfstdtc :yymmdd10. rfendtc :yymmdd10.;
  datalines;
0001 Placebo              M White USA 2024-01-05 2024-04-05
0002 Xanomeline High Dose F Black USA 2024-01-10 2024-04-08
0003 Xanomeline Low Dose  M Asian CAN 2024-01-12 2024-04-15
0004 Placebo              F White MEX 2024-01-20 2024-04-25
;
run;

data work.ae;
  length usubjid $10 aedecod $30 aesev $10;
  informat aestdtc aeendtc is8601da.;
  format   aestdtc aeendtc yymmdd10.;
  input usubjid $ aedecod $30. aesev $10. aestdtc :yymmdd10. aeendtc :yymmdd10.;
  datalines;
0001 Headache  MILD     2024-01-02 2024-01-04
0001 Nausea    MODERATE 2024-02-01 2024-02-05
0002 Dizziness SEVERE   2024-01-15 2024-01-20
0003 Headache  MODERATE 2024-01-11 2024-01-13
0004 Rash      SEVERE   2024-03-01 2024-03-10
;
run;

data work.vs;
  length usubjid $10 vstestcd $8;
  informat vsdtc is8601da.;
  format   vsdtc yymmdd10.;
  input usubjid $ vstestcd $ vsstresn vsdtc :yymmdd10.;
  datalines;
0001 SYSBP 118 2024-01-05
0001 SYSBP 122 2024-02-01
0002 SYSBP 130 2024-01-10
0002 SYSBP 145 2024-01-15
0003 SYSBP 121 2024-01-12
0004 SYSBP 138 2024-01-20
;
run;

/* ---------------------------------------------------------------
   1. Build ADSL-like subject-level analysis dataset
   --------------------------------------------------------------- */
data work.adsl;
  length usubjid $10 trt01p $20 trt01a $20 sex $1 race $20 country $3;
  label
    usubjid = 'Unique Subject Identifier'
    trt01p  = 'Planned Treatment for Period 01'
    trt01a  = 'Actual Treatment for Period 01'
    trtsdt  = 'Treatment Start Date'
    trtedt  = 'Treatment End Date'
    trtdur  = 'Treatment Duration (days)'
    agec    = 'Age Group';

  set work.dm(rename=(arm=trt01p rfstdtc=trtsdt rfendtc=trtedt));
  trt01a = trt01p;

  trtdur = intck('day', trtsdt, trtedt);
  ageyrs = int(yrdif('01JAN2024'd, trtsdt, 'AGE'));

  select;
    when (ageyrs < 40)              agec = '<40';
    when (40 <= ageyrs < 65)        agec = '40-64';
    when (ageyrs >= 65)             agec = '65+';
    otherwise                        agec = 'UNK';
  end;

  format trtsdt trtedt date9.;
  drop ageyrs;
run;

/* ---------------------------------------------------------------
   2. ADAE-like dataset with treatment-emergent flag derivation
   --------------------------------------------------------------- */
proc sql;
  create table work.adae as
  select
    a.usubjid, a.aedecod, a.aesev, a.aestdtc, a.aeendtc,
    b.trt01p, b.trtsdt, b.trtedt,
    case
      when a.aestdtc >= b.trtsdt and a.aestdtc <= b.trtedt then 'Y'
      else 'N'
    end as trtemfl length=1 label='Treatment Emergent Flag'
  from work.ae as a
  inner join work.adsl as b
  on a.usubjid = b.usubjid;
quit;

data work.adae;
  set work.adae;
  length aeser $1;
  if aesev = 'SEVERE' then aeser = 'Y';
  else aeser = 'N';

  /* rolling window: days since treatment start */
  aestdy = intck('day', trtsdt, aestdtc) + (aestdtc >= trtsdt);
run;

/* ---------------------------------------------------------------
   3. PROC FREQ: CHISQ, EXACT, RISKDIFF, MISSING, OUT=
   --------------------------------------------------------------- */
proc freq data=work.adae;
  tables trt01p * aeser / chisq exact riskdiff missing out=work.freq_out outpct;
run;

proc freq data=work.adsl;
  tables agec * sex / norow nocol nopercent missing;
  tables trt01p / out=work.trt_counts(rename=(count=n)) missing;
run;

/* ---------------------------------------------------------------
   4. PROC MEANS/SUMMARY: CLASS + multiple output stats
   --------------------------------------------------------------- */
proc means data=work.vs noprint nway;
  class usubjid vstestcd;
  var vsstresn;
  output out=work.vs_summary(drop=_type_ _freq_)
         mean=meanval std=stdval min=minval max=maxval n=nobs;
run;

proc summary data=work.adsl nway;
  class trt01p;
  var trtdur;
  output out=work.dur_summary(drop=_type_) mean=mean_dur median=median_dur;
run;

/* ---------------------------------------------------------------
   5. PROC TRANSPOSE: long VS to wide ADSL-companion dataset
   --------------------------------------------------------------- */
proc sort data=work.vs_summary; by usubjid vstestcd; run;

proc transpose data=work.vs_summary out=work.vs_wide(drop=_name_) prefix=Mean_;
  by usubjid;
  id vstestcd;
  var meanval;
run;

/* ---------------------------------------------------------------
   6. Dedup pattern + PROC COMPARE for QC validation
   --------------------------------------------------------------- */
proc sort data=work.adae out=work.adae_nodup nodupkey;
  by usubjid aedecod aestdtc;
run;

data work.adae_indep;
  set work.ae;
  usubjid = upcase(usubjid);
  subjid = input(COMPRESS(usubjid, 'kd'), best.);
run;

proc sort data=work.adae_indep;
by usubjid aedecod aestdtc;
run;

proc compare base=work.adae_nodup(keep=usubjid aedecod aestdtc)
             compare=work.adae_indep(keep=usubjid aedecod aestdtc)
             out=work.compare_diffs outnoequal listall method=absolute criterion=0.0001;
  id usubjid aedecod aestdtc;
run;
