/* ============================================================================
 * 18_sas_graph_comprehensive.sas
 * Comprehensive SAS/GRAPH & Legacy/Modern Graphics Stress Suite
 * Covers: GOPTIONS, AXIS1-99, SYMBOL1-255, PATTERN1-255, LEGEND1-99, NOTE,
 *   GPLOT (PLOT, PLOT2, BUBBLE, (y1 y2)*x), GCHART (VBAR/HBAR/VBAR3D/HBAR3D/
 *   PIE/PIE3D/DONUT/BLOCK/STAR), GMAP (CHORO/PRISM/SURFACE/BLOCK),
 *   G3D, G3GRID, GCONTOUR, GSLIDE, GREPLAY (TDEF/TREPLAY/CC), GANNO,
 *   GBARLINE, GKPI, GRADAR, GTILE, GDEVICE, GPRINT, GFONT, GEOCODE, MAPIMPORT.
 * ============================================================================ */

goptions reset=all
         device=png
         target=pscolor
         hsize=8in
         vsize=6in
         xpixels=1200
         ypixels=900
         ftext="Albany AMT"
         htext=10pt
         ctext=cx222222
         cback=white
         border
         noborder
         colors=(cx1f77b4 cxff7f0e cx2ca02c cxd62728 cx9467bd)
         gunit=pct
         gsfmode=replace;

/* Custom AXIS definitions (numbered statements 1-99) */
axis1 label=(angle=90 height=1.4 font="Albany AMT/bold" "Annual Revenue (USD)")
      order=(0 to 500000 by 50000)
      minor=(number=1 color=graybb)
      major=(height=1.2 width=1 color=black)
      offset=(2, 2)
      value=(height=1.0 format=dollar10.)
      style=1 width=2 color=cx333333;

axis2 label=(height=1.3 "Fiscal Quarter")
      offset=(4, 4)
      minor=none
      value=(angle=0 "Q1" "Q2" "Q3" "Q4");

axis3 label=(angle=270 "Growth Rate (%)")
      order=(-20 to 40 by 10)
      value=(format=percent6.);

axis12 label=("Region") split="*";

/* Custom SYMBOL definitions (numbered statements 1-255) */
symbol1 value=dot height=1.3 color=cx1f77b4 interpol=join line=1 width=2;
symbol2 value=squarefilled height=1.2 color=cxff7f0e interpol=needle line=2 width=1;
symbol3 value=trianglefilled height=1.2 color=cx2ca02c interpol=spline line=3 width=2;
symbol10 value=diamondfilled color=cxd62728 interpol=rlclm95 line=1;
symbol255 value=none interpol=none;

/* Custom PATTERN definitions (numbered statements 1-255) */
pattern1 value=solid color=cx4f81bd;
pattern2 value=solid color=cxc0504d;
pattern3 value=solid color=cx9bbb59;
pattern4 value=x3 color=cx8064a2;
pattern5 value=empty color=black;
pattern255 value=solid color=graycc;

/* Custom LEGEND definitions (numbered statements 1-99) */
legend1 label=(position=top justify=center "Product Category")
        position=(bottom center outside)
        across=3
        down=2
        frame
        shape=bar(2, 1.2)
        cframe=cxfafafa
        cborder=gray88
        mode=protect;

legend2 label=none
        position=(top right inside)
        across=1
        value=("Actual" "Forecast");

title1 height=1.6 color=cx1a237e "Northwind Analytics — SAS/GRAPH Comprehensive Suite";
title2 height=1.1 color=gray44 "Multi-Procedure Visualization Verification";
footnote1 justify=left "Source: Synthetic Benchmark Data";
footnote2 justify=right "Generated with SAS/GRAPH";

/* 1. PROC GPLOT: PLOT, PLOT2, BUBBLE, grouped (y1 y2)*x */
proc gplot data=work.sales_qtr gout=work.gseg;
  by region;
  where year = 2025;
  plot revenue * quarter = category /
    haxis=axis2
    vaxis=axis1
    legend=legend1
    overlay
    frame
    grid
    autovref
    autohref
    href=2 3
    vref=250000
    cvref=red
    lvref=2
    name="gplot_rev";
  plot2 growth_rate * quarter /
    vaxis=axis3
    overlay
    legend=legend2;
  plot (actual forecast) * quarter /
    overlay
    haxis=axis2
    vaxis=axis1
    legend=legend2;
  bubble profit * revenue = units /
    bcolor=cx1f77b4
    bfill=cxaec7e8
    bsize=18
    bscale=area
    blabel
    haxis=axis1;
  format revenue dollar10.;
  label revenue="Quarterly Revenue" quarter="Quarter";
run;
quit;

/* 2. PROC GCHART: VBAR, HBAR, VBAR3D, HBAR3D, PIE, PIE3D, DONUT, BLOCK, STAR */
proc gchart data=work.sales_qtr gout=work.gseg;
  vbar quarter / sumvar=revenue type=sum subgroup=category
    group=region maxis=axis2 raxis=axis1 gaxis=axis12
    legend=legend1 space=2 gspace=4 patternid=subgroup
    outside=sum inside=subpct name="vbar_qtr";
  hbar region / sumvar=profit type=mean ref=50000
    cref=red lref=2 nostats mean sum freq name="hbar_reg";
  vbar3d category / sumvar=revenue shape=cylinder
    subgroup=region maxis=axis12 raxis=axis1
    legend=legend1 name="vbar3d_cat";
  hbar3d region / sumvar=revenue type=sum discrete name="hbar3d_reg";
  pie category / sumvar=revenue value=inside percent=outside
    slice=outside other=5 explode="OUTDOOR" fill=solid
    name="pie_cat";
  pie3d region / sumvar=revenue angle=30 radius=40
    value=arrow percent=arrow noheading name="pie3d_reg";
  donut category / sumvar=revenue hole=40
    percent=inside value=outside name="donut_cat";
  block region / sumvar=revenue group=category
    shape=prism patternid=group name="block_reg";
  star category / sumvar=units fill=solid slice=outside
    name="star_cat";
run;
quit;

/* 3. PROC GMAP: CHORO, PRISM, SURFACE, BLOCK */
proc gmap map=maps.us data=work.state_metrics all gout=work.gseg;
  id state;
  choro sales_idx / levels=5 coutline=black cempty=graydd
    legend=legend1 midpoints=100 200 300 400 500
    name="gmap_choro";
  prism profit_idx / levels=4 coutline=white
    name="gmap_prism";
  surface density_val / tilt=45 rotate=60 nlines=50
    constant=10 name="gmap_surf";
  block growth_idx / levels=5 shape=cylinder
    coutline=gray33 name="gmap_block";
run;
quit;

/* 4. PROC G3D & PROC G3GRID & PROC GCONTOUR */
proc g3grid data=work.raw_xyz out=work.grid_xyz;
  grid y * x = z / naxis1=25 naxis2=25 spline smooth=0.5;
run;

proc g3d data=work.grid_xyz gout=work.gseg;
  plot y * x = z /
    rotate=45 135
    tilt=60
    zmin=0
    zmax=100
    side
    grid
    ctop=red
    cbottom=blue
    caxis=black
    name="g3d_surf";
  scatter y * x = z /
    color=category
    shape=balloon
    size=2
    name="g3d_scat";
run;

proc gcontour data=work.grid_xyz gout=work.gseg;
  plot y * x = z /
    levels=0 to 100 by 10
    autolabel
    pattern
    join
    legend=legend1
    name="gcont_z";
run;

/* 5. PROC GSLIDE with NOTE statements */
proc gslide gout=work.gseg name="cover_slide";
  note height=3.5 color=cx1a237e justify=center move=(50, 70)pct
       "Annual Executive Summary";
  note height=1.8 color=gray44 justify=center move=(50, 58)pct
       "FY 2025 Performance Overview";
  note height=1.2 color=cx4f81bd justify=center move=(50, 48)pct
       "Prepared by Statistical Graphics Engineering";
run;
quit;

/* 6. PROC GREPLAY: TDEF, TREPLAY, CC, COPY, LIST */
proc greplay igout=work.gseg gout=work.gout tc=work.mytemp nofs;
  tdef q4panel
    1 / llx=0   lly=50  ulx=0   uly=100 urx=50  ury=100 lrx=50  lry=50  color=grayaa
    2 / llx=50  lly=50  ulx=50  uly=100 urx=100 ury=100 lrx=100 lry=50  color=grayaa
    3 / llx=0   lly=0   ulx=0   uly=50  urx=50  ury=50  lrx=50  lry=0   color=grayaa
    4 / llx=50  lly=0   ulx=50  uly=50  urx=100 ury=50  lrx=100 lry=0   color=grayaa;
  template q4panel;
  list igout;
  list tc;
  cc work.gseg;
  treplay 1:gplot_rev 2:vbar_qtr 3:gmap_choro 4:g3d_surf;
run;
quit;

/* 7. PROC GANNO */
data work.anno_box;
  length function color style text $ 20;
  xsys = '2'; ysys = '2'; hsys = '3';
  function = 'label'; x = 1; y = 100;
  color = 'navy'; style = 'Albany AMT';
  text = 'Peak Q1'; size = 3; output;
run;

proc ganno annotate=work.anno_box datasys name="anno_demo" gout=work.gseg;
run;

/* 8. PROC GBARLINE */
proc gbarline data=work.sales_qtr gout=work.gseg;
  bar quarter / sumvar=revenue discrete maxis=axis2 raxis=axis1;
  plot / sumvar=growth_rate raxis=axis3;
run;
quit;

/* 9. PROC GKPI */
proc gkpi mode=raised;
  dial actual=78.4
    bounds=(0 40 70 100) /
    target=85
    colors=(cxd62728 cxffbf00 cx2ca02c)
    label="CSAT Index"
    format=percent6.0
    name="kpi_dial";
  speedometer actual=62
    bounds=(0 50 75 100) /
    label="Quota Attainment";
  hbullet actual=88
    bounds=(0 60 80 100) /
    target=90
    label="On-Time Delivery";
  vtrafficlight actual=3.2
    bounds=(0 2 4 5) /
    label="Quality Score";
run;
quit;

/* 10. PROC GRADAR */
proc gradar data=work.kpi_scores gout=work.gseg;
  chart metric / freq=score overlayvar=team
    cstarfill=(cx1f77b4 cxff7f0e)
    starvertices=6
    starcircles=(0.25 0.5 0.75 1.0)
    legend=legend1
    name="radar_kpi";
run;
quit;

/* 11. PROC GTILE */
proc gtile data=work.portfolio gout=work.gseg;
  flow market_cap /
    tileby=(sector ticker)
    colorvar=ytd_return
    colorramp=(red white green)
    labellevel=2
    name="tile_mkt";
run;
quit;

/* 12. PROC GDEVICE (interactive multi-RUN) */
proc gdevice catalog=work.devices nofs;
  list _all_;
  copy png from=sashelp.devices newname=png_hd;
  modify png_hd xpixels=2400 ypixels=1800 hsize=8in vsize=6in;
run;
quit;

/* 13. PROC GPRINT, GFONT, GEOCODE, MAPIMPORT */
filename rpttxt temp;
proc gprint fileref=rpttxt name="txt_slide" gout=work.gseg;
run;

proc gfont name=myfont nobuild showroman;
run;

proc geocode method=street
             data=work.customers
             out=work.customers_geo
             lookupstreet=maps.usm
             attributevar=(tract);
run;

proc mapimport datafile="/data/shapefiles/regions.shp"
               out=work.regions_map;
  id region_id;
  select region_id region_name;
run;
