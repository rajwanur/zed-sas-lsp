* ================================================================================
*
*  PROGRAM NAME : comprehensive_sales_analytics.sas
*  PROJECT      : Northwind Trading Company - FY2025 Sales Analytics Pipeline
*  AUTHOR       : Data Engineering - Analytics Team
*  CREATED      : 02DEC2026
*
*  PURPOSE
*  -------
*  End-to-end, self-contained SAS program used as a comprehensive syntax
*  and behaviour test for the SAS language tooling.  It implements a
*  realistic retail-analytics pipeline:
*
*      1.  Environment setup (OPTIONS, LIBNAME, global macro variables)
*      2.  Custom formats and informats
*      3.  Reference dimensions built from DATALINES
*      4.  Generated fiscal calendar
*      5.  Raw transaction ingestion (embedded DATALINES)
*      6.  Data cleaning, de-duplication and contact QC (PRX functions)
*      7.  Hash-object enrichment and BY-group merge enrichment
*      8.  Revenue / margin derivations (arrays, retain, DOW loops)
*      9.  PROC SQL joins, aggregations, views and macro-variable pulls
*     10.  FCMP user-defined functions (NPV, weighted average)
*     11.  A reusable macro library with conditional logic
*     12.  Statistical summaries (MEANS, FREQ, CORR, RANK, TRANSPOSE)
*     13.  Formatted reporting (REPORT, PRINT, SGPLOT, ODS HTML)
*     14.  Reconciliation and QC checks written to the log
*
*  RUN MODE
*  --------
*  The program is fully self-contained: every input dataset is created
*  inside the program, so it runs top-to-bottom with no external files.
*  All output is written to WORK and the HTML report lands in the
*  directory referenced by the G_OUTPATH macro variable.
*
================================================================================;

* --------------------------------------------------------------------------------
* SECTION 01 - ENVIRONMENT AND GLOBAL SETTINGS
--------------------------------------------------------------------------------;

options nodate
        nonumber
        center
        pagesize=58
        linesize=110
        errors=12
        msglevel=n
        mprint
        nomlogic
        nosymbolgen
        nofmterr
        noquotelenmax
        validvarname=v7
        fmtsearch=(work)
        yearcutoff=1920
        obs=max
        firstobs=1
        replace
        source2
        notes
        fullstimer;

/* Global macro variables used throughout the program. */
%let g_program   = comprehensive_sales_analytics.sas;
%let g_run_date  = %sysfunc(today(), yymmddn8.);
%let g_fiscal_yr = 2025;
%let g_currency  = USD;
%let g_outpath   = %sysfunc(pathname(work));
%let g_min_qty   = 1;
%let g_max_qty   = 999;

%put NOTE: ============================================================;
%put NOTE: Program  : &g_program;
%put NOTE: Run date : &g_run_date;
%put NOTE: Fiscal   : &g_fiscal_yr;
%put NOTE: Work lib : &g_outpath;
%put NOTE: ============================================================;

libname ddc "&g_outpath" access=readonly;

filename rptout temp;

* --------------------------------------------------------------------------------
* SECTION 02 - CUSTOM FORMATS AND INFORMATS
--------------------------------------------------------------------------------;

proc format;
  value $regionf
    'NORTHEAST' = 'Northeast Division'
    'SOUTHEAST' = 'Southeast Division'
    'MIDWEST'   = 'Midwest Division'
    'WEST'      = 'Western Division'
    'ONLINE'    = 'Digital Commerce'
    other       = 'Unassigned'
    ;

  value $channelf
    'ONLINE'  = 'Online Store'
    'RETAIL'  = 'Brick-and-Mortar'
    'PARTNER' = 'Partner Network'
    other     = 'Unknown Channel'
    ;

  value $tierf
    'GOLD'    = 'Gold'
    'SILVER'  = 'Silver'
    'BRONZE'  = 'Bronze'
    'STANDARD'= 'Standard'
    other     = 'Unclassified'
    ;

  value flagf
    1 = 'Yes'
    0 = 'No'
    other = 'Unknown'
    ;

  value marginf
    low  - < 0.10  = 'Critical (<10%)'
    0.10 - < 0.20  = 'Low (10-20%)'
    0.20 - < 0.35  = 'Healthy (20-35%)'
    0.35 - high    = 'Strong (>35%)'
    other          = 'Not computed'
    ;

  value revbucket
    0     - < 500   = 'Small'
    500   - < 1500  = 'Medium'
    1500  - < 5000  = 'Large'
    5000  - high    = 'Enterprise'
    other           = 'Missing'
    ;

  invalue qtyflag
    'OK'    = 1
    'BAD'   = 0
    other   = .
    ;
run;

* --------------------------------------------------------------------------------
* SECTION 03 - REFERENCE DIMENSIONS (DATALINES)
--------------------------------------------------------------------------------;

* 3.1 Region dimension with target quotas and discount ceilings. ;
data work.region_dim;
  length region $ 12 hub $ 34;
  infile datalines dsd dlm=',';
  input region hub target_quota discount_ceiling;
  label  region        = 'Region Code'
         hub          = 'Distribution Hub'
         target_quota = 'Annual Quota (USD)'
         discount_ceiling = 'Max Allowed Discount';
  format target_quota dollar14.2 discount_ceiling percent5.0;
  datalines;
NORTHEAST,Boston Distribution Center,4200000,0.18
SOUTHEAST,Atlanta Distribution Center,3800000,0.20
MIDWEST,Chicago Distribution Center,4550000,0.15
WEST,Dallas Distribution Center,5100000,0.22
;
run;

* 3.2 Product dimension - catalogue with cost and list price. ;
data work.product_dim;
  length product_id $ 8 product_name $ 40 category $ 16;
  infile datalines dsd dlm=',';
  input product_id product_name category unit_cost unit_price;
  label  product_id   = 'SKU'
         product_name = 'Product Name'
         category     = 'Merchandise Category'
         unit_cost    = 'Unit Cost (USD)'
         unit_price   = 'List Price (USD)';
  format unit_cost unit_price dollar10.2;
  datalines;
NW-100,Precision Drill 18V,POWER_TOOLS,89.50,249.99
NW-101,Cordless Impact Driver,POWER_TOOLS,102.30,289.00
NW-102,Compact Drill Kit,POWER_TOOLS,54.00,149.99
NW-200,Trail Dome 2P Tent,OUTDOOR,138.75,399.00
NW-201,Fiberglass Trek Poles,OUTDOOR,22.40,64.95
NW-202,Cascade Sleeping Bag,OUTDOOR,61.20,179.00
NW-300,Velocity Running Shoe,APPAREL,34.90,119.95
NW-301,Storm Shell Jacket,APPAREL,58.60,189.00
NW-302,Merino Base Layer,APPAREL,27.30,89.50
NW-400,IonBlend Blender 900W,KITCHEN,41.80,129.00
NW-401,Chef Knife 8 inch,KITCHEN,29.95,94.50
NW-402,Ice Core Cooler 45QT,KITCHEN,74.50,219.99
;
run;

* 3.3 Fiscal calendar generated for the whole fiscal year. ;
data work.fiscal_calendar;
  length month_label $ 7;
  do date = '01JAN&g_fiscal_yr'd to '31DEC&g_fiscal_yr'd;
    month_start = intnx('month', date, 0, 'b');
    month_end   = intnx('month', date, 0, 'e');
    month_label = put(date, monyy7.);
    quarter     = qtr(date);
    year        = year(date);
    day_of_year = yday(date);
    weekend     = (weekday(date) in (1, 7));
    output;
  end;
  format date month_start month_end date9.;
  label  date        = 'Calendar Date'
         month_label = 'Month Key'
         quarter     = 'Fiscal Quarter'
         weekend     = 'Weekend Flag';
run;

* --------------------------------------------------------------------------------
* SECTION 04 - RAW TRANSACTION INGESTION (DATALINES)
--------------------------------------------------------------------------------;

* 4.1 Raw feed as received from the point-of-sale system.
*     Deliberate data-quality issues are embedded:
*       - duplicate transaction ids (1003, 1017)
*       - invalid quantity (1005) and missing quantity (1019)
*       - invalid date (1021)
*       - unknown product id (1023)
*       - negative quantity (1025)
*       - dirty phone numbers and malformed e-mail addresses
*       - mixed-case channel codes                                     ;
data work.sales_raw;
  length txn_id 8 txn_date 8 customer_id $ 12 product_id $ 8
         quantity 8 unit_price 8 store_id $ 8 channel $ 10
         phone $ 20 email $ 60;
  infile datalines dsd dlm=',';
  input txn_id
        txn_date   yymmdd10.
        customer_id
        product_id
        quantity
        unit_price
        store_id
        channel
        phone
        email
        ;
  format txn_date yymmdd10. unit_price dollar10.2;
  label  txn_id      = 'Transaction ID'
         txn_date    = 'Transaction Date'
         quantity    = 'Units Sold'
         unit_price  = 'Unit Price Paid'
         channel     = 'Sales Channel'
         store_id    = 'Store Code';
  datalines;
1001,2025-01-03,CUST-1042,NW-100,12,249.99,RET-01,ONLINE,555-123-4567,ana.alvarez@example.com
1002,2025-01-04,CUST-1043,NW-200,3,399.00,RET-01,RETAIL,(555) 867-5309,bob.chen@example.com
1003,2025-01-05,CUST-1044,NW-300,25,119.95,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1003,2025-01-05,CUST-1044,NW-300,25,119.95,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1004,2025-01-06,CUST-1045,NW-400,18,129.00,RET-03,ONLINE,5551112222,dan.evans@example.com
1005,2025-01-07,CUST-1046,NW-101,0,289.00,RET-01,RETAIL,555-333-4444,eva.foster@example.com
1006,2025-01-08,CUST-1047,NW-201,40,64.95,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1007,2025-01-09,CUST-1048,NW-301,7,189.00,RET-03,PARTNER,555-777-8888,gina.hall@example.com
1008,2025-01-10,CUST-1049,NW-401,30,94.50,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1009,2025-01-11,CUST-1050,NW-402,9,219.99,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1010,2025-01-13,CUST-1042,NW-102,14,149.99,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1011,2025-01-14,CUST-1043,NW-202,11,179.00,RET-01,RETAIL,(555) 867-5309,bob.chen@example.com
1012,2025-01-15,CUST-1044,NW-302,22,89.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1013,2025-01-16,CUST-1045,NW-100,5,249.99,RET-03,PARTNER,5551112222,dan.evans@example.com
1014,2025-01-17,CUST-1046,NW-200,4,399.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1015,2025-01-20,CUST-1047,NW-300,16,119.95,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1016,2025-01-21,CUST-1048,NW-400,12,129.00,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1017,2025-01-22,CUST-1049,NW-101,6,289.00,RET-01,RETAIL,555-999-0000,hank.irving@example.com
1017,2025-01-22,CUST-1049,NW-101,6,289.00,RET-01,RETAIL,555-999-0000,hank.irving@example.com
1018,2025-01-23,CUST-1050,NW-201,35,64.95,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1019,2025-01-24,CUST-1042,NW-301,,189.00,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1020,2025-01-27,CUST-1043,NW-401,28,94.50,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1021,2025-13-45,CUST-1044,NW-402,8,219.99,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1022,2025-01-28,CUST-1045,NW-102,13,149.99,RET-03,PARTNER,5551112222,dan.evans@example.com
1023,2025-01-29,CUST-1046,NW-999,10,199.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1024,2025-01-30,CUST-1047,NW-202,15,179.00,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1025,2025-01-31,CUST-1048,NW-302,-4,89.50,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1026,2025-02-03,CUST-1049,NW-100,9,249.99,RET-01,RETAIL,555-999-0000,hank.irving@example.com
1027,2025-02-04,CUST-1050,NW-200,5,399.00,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1028,2025-02-05,CUST-1042,NW-300,20,119.95,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1029,2025-02-06,CUST-1043,NW-400,17,129.00,RET-01,RETAIL,(555) 867-5309,bob.chen@example.com
1030,2025-02-07,CUST-1044,NW-101,8,289.00,RET-02,PARTNER,555.246.8100,carla.diaz@example.com
1031,2025-02-10,CUST-1045,NW-201,45,64.95,RET-03,ONLINE,5551112222,dan.evans@example.com
1032,2025-02-11,CUST-1046,NW-301,6,189.00,RET-01,RETAIL,555-333-4444,eva.foster@example.com
1033,2025-02-12,CUST-1047,NW-401,26,94.50,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1034,2025-02-13,CUST-1048,NW-402,10,219.99,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1035,2025-02-14,CUST-1049,NW-102,12,149.99,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1036,2025-02-17,CUST-1050,NW-202,14,179.00,RET-02,PARTNER,555-222-3333,iris.jones@example.com
1037,2025-02-18,CUST-1042,NW-100,11,249.99,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1038,2025-02-19,CUST-1043,NW-200,4,399.00,RET-01,RETAIL,(555) 867-5309,bob.chen@example.com
1039,2025-02-20,CUST-1044,NW-300,23,119.95,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1040,2025-02-21,CUST-1045,NW-301,5,189.00,RET-03,RETAIL,5551112222,dan.evans@example.com
1041,2025-02-24,CUST-1046,NW-400,19,129.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1042,2025-02-25,CUST-1047,NW-401,24,94.50,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1043,2025-02-26,CUST-1048,NW-101,7,289.00,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1044,2025-02-27,CUST-1049,NW-201,38,64.95,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1045,2025-02-28,CUST-1050,NW-302,21,89.50,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1046,2025-03-03,CUST-1042,NW-402,13,219.99,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1047,2025-03-04,CUST-1043,NW-102,10,149.99,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1048,2025-03-05,CUST-1044,NW-202,16,179.00,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1049,2025-03-06,CUST-1045,NW-100,8,249.99,RET-03,ONLINE,5551112222,dan.evans@example.com
1050,2025-03-07,CUST-1046,NW-200,6,399.00,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1051,2025-03-10,CUST-1047,NW-300,18,119.95,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1052,2025-03-11,CUST-1048,NW-301,9,189.00,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1053,2025-03-12,CUST-1049,NW-400,15,129.00,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1054,2025-03-13,CUST-1050,NW-401,27,94.50,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1055,2025-03-14,CUST-1042,NW-101,5,289.00,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1056,2025-03-17,CUST-1043,NW-201,42,64.95,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1057,2025-03-18,CUST-1044,NW-302,19,89.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1058,2025-03-19,CUST-1045,NW-402,11,219.99,RET-03,RETAIL,5551112222,dan.evans@example.com
1059,2025-03-20,CUST-1046,NW-102,14,149.99,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1060,2025-03-21,CUST-1047,NW-202,13,179.00,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1061,2025-03-24,CUST-1048,NW-100,10,249.99,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1062,2025-03-25,CUST-1049,NW-200,7,399.00,RET-01,RETAIL,555-999-0000,hank.irving@example.com
1063,2025-03-26,CUST-1050,NW-300,21,119.95,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1064,2025-03-27,CUST-1042,NW-301,8,189.00,RET-03,PARTNER,555-123-4567,ana.alvarez@example.com
1065,2025-03-28,CUST-1043,NW-400,16,129.00,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1066,2025-03-31,CUST-1044,NW-401,25,94.50,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1067,2025-04-01,CUST-1045,NW-101,9,289.00,RET-03,ONLINE,5551112222,dan.evans@example.com
1068,2025-04-02,CUST-1046,NW-201,36,64.95,RET-01,RETAIL,555-333-4444,eva.foster@example.com
1069,2025-04-03,CUST-1047,NW-302,17,89.50,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1070,2025-04-04,CUST-1048,NW-402,12,219.99,RET-03,PARTNER,555-777-8888,gina.hall@example.com
1071,2025-04-07,CUST-1049,NW-102,11,149.99,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1072,2025-04-08,CUST-1050,NW-202,15,179.00,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1073,2025-04-09,CUST-1042,NW-100,13,249.99,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1074,2025-04-10,CUST-1043,NW-200,5,399.00,RET-01,RETAIL,(555) 867-5309,bob.chen@example.com
1075,2025-04-11,CUST-1044,NW-300,19,119.95,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1076,2025-04-14,CUST-1045,NW-301,6,189.00,RET-03,PARTNER,5551112222,dan.evans@example.com
1077,2025-04-15,CUST-1046,NW-400,14,129.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1078,2025-04-16,CUST-1047,NW-401,23,94.50,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1079,2025-04-17,CUST-1048,NW-101,8,289.00,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1080,2025-04-18,CUST-1049,NW-201,40,64.95,RET-01,RETAIL,555-999-0000,hank.irving@example.com
1081,2025-04-21,CUST-1050,NW-302,20,89.50,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1082,2025-04-22,CUST-1042,NW-402,9,219.99,RET-03,PARTNER,555-123-4567,ana.alvarez@example.com
1083,2025-04-23,CUST-1043,NW-102,12,149.99,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1084,2025-04-24,CUST-1044,NW-202,14,179.00,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1085,2025-04-25,CUST-1045,NW-100,7,249.99,RET-03,ONLINE,5551112222,dan.evans@example.com
1086,2025-04-28,CUST-1046,NW-200,6,399.00,RET-01,RETAIL,555-333-4444,eva.foster@example.com
1087,2025-04-29,CUST-1047,NW-300,17,119.95,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1088,2025-04-30,CUST-1048,NW-301,10,189.00,RET-03,PARTNER,555-777-8888,gina.hall@example.com
1089,2025-05-02,CUST-1049,NW-400,16,129.00,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1090,2025-05-05,CUST-1050,NW-401,29,94.50,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1091,2025-05-06,CUST-1042,NW-101,6,289.00,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1092,2025-05-07,CUST-1043,NW-201,44,64.95,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1093,2025-05-08,CUST-1044,NW-302,18,89.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1094,2025-05-09,CUST-1045,NW-402,10,219.99,RET-03,RETAIL,5551112222,dan.evans@example.com
1095,2025-05-12,CUST-1046,NW-102,13,149.99,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1096,2025-05-13,CUST-1047,NW-202,12,179.00,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1097,2025-05-14,CUST-1048,NW-100,11,249.99,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1098,2025-05-15,CUST-1049,NW-200,8,399.00,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1099,2025-05-16,CUST-1050,NW-300,22,119.95,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1100,2025-05-19,CUST-1042,NW-301,7,189.00,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1101,2025-05-20,CUST-1043,NW-400,15,129.00,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1102,2025-05-21,CUST-1044,NW-401,26,94.50,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1103,2025-05-22,CUST-1045,NW-101,7,289.00,RET-03,ONLINE,5551112222,dan.evans@example.com
1104,2025-05-23,CUST-1046,NW-201,39,64.95,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1105,2025-05-27,CUST-1047,NW-302,16,89.50,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1106,2025-05-28,CUST-1048,NW-402,13,219.99,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1107,2025-05-29,CUST-1049,NW-102,10,149.99,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1108,2025-05-30,CUST-1050,NW-202,17,179.00,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1109,2025-06-02,CUST-1042,NW-100,14,249.99,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1110,2025-06-03,CUST-1043,NW-200,4,399.00,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1111,2025-06-04,CUST-1044,NW-300,24,119.95,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1112,2025-06-05,CUST-1045,NW-301,5,189.00,RET-03,RETAIL,5551112222,dan.evans@example.com
1113,2025-06-06,CUST-1046,NW-400,18,129.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1114,2025-06-09,CUST-1047,NW-401,22,94.50,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1115,2025-06-10,CUST-1048,NW-101,9,289.00,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1116,2025-06-11,CUST-1049,NW-201,41,64.95,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1117,2025-06-12,CUST-1050,NW-302,19,89.50,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1118,2025-06-13,CUST-1042,NW-402,11,219.99,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1119,2025-06-16,CUST-1043,NW-102,13,149.99,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1120,2025-06-17,CUST-1044,NW-202,15,179.00,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1121,2025-06-18,CUST-1045,NW-100,9,249.99,RET-03,ONLINE,5551112222,dan.evans@example.com
1122,2025-06-19,CUST-1046,NW-200,7,399.00,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1123,2025-06-20,CUST-1047,NW-300,20,119.95,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1124,2025-06-23,CUST-1048,NW-301,8,189.00,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1125,2025-06-24,CUST-1049,NW-400,17,129.00,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1126,2025-06-25,CUST-1050,NW-401,28,94.50,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1127,2025-06-26,CUST-1042,NW-101,6,289.00,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1128,2025-06-27,CUST-1043,NW-201,43,64.95,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1129,2025-06-30,CUST-1044,NW-302,17,89.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1130,2025-07-01,CUST-1045,NW-402,12,219.99,RET-03,RETAIL,5551112222,dan.evans@example.com
1131,2025-07-02,CUST-1046,NW-102,11,149.99,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1132,2025-07-03,CUST-1047,NW-202,14,179.00,RET-02,HOLIDAY,555-555-6666,finn.gallagher@example.com
1133,2025-07-04,CUST-1048,NW-100,10,249.99,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1134,2025-07-07,CUST-1049,NW-200,6,399.00,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1135,2025-07-08,CUST-1050,NW-300,23,119.95,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1136,2025-07-09,CUST-1042,NW-301,9,189.00,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1137,2025-07-10,CUST-1043,NW-400,16,129.00,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1138,2025-07-11,CUST-1044,NW-401,24,94.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1139,2025-07-14,CUST-1045,NW-101,8,289.00,RET-03,RETAIL,5551112222,dan.evans@example.com
1140,2025-07-15,CUST-1046,NW-201,37,64.95,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1141,2025-07-16,CUST-1047,NW-302,18,89.50,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1142,2025-07-17,CUST-1048,NW-402,14,219.99,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1143,2025-07-21,CUST-1049,NW-102,12,149.99,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1144,2025-07-22,CUST-1050,NW-202,16,179.00,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1145,2025-07-23,CUST-1042,NW-100,13,249.99,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1146,2025-07-24,CUST-1043,NW-200,5,399.00,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1147,2025-07-25,CUST-1044,NW-300,21,119.95,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1148,2025-07-28,CUST-1045,NW-301,7,189.00,RET-03,ONLINE,5551112222,dan.evans@example.com
1149,2025-07-29,CUST-1046,NW-400,15,129.00,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1150,2025-07-30,CUST-1047,NW-401,27,94.50,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1151,2025-07-31,CUST-1048,NW-101,7,289.00,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1152,2025-08-01,CUST-1049,NW-201,40,64.95,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1153,2025-08-04,CUST-1050,NW-302,19,89.50,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1154,2025-08-05,CUST-1042,NW-402,10,219.99,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1155,2025-08-06,CUST-1043,NW-102,14,149.99,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1156,2025-08-07,CUST-1044,NW-202,13,179.00,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1157,2025-08-08,CUST-1045,NW-100,8,249.99,RET-03,RETAIL,5551112222,dan.evans@example.com
1158,2025-08-11,CUST-1046,NW-200,6,399.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1159,2025-08-12,CUST-1047,NW-300,19,119.95,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1160,2025-08-13,CUST-1048,NW-301,10,189.00,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1161,2025-08-14,CUST-1049,NW-400,18,129.00,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1162,2025-08-18,CUST-1050,NW-401,25,94.50,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1163,2025-08-19,CUST-1042,NW-101,9,289.00,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1164,2025-08-20,CUST-1043,NW-201,42,64.95,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1165,2025-08-21,CUST-1044,NW-302,16,89.50,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1166,2025-08-22,CUST-1045,NW-402,11,219.99,RET-03,ONLINE,5551112222,dan.evans@example.com
1167,2025-08-25,CUST-1046,NW-102,12,149.99,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1168,2025-08-26,CUST-1047,NW-202,15,179.00,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1169,2025-08-27,CUST-1048,NW-100,10,249.99,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1170,2025-08-28,CUST-1049,NW-200,7,399.00,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1171,2025-09-02,CUST-1050,NW-300,22,119.95,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1172,2025-09-03,CUST-1042,NW-301,8,189.00,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1173,2025-09-04,CUST-1043,NW-400,17,129.00,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1174,2025-09-05,CUST-1044,NW-401,26,94.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1175,2025-09-08,CUST-1045,NW-101,6,289.00,RET-03,RETAIL,5551112222,dan.evans@example.com
1176,2025-09-09,CUST-1046,NW-201,38,64.95,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1177,2025-09-10,CUST-1047,NW-302,17,89.50,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1178,2025-09-11,CUST-1048,NW-402,13,219.99,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1179,2025-09-12,CUST-1049,NW-102,11,149.99,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1180,2025-09-15,CUST-1050,NW-202,14,179.00,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1181,2025-09-16,CUST-1042,NW-100,12,249.99,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1182,2025-09-17,CUST-1043,NW-200,5,399.00,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1183,2025-09-18,CUST-1044,NW-300,20,119.95,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1184,2025-09-19,CUST-1045,NW-301,9,189.00,RET-03,ONLINE,5551112222,dan.evans@example.com
1185,2025-09-22,CUST-1046,NW-400,16,129.00,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1186,2025-09-23,CUST-1047,NW-401,23,94.50,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1187,2025-09-24,CUST-1048,NW-101,8,289.00,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1188,2025-09-25,CUST-1049,NW-201,41,64.95,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1189,2025-09-26,CUST-1050,NW-302,18,89.50,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1190,2025-09-29,CUST-1042,NW-402,12,219.99,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1191,2025-09-30,CUST-1043,NW-102,13,149.99,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1192,2025-10-01,CUST-1044,NW-202,16,179.00,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1193,2025-10-02,CUST-1045,NW-100,9,249.99,RET-03,RETAIL,5551112222,dan.evans@example.com
1194,2025-10-03,CUST-1046,NW-200,6,399.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1195,2025-10-06,CUST-1047,NW-300,24,119.95,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1196,2025-10-07,CUST-1048,NW-301,7,189.00,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1197,2025-10-08,CUST-1049,NW-400,15,129.00,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1198,2025-10-09,CUST-1050,NW-401,28,94.50,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1199,2025-10-10,CUST-1042,NW-101,7,289.00,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1200,2025-10-13,CUST-1043,NW-201,39,64.95,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1201,2025-10-14,CUST-1044,NW-302,19,89.50,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1202,2025-10-15,CUST-1045,NW-402,10,219.99,RET-03,ONLINE,5551112222,dan.evans@example.com
1203,2025-10-16,CUST-1046,NW-102,14,149.99,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1204,2025-10-17,CUST-1047,NW-202,12,179.00,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1205,2025-10-20,CUST-1048,NW-100,11,249.99,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1206,2025-10-21,CUST-1049,NW-200,8,399.00,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1207,2025-10-22,CUST-1050,NW-300,21,119.95,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1208,2025-10-23,CUST-1042,NW-301,10,189.00,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1209,2025-10-27,CUST-1043,NW-400,18,129.00,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1210,2025-10-28,CUST-1044,NW-401,25,94.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1211,2025-10-29,CUST-1045,NW-101,9,289.00,RET-03,RETAIL,5551112222,dan.evans@example.com
1212,2025-10-30,CUST-1046,NW-201,44,64.95,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1213,2025-11-03,CUST-1047,NW-302,17,89.50,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1214,2025-11-04,CUST-1048,NW-402,13,219.99,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1215,2025-11-05,CUST-1049,NW-102,12,149.99,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1216,2025-11-06,CUST-1050,NW-202,15,179.00,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1217,2025-11-10,CUST-1042,NW-100,13,249.99,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1218,2025-11-11,CUST-1043,NW-200,4,399.00,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1219,2025-11-12,CUST-1044,NW-300,22,119.95,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1220,2025-11-13,CUST-1045,NW-301,8,189.00,RET-03,ONLINE,5551112222,dan.evans@example.com
1221,2025-11-14,CUST-1046,NW-400,16,129.00,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1222,2025-11-17,CUST-1047,NW-401,26,94.50,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1223,2025-11-18,CUST-1048,NW-101,6,289.00,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1224,2025-11-19,CUST-1049,NW-201,40,64.95,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1225,2025-11-20,CUST-1050,NW-302,18,89.50,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1226,2025-11-21,CUST-1042,NW-402,11,219.99,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1227,2025-11-24,CUST-1043,NW-102,10,149.99,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1228,2025-11-25,CUST-1044,NW-202,14,179.00,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1229,2025-11-26,CUST-1045,NW-100,8,249.99,RET-03,RETAIL,5551112222,dan.evans@example.com
1230,2025-11-27,CUST-1046,NW-200,7,399.00,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1231,2025-12-01,CUST-1047,NW-300,23,119.95,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1232,2025-12-02,CUST-1048,NW-301,9,189.00,RET-03,ONLINE,555-777-8888,gina.hall@example.com
1233,2025-12-03,CUST-1049,NW-400,17,129.00,RET-01,PARTNER,555-999-0000,hank.irving@example.com
1234,2025-12-04,CUST-1050,NW-401,27,94.50,RET-02,ONLINE,555-222-3333,iris.jones@example.com
1235,2025-12-08,CUST-1042,NW-101,8,289.00,RET-03,RETAIL,555-123-4567,ana.alvarez@example.com
1236,2025-12-09,CUST-1043,NW-201,43,64.95,RET-01,ONLINE,(555) 867-5309,bob.chen@example.com
1237,2025-12-10,CUST-1044,NW-302,16,89.50,RET-02,RETAIL,555.246.8100,carla.diaz@example.com
1238,2025-12-11,CUST-1045,NW-402,12,219.99,RET-03,ONLINE,5551112222,dan.evans@example.com
1239,2025-12-12,CUST-1046,NW-102,13,149.99,RET-01,PARTNER,555-333-4444,eva.foster@example.com
1240,2025-12-15,CUST-1047,NW-202,15,179.00,RET-02,ONLINE,555-555-6666,finn.gallagher@example.com
1241,2025-12-16,CUST-1048,NW-100,10,249.99,RET-03,RETAIL,555-777-8888,gina.hall@example.com
1242,2025-12-17,CUST-1049,NW-200,6,399.00,RET-01,ONLINE,555-999-0000,hank.irving@example.com
1243,2025-12-18,CUST-1050,NW-300,20,119.95,RET-02,RETAIL,555-222-3333,iris.jones@example.com
1244,2025-12-19,CUST-1042,NW-301,7,189.00,RET-03,ONLINE,555-123-4567,ana.alvarez@example.com
1245,2025-12-22,CUST-1043,NW-400,15,129.00,RET-01,PARTNER,(555) 867-5309,bob.chen@example.com
1246,2025-12-23,CUST-1044,NW-401,24,94.50,RET-02,ONLINE,555.246.8100,carla.diaz@example.com
1247,2025-12-24,CUST-1045,NW-101,7,289.00,RET-03,RETAIL,5551112222,dan.evans@example.com
1248,2025-12-26,CUST-1046,NW-201,41,64.95,RET-01,ONLINE,555-333-4444,eva.foster@example.com
1249,2025-12-29,CUST-1047,NW-302,19,89.50,RET-02,RETAIL,555-555-6666,finn.gallagher@example.com
1250,2025-12-30,CUST-1048,NW-402,14,219.99,RET-03,ONLINE,555-777-8888,gina.hall@example.com
;
run;

* --------------------------------------------------------------------------------
* SECTION 05 - DATA CLEANING AND STANDARDISATION
--------------------------------------------------------------------------------;

* 5.1 Sort the raw feed and drop exact duplicate transactions. ;
proc sort data=work.sales_raw nodupkey;
  by txn_id;
run;

* 5.2 Standardise codes, validate quantities and dates, and flag
*     every record that fails a business rule.  The bad rows are kept
*     (with reject_reason set) so downstream QC can report on them. ;
data work.sales_clean (drop=_:);
  length region $ 12
         channel_clean $ 10
         reject_reason $ 60
         month_label $ 7
         txn_month 8
         txn_quarter 8;
  set work.sales_raw;

  * Standardise the channel code to upper case without punctuation. ;
  channel_clean = upcase(compress(channel, '0123456789'));

  * Assign the region from the store code using a formatted lookup. ;
  select (store_id);
    when ('RET-01') region = 'NORTHEAST';
    when ('RET-02') region = 'MIDWEST';
    when ('RET-03') region = 'WEST';
    otherwise       region = 'ONLINE';
  end;

  * Business rules for rejection. ;
  reject_reason = '';
  if missing(txn_date) then
    reject_reason = catx('; ', reject_reason, 'INVALID_DATE');
  if missing(quantity) then
    reject_reason = catx('; ', reject_reason, 'MISSING_QTY');
  else if quantity < &g_min_qty or quantity > &g_max_qty then
    reject_reason = catx('; ', reject_reason, 'QTY_OUT_OF_RANGE');
  if missing(unit_price) or unit_price <= 0 then
    reject_reason = catx('; ', reject_reason, 'BAD_PRICE');
  if channel_clean not in ('ONLINE', 'RETAIL', 'PARTNER') then
    reject_reason = catx('; ', reject_reason, 'UNKNOWN_CHANNEL');

  if not missing(txn_date) then do;
    txn_month   = month(txn_date);
    txn_quarter = qtr(txn_date);
    month_label = put(txn_date, monyy7.);
  end;

  format unit_price dollar10.2;
  label  channel_clean = 'Standardised Channel'
         region        = 'Assigned Region'
         reject_reason = 'QC Rejection Codes'
         month_label   = 'Month Key';
run;

* 5.3 Split the stream into good and rejected populations. ;
data work.sales_good (drop=reject_reason)
     work.sales_reject (keep=txn_id txn_date customer_id reject_reason);
  set work.sales_clean;
  if reject_reason = '' then output work.sales_good;
  else output work.sales_reject;
run;

* --------------------------------------------------------------------------------
* SECTION 06 - CONTACT QUALITY CONTROL WITH REGULAR EXPRESSIONS
--------------------------------------------------------------------------------;

* 6.1 Normalise phone numbers and validate e-mail syntax with PRX. ;
data work.contact_qc (keep=txn_id phone_digits phone_valid email_valid);
  length phone_digits $ 12;
  set work.sales_raw;

  * Strip every non-digit character from the phone string. ;
  phone_digits = prxchange('s/[^0-9]//', -1, phone);
  phone_valid  = (length(phone_digits) = 10);

  * A pragmatic RFC-lite e-mail pattern. ;
  email_valid = (prxmatch('/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/',
                          strip(email)) > 0);
run;

* 6.2 Summarise the contact-quality findings to the log. ;
data _null_;
  set work.contact_qc end=last;
  total + 1;
  if phone_valid then ok_phone + 1;
  if email_valid then ok_email + 1;
  if last then do;
    put '==============================================================';
    put 'SECTION 06 - CONTACT QC';
    put '  Records checked      : ' total 8.;
    put '  Valid phone numbers  : ' ok_phone 8. +1 (ok_phone / total) percent8.1;
    put '  Valid e-mail address : ' ok_email 8. +1 (ok_email / total) percent8.1;
    put '==============================================================';
  end;
run;

* --------------------------------------------------------------------------------
* SECTION 07 - ENRICHMENT: HASH JOIN, MERGE, LOOKUPS
--------------------------------------------------------------------------------;

* 7.1 Hash-object join against the product dimension.  The hash table
*     is loaded once on the first iteration and probed per row. ;
data work.sales_priced;
  length product_name $ 40 category $ 16;
  if _n_ = 1 then do;
    dcl hash prod(dataset: 'work.product_dim');
    prod.defineKey('product_id');
    prod.defineData('product_name', 'category', 'unit_cost');
    prod.defineDone();
  end;
  set work.sales_good;
  rc = prod.find();
  if rc ne 0 then do;
    product_name = 'UNKNOWN SKU';
    category     = 'UNMAPPED';
    unit_cost    = .;
  end;
  drop rc;
run;

* 7.2 Merge on the region dimension (both inputs sorted on the BY key). ;
proc sort data=work.sales_priced;       by region; run;
proc sort data=work.region_dim out=_reg_sorted(keep=region hub target_quota);
  by region;
run;

data work.sales_regional;
  merge work.sales_priced(in=a)
        _reg_sorted(in=b rename=(hub=region_hub));
  by region;
  if a;
run;

* 7.3 Merge the contact-QC flags back onto the transaction grain. ;
proc sort data=work.sales_regional; by txn_id; run;
proc sort data=work.contact_qc;     by txn_id; run;

data work.sales_final;
  merge work.sales_regional(in=a)
        work.contact_qc(in=b rename=(phone_valid=phone_ok
                                     email_valid=email_ok));
  by txn_id;
  if a;
run;

* --------------------------------------------------------------------------------
* SECTION 08 - REVENUE AND MARGIN DERIVATIONS
--------------------------------------------------------------------------------;

* 8.1 Core measures, customer tiering and discount governance. ;
data work.sales_enriched;
  length customer_tier $ 8 revenue_bucket $ 12 margin_bucket $ 16;
  set work.sales_final;

  revenue = quantity * unit_price;
  if not missing(unit_cost) then do;
    cogs   = quantity * unit_cost;
    margin = revenue - cogs;
  end;
  else do;
    cogs   = .;
    margin = .;
  end;

  discount_pct = 0;
  if not missing(unit_cost) and unit_price > 0 then do;
    list_margin_pct = 1 - (unit_cost / unit_price);
    if revenue > 2500 then discount_pct = 0.05;
    else if revenue > 1000 then discount_pct = 0.02;
    net_revenue = revenue * (1 - discount_pct);
  end;
  else net_revenue = revenue;

  * Customer tiering by cumulative spend of this transaction. ;
  if revenue >= 5000 then customer_tier = 'GOLD';
  else if revenue >= 1500 then customer_tier = 'SILVER';
  else if revenue >= 500 then customer_tier = 'BRONZE';
  else customer_tier = 'STANDARD';

  revenue_bucket = put(revenue, revbucket.);
  margin_bucket  = put(margin / revenue, marginf.);

  is_weekend = (not missing(txn_date) and weekday(txn_date) in (1, 7));
  days_to_qtr_end = intck('day', txn_date, intnx('qtr', txn_date, 0, 'e'));

  format revenue cogs margin net_revenue dollar14.2
         discount_pct percent6.1
         list_margin_pct percent6.1
         txn_date yymmdd10.;
  label  revenue        = 'Gross Revenue (USD)'
         cogs           = 'Cost of Goods Sold'
         margin         = 'Gross Margin (USD)'
         net_revenue    = 'Revenue After Discounts'
         discount_pct   = 'Applied Discount'
         customer_tier  = 'Customer Tier'
         is_weekend     = 'Weekend Transaction'
         days_to_qtr_end= 'Days Until Quarter End';
run;

* 8.2 Quarterly pivot per customer using arrays and a retained counter. ;
proc sort data=work.sales_enriched out=_sorted_custq;
  by customer_id txn_date;
run;

data work.customer_quarterly;
  length customer_id $ 12;
  array q_rev{4}        q_rev1-q_rev4;
  array q_txn{4}        q_txn1-q_txn4;
  retain q_rev1-q_rev4 0 q_txn1-q_txn4 0;

  set _sorted_custq(keep=customer_id txn_quarter revenue);
  by customer_id;

  if first.customer_id then do;
    do i = 1 to 4;
      q_rev{i} = 0;
      q_txn{i} = 0;
    end;
    annual_revenue = 0;
  end;

  q_rev{txn_quarter} = q_rev{txn_quarter} + revenue;
  q_txn{txn_quarter} = q_txn{txn_quarter} + 1;
  annual_revenue + revenue;

  if last.customer_id then do;
    peak_quarter = whichn(max(of q_rev1-q_rev4), q_rev1, q_rev2, q_rev3, q_rev4);
    output;
  end;
  keep customer_id q_rev1-q_rev4 q_txn1-q_txn4 annual_revenue peak_quarter;
  format q_rev1-q_rev4 annual_revenue dollar14.2;
run;

* 8.3 Cumulative revenue within each month (BY-group accumulation). ;
proc sort data=work.sales_enriched out=_sorted_month;
  by month_label txn_id;
run;

data work.monthly_cumulative;
  set _sorted_month;
  by month_label;
  retain cum_revenue 0;
  if first.month_label then cum_revenue = 0;
  cum_revenue + net_revenue;
  if last.month_label;
  keep month_label region cum_revenue;
  format cum_revenue dollar14.2;
run;

* 8.4 Do-Until (DOW) loop: one output row per customer with totals. ;
proc sort data=work.sales_enriched out=_sorted_cust;
  by customer_id txn_date;
run;

data work.customer_dow_summary;
  do until (last.customer_id);
    set _sorted_cust;
    by customer_id;
    if first.customer_id then call missing(n_txns, total_rev, first_txn);
    n_txns + 1;
    total_rev + net_revenue;
    if missing(first_txn) then first_txn = txn_date;
    last_txn = txn_date;
  end;
  span_days = intck('day', first_txn, last_txn);
  avg_txn_value = total_rev / n_txns;
  format first_txn last_txn yymmdd10.
         total_rev avg_txn_value dollar14.2;
run;

* 8.5 Random-access read of the product dimension with POINT=. ;
data _null_;
  length line $ 120;
  set work.product_dim point=1 nobs=nprod;
  line = catx(' | ', product_id, product_name, put(unit_price, dollar10.2));
  put 'CATALOG> ' line;
  do i = 2 to nprod;
    set work.product_dim point=i;
    line = catx(' | ', product_id, product_name, put(unit_price, dollar10.2));
    put 'CATALOG> ' line;
  end;
  stop;
run;

* --------------------------------------------------------------------------------
* SECTION 09 - PROC SQL ANALYTICS
--------------------------------------------------------------------------------;

proc sql;
  * 9.1 Region-level roll-up with calculated columns. ;
  create table work.region_summary as
  select
    e.region,
    count(*)                          as n_txns      format=comma10.,
    count(distinct e.customer_id)     as customers   format=comma10.,
    sum(e.net_revenue)                as revenue     format=dollar14.2,
    sum(e.margin)                     as margin      format=dollar14.2,
    avg(e.discount_pct)               as avg_disc    format=percent6.1,
    min(e.txn_date)                   as first_sale  format=yymmdd10.,
    max(e.txn_date)                   as last_sale   format=yymmdd10.,
    sum(e.net_revenue) / count(distinct e.customer_id)
      as rev_per_cust   length=8 format=dollar12.2,
    sum(e.margin) / sum(e.net_revenue)
      as margin_rate    length=8 format=percent6.1
  from work.sales_enriched as e
  group by e.region
  order by revenue desc;

  * 9.2 Product performance via a left join back to the catalogue. ;
  create table work.product_summary as
  select
    p.product_id,
    p.product_name,
    p.category,
    sum(s.quantity)                    as units_sold   format=comma10.,
    sum(s.net_revenue)                 as revenue      format=dollar14.2,
    avg(s.unit_price)                  as avg_price    format=dollar10.2,
    p.unit_price                       as list_price   format=dollar10.2,
    1 - (avg(s.unit_price) / p.unit_price)
      as price_realisation  length=8 format=percent6.1
  from work.sales_enriched as s
  inner join work.product_dim as p
    on s.product_id = p.product_id
  group by p.product_id, p.product_name, p.category, p.unit_price
  order by revenue desc;

  * 9.3 Channel mix with a grand total appended via OUTER UNION. ;
  create table work.channel_mix as
  select region,
         channel_clean as channel,
         count(*)      as n_txns,
         sum(net_revenue) as revenue  format=dollar14.2
  from work.sales_enriched
  group by region, channel_clean
  outer union
  select 'TOTAL' as region  length=12,
         'ALL'   as channel length=10,
         count(*) as n_txns,
         sum(net_revenue)   as revenue format=dollar14.2
  from work.sales_enriched;

  * 9.4 A reusable view over the online channel. ;
  create view work.vw_online_sales as
  select txn_id, txn_date, customer_id, product_id,
         quantity, net_revenue, region
  from work.sales_enriched
  where channel_clean = 'ONLINE'
  order by txn_date, txn_id;

  * 9.5 Pull aggregate values into macro variables for later steps. ;
  select count(*)               format=comma12.
    into :g_total_txns trimmed
  from work.sales_enriched;

  select sum(net_revenue)       format=dollar16.2
    into :g_total_revenue trimmed
  from work.sales_enriched;

  select max(txn_date)          format=yymmdd10.
    into :g_max_date trimmed
  from work.sales_enriched;

  select distinct region
    into :g_region_list separated by ' '
  from work.sales_enriched;

  * 9.6 Metadata query against the DICTIONARY tables. ;
  create table work.column_inventory as
  select num, name, type, length, format
  from dictionary.columns
  where libname = 'WORK' and memname = 'SALES_ENRICHED'
  order by num;

  describe table work.sales_enriched;
quit;

%put NOTE: Transactions loaded : &g_total_txns;
%put NOTE: Total revenue       : &g_total_revenue;
%put NOTE: Latest transaction  : &g_max_date;
%put NOTE: Regions discovered  : &g_region_list;

* --------------------------------------------------------------------------------
* SECTION 10 - FCMP USER-DEFINED FUNCTIONS
--------------------------------------------------------------------------------;

proc fcmp outlib=work.functions.finance;
  * Net present value of five annual cash flows, first undiscounted. ;
  function npv5(rate, f0, f1, f2, f3, f4);
    npv_value = f0
              + f1 / (1 + rate) ** 1
              + f2 / (1 + rate) ** 2
              + f3 / (1 + rate) ** 3
              + f4 / (1 + rate) ** 4;
    return(npv_value);
  endsub;

  * Weighted average of four value/weight pairs, missing-tolerant. ;
  function wavg4(v1, w1, v2, w2, v3, w3, v4, w4);
    total_w  = 0;
    total_vw = 0;
    if not missing(v1) and not missing(w1) then do;
      total_w = total_w + w1;  total_vw = total_vw + v1 * w1;
    end;
    if not missing(v2) and not missing(w2) then do;
      total_w = total_w + w2;  total_vw = total_vw + v2 * w2;
    end;
    if not missing(v3) and not missing(w3) then do;
      total_w = total_w + w3;  total_vw = total_vw + v3 * w3;
    end;
    if not missing(v4) and not missing(w4) then do;
      total_w = total_w + w4;  total_vw = total_vw + v4 * w4;
    end;
    if total_w = 0 then return(.);
    return(total_vw / total_w);
  endsub;

  * Simple tiered commission on a revenue amount. ;
  function commission(amount);
    if amount le 1000 then comm = amount * 0.010;
    else if amount le 5000 then comm = 10 + (amount - 1000) * 0.020;
    else comm = 90 + (amount - 5000) * 0.035;
    return(comm);
  endsub;
run;

options cmplib=work.functions;

* 10.1 Capital-project appraisal using the FCMP NPV function. ;
data work.investment_eval;
  length scenario $ 12;
  infile datalines dsd dlm=',';
  input scenario c0 c1 c2 c3 c4;
  discount_rate = 0.0725;
  npv_value     = npv5(discount_rate, c0, c1, c2, c3, c4);
  payback_year  = .;
  cum = c0;
  array cf{4} c1-c4;
  do i = 1 to 4;
    cum = cum + cf{i};
    if cum >= 0 and missing(payback_year) then payback_year = i;
  end;
  commission_c1 = commission(c1);
  format c0-c4 npv_value commission_c1 dollar14.0
         discount_rate percent5.2
         payback_year 8.;
  datalines;
BASE,-250000,60000,72000,85000,91000
UPSIDE,-250000,78000,95000,110000,120000
DOWNSIDE,-250000,41000,48000,55000,60000
;
run;

* 10.2 Weighted averages via the FCMP wavg4 function. ;
data work.wavg_check;
  length metric $ 18;
  infile datalines dsd dlm=',';
  input metric v1 w1 v2 w2 v3 w3 v4 w4;
  weighted_mean = wavg4(v1, w1, v2, w2, v3, w3, v4, w4);
  format v1-w4 weighted_mean dollar12.2;
  datalines;
DISCOUNT_BY_QTR,0.020,120000,0.030,150000,0.015,180000,0.040,90000
MARGIN_BY_QTR,0.280,110000,0.310,140000,0.250,160000,0.330,120000
;
run;

* --------------------------------------------------------------------------------
* SECTION 11 - REUSABLE MACRO LIBRARY
--------------------------------------------------------------------------------;

* 11.1 Return the observation count of a dataset (or missing). ;
%macro count_obs(libref, memname);
  %local dsid nobs rc;
  %let dsid = %sysfunc(open(&libref..&memname, i));
  %if &dsid > 0 %then %do;
    %let nobs = %sysfunc(attrn(&dsid, nobs));
    %let rc = %sysfunc(close(&dsid));
  %end;
  %else %do;
    %put WARNING: &libref..&memname could not be opened for metadata.;
    %let nobs = .;
  %end;
  &nobs
%mend count_obs;

* 11.2 Return the first day of the month N months from today. ;
%macro month_start(offset);
  %sysfunc(intnx(month, %sysfunc(today()), &offset, b), yymmdd10.)
%mend month_start;

* 11.3 Conditional sort helper - demonstrates macro IF logic. ;
%macro sort_ds(data, byvars, sort=ASC, out=work.sorted_data);
  proc sort data=&data out=&out;
    %if %upcase(&sort) = DESC %then %do;
      by descending &byvars;
    %end;
    %else %do;
      by &byvars;
    %end;
  run;
%mend sort_ds;

* 11.4 Generic PROC MEANS wrapper. ;
%macro summarize(data, byvar, out=work.sum_&byvar);
  proc means data=&data noprint;
    class &byvar;
    var net_revenue quantity discount_pct;
    output out=&out
      n=
      sum=
      mean=
      std=
      min=
      max= / autoname;
  run;
%mend summarize;

* 11.5 One-page region report inside a macro DO loop. ;
%macro region_report(region);
  title2 "Detail listing for region: &region";
  proc print data=work.sales_enriched(label) noobs split='*';
    var txn_id txn_date product_id quantity net_revenue customer_tier is_weekend;
    where region = "&region";
    format txn_date yymmdd10. net_revenue dollar12.2 is_weekend flagf.;
  run;
%mend region_report;

* 11.6 Loop over every region discovered in the data. ;
%macro all_region_reports(list);
  %local i region;
  %do i = 1 %to %sysfunc(countw(&list));
    %let region = %scan(&list, &i);
    %put NOTE: Emitting report &i for region &region;
    %region_report(&region);
  %end;
%mend all_region_reports;

* 11.7 Guarded execution - only runs the step when data exists. ;
%macro guarded_summary(data);
  %local n;
  %let n = %count_obs(work, &data);
  %if %sysfunc(missing(&n)) %then %do;
    %put NOTE: &data is unavailable - summary skipped.;
  %end;
  %else %if &n = 0 %then %do;
    %put NOTE: &data is empty - summary skipped.;
  %end;
  %else %do;
    %put NOTE: &data has &n rows - producing summary.;
    proc means data=work.&data maxdec=2;
      var net_revenue quantity;
      class region;
    run;
  %end;
%mend guarded_summary;

* 11.8 Exercise the macro library. ;
%let n_good   = %count_obs(work, sales_enriched);
%let n_reject = %count_obs(work, sales_reject);
%put NOTE: Clean rows=&n_good  Rejected rows=&n_reject;
%put NOTE: Window start: %month_start(-12)  Window end: %month_start(0);

%sort_ds(work.sales_enriched, net_revenue, sort=DESC, out=work.sales_by_value);

%summarize(data=work.sales_enriched, byvar=customer_tier);
%summarize(data=work.sales_enriched, byvar=channel_clean);

%guarded_summary(sales_enriched);
%guarded_summary(sales_missing_dataset);

%all_region_reports(&g_region_list);
title2;

* --------------------------------------------------------------------------------
* SECTION 12 - STATISTICAL SUMMARIES
--------------------------------------------------------------------------------;

%let run_stamp = %sysfunc(datetime(), datetime20.);

* 12.1 Customer-tier statistics captured via ODS OUTPUT. ;
ods output Summary=work.cust_tier_stats;
proc means data=work.sales_enriched n mean std min max p25 p75 maxdec=2;
  class customer_tier;
  var net_revenue quantity discount_pct;
run;
ods output close;

* 12.2 Cross-tabulation of region by channel. ;
proc freq data=work.sales_enriched;
  tables region * channel_clean / out=work.region_channel_ct nopercent norow nocol;
  tables customer_tier revenue_bucket / missing;
run;

* 12.3 Correlation between volume, price and revenue. ;
proc corr data=work.sales_enriched;
  var quantity unit_price net_revenue margin;
run;

* 12.4 Distributional statistics for net revenue. ;
proc univariate data=work.sales_enriched;
  var net_revenue;
  class region;
  output out=work.revenue_quantiles p50=median p95=p95 mean=avg;
run;

* 12.5 Monthly roll-up by region, then pivot months into columns. ;
ods select none;
proc means data=work.sales_enriched noprint;
  class month_label region;
  var net_revenue quantity;
  output out=work.monthly_region sum=;
run;
ods select all;

data _monthly;
  set work.monthly_region;
  where _type_ = 3;
  keep region month_label net_revenue;
run;

proc sort data=_monthly;
  by region month_label;
run;

proc transpose data=_monthly out=work.region_month_matrix prefix=rev_;
  by region;
  id month_label;
  var net_revenue;
run;

* 12.6 Working-day counts per month derived from the fiscal calendar. ;
proc means data=work.fiscal_calendar noprint;
  class month_label;
  var weekend;
  output out=work.month_daycounts n=days_in_month sum=weekend_days;
run;

* 12.7 Top-selling SKU per month using SQL aggregation and PROC RANK. ;
proc sql;
  create table work.monthly_product_rev as
  select txn_month as month_num      length=8,
         product_id,
         product_name,
         sum(net_revenue)            as revenue format=dollar14.2
  from work.sales_enriched
  group by txn_month, product_id, product_name
  order by month_num, revenue desc;
quit;

proc sort data=work.monthly_product_rev;
  by month_num descending revenue;
run;

proc rank data=work.monthly_product_rev out=work.monthly_product_ranked
          ties=low descending;
  by month_num;
  var revenue;
  ranks revenue_rank;
run;

data work.top_products;
  set work.monthly_product_ranked;
  where revenue_rank = 1;
  format revenue dollar14.2;
run;

* --------------------------------------------------------------------------------
* SECTION 13 - FORMATTED REPORTING
--------------------------------------------------------------------------------;

title1 justify=center "Northwind Trading Company";
title2 justify=center "FY&g_fiscal_yr Sales Analytics - Generated &run_stamp";
footnote1 justify=left "Source: &g_program";
footnote2 justify=right "Confidential - internal use only";

ods html path="&g_outpath" file="fy&g_fiscal_yr._sales_report.html";

* 13.1 Regional scorecard with computed subtotal lines. ;
proc report data=work.region_summary nowd split='*';
  column region n_txns customers revenue rev_per_cust margin_rate;
  define region      / group format=$regionf. order=internal 'Region';
  define n_txns      / analysis sum format=comma10.   'Txn*Count';
  define customers   / analysis sum format=comma8.    'Active*Customers';
  define revenue     / analysis sum format=dollar14.2 'Net*Revenue';
  define rev_per_cust/ analysis mean format=dollar12.2 'Revenue per*Customer';
  define margin_rate / analysis mean format=percent6.1 'Margin*Rate';
  compute before region;
    line @1 '------------------------------------------------------------';
  endcomp;
  rbreak after / summarize dash;
run;

* 13.2 Product league table. ;
proc print data=work.product_summary(obs=12) noobs label split='*';
  var product_id product_name category units_sold revenue price_realisation;
  label product_name      = 'Product*Name'
         units_sold       = 'Units*Sold'
         price_realisation= 'Price*Realisation';
  format units_sold comma8.;
  where units_sold > 0;
run;

* 13.3 Monthly trend chart. ;
proc sgplot data=work.monthly_region;
  where _type_ = 3;
  vbar month_label / response=net_revenue group=region;
  yaxis label='Net Revenue (USD)';
  xaxis label='Month';
run;

* 13.4 Rejected-record exception listing. ;
proc print data=work.sales_reject noobs;
  var txn_id txn_date customer_id reject_reason;
  format txn_date yymmdd10.;
run;

* 13.5 Calendar coverage: days per month from the fiscal calendar. ;
proc print data=work.month_daycounts noobs label split='*';
  var month_label days_in_month weekend_days;
  label month_label   = 'Month*Key'
        days_in_month = 'Calendar*Days'
        weekend_days  = 'Weekend*Days';
run;

ods html close;
title;
footnote;

* --------------------------------------------------------------------------------
* SECTION 14 - RECONCILIATION AND QC CHECKS
--------------------------------------------------------------------------------;

* 14.1 Independent totals from MEANS and SQL must agree. ;
proc means data=work.sales_enriched noprint;
  class region;
  var net_revenue;
  output out=work.qc_means sum=total_rev;
run;

data qc_base;
  set work.qc_means;
  where _type_ = 1;
  keep region total_rev;
run;

proc sql;
  create table work.qc_sql as
  select region, sum(net_revenue) as total_rev format=dollar14.2
  from work.sales_enriched
  group by region;
quit;

proc compare base=qc_base compare=work.qc_sql out=work.qc_diff listall tol=0.000001;
  id region;
run;

* 14.2 Row-level counts and rule violations written to the log. ;
data _null_;
  set work.sales_enriched end=last;
  total + 1;
  if missing(margin) then no_margin + 1;
  if discount_pct > 0 then discounted + 1;
  if is_weekend then weekend + 1;
  if not phone_ok then bad_phone + 1;
  if not email_ok then bad_email + 1;
  if last then do;
    pct_bad_phone = bad_phone / total;
    pct_bad_email = bad_email / total;
    put '==============================================================';
    put 'SECTION 14 - FINAL QC SUMMARY';
    put '  Enriched rows          : ' total 8.;
    put '  Rows without margin    : ' no_margin 8.;
    put '  Discounted transactions: ' discounted 8.;
    put '  Weekend transactions   : ' weekend 8.;
    put '  Invalid phone numbers  : ' bad_phone 8. +1 pct_bad_phone percent6.1;
    put '  Invalid e-mail address : ' bad_email 8. +1 pct_bad_email percent6.1;
    put '==============================================================';
  end;
run;

* 14.3 Push region totals through CALL SYMPUTX and read them back. ;
data _null_;
  set work.region_summary nobs=n;
  if _n_ = 1 then call symputx('top_region', region);
  call symputx('n_regions', n);
run;

%put NOTE: Highest-revenue region is &top_region across &n_regions regions.;

* 14.4 Plain-text extract written through the RPTOUT fileref. ;
data _null_;
  file rptout;
  set work.region_summary;
  put region $char12. +2 revenue dollar16.2 +2 customers comma8.;
run;

data _null_;
  infile rptout length=len;
  input line $varying200. len;
  put 'RPT> ' line;
run;

* 14.5 Audit log maintained with SQL DDL and DML. ;
proc sql;
  create table work.audit_log (
    program   char(60),
    run_stamp char(20),
    rows_out  num,
    status    char(12)
  );

  insert into work.audit_log
  values ('&g_program', "&run_stamp", &n_good, 'COMPLETE');

  update work.audit_log
     set status = 'ARCHIVED'
   where status = 'COMPLETE';

  select * from work.audit_log;
quit;

* 14.6 Dataset housekeeping: labels, saved copies, scratch cleanup. ;
proc datasets lib=work nolist;
  modify sales_enriched;
    label net_revenue='Net Revenue After Discount (USD)';
  modify audit_log;
    label program='Program Name';
    label run_stamp='Run Stamp';
    label rows_out='Rows Processed';
    label status='Processing Status';
  save members=(sales_enriched region_summary product_summary);
  delete monthly_product_rev monthly_product_ranked _monthly
         _sorted_month _sorted_cust _sorted_custq _reg_sorted
         qc_base qc_means;
quit;

proc contents data=work.sales_enriched position=varnum; run;

* 14.7 Final macro-variable audit trail. ;
%put NOTE: ============ MACRO AUDIT TRAIL ============;
%put NOTE: g_total_txns  = &g_total_txns;
%put NOTE: g_total_reven = &g_total_revenue;
%put NOTE: g_max_date    = &g_max_date;
%put NOTE: n_good        = &n_good;
%put NOTE: n_reject      = &n_reject;
%put NOTE: top_region    = &top_region;
%put NOTE: n_regions     = &n_regions;
%put NOTE: ===========================================;

%put NOTE: END OF PROGRAM - &g_program - run &run_stamp;
