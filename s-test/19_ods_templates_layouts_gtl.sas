/* ============================================================================
 * 19_ods_templates_layouts_gtl.sas
 * Deep ODS, PROC TEMPLATE (STYLE/TABLE/TAGSET/EVENT/STATGRAPH), GTL & SG* Suite
 * Covers: ODS HTML5/PDF/RTF/EXCEL/WORD/POWERPOINT/EPUB/EPUB2/TAGSETS.EXCELXP,
 *   ODS LAYOUT GRIDDED/ABSOLUTE/END, ODS REGION, ODS ESCAPECHAR, ODS TEXT=,
 *   ODS PROCLABEL, ODS NOPROCTITLE, ODS OUTPUT, ODS SELECT/EXCLUDE, ODS TRACE,
 *   ODS DOCUMENT, ODS PACKAGE, ODS GRAPHICS, ODS _ALL_ CLOSE,
 *   PROC TEMPLATE blocks (BEGINPOLYGON/BEGINPOLYLINE/BEGINNODATA/IF-ENDIF),
 *   and SGPLOT/SGPANEL/SGSCATTER/SGPIE/SGMAP/SGRENDER.
 * ============================================================================ */

ods _all_ close;
ods preferences;
ods escapechar="^";
ods noproctitle;
ods proclabel "Executive Package";
ods path (prepend) work.templat(update) sashelp.tmplmst(read);

ods graphics on / reset=all
                imagemap=on
                imagefmt=png
                imagename="fig_exec"
                width=7in
                height=4.5in
                noborder
                antialiasmax=5000
                attrpriority=color;

ods trace on / listing label;
ods select BasicMeasures Moments Quantiles;
ods exclude TestsForLocation ExtremeObs;
ods output BasicMeasures=work.bm(where=(VarName="Weight"))
           Moments=work.mom;
ods document name=work.exec_doc(write);

proc univariate data=sashelp.class;
  var height weight;
run;

ods document close;
ods output close;
ods select all;
ods trace off;

/* ODS HTML5 with ID= and style/options */
ods html5(id=web_out)
  path="/tmp/out"
  file="dashboard.html"
  style=htmlblue
  options(bitmap_mode="inline" svg_mode="inline" embedded_titles="yes");

ods text="^{style [fontweight=bold fontsize=12pt foreground=navy]Key Performance Summary}";

/* ODS PDF with LAYOUT GRIDDED and REGION blocks */
ods pdf file="/tmp/out/exec_report.pdf"
        style=journal
        startpage=no
        bookmarkgen=yes
        author="Analytics Team"
        subject="FY2025 Review";

ods layout gridded columns=2 column_gutter=10pt row_gutter=8pt advance=table;
ods region column=1 row=1;
proc print data=sashelp.class(obs=10) noobs style(header)=[backgroundcolor=cxdddddd fontweight=bold];
  var name sex age height weight;
run;

ods region column=2 row=1;
proc means data=sashelp.class n mean std min max maxdec=1;
  class sex;
  var height weight;
run;

ods layout end;
ods layout absolute x=0.5in y=0.5in width=7in height=4in;
ods region x=0in y=0in width=3.4in height=4in;
proc freq data=sashelp.class;
  tables sex * age / nocum nopercent;
run;
ods layout end;

ods pdf close;
ods html5(id=web_out) close;

/* ODS EXCEL, WORD, POWERPOINT, RTF, EPUB, EPUB2, TAGSETS.EXCELXP */
ods excel file="/tmp/out/metrics.xlsx"
          style=excel
          options(sheet_name="Overview"
                  sheet_interval="proc"
                  frozen_headers="yes"
                  autofilter="all"
                  embedded_titles="yes"
                  orientation="landscape");

proc report data=sashelp.cars(obs=25) nowd;
  column make model type msrp invoice;
  define make / group;
  define msrp / analysis format=dollar12.;
  define invoice / analysis format=dollar12.;
run;

ods excel close;

ods word file="/tmp/out/briefing.docx" style=word;
proc print data=sashelp.class(obs=5) noobs; run;
ods word close;

ods powerpoint file="/tmp/out/slides.pptx" style=powerpointlight;
proc sgplot data=sashelp.cars;
  vbar type / response=msrp stat=mean;
run;
ods powerpoint close;

ods rtf file="/tmp/out/table.rtf" style=journal3a bodytitle startpage=no;
proc tabulate data=sashelp.class;
  class sex;
  var height weight;
  table sex all, (height weight)*(n mean std);
run;
ods rtf close;

ods epub file="/tmp/out/book.epub" title="SAS Guide";
proc print data=sashelp.class(obs=3); run;
ods epub close;

ods epub2 file="/tmp/out/book2.epub";
proc print data=sashelp.class(obs=3); run;
ods epub2 close;

ods tagsets.excelxp file="/tmp/out/legacy.xml"
                    style=minimal
                    options(sheet_name="Summary"
                            autofilter="all"
                            embedded_titles="yes"
                            frozen_headers="1");
proc print data=sashelp.class; run;
ods tagsets.excelxp close;

/* ODS PACKAGE */
ods package(my_pkg) open nopf;
ods package(my_pkg) add file="/tmp/out/metrics.xlsx" mimetype="application/vnd.ms-excel";
ods package(my_pkg) publish archive properties(archive_name="report_bundle.zip" archive_path="/tmp/out");
ods package(my_pkg) close;

/* PROC TEMPLATE: DEFINE STYLE, TABLE, TAGSET, EVENT, STATGRAPH */
proc template;
  define style styles.clinical_custom;
    parent = styles.htmlblue;
    style fonts /
      "TitleFont" = ("Arial", 12pt, Bold)
      "docFont"   = ("Arial", 9pt);
    class body /
      backgroundcolor = white
      color = cx222222
      fontfamily = "Arial";
    style header from header /
      backgroundcolor = cxeceff1
      foreground = cx263238
      fontweight = bold
      borderbottomwidth = 1.5pt
      borderbottomcolor = cx455a64;
    style data from data /
      backgroundcolor = white
      foreground = black
      cellpadding = 3pt;
    class table /
      frame = hsides
      rules = groups
      cellspacing = 0pt
      bordercollapse = collapse;
  end;

  define table work.custom_tbl;
    column name sex age bmi;
    define name;
      header = "Subject";
      just = left;
    end;
    define sex;
      header = "Sex";
      just = center;
    end;
    define age;
      header = "Age (yrs)";
      format = 5.0;
    end;
    define bmi;
      header = "BMI";
      format = 6.1;
      cellstyle _val_ >= 25 as {backgroundcolor=cxfff3e0 foreground=cxe65100};
    end;
  end;

  define tagset tagsets.custom_html;
    parent = tagsets.html4;
    define event doc;
      start:
        put "<!DOCTYPE html><html>" nl;
      finish:
        put "</html>" nl;
    end;
    define event header;
      start:
        put "<thead>" nl;
      finish:
        put "</thead>" nl;
    end;
  end;

  define statgraph work.advanced_gtl;
    dynamic _TITLE _SUBTITLE _SHOW_REG;
    mvar g_study_id;
    nmvar g_alpha;

    begingraph / designwidth=8in designheight=5in border=false;
      if (exists(_TITLE))
        entrytitle _TITLE / textattrs=(size=13pt weight=bold color=navy);
      else
        entrytitle "Default Scatter & Band Panel";
      endif;

      if (exists(_SUBTITLE))
        entryfootnote halign=left _SUBTITLE / textattrs=(size=8pt color=gray55);
      endif;

      discreteattrmap name="sexmap" / ignorecase=true;
        value "M" / markerattrs=(color=cx1f77b4 symbol=circlefilled size=8px)
                    lineattrs=(color=cx1f77b4 pattern=solid);
        value "F" / markerattrs=(color=cxd62728 symbol=diamondfilled size=8px)
                    lineattrs=(color=cxd62728 pattern=shortdash);
      enddiscreteattrmap;

      rangeattrmap name="bmimap";
        range min - 18.5 / rangecolormodel=(cx64b5f6 cx81c784);
        range 18.5 - max / rangecolormodel=(cxfff176 cxe57373);
      endrangeattrmap;

      discreteattrvar attrvar=sexgrp var=sex attrmap="sexmap";
      rangeattrvar attrvar=bmival var=bmi attrmap="bmimap";

      layout lattice / rows=1 columns=2 rowgutter=10 columngutter=12;
        layout overlay /
          xaxisopts=(label="Height (in)" linearopts=(viewmin=50 viewmax=75))
          yaxisopts=(label="Weight (lb)" linearopts=(viewmin=40 viewmax=160));
          bandplot x=height limitupper=ucl limitlower=lcl /
            fillattrs=(color=cxbbdefb transparency=0.5) name="band1";
          scatterplot x=height y=weight /
            group=sexgrp
            name="scat1"
            datatransparency=0.1;
          regressionplot x=height y=weight /
            group=sexgrp
            clm="CLM"
            name="reg1";
          beginpolygon x=polyx y=polyy / fillattrs=(color=cxeeeeee transparency=0.6) draw=(fill outline);
            drawtext "Target Zone" / x=65 y=120 textattrs=(size=8pt color=navy);
          endpolygon;
          beginpolyline x=linex y=liney / lineattrs=(color=cxff7f0e pattern=dash thickness=2);
          endpolyline;
          drawarrow x1=55 y1=80 x2=62 y2=105 / lineattrs=(color=gray33);
          drawline x1=50 y1=100 x2=75 y2=100 / lineattrs=(color=gray66 pattern=shortdash);
          drawrectangle x=52 y=130 width=8 height=15 / fillattrs=(color=cxe3f2fd);
          drawoval x=68 y=70 width=6 height=12 / outlineattrs=(color=red);
          drawimage "/tmp/logo.png" / x=95 y=95 anchor=topright width=12pct;
          referenceline y=100 / lineattrs=(color=red pattern=dot) curvelabel="Median";
          innermargin / align=bottom;
            axistable x=height value=n_obs / class=sexgrp display=(label);
          endinnermargin;
        endlayout;

        layout overlay / yaxisopts=(label="Density");
          histogram weight / binaxis=false fillattrs=(color=cx90caf9);
          densityplot weight / normal() lineattrs=(color=cx1565c0 thickness=2);
          densityplot weight / kernel() lineattrs=(color=cxef6c00 pattern=dash);
        endlayout;

        sidebar / align=bottom;
          discretelegend "scat1" "reg1" / across=4 border=true;
        endsidebar;
      endlayout;

      beginnodata;
        entry "No observations match the selected filter criteria." /
          textattrs=(size=11pt color=gray44 weight=bold);
      endnodata;
    endgraph;
  end;
run;

/* Modern ODS Graphics procedures */
proc sgplot data=sashelp.class noautolegend;
  styleattrs datacolors=(cx1f77b4 cxd62728)
             datasymbols=(circlefilled diamondfilled)
             datalinepatterns=(solid shortdash);
  symbolchar name=star char="2605"x / textattrs=(weight=bold);
  symbolimage name=logo image="/tmp/icon.png";
  scatter x=height y=weight / group=sex markerattrs=(symbol=star size=10) name="pts";
  reg x=height y=weight / group=sex clm cli nomarkers;
  loess x=height y=weight / smooth=0.6;
  pbspline x=height y=weight;
  ellipseparm semimajor=6 semiminor=25 slope=3.5 xorigin=62 yorigin=100 / fill;
  xaxistable weight / stat=mean class=sex location=inside;
  yaxistable height / stat=n position=left;
  inset "Study: &g_study_id" "Alpha: 0.05" / position=topleft border title="Notes";
  keylegend "pts" / location=outside position=bottom across=2;
  xaxis label="Height (inches)" grid;
  yaxis label="Weight (pounds)" grid;
run;

proc sgpanel data=sashelp.cars(where=(origin in ("USA" "Europe" "Asia")));
  panelby origin / columns=3 layout=panel novarname;
  vbox msrp / category=type group=drivetrain;
  colaxis fitpolicy=rotate;
  rowaxis grid valuesformat=dollar10.;
run;

proc sgscatter data=sashelp.iris;
  matrix sepallength sepalwidth petallength petalwidth / group=species diagonal=(histogram kernel);
run;

proc sgpie data=sashelp.cars;
  pie type / response=msrp datalabeldisplay=all datalabelloc=outside;
run;

proc sgmap mapdata=maps.us plotdata=work.cities;
  openstreetmap;
  choromap sales_idx / mapid=state id=state colormodel=(cxfff7bc cxfe9929 cxd95f0e);
  scatter x=long y=lat / markerattrs=(symbol=circlefilled color=navy size=7);
  text x=long y=lat text=city_name / position=top;
run;

proc sgrender data=work.plot_data template=work.advanced_gtl;
  dynamic _TITLE="Height vs Weight by Sex" _SUBTITLE="Class Dataset Analysis";
run;
