/* =====================================================================
   PROGRAM 2: DATA STEP & PROC SQL COMPREHENSIVE COVERAGE
   -----------------------------------------------------------------
   Purpose: exercise data-step statement variety, I/O controls,
   hash objects, array processing, BY-group logic, and PROC SQL
   join/subquery syntax.

   Assumption: this program is self-contained (raw data supplied via
   DATALINES/CARDS and INFILE DATALINES) so it can run standalone for
   LSP round-trip testing without external files.

   Intended LSP coverage:
     - LIBNAME / FILENAME statement option lists
     - PROC FORMAT: VALUE, INVALUE, PICTURE, MULTILABEL, CNTLIN
     - INFILE options: DSD, DLM=, MISSOVER, TRUNCOVER, FIRSTOBS=, OBS=,
       LRECL=, PAD
     - INPUT styles: list, column, formatted, pointer control (@n, +n)
     - ARRAY: implicit/explicit bounds, temporary arrays, multi-dim
     - DO: iterative, DO WHILE, DO UNTIL, nested
     - SELECT/WHEN/OTHERWISE
     - RETAIN, FIRST./LAST., BY-group processing, LAG/DIF
     - Hash object: DECLARE, DEFINEKEY/DATA/DONE, FIND, ADD, REPLACE,
       ITERATOR (next/first), MULTIDATA
     - MERGE (multi-dataset, IN=), UPDATE
     - PROC SQL: CREATE TABLE, subquery, joins, CASE, GROUP BY/HAVING,
       INTO :macrovar, UNION
     - PROC SORT NODUPKEY, PROC TRANSPOSE, PROC DATASETS
   ===================================================================== */

libname raw  "%sysfunc(pathname(work))" access=readonly;
filename dump "%sysfunc(pathname(work))/dump.txt" lrecl=200;

/* ---------------------------------------------------------------
   1. PROC FORMAT: VALUE / INVALUE / PICTURE / MULTILABEL / CNTLIN
   --------------------------------------------------------------- */
proc format;
  value sexfmt
    1 = 'Male'
    2 = 'Female'
    other = 'Unknown';

  value $sevfmt
    'MILD'     = 'Mild'
    'MOD','MODERATE' = 'Moderate'
    'SEV','SEVERE'   = 'Severe';

  invalue yn_num
    'Y' = 1
    'N' = 0
    other = .;

  picture dollars low-high = '009,999,999.99' (prefix='$');

  value agegrp (multilabel)
    18-<40  = 'Adult'
    40-<65  = 'Middle-age'
    65-high = 'Senior'
    18-high = 'All Ages';
run;

data work.cntlin_fmt;
  length fmtname $8 start $8 label $20;
  retain fmtname 'RACEFMT' type 'C';
  input start $ label $20.;
  datalines;
1 White
2 Black
3 Asian
4 Other
;
run;

proc format cntlin=work.cntlin_fmt;
run;

/* ---------------------------------------------------------------
   2. Raw text ingestion with heavy INFILE / INPUT option coverage
   --------------------------------------------------------------- */
data work.subjects;
  infile datalines dsd dlm=',' missover truncover firstobs=2 lrecl=200 pad;
  length subjid $10 sex 3 age 8 race $10 country $3 visitdt 8;
  informat visitdt yymmdd10.;
  format   visitdt date9. age best3.;
  input subjid $ sex age race $ country $ visitdt;
  datalines;
subjid,sex,age,race,country,visitdt
S001,1,45,1,USA,2024-01-15
S002,2,,2,USA,2024-01-20
S003,1,67,,CAN,2024-02-01
S004,2,29,3,MEX,2024-02-10
S005,1,52,4,USA,
;
run;

/* Column & formatted-input style, with pointer controls @n / +n */
data work.fixedwidth;
  input @1  subjid $3.
        @4  visitnum 2.
        +1  status $8.
        @13 score 5.1;
  datalines;
001 01 SCREEN   85.5
002 02 ONGOING  92.3
003 01 SCREEN   78.0
;
run;

/* ---------------------------------------------------------------
   3. Arrays: implicit/explicit bounds, temporary array, multi-dim
   --------------------------------------------------------------- */
data work.labs;
  array visit_scores{5} score1-score5 (85, 90, 78, .,  95);
  array _thresholds{3}  _temporary_ (60, 75, 90);
  array grid{2,3} _temporary_ (1 2 3 4 5 6);

  subjid = 'S001';
  do i = 1 to dim(visit_scores);
    if not missing(visit_scores{i}) then do;
      select;
        when (visit_scores{i} < _thresholds{1}) category = 'Low';
        when (visit_scores{i} < _thresholds{2}) category = 'Medium';
        when (visit_scores{i} < _thresholds{3}) category = 'High';
        otherwise category = 'Very High';
      end;
      output;
    end;
  end;

  do r = 1 to 2;
    do c = 1 to 3;
      put 'grid cell: ' r= c= grid{r,c}=;
    end;
  end;
  drop i r c;
run;

/* ---------------------------------------------------------------
   4. DO loop variants + RETAIN + FIRST./LAST. + LAG/DIF
   --------------------------------------------------------------- */
proc sort data=work.subjects out=work.subjects_sorted;
  by country subjid;
run;

data work.country_summary;
  set work.subjects_sorted;
  by country;

  retain running_total 0;
  if first.country then running_total = 0;
  running_total + age;

  age_lag = lag(age);
  age_dif = dif(age);

  if first.country then put 'NOTE: New country block -> ' country=;
  if last.country  then put 'NOTE: Country total -> ' country= running_total=;

  do while (running_total > 1000);
    running_total = running_total - 1000;
  end;

  do until (running_total <= 0);
    running_total = running_total - 50;
  end;
run;

/* ---------------------------------------------------------------
   5. Hash object: keyed lookup, multidata, iterator
   --------------------------------------------------------------- */
data work.race_lookup;
  length race_code 8 race_label $10;
  input race_code race_label $10.;
  datalines;
1 White
2 Black
3 Asian
4 Other
;
run;

data work.subjects_labeled;
  length race_label $10;
  if _n_ = 1 then do;
    declare hash h(dataset: 'work.race_lookup', multidata: 'no');
    h.defineKey('race_code');
    h.defineData('race_label');
    h.defineDone();

    declare hiter iter('h');
  end;

  set work.subjects_sorted(rename=(race=race_code));
  if h.find() ne 0 then race_label = 'UNK';
run;

/* iterate a hash table independently to enumerate all keys */
data _null_;
  if _n_ = 1 then do;
    declare hash h2(dataset: 'work.race_lookup');
    h2.defineKey('race_code');
    h2.defineData('race_code','race_label');
    h2.defineDone();
    declare hiter it2('h2');
  end;
  rc = it2.first();
  do while (rc = 0);
    put 'Lookup entry: ' race_code= race_label=;
    rc = it2.next();
  end;
run;

/* ---------------------------------------------------------------
   6. MERGE (multi-dataset, IN=) and UPDATE
   --------------------------------------------------------------- */
data work.vitals;
  input subjid $ sbp dbp;
  datalines;
S001 120 80
S002 118 76
S003 135 88
;
run;

data work.merged;
  merge work.subjects_sorted(in=a) work.vitals(in=b);
  by subjid;
  if a and b then flag = 'BOTH';
  else if a then flag = 'DEMOG_ONLY';
  else flag = 'VITALS_ONLY';
run;

data work.master;
  update work.subjects_sorted work.vitals;
  by subjid;
run;

/* ---------------------------------------------------------------
   7. PROC SQL: joins, subqueries, CASE, HAVING, INTO :, UNION
   --------------------------------------------------------------- */
proc sql noprint;
  create table work.sql_join as
  select a.subjid, a.country, a.age,
         case
           when a.age < 40 then 'Young'
           when a.age between 40 and 64 then 'Middle'
           else 'Senior'
         end as age_group length=10,
         b.sbp, b.dbp
  from work.subjects_sorted as a
  left join work.vitals as b
    on a.subjid = b.subjid
  where a.age is not missing
  order by a.country, a.age desc;

  select country, count(*) as n, mean(age) as mean_age format=8.1
  into :country_list separated by ', ', :n_list separated by ', ', :mean_list separated by ', '
  from work.subjects_sorted
  group by country
  having count(*) >= 1;

  create table work.high_scorers as
  select * from work.labs
  where score1 > (select avg(score1) from work.labs);

  create table work.combined_union as
  select subjid, 'DEMOG' as src length=8 from work.subjects_sorted
  union
  select subjid, 'VITALS' as src length=8 from work.vitals;
quit;

%put NOTE: Countries=&country_list / N=&n_list / MeanAge=&mean_list;

/* ---------------------------------------------------------------
   8. PROC SORT NODUPKEY, PROC TRANSPOSE, PROC DATASETS
   --------------------------------------------------------------- */
proc sort data=work.subjects_sorted out=work.nodup nodupkey dupout=work.dups;
  by country;
run;

proc transpose data=work.labs out=work.labs_wide(drop=_name_) prefix=Score_;
  by subjid;
  var visit_scores1-visit_scores5;
run;

proc datasets library=work nolist;
  modify subjects_sorted;
    label age = 'Subject Age (years)';
  run;
  delete dump cntlin_fmt / memtype=data;
run;
quit;
