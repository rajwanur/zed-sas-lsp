/* =====================================================================
   PROGRAM 12: BUSINESS / FINANCE SALES REPORTING
   -----------------------------------------------------------------
   Purpose: exercise the non-clinical, general-business reporting
   patterns that are just as common in real SAS shops - ranking,
   running/group totals, currency formatting, correlated subqueries,
   and a polished PROC REPORT deliverable with percent-of-total
   columns.

   Assumption: self-contained mock quarterly sales dataset by region
   and product.

   Intended LSP coverage:
     - PROC FORMAT PICTURE for currency-with-parentheses-for-negative
     - PROC RANK: GROUPS=, TIES=, output ranking variable
     - PROC MEANS/PROC SQL remerging pattern (aggregate compared back
       against detail rows) via a correlated subquery
     - PROC SQL correlated subquery + EXISTS
     - RETAIN-based running total with BY-group reset
     - PROC REPORT: percent-of-total computed column, currency format,
       group/order/across-style summarization, STYLE overrides
     - PROC SORT with multiple BY keys and descending order
   ===================================================================== */

/* ---------------------------------------------------------------
   0. Mock sales dataset
   --------------------------------------------------------------- */
data work.sales_detail;
  length region $10 product $12 rep $15;
  input region $ product $ rep $ qtr revenue;
  datalines;
East  Widgets Alice   1 125000
East  Widgets Alice   2 132000
East  Gadgets Bob     1  54000
East  Gadgets Bob     2  61000
West  Widgets Carol   1  98000
West  Widgets Carol   2  87000
West  Gadgets Dave    1 143000
West  Gadgets Dave    2 151500
South Widgets Erin    1  76000
South Widgets Erin    2  79500
South Gadgets Frank   1  81250
South Gadgets Frank   2  -4200
;
run;

/* ---------------------------------------------------------------
   1. PROC FORMAT PICTURE for signed currency display
   --------------------------------------------------------------- */
proc format;
  picture neg_dollars
    low -< 0  = '00,000,009.99)' (prefix='(' mult=1)
    0  -  high = '00,000,009.99 ' (prefix='$');
run;

/* ---------------------------------------------------------------
   2. PROC RANK: rank reps by total revenue, grouped into quartiles
   --------------------------------------------------------------- */
proc means data=work.sales_detail noprint nway;
  class rep;
  var revenue;
  output out=work.rep_totals(drop=_type_ _freq_) sum=total_revenue;
run;

proc rank data=work.rep_totals out=work.rep_ranked groups=4 ties=low descending;
  var total_revenue;
  ranks revenue_quartile;
run;

data work.rep_ranked;
  set work.rep_ranked;
  revenue_quartile + 1;   /* shift 0-3 groups to 1-4 for display */
run;

/* ---------------------------------------------------------------
   3. Running total with BY-group reset (RETAIN + FIRST.)
   --------------------------------------------------------------- */
proc sort data=work.sales_detail out=work.sales_sorted;
  by region descending revenue;
run;

data work.sales_running;
  set work.sales_sorted;
  by region;
  retain region_running_total;
  if first.region then region_running_total = 0;
  region_running_total + revenue;
run;

/* ---------------------------------------------------------------
   4. Correlated subquery: flag reps whose revenue beats their
      region's average, and reps with any negative-revenue quarter
   --------------------------------------------------------------- */
proc sql;
  create table work.rep_vs_region as
  select a.region, a.rep, a.qtr, a.revenue,
         (select avg(b.revenue)
            from work.sales_detail as b
            where b.region = a.region) as region_avg_revenue format=dollar12.2,
         case
           when a.revenue > (select avg(b.revenue)
                                from work.sales_detail as b
                                where b.region = a.region)
             then 'Above Avg'
           else 'At/Below Avg'
         end as vs_avg length=12
  from work.sales_detail as a
  order by region, qtr;

  create table work.reps_with_loss as
  select distinct rep, region
  from work.sales_detail as a
  where exists (
    select 1 from work.sales_detail as b
    where b.rep = a.rep and b.revenue < 0
  );
quit;

/* ---------------------------------------------------------------
   5. PROC REPORT: currency formatting + percent-of-total column
   --------------------------------------------------------------- */
proc sql noprint;
  select sum(revenue) into :grand_total from work.sales_detail;
quit;

data work.sales_pct;
  set work.sales_detail;
  pct_of_total = revenue / &grand_total;
run;

proc sort data=work.sales_pct; by region product; run;

proc report data=work.sales_pct nowd;
  column region product revenue pct_of_total;
  define region       / group   'Region';
  define product      / group   'Product';
  define revenue       / analysis sum 'Revenue' format=neg_dollars13.;
  define pct_of_total / analysis sum 'Pct of Total' format=percent8.1
                         style(column)={just=right};
  break after region / summarize style=[fontweight=bold] skip;
  rbreak after / summarize style=[fontweight=bold background=lightgray];
  compute after;
    line ' ';
  endcomp;
run;

proc print data=work.rep_ranked noobs;
  var rep total_revenue revenue_quartile;
  format total_revenue dollar12.2;
  title 'Sales Reps Ranked by Revenue Quartile';
run;
title;
