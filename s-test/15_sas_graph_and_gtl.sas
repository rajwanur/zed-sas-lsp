/* Conformance Program 15: Classic SAS/GRAPH, Modern SG* & Nested GTL */

goptions reset=all device=png hsize=6in vsize=4in ftext="Arial" htext=10pt cback=white;
axis1 label=(a=90 "Response") order=(0 to 100 by 20) minor=(n=1);
axis2 label=("Visit");
legend1 label=none position=(bottom center outside) frame;
pattern1 value=solid color=vibg;
symbol1 value=dot color=blue interpol=join line=1 width=2;
note height=1.5 "Annotation note";

proc gplot data=sashelp.class;
  plot weight*height=sex / haxis=axis2 vaxis=axis1 legend=legend1 overlay;
run;
  bubble weight*height=age / bcolor=red bsize=10;
run;
quit;

proc gchart data=sashelp.cars;
  vbar3d type / sumvar=msrp type=mean subgroup=origin patternid=subgroup;
  pie make / sumvar=invoice slice=outside value=inside;
run;
quit;

proc gmap map=maps.us data=work.mydata;
  id state;
  choro sales / levels=5 coutline=black;
run;
quit;

proc sgplot data=sashelp.class;
  styleattrs datacontrastcolors=(navy darkred) datasymbols=(circlefilled squarefilled);
  heatmap x=height y=weight / colormodel=(white blue);
  xaxistable height / class=sex location=outside;
  polygon id=id x=x y=y / fill outline;
  waterfall category=cat response=val;
run;

proc sgscatter data=sashelp.iris;
  matrix sepallength sepalwidth petallength / group=species diagonal=(histogram normal);
run;

proc sgmap plotdata=work.mydata;
  openstreetmap;
  choromap sales / mapid=state id=state;
  bubble x=lon y=lat size=pop;
run;

proc sgpie data=sashelp.cars;
  donut type / response=msrp datalabeldisplay=all;
run;

proc template;
  define statgraph work.complex_gtl;
    dynamic _title;
    begingraph;
      entrytitle _title;
      discreteattrmap name="grp";
        value "A" / markerattrs=(color=blue symbol=circlefilled);
      enddiscreteattrmap;
      discreteattrvar attrvar=grpvar var=trt attrmap="grp";
      layout lattice / rows=1 columns=2;
        sidebar / align=top;
          entry "Summary Panel";
        endsidebar;
        layout overlay;
          barchartparm category=x response=y / group=grpvar;
          axistable x=visit value=n / class=trt;
        endlayout;
        layout gridded / columns=1;
          entry "Notes";
        endlayout;
      endlayout;
    endgraph;
  end;
run;
