/* =====================================================================
   PROGRAM 4: GRAPHICS - SGPLOT / SGPANEL / GTL (PROC TEMPLATE)
   -----------------------------------------------------------------
   Purpose: exercise ODS Graphics procedures and the Graph Template
   Language, which have very distinct nested-block syntax that a
   general SAS LSP must parse correctly (LAYOUT OVERLAY/LATTICE/
   GRIDDED, nested plot statements, DYNAMIC variables).

   Assumption: reuses a small mock longitudinal lab dataset built
   in-line so the program runs standalone.

   Intended LSP coverage:
     - ODS GRAPHICS statement options (IMAGEFMT=, HEIGHT=, WIDTH=,
       ANTIALIASMAX=, RESET)
     - PROC SGPLOT: SERIES, SCATTER, VBAR, BAND, NEEDLE, STEP, HBOX
     - PROC SGPANEL: PANELBY, ROWAXIS/COLAXIS
     - XAXIS/YAXIS option lists, REFLINE, INSET, KEYLEGEND
     - PROC TEMPLATE: DEFINE STATGRAPH, LAYOUT OVERLAY / LATTICE /
       GRIDDED, DYNAMIC variables, nested plot statement blocks
     - PROC SGRENDER consuming a custom template
   ===================================================================== */

data work.labtrend;
  length usubjid $10 trt $10 param $10;
  input usubjid $ trt $ param $ visitnum visitdy labval refhi;
  datalines;
0001 Placebo ALT 1 1  22 40
0001 Placebo ALT 2 15 25 40
0001 Placebo ALT 3 29 45 40
0002 Active  ALT 1 1  20 40
0002 Active  ALT 2 15 60 40
0002 Active  ALT 3 29 75 40
0003 Placebo ALT 1 1  18 40
0003 Placebo ALT 2 15 21 40
0003 Placebo ALT 3 29 19 40
0004 Active  ALT 1 1  24 40
0004 Active  ALT 2 15 55 40
0004 Active  ALT 3 29 30 40
;
run;

proc means data=work.labtrend noprint;
  class trt visitnum;
  var labval;
  output out=work.labtrend_mean(where=(_type_=3)) mean=meanval std=stdval;
run;

/* ---------------------------------------------------------------
   1. ODS GRAPHICS global options
   --------------------------------------------------------------- */
ods graphics on / reset imagefmt=png height=4in width=6in antialiasmax=10000;

/* ---------------------------------------------------------------
   2. PROC SGPLOT: series + band + scatter + refline + inset
   --------------------------------------------------------------- */
proc sgplot data=work.labtrend_mean noautolegend;
  band x=visitnum lower=eval(meanval-stdval) upper=eval(meanval+stdval)
       / group=trt transparency=0.7 legendlabel='±1 SD';
  series x=visitnum y=meanval / group=trt markers lineattrs=(thickness=2);
  scatter x=visitnum y=meanval / group=trt markerattrs=(symbol=circlefilled size=8);
  refline 40 / axis=y lineattrs=(pattern=dash color=red) label='ULN';
  keylegend / location=outside position=bottom title='Treatment';
  xaxis label='Visit Number' values=(1 2 3) grid;
  yaxis label='ALT (U/L)' min=0 grid;
  inset "N subjects = 4" / position=topleft border;
run;

/* ---------------------------------------------------------------
   3. PROC SGPLOT: vbar + needle combination chart
   --------------------------------------------------------------- */
proc sgplot data=work.labtrend;
  vbar visitnum / response=labval stat=mean group=trt groupdisplay=cluster
                  datalabel;
  needle x=visitnum y=refhi / lineattrs=(color=gray pattern=dot);
  xaxis label='Visit Number' type=discrete;
  yaxis label='Mean Lab Value';
run;

/* ---------------------------------------------------------------
   4. PROC SGPANEL: PANELBY with independent row/col axes
   --------------------------------------------------------------- */
proc sgpanel data=work.labtrend;
  panelby trt / layout=columnlattice novarname;
  series x=visitnum y=labval / group=usubjid markers;
  rowaxis label='Lab Value' grid;
  colaxis label='Visit Number' integer;
run;

/* ---------------------------------------------------------------
   5. PROC SGPLOT: HBOX distribution plot
   --------------------------------------------------------------- */
proc sgplot data=work.labtrend;
  hbox labval / category=trt connect=mean boxwidth=0.5;
  xaxis label='ALT (U/L)';
run;

/* ---------------------------------------------------------------
   6. GTL: custom template with LAYOUT LATTICE + nested OVERLAY,
      DYNAMIC variable for a data-driven title
   --------------------------------------------------------------- */
proc template;
  define statgraph trend_by_trt;
    dynamic _title _yLabel;
    begingraph;
      entrytitle _title;
      layout lattice / rows=1 columns=2 columndatarange=union;
        layout overlay / xaxisopts=(label='Visit Number' type=discrete)
                          yaxisopts=(label=_yLabel);
          seriesplot x=visitnum y=meanval / group=trt name='s1'
                      lineattrs=(thickness=2);
          scatterplot x=visitnum y=meanval / group=trt;
        endlayout;
        layout gridded / columns=1 border=false;
          entry 'Mean ± SD panel';
        endlayout;
      endlayout;
      discretelegend 's1' / title='Treatment' location=outside;
    endgraph;
  end;
run;

proc sgrender data=work.labtrend_mean template=trend_by_trt;
  dynamic _title='ALT Trend by Treatment Group' _yLabel='Mean ALT (U/L)';
run;

ods graphics off;
