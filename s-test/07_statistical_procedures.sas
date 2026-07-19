/* =====================================================================
   PROGRAM 7: STATISTICAL ANALYSIS PROCEDURES
   -----------------------------------------------------------------
   Purpose: exercise the core inferential-statistics procedures used
   daily in clinical/biostat and general analytics work, including
   their CLASS/MODEL/BY/STRATA syntax and ODS OUTPUT capture pattern.

   Assumption: a single mock trial dataset (with an efficacy change
   score, a binary response flag, and a survival time/censor pair)
   is built in-line so every PROC below runs against real data.

   Intended LSP coverage:
     - PROC TTEST: CLASS, VAR, PAIRED
     - PROC UNIVARIATE: CLASS, VAR, HISTOGRAM, PROBPLOT, output stats
     - PROC FREQ: TABLES with CHISQ MEASURES AGREE, exact tests
     - PROC GLM: CLASS, MODEL, MEANS with multiple-comparison options,
       LSMEANS
     - PROC LOGISTIC: CLASS with REF=/PARAM=, MODEL with EVENT=,
       UNITS, output ODS tables
     - PROC LIFETEST: TIME, STRATA, survival plot options
     - ODS OUTPUT capture into work datasets for downstream reuse
   ===================================================================== */

data work.trial;
  length usubjid $10 trt $10 sex $1;
  input usubjid $ trt $ age sex $1 bmi baseline week12 response survtime censor;
  change = week12 - baseline;
  datalines;
0001 Placebo 34 M 24.1 120 118 0  180 1
0002 Placebo 45 F 27.8 132 130 0  210 1
0003 Placebo 51 F 22.9 118 121 0  365 0
0004 Placebo 60 M 29.5 140 136 1  300 1
0005 Placebo 38 M 25.0 125 119 0  365 0
0006 Placebo 47 F 31.2 138 133 0  240 1
0007 Active  40 M 23.7 121 105 1  365 0
0008 Active  52 F 26.4 130 108 1  365 0
0009 Active  33 M 28.0 128 112 1  310 1
0010 Active  58 F 30.1 142 119 1  365 0
0011 Active  44 M 24.9 119 100 1  365 0
0012 Active  49 F 27.1 133 115 1  280 1
;
run;

/* ---------------------------------------------------------------
   1. PROC TTEST: two-sample comparison of change score by treatment
   --------------------------------------------------------------- */
ods output ttests=work.ttest_results statistics=work.ttest_stats;
proc ttest data=work.trial;
  class trt;
  var change;
run;
ods output close;

/* Paired-style comparison (baseline vs week12) using a stacked copy */
data work.trial_paired;
  set work.trial(keep=usubjid trt baseline rename=(baseline=value) in=a)
      work.trial(keep=usubjid trt week12   rename=(week12=value)   in=b);
  if a then timepoint = 'Baseline';
  else if b then timepoint = 'Week12';
run;

proc sort data=work.trial_paired; by usubjid timepoint; run;

proc ttest data=work.trial;
  paired baseline*week12;
run;

/* ---------------------------------------------------------------
   2. PROC UNIVARIATE: distribution summary, histogram, probability plot
   --------------------------------------------------------------- */
ods graphics on;
ods output moments=work.uni_moments basicmeasures=work.uni_basic;
proc univariate data=work.trial;
  class trt;
  var bmi;
  histogram bmi / normal kernel;
  probplot bmi / normal(mu=est sigma=est);
  inset mean std skewness / position=ne;
run;
ods output close;
ods graphics off;

/* ---------------------------------------------------------------
   3. PROC FREQ: association tests + agreement + exact tests
   --------------------------------------------------------------- */
proc freq data=work.trial;
  tables trt * response / chisq measures relrisk;
  tables sex * response / agree exact;
  exact chisq / mc n=10000;
run;

/* ---------------------------------------------------------------
   4. PROC GLM: model with CLASS predictors, LSMEANS, multiple comparisons
   --------------------------------------------------------------- */
ods output lsmeans=work.glm_lsmeans modelanova=work.glm_anova;
proc glm data=work.trial;
  class trt sex;
  model week12 = trt sex age bmi / solution;
  means trt / tukey cldiff alpha=0.05;
  lsmeans trt / stderr pdiff cl;
  output out=work.glm_diag p=predicted r=residual;
run;
quit;
ods output close;

/* ---------------------------------------------------------------
   5. PROC LOGISTIC: binary response model with reference coding
   --------------------------------------------------------------- */
ods output parameterestimates=work.logit_parms oddsratios=work.logit_or;
proc logistic data=work.trial;
  class trt(ref='Placebo') sex(ref='M') / param=ref;
  model response(event='1') = trt age bmi sex / lackfit rsq;
  units age = 10;
  output out=work.logit_pred p=predprob lower=lclm upper=uclm;
run;
ods output close;

/* ---------------------------------------------------------------
   6. PROC LIFETEST: Kaplan-Meier estimation with strata
   --------------------------------------------------------------- */
ods graphics on;
proc lifetest data=work.trial plots=survival(cl atrisk) notable;
  time survtime * censor(0);
  strata trt / test=(logrank wilcoxon);
run;
ods graphics off;
