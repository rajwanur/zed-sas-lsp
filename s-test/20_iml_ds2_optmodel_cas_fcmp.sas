/* ============================================================================
 * 20_iml_ds2_optmodel_cas_fcmp.sas
 * Complex PROC IML, PROC DS2, PROC OPTMODEL, PROC CAS/CASL, PROC FCMP,
 * and embedded PROC PYTHON / LUA / R stress suite.
 * ============================================================================ */

/* 1. PROC IML: matrix literals, transpose backtick, #, ##, @, //, slicing,
 *    START/FINISH modules, USE/READ/CREATE/APPEND/CLOSE, CALL routines */
proc iml;
  A = {1 2 3,
       4 5 6,
       7 8 9};
  B = {9 8 7,
       6 5 4,
       3 2 1};
  T = A`;
  H = A # B;
  M = A ## 2;
  K = A @ B;
  V = A // B;
  sub1 = A[, 1:2];
  sub2 = A[1:2, ];
  elem = A[2, 3];

  start ridge_fit(X, y, lambda) global(g_p);
    p = ncol(X);
    g_p = p;
    XtX = X` * X + lambda * I(p);
    beta = inv(XtX) * X` * y;
    return(beta);
  finish ridge_fit;

  start simulate_mv(n, mu, Sigma);
    call randseed(12345);
    Z = randnormal(n, mu, Sigma);
    return(Z);
  finish simulate_mv;

  use sashelp.class;
  read all var {age height weight} into raw_mat;
  read all var {name} into names;
  close sashelp.class;

  call eigen(evals, evecs, corr(raw_mat));
  call svd(U, q, Vsvd, raw_mat);
  call sort(raw_mat, {1 2});

  y_vec = raw_mat[, 3];
  X_mat = j(nrow(raw_mat), 1, 1) || raw_mat[, 1:2];
  coef = ridge_fit(X_mat, y_vec, 0.1);

  mattrib coef label="Ridge Estimates" format=10.4;
  print evals[format=8.4] coef;

  create work.iml_coef from coef[colname="estimate"];
  append from coef;
  close work.iml_coef;

  store module=(ridge_fit simulate_mv);
  load module=ridge_fit;
  free A B;
  show modules;
quit;

/* 2. PROC DS2: PACKAGE, THREAD, DATA, METHOD, DCL, _NEW_, VARARRAY */
proc ds2 libs=work;
  package work.pricing / overwrite=yes;
    dcl double tax_rate;
    dcl double discount;

    method pricing(double rate, double disc);
      tax_rate = rate;
      discount = disc;
    end;

    method net_total(double gross) returns double;
      dcl double discounted;
      discounted = gross * (1.0 - discount);
      return discounted * (1.0 + tax_rate);
    end;
  endpackage;
  run;

  thread work.score_thread / overwrite=yes;
    dcl package work.pricing pricer;
    dcl double net_amt;
    vararray double q[4] q1-q4;

    method init();
      pricer = _new_ work.pricing(0.0825, 0.05);
    end;

    method run();
      set work.orders;
      dcl int i;
      dcl double total;
      total = 0.0;
      do i = 1 to 4;
        if not missing(q[i]) then total = total + q[i];
      end;
      net_amt = pricer.net_total(total);
      output;
    end;
  endthread;
  run;

  data work.orders_scored / overwrite=yes;
    dcl thread work.score_thread t;
    method run();
      set from t threads=4;
      output;
    end;
  enddata;
  run;
quit;

/* 3. PROC OPTMODEL: sets, parameters, variables, objectives, constraints, solve */
proc optmodel;
  set <str> PLANTS = /"Austin" "Boston" "Chicago"/;
  set <str> MARKETS = /"East" "Central" "West"/;
  num supply {PLANTS} = [120 150 180];
  num demand {MARKETS} = [140 160 130];
  num cost {PLANTS, MARKETS} = [
    12 8  15
    6  11 19
    14 7  10
  ];

  var Ship {PLANTS, MARKETS} >= 0;
  impvar PlantOut {p in PLANTS} = sum{m in MARKETS} Ship[p, m];
  minimize TotalCost = sum{p in PLANTS, m in MARKETS} cost[p, m] * Ship[p, m];

  con SupplyCon {p in PLANTS}: PlantOut[p] <= supply[p];
  con DemandCon {m in MARKETS}: sum{p in PLANTS} Ship[p, m] >= demand[m];

  solve with lp;
  print TotalCost Ship;
  create data work.opt_sol from [plant market] = {p in PLANTS, m in MARKETS} amount = Ship[p, m];
quit;

/* 4. PROC CAS / CASL */
proc cas;
  session mysess;
  table.loadTable /
    caslib="casuser"
    path="cars.sashdat"
    casOut={name="cars", replace=true};

  simple.summary result=summ /
    table={name="cars", caslib="casuser"},
    inputs={"MSRP", "Invoice", "Horsepower"},
    subSet={"N", "MEAN", "STD", "MIN", "MAX"};

  describe summ;
  print summ.Summary;

  fedSql.execDirect /
    query="select Origin, count(*) as n, avg(MSRP) as avg_msrp from casuser.cars group by Origin";
quit;

/* 5. PROC FCMP: array params [*], char return $, OUTARGS */
proc fcmp outlib=work.funcs.stats;
  function weighted_sum(vals[*], wts[*]);
    total = 0;
    n = min(dim(vals), dim(wts));
    do i = 1 to n;
      if not missing(vals[i]) and not missing(wts[i]) then
        total = total + vals[i] * wts[i];
    end;
    return(total);
  endsub;

  function grade_label(score) $ 20;
    if missing(score) then return("Missing");
    if score >= 90 then return("Excellent");
    else if score >= 80 then return("Good");
    else if score >= 70 then return("Satisfactory");
    else return("Needs Review");
  endsub;

  subroutine normalize_pair(a, b, norm_a, norm_b);
    outargs norm_a, norm_b;
    denom = sqrt(a**2 + b**2);
    if denom > 0 then do;
      norm_a = a / denom;
      norm_b = b / denom;
    end;
    else do;
      norm_a = .;
      norm_b = .;
    end;
  endsub;
run;

/* 6. Embedded PROC PYTHON / LUA / R submit blocks */
proc python;
submit;
import math
def bmi(weight_kg, height_m):
    return round(weight_kg / (height_m ** 2), 2)
print("Sample BMI:", bmi(72, 1.75))
endsubmit;
run;

proc lua;
submit;
local items = {"alpha", "beta", "gamma"}
for i, v in ipairs(items) do
  print(i, v)
end
endsubmit;
run;

proc r;
submit;
library(stats)
vals <- c(10.2, 11.4, 9.8, 12.1, 10.9)
cat("Mean:", mean(vals), "SD:", sd(vals), "\n")
endsubmit;
run;
