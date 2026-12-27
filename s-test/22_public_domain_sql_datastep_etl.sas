/* ============================================================================
 * 22_public_domain_sql_datastep_etl.sas
 * Comprehensive ETL, Base SAS Edge Cases, Global Statements & PROC SQL Suite.
 * Covers: LINES;/LINES4;, DCL HASH/HITER/JAVAOBJ + _NEW_, PUTLOG, PUT repeat
 *   factor 20*"-" and grouped (a b) (=), INPUT grouped (q1-q4) (3.1) and @/@@,
 *   DATA-step statement labels (sub1:, done:) with LINK/GOTO, multi-var ATTRIB,
 *   CATNAME/SASFILE/SYSECHO/PAGE/SKIP/RESETLINE/ENDSAS, PROC SQL pass-through
 *   FROM CONNECTION TO, EXECUTE (...) BY, CALCULATED in SELECT/WHERE/HAVING,
 *   CREATE UNIQUE INDEX, CREATE TABLE ... LIKE, NATURAL JOIN, OUTER UNION CORR,
 *   and dynamic PROC &myproc.
 * ============================================================================ */

catname work.allcats (work.cat1 work.cat2);
sasfile work.dim_product load;
sysecho "Starting ETL pipeline";
page;
skip 2;
resetline;

/* 1. LINES and LINES4 aliases for DATALINES */
data work.raw_lines;
  infile lines dsd missover;
  input id $4. name $12. (q1-q4) (3.1) @;
  if id ne "" then input bonus :best8. @@;
  lines;
E001 Alice       1.52.53.04.0 250
E002 Bob         2.03.54.05.0 300
;
run;

data work.raw_lines4;
  infile lines4 truncover;
  input line $80.;
  lines4;
col1; col2; col3;
foo; bar; baz;
;;;;
run;

/* 2. Multi-var ATTRIB, statement labels, LINK/GOTO, PUTLOG, PUT controls */
data work.etl_clean work.etl_audit;
  set work.raw_lines;
  attrib region dept length=$16 label="Org Unit"
         total_q    length=8   format=comma10.2 label="Total Quarterly";

  if missing(bonus) then link missing_bonus;
  else if bonus < 0 then goto bad_row;
  else putlog "NOTE: Processing " id= bonus= dollar10.2;

  total_q = sum(of q1-q4);
  region = "North";
  dept = "Engineering";
  output work.etl_clean;
  return;

missing_bonus:
  bonus = 0;
  putlog "WARNING: Defaulted missing bonus for " id=;
  return;

bad_row:
  putlog "ERROR: Negative bonus rejected for " id=;
  output work.etl_audit;
  stop;
run;

/* 3. PUT formatted, pointer controls, repeat factor, grouped (=) */
data _null_;
  set work.etl_clean end=eof;
  file print;
  if _n_ = 1 then do;
    put @1 "ID" @8 "NAME" @24 "TOTAL" / @1 36*"-";
  end;
  put @1 id $4. +3 name $12. @24 total_q comma10.2;
  put (id name bonus) (=);
  if eof then put #20 @1 36*"=" / @1 "END OF EXTRACT";
run;

/* 4. DCL HASH, HITER, JAVAOBJ, and _NEW_ constructors */
data work.hash_demo;
  length key_id $ 8 val_amt 8 n_items 8;
  if _n_ = 1 then do;
    dcl hash h(dataset: "work.etl_clean", ordered: "a", multidata: "y");
    dcl hiter hi("h");
    h.defineKey("id");
    h.defineData("id", "total_q");
    h.defineDone();

    declare hash h2();
    h2 = _new_ hash(hashexp: 8);
    h2.defineKey("key_id");
    h2.defineData("val_amt");
    h2.defineDone();

    dcl javaobj j("java/lang/String", "hello");
    j.callStringMethod("toUpperCase", upper_txt);

    rc = hi.first();
    do while (rc = 0);
      n_items = h.num_items;
      rc = hi.next();
    end;
  end;
  set work.etl_clean;
run;

/* 5. PROC SQL: pass-through, CALCULATED in SELECT/WHERE/HAVING,
 *    EXECUTE BY, CREATE UNIQUE INDEX, CREATE TABLE LIKE, NATURAL JOIN,
 *    OUTER UNION CORR */
proc sql noprint;
  create table work.etl_copy like work.etl_clean;

  connect to postgres as pg (server="db.internal" database="analytics" user="etl" pass="secret");
  execute (create temp table stage_ids as select id from dim_emp where active = 1) by pg;

  create table work.joined_metrics as
  select a.id,
         a.name,
         coalesce(a.total_q, 0) as base_score format=comma8.2,
         calculated base_score * 1.1 as adj_score format=comma8.2,
         b.region_code
  from connection to pg (
    select id, region_code from dim_region where is_active = true
  ) as b
  natural left join work.etl_clean as a
  where calculated adj_score > 0
  outer union corr
  select id, name, 0 as base_score, 0 as adj_score, "NA" as region_code
  from work.etl_audit;

  create unique index idx_id on work.joined_metrics(id);
  select name into :emp1 - :emp10 from work.etl_clean;
  disconnect from pg;
quit;

/* 6. Dynamic procedure name via macro variable */
%let target_proc = means;
proc &target_proc data=work.etl_clean n mean std;
  var total_q bonus;
run;

sasfile work.dim_product close;
endsas;
