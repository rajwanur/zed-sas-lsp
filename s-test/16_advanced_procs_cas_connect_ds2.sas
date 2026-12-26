/* Conformance Program 16: CAS, SAS/CONNECT, DS2, IML, OPTMODEL, Python/Lua/R, ODS-in-PROC & Style Overrides */

cas mySession sessopts=(caslib=casuser timeout=1800);
caslib _all_ assign;

signon myremote;
rsubmit;
  proc print data=sashelp.class;
  run;
endrsubmit;
signoff myremote;

proc cas;
  table.tableInfo / caslib="casuser";
run;
quit;

proc glimmix data=work.clin method=laplace;
  class trt center visit;
  model resp(event='1') = trt visit trt*visit / dist=binary link=logit solution ddfm=kr;
  random intercept / subject=center;
  lsmeans trt*visit / slice=visit ilink cl oddsratio diff;
  ods output LSMeans=work.lsm Diffs=work.diffs;
run;

proc report data=sashelp.class nowd
  style(header)=[backgroundcolor=navy foreground=white fontweight=bold]
  style(column)={fontsize=10pt};
  column sex name age height weight;
  define sex / group style(column)=[fontweight=bold];
  define height / analysis mean format=8.2;
  compute after sex;
    line @1 "Subtotal for " sex $1.;
  endcomp;
  rbreak after / summarize style=[bordertopstyle=double];
run;

data work.adv_datastep;
  set sashelp.class;
  declare hash h(dataset: 'sashelp.class', ordered: 'y');
  rc = h.definekey('name');
  rc = h.definedata(all: 'yes');
  rc = h.definedone();
  call missing(of a1-a5);
  where name ? 'A' and name =* 'Alice';
run;

proc ds2;
  package work.mathpkg / overwrite=yes;
    dcl double factor;
    method scale(double x) returns double;
      return x * 2;
    end;
  endpackage;
  data work.ds2_out (overwrite=yes);
    dcl double total;
    method init();
      total = 0;
    end;
    method run();
      set sashelp.class;
      total = total + weight;
    end;
    method term();
      put total=;
    end;
  enddata;
run;
quit;

proc iml;
  start myfunc(a);
    return(a * 2);
  finish;
  x = {1 2, 3 4};
  y = myfunc(x);
  print y;
quit;

proc optmodel;
  var x >= 0, y >= 0;
  maximize obj = 3*x + 2*y;
  con c1: x + y <= 10;
  solve;
  print x y;
quit;

proc python;
  submit;
import pandas as pd
df = SAS.sd2df("sashelp.class")
print(df.head())
  endsubmit;
run;

proc lua;
  submit;
local x = 1 + 2
print(x)
  ENDSUBMIT;
run;

proc r;
  submit;
summary(cars)
  endsubmit;
run;
