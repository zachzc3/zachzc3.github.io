# Delusion calculator

Set your standards for men or women and see what share of real people in a metro area, a state or the whole U.S. meet all of them. Static page: `index.html`, `calc.js` (the arithmetic) and `cells/` (packed records). Serve the folder over HTTP to run it locally.

## Features

- **Top toolbar, active filter pills, presets & undo**: see all active standards at a glance, remove any single standard in one click, jump to quick presets, reset all standards from the top or bottom, and undo recent changes (or press `Ctrl+Z` / `Cmd+Z`).
- **Breakdown views**: switch "What each standard costs you" between leave-one-out impact (with one-click **Drop** buttons) and a **Step-by-step funnel** showing how the pool narrows jointly as each standard is added.
- **Results with no standards set**: instead of 100% everywhere, the sections show what each common standard and quick preset would leave, and the map and ranked list show the share who are single.
- **Searchable places & rankings**: type to jump to any of the 51 states or 187 metro areas, filter the ranked list by name, and sort rankings by **%** or **total matches**.
- **Saved snapshots, sharing & theme**: save up to 6 scenarios locally to reload and compare, copy a shareable link (the address bar stays clean; only copied links carry the standards) or text summary, generate a 1080×1350 result card image, and toggle light/dark mode.

## How it counts

- **Census person records** (American Community Survey PUMS, 2022–2024, 8 million adults outside institutions): age, relationship status, income (2024 dollars), education, race, kids at home, living with parents, job type, college major, veteran status, homeownership. Everything is counted jointly, never by multiplying separate percentages. Large places are sampled down to 30,000 weighted groups per sex (200,000 for the U.S.).
- **Height**: normal distribution around a mean by sex, race, age and education, fitted to measured heights in CDC NHANES 2017–2020 and 2021–2023.
- **Weight, smoking, binge drinking and exercise**: logistic models by sex, age, race, education, relationship, household income and state, fitted to CDC BRFSS 2024–2025. Weight is shifted to match NHANES measured rates.
- **Drugs**: past-month marijuana from the BRFSS marijuana module (23 states and D.C.; the rest get the average of asked states with the same recreational law). Past-year cocaine, heroin or meth from NHANES 2015–2018.
- **Politics and religion**: a joint table of nine religions by three party leanings for 640 kinds of person (sex, age group, race, education, relationship). It starts from the General Social Survey 2018–2024 and is raked to Pew's Religious Landscape Study 2023–24. Each place then gets an adjustment to its own totals: Pew's figures where it surveyed (states and 34 metros), otherwise the state's religious mix and a party split predicted from the 2024 vote.
- **Metros**: 2023 metro areas of 250,000+ people, built from Census PUMAs. A PUMA goes to the metro holding most of its people. Four metros that PUMAs fit badly are left out (Duluth, Huntington, Kingsport, Savannah).

If the packed format in `build.py` changes, write to a new folder name and bump `calc.js?v=`, so cached files are never read the wrong way.

## Rebuild

Needs Python with numpy, pandas and openpyxl. Put these in a `raw` folder:

- `pus2022.zip`, `pus2023.zip`, `pus2024.zip`: `www2.census.gov/programs-surveys/acs/data/pums/YEAR/1-Year/csv_pus.zip`
- `hus2022.zip`, `hus2023.zip`, `hus2024.zip`: the same folders, `csv_hus.zip`
- `DUQ_I.xpt`, `DEMO_I.xpt` (2015) and `DUQ_J.xpt`, `DEMO_J.xpt` (2017), from the NHANES address below
- `brfss2024.zip`, `brfss2025.zip`: `www.cdc.gov/brfss/annual_data/YEAR/files/LLCPYEARXPT.zip`
- `BMX_L.xpt`, `DEMO_L.xpt` (2021) and `P_BMX.xpt`, `P_DEMO.xpt` (2017): `wwwn.cdc.gov/Nchs/Data/Nhanes/Public/YEAR/DataFiles/`
- `tp.txt`: `www2.census.gov/geo/docs/maps-data/data/rel2020/2020_Census_Tract_to_2020_PUMA.txt`
- `cen.txt`: `www2.census.gov/geo/docs/reference/cenpop2020/tract/CenPop2020_Mean_TR.txt`
- `list1.xlsx`: `www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2023/delineation-files/list1_2023.xlsx`

```
python3 scripts/parse.py RAW CUT
python3 scripts/build.py RAW CUT cells
python3 scripts/views.py CUT VIEWS cells
node test.cjs CUT/exact.json
```

The `VIEWS` folder holds:

- `pew/`: the markdown version of Pew's Religious Landscape Study pages, `www.pewresearch.org/religious-landscape-study/KIND/NAME.md`, saved as `KIND_NAME.md` for every `state`, `metro-area`, `religious-tradition` and `party-affiliation`
- `gss.pkl`: these columns of the GSS cumulative file (`gss.norc.org`), 2018 on: year, age, sex, race, hispanic, racecen1, degree, marital, posslq, posslqy, partyid, relig, wtssps
- `social.json` from the state-migration site (Pew religion by state and metro) and `results.json` from the politics site's `data/` (2024 vote)

`states.json`, the map outlines, comes from `scripts/states.py` and the npm package us-atlas.

`test.cjs` holds the page's arithmetic to exact tallies of every record.
