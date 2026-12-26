/* Conformance Program 14: ODS Destinations, Tagsets, Styles & Templates */

ods _all_ close;
ods escapechar='^';
ods html5(id=main) path="/tmp" file="out.html" style=htmlblue options(svg_mode="inline");
ods tagsets.excelxp file="report.xml" style=statistical options(sheet_name="Summary" autofit_height="yes");
ods pdf file="report.pdf" startpage=no style=journal;
ods rtf body="report.rtf" style=journal;
ods powerpoint file="deck.pptx" style=powerpointlight;
ods word file="doc.docx";
ods layout gridded columns=2 column_gutter=0.25in;
ods region;
ods text="^S={fontweight=bold}Section 1";
ods select BasicMeasures Quantiles;
ods exclude ExtremeObs;
ods output Summary=work.stats;
ods proclabel "Demographics";
ods trace on / listing;
ods layout end;
ods _all_ close;
ods listing;

proc template;
  define style styles.custom;
    parent = styles.htmlblue;
    class body / backgroundcolor=white fontfamily="Arial";
    style header from header / foreground=navy fontweight=bold;
  end;
  define tagset tagsets.mytag;
    parent = tagsets.html4;
    define event table;
      start:
        put "<table>" nl;
      finish:
        put "</table>" nl;
    end;
  end;
  define table work.mytable;
    column a b;
    define a;
      header = "Col A";
    end;
  end;
run;

proc odslist;
  item "First bullet";
  list;
    item "Nested bullet";
  end;
run;

proc odstext;
  p "Paragraph text" / style=[fontsize=12pt];
  h "Heading";
run;

proc document name=work.mydoc(write);
  dir;
  list / levels=all;
  replay \Print#1\Print#1;
run;
quit;
