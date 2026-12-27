/* ============================================================================
 * 21_public_domain_clinical_ahrq_nhanes.sas
 * Public-Domain-Style Epidemiology, Survey, AHRQ Quality Indicator & Clinical
 * Modeling Program (patterns drawn from CDC NHANES, AHRQ IQI, NCI SEER/PHREG).
 * Covers: expression-generating %MACROs, %IF ... # (...), %DO %BY -1,
 *   %SYSFUNC inside DATA-step expressions, %INCLUDE fileref(member),
 *   PROC SURVEYMEANS/SURVEYFREQ/SURVEYLOGISTIC/SURVEYREG/SURVEYPHREG,
 *   PROC PHREG survival MODEL time*censor(0), PROC LOGISTIC/GENMOD
 *   MODEL events/trials, PROC GLIMMIX/MIXED/NLMIXED/LIFETEST/GLM multivariate,
 *   PROC REPORT spanning COLUMN a,(b c), PROC TABULATE, PROC FORMAT negative
 *   ranges and PICTURE.
 * ============================================================================ */

filename maclib "/opt/sas/macros";
%include maclib(common_utils);

/* Negative ranges, exclusive-low <-, multilabel, and PICTURE format */
proc format;
  value change_cat (multilabel notsorted)
    low  - < -10  = "Large Decline (<-10)"
    -10  - < 0    = "Small Decline (-10 to <0)"
    0             = "No Change"
    0   <- 10     = "Small Gain (>0 to 10)"
    10  <- high   = "Large Gain (>10)"
    other         = "Missing";

  picture pct_signed (round)
    low - < 0  = "009.9%" (prefix="-")
    0   - high = "009.9%" (prefix="+");

  value $ahrq_flag
    "1" = "Numerator Event"
    "0" = "Denominator Only"
    other = "Excluded";
run;

/* Expression-generating macros (AHRQ IQI pattern: paren-led & %DO expr body) */
%macro dx_any(n_dx, code_prefix);
  (%do i = 1 %to &n_dx;
     (substr(dx&i., 1, %length(&code_prefix)) = "&code_prefix") %if &i < &n_dx %then %do; or %end;
   %end;)
%mend dx_any;

%macro check_codes(val, list) / minoperator mindelimiter=",";
  %if &val # (&list) %then %do;
    %put NOTE: Match found for &val in (&list);
  %end;
  %else %do;
    %put NOTE: No match for &val;
  %end;
%mend check_codes;

%macro countdown(start_n);
  %local k;
  %do k = &start_n %to 1 %by -1;
    %put NOTE: Step &k remaining;
  %end;
%mend countdown;

%countdown(3);
%check_codes(A, A,B,C);

/* DATA step with %SYSFUNC in expression and macro-generated boolean */
data work.cohort_derived;
  set work.raw_cohort;
  length dx_group $ 20;
  baseline_val = %sysfunc(coalesce(0, 1)) + input(score_str, best12.);
  pct_change = (followup_val - baseline_val) / max(baseline_val, 0.001) * 100;
  change_lbl = put(pct_change, change_cat.);
  if %dx_any(3, I50) then dx_group = "Heart Failure";
  else dx_group = "Other";
run;

/* Complex Survey Analysis (CDC NHANES pattern) */
proc surveymeans data=work.nhanes mean clm stderr median quantile=(0.25 0.5 0.75);
  strata sdmvstra;
  cluster sdmvpsu;
  weight wtmec2yr;
  domain age_grp * race_eth;
  var bmx_bmi lbx_tc bpx_sys;
run;

proc surveyfreq data=work.nhanes;
  strata sdmvstra;
  cluster sdmvpsu;
  weight wtmec2yr;
  tables age_grp * htn_flag / row cl chisq;
run;

proc surveylogistic data=work.nhanes;
  strata sdmvstra;
  cluster sdmvpsu;
  weight wtmec2yr;
  class age_grp (ref="20-39") race_eth (ref="NHW") / param=ref;
  model htn_flag (event="1") = age_grp race_eth bmx_bmi / clodds;
run;

proc surveyreg data=work.nhanes;
  strata sdmvstra;
  cluster sdmvpsu;
  weight wtmec2yr;
  class sex age_grp;
  model bpx_sys = bmx_bmi age_grp sex / solution clparm;
  domain dm_flag;
run;

proc surveyphreg data=work.nhanes_mort;
  strata sdmvstra;
  cluster sdmvpsu;
  weight wtmec2yr;
  class sex (ref="F");
  model permth_int * mortstat(0) = age bmx_bmi sex / ties=efron rl;
run;

/* Survival Analysis: PROC PHREG & PROC LIFETEST */
proc phreg data=work.adtte plots(overlay)=(survival cumhaz);
  class trta (ref="Placebo") strat_grp;
  model aval * cnsr(1) = trta age baseline_biomarker / ties=efron rl alpha=0.05;
  strata strat_grp;
  hazardratio trta / diff=pairwise cl=wald;
  baseline covariates=work.ref_cov out=work.surv_pred survival=s_hat lower=s_lcl upper=s_ucl / diradj;
  estimate "Active vs Placebo" trta 1 -1 / exp cl;
run;

proc lifetest data=work.adtte method=km plots=survival(atrisk cb=hw test);
  time aval * cnsr(1);
  strata trta / test=logrank;
run;

/* Binomial events/trials: PROC LOGISTIC & PROC GENMOD */
proc logistic data=work.dose_resp plots=roc;
  model events / trials = log_dose age / selection=stepwise slentry=0.05 slstay=0.05 lackfit rsquare;
  roc "Log Dose Only" log_dose;
  roccontrast / estimate=allpairs;
  oddsratio log_dose / at(age=40 60);
run;

proc genmod data=work.dose_resp;
  class center (ref="1") trt;
  model events / trials = trt log_dose / dist=binomial link=logit type3 lrci;
  repeated subject=center / type=exch covb;
  lsmeans trt / diff exp cl;
run;

/* Mixed & Generalized Linear Mixed Models: GLIMMIX, MIXED, GLM multivariate */
proc glimmix data=work.long_trial method=laplace;
  class trt (ref="PBO") visit subjid center;
  model resp (event="1") = trt visit trt*visit base_score / dist=binary link=logit solution oddsratio;
  random intercept / subject=center;
  random visit / subject=subjid residual type=ar(1);
  lsmeans trt * visit / slicediff=visit oddsratio cl ilink;
  lsmestimate trt "Active vs PBO" 1 -1 / cl exp;
  covtest / wald;
run;

proc mixed data=work.long_trial method=reml;
  class trt visit subjid;
  model chg = trt visit trt*visit base / ddfm=kr solution;
  repeated visit / subject=subjid type=un r rcorr;
  lsmeans trt * visit / diff cl pdiff;
  contrast "Overall Trt" trt 1 -1;
run;

proc glm data=work.multi_out;
  class trt;
  model y1 y2 y3 = trt age base;
  manova h=trt / printe printh;
  lsmeans trt / pdiff adjust=tukey;
run;
quit;

/* PROC REPORT with spanning comma headers, ACROSS, COMPUTE, CALL DEFINE */
proc report data=work.summary_tfl nowd split="|" spanrows
            style(report)=[rules=groups frame=hsides]
            style(header)=[backgroundcolor=cxeceff1 fontweight=bold];
  column trta ("Demographics" age,(n mean std) bmi,(median min max)) pval;
  define trta / group "Treatment|Arm" style(column)=[just=l cellwidth=1.8in];
  define age / analysis "Age (yrs)";
  define bmi / analysis "BMI (kg/m2)";
  define n / "N" format=comma6.;
  define mean / "Mean" format=6.1;
  define std / "SD" format=6.2;
  define median / "Median" format=6.1;
  define min / "Min" format=6.1;
  define max / "Max" format=6.1;
  define pval / computed "p-value" format=pvalue6.4;
  compute pval;
    if _c2_ > 0 then pval = 0.0321;
    else pval = .;
    if . < pval < 0.05 then
      call define(_col_, "style", "style=[fontweight=bold foreground=navy]");
  endcomp;
  break after trta / skip;
  rbreak after / summarize ol dul;
run;

/* PROC TABULATE */
proc tabulate data=work.nhanes missing;
  class age_grp race_eth sex;
  var bmx_bmi bpx_sys;
  table age_grp="Age Group" all="Total",
        (sex all)*(bmx_bmi="BMI" bpx_sys="SBP")*(n*f=6. mean*f=6.1 std*f=6.2)
        / box="NHANES Summary" misstext="-";
run;
