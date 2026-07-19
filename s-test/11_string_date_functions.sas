/* =====================================================================
   PROGRAM 11: STRING & DATE/TIME FUNCTION DEEP-DIVE
   -----------------------------------------------------------------
   Purpose: exercise the character-manipulation and date/time
   function families that appear constantly in real programs but
   were only lightly touched in earlier test files - scanning,
   searching, replacing, concatenating, regex, and the various
   interval/alignment forms of INTNX.

   Assumption: self-contained; builds a small "free text + raw date
   string" dataset representative of messy source data that needs
   cleaning before use.

   Intended LSP coverage:
     - SCAN (incl. modifiers), FIND, FINDC, INDEX, INDEXC
     - TRANWRD, TRANSTRN, COMPRESS (with modifier args), COMPBL
     - CATX / CATS / CAT / CATT / CATQ
     - LOWCASE / UPCASE / PROPCASE, STRIP, REVERSE, REPEAT
     - PRXCHANGE for regex-based cleanup
     - Date/time parsing: INPUT with ANYDTDTE/ANYDTDTME informats
     - MDY, YEAR/MONTH/DAY, WEEKDAY, DATEPART/TIMEPART
     - INTNX with multiple alignment values (SAME, BEGIN, END, MID),
       INTCK with 'continuous' vs default interval counting
     - YRDIF, PUT with WORDDATE/DOWNAME/DATETIME formats
   ===================================================================== */

data work.messy;
  length rawtext $60 rawdate $20;
  input rawtext $60. rawdate $20.;
  datalines;
  Smith,_John__MD    2024-03-15
Doe,Jane__RN         03/22/2024
O'Brien,_Pat_MD      15MAR2024
Lee,__Kim_PharmD     2024-04-01T14:30:00
;
run;

/* ---------------------------------------------------------------
   1. Scanning / searching functions
   --------------------------------------------------------------- */
data work.str_demo;
  set work.messy;
  length lastname firstname credential $20;

  lastname  = scan(rawtext, 1, ',');
  firstname = scan(rawtext, 2, '_');
  credential = scan(rawtext, -1, '_ ');           /* scan from the end */

  pos_comma   = index(rawtext, ',');
  pos_digit   = findc(rawtext, '0123456789');
  pos_md      = find(rawtext, 'MD', 'i');         /* case-insensitive find */
run;

/* ---------------------------------------------------------------
   2. Cleaning / replacing / concatenation functions
   --------------------------------------------------------------- */
data work.str_clean;
  set work.str_demo;
  length clean_name $40 initials $10 combo $60;

  clean_name = compbl(tranwrd(rawtext, '_', ' '));       /* underscores -> spaces, then collapse blanks */
  clean_name = compress(clean_name, ',', 'p');            /* strip punctuation-class chars except handled above */
  clean_name = strip(clean_name);

  initials  = cats(substr(firstname,1,1), substr(lastname,1,1));
  combo     = catx(' | ', lastname, firstname, credential);
  loud_name = upcase(clean_name);
  quiet_name = lowcase(clean_name);
  proper_name = propcase(clean_name);
  reversed  = reverse(strip(lastname));
  bar       = repeat('-', 19);

  /* regex-based cleanup: collapse any run of whitespace to one space */
  regex_clean = prxchange('s/\s+/ /', -1, rawtext);
run;

/* ---------------------------------------------------------------
   3. Date/time parsing from heterogeneous raw text
   --------------------------------------------------------------- */
data work.date_demo;
  set work.messy;
  length credential $12;

  /* ANYDTDTE / ANYDTDTME handle multiple incoming date text shapes */
  parsed_date  = input(rawdate, anydtdte20.);
  parsed_dtme  = input(rawdate, anydtdtm20.);
  format parsed_date date9. parsed_dtme datetime20.;

  yr  = year(parsed_date);
  mo  = month(parsed_date);
  dy  = day(parsed_date);
  dow = weekday(parsed_date);

  built_date = mdy(mo, dy, yr);
  format built_date yymmdd10.;

  if not missing(parsed_dtme) then do;
    date_part = datepart(parsed_dtme);
    time_part = timepart(parsed_dtme);
    format date_part date9. time_part time8.;
  end;
run;

/* ---------------------------------------------------------------
   4. INTNX alignment variants + INTCK + YRDIF + display formats
   --------------------------------------------------------------- */
data work.date_intervals;
  anchor = '15MAR2024'd;
  format anchor date9.;

  same_month_begin = intnx('month', anchor, 0, 'begin');
  same_month_end   = intnx('month', anchor, 0, 'end');
  same_month_mid   = intnx('month', anchor, 0, 'midpoint');
  next_month_same  = intnx('month', anchor, 1, 'sameday');
  next_quarter     = intnx('qtr', anchor, 1, 'begin');
  plus_10_weekdays = intnx('weekday', anchor, 10);

  format same_month_begin same_month_end same_month_mid
         next_month_same next_quarter plus_10_weekdays date9.;

  months_between = intck('month', '01JAN2024'd, anchor);
  months_between_cont = intck('month', '01JAN2024'd, anchor, 'continuous');

  age_years = yrdif('15MAR1990'd, anchor, 'AGE');

  put 'Word date: ' anchor worddate.;
  put 'Day name : ' anchor downame.;
  put 'Datetime : ' "%sysfunc(datetime(), datetime20.)";
run;

proc print data=work.str_clean noobs;
  var lastname firstname credential clean_name initials combo;
run;

proc print data=work.date_intervals noobs; run;
