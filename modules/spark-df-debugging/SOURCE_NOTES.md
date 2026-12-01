# Source notes — Spark DataFrames II: Imports, Method Chains and Debugging

## Source
- File: `Spark DataFrame API.ipynb` (original lab notebook, 171 cells) | Sessions: 3–4 | Date: 2026-10-05 | Cells: original 53–74 (Session 3) and 97–98 (Session 4), plus new broken-on-purpose and discovery cells.
- Ported notebook (the learner's copy): `spark-dataframes-free-edition.ipynb`, Databricks Free Edition. Session 3 = ported cells 66–119, Session 4 = ported cells 120–144 (0-based cell indices). The ported notebook reads the full Q4 2017 CSVs (`f"{BASE}/nyctaxi/green_tripdata_2017-1*.csv"`, `inferSchema=True`); the module computes on the twelve-trip lesson file `f"{BASE}/lessons/taxi12.csv"` read the same way.
- Real outputs: "Real Spark 4.0.1 run (harness)" = local Spark Connect (`local[4]`, ANSI on, session time zone UTC, case-insensitive names) on the volume mirror, through `nbrun.run_cells` (errors trimmed per blueprint §4).
  - `truth.json` entries (keys `m2.*`, `m1.ddl_int.*`, `m1.columns`, `m1.nameerror_fresh`, `full.*`).
  - Extra runs made for this module on 2026-10-06 (keys `m2x.*`, 103 entries; scripts `m2x/run_m2x.py`, `run_m2x2.py`, `run_m2x3.py`, `run_m2x4.py` in the build scratchpad): the teammate notebook (`m2x.app.*`, `m2x.fixed.*`), where a wrong name raises (`m2x.lazy.*`, `m2x.wait.*`), the four import styles (`m2x.imp.<none|one|star|F>.<round|max|sum|desc|Fdesc>`), and for the application the other ways to write Bea's filter (`m2x.app2.*`), other fare cut-offs, trips per zone and `dir(F)` for "mean" (`m2x.fixed2.*`), and the fixed notebook on the full quarter (`m2x.full.*`).
  - `logic.js` holds every one of these texts in `REAL` (copied by script, never typed by hand) and the shared engine (verbatim, `DF_ENGINE_VERSION` 1.0.0). `realMatch` checks the engine against 65 of them byte for byte (54 used as examples: `t12-*`, `app-*`, …). The full-data outputs in application.yaml `atScale` are pasted by script (`m2x/build_app.mjs`) from `m2x.full.*`.
- Datasets: `taxi12` (12 real trips, blueprint §2a) and `q4facts` (full-quarter numbers quoted from truth). gh8 is not used in this module.

## Concept inventory (session order)
Session 3: imports and method chains (ported cells 66–119)
1. Load with `inferSchema=True` — ported 67 — columns hold numbers, so comparisons and sums work.
2. Python's built-ins `round`, `max`, `sum` — ported 69 (new) — real outputs 4.6, 7, 6 (`m2.builtins.*`).
3. Modules and `import`; three styles; `F` — ported 68, 70–72; original import lines in cells 63, 64, 66 — `type(F)` is `<class 'module'>` (`m2.type_F`).
4. Method; `select` keeps named columns — original 54–56 (ported 72–74) — `m2.select_pu`, `m2.select_two`.
5. `describe` on named columns — original 57–58 (ported 75–76) — `m2.describe_two`.
6. `freqItems` and support — original 59–61 (ported 77–79) — approximate (`m2.freqitems.step1`, `step1_0.2`).
7. Method chain read station by station; `explode`, `withColumn`, `drop`, `withColumnRenamed` — original 62–64 (ported 80–85) — `m2.freqitems.step1–3`.
8. `groupby`/`groupBy`, `count`, `orderBy(desc("count"))`; tie-break — original 65–66 (ported 86–89) — `m2.groupby_count`, `m2.groupby_count_desc`, `m2.groupby_count_desc_tiebreak`.
9. `withColumn` + `cast("float")` + `groupby` + `sum` (+ `describe`) — original 67–69 (ported 90–92) — `m2.withcolumn_cast_sum`, `_double`; functions docs link (original 70, ported 93).
10. `filter`/`where` with conditions; `&`, `|`, `~` and parentheses; `==` — original 71–74 (ported 93–98) — `m2.filter_gt10_*`, `m2.filter_and`, `m2.filter_or`; full data 5 trips over $1,000 (`full.csv_infer.total_gt_1000`).
11. Functions: `def`, parameter, `return`; missing `return` → `None` — new, ported 99–104 (needed for the graded problems) — `m2.def_with_return`, `m2.def_no_return`, `m2x.lazy.top_pickups_show5`.
12. Broken cell: wildcard import shadows `round`/`max`/`sum`; fix from `builtins` — new, ported 105–108 — `m2.wildcard.*`, `m2x.app.builtins_back`.
13. Broken cell: Python `and` between conditions — new, ported 109–112 — `m2.filter_python_and`.
14. Discovery: `dir(F)` filtered for "hour", then "trunc"; `help(F.date_trunc)`; `.alias` — new, ported 113–118 — `m2.dir_F_hour`, `m2x.lazy.dir_trunc`, `m2.help_date_trunc`, `m2.date_trunc_alias_show`.
15. Session 3 check — ported 119.

Session 4: debugging (ported cells 120–144)
16. Shopping-list analogy; transformation vs action; lazy evaluation; plan; `explain()` — original 97–98 (ported 120–125) — `m2.explain_taxi12_var`, `m2x.lazy.explain_cell98`, `m2x.lazy.trips2_show`.
17. A typo that waits: `select("PULocatonID")` then `show()` — ported 126–131 — `m2.lazy.select_typo`, `m2.lazy.select_typo.show`.
18. Some commands check names at once; names ignore case — ported 132–133 — `m2x.lazy.groupby_typo`, `m2x.lazy.getitem_typo`, `m2x.lazy.getattr_typo`, `m2.lazy.select_PULocationId.show`.
19. Reading a traceback: the last line, then your frame; error class; "Did you mean"; plan line; Databricks decoration — ported 130 — full text `error_full` of `m2.lazy.select_typo.show` (96 lines).
20. The four common errors (AnalysisException, NameError, TypeError, silent null) and the TypeError broken cell — ported 134–137 — `m2.filter_str_gt`, `m2.desc_without_import`, `m1.ddl_int.show`.
21. Inspection toolkit: `printSchema`, `dtypes`, `show(5)`, `columns`, `count`, `limit(10).toPandas()` — ported 138–139 — `m2x.lazy.printSchema`, `m2x.lazy.dtypes6`, `m1.columns`.
22. Asking the Databricks Assistant; discovery `help(trips.filter)`: SQL string and `where` — ported 140–143 — `m2.help_filter`, `m2.filter_sql_string`, `m2.where_alias`.
23. Session 4 check — ported 144.

## Formulas (key code patterns and the few real formulas)
- Recommended import: `from pyspark.sql import functions as F` — ported 71.
- Group, count, sort with a tie-break: `trips.groupBy("PULocationID").count().orderBy(F.desc("count"), "PULocationID")` — original 66 + ported 89.
  - Count of a group: `\text{count}(z) = \sum_{i=1}^{n} [\,\texttt{PULocationID}_i = z\,]` (the bracket is 1 when true, else 0).
- Filter with joined conditions: `trips.filter((F.col("fare_amount") > 10) & (F.col("tip_amount") > 0))`; `|` for or, `~` for not; SQL text `trips.filter("total_amount > 30")`; `where` = `filter`.
  - Rows kept: `\#\{\, i : \text{cond}(i) \text{ is true} \,\}`.
- Function: `def name(df): return <chain>` — ported 100.
- Lazy evaluation: transformations add to the plan; an action runs it. No formula.
- `describe` statistics (original 58, `m2.describe_two`): mean `\bar x = \frac{1}{n}\sum_{i=1}^{n} x_i`, sample standard deviation `s = \sqrt{\frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar x)^2}`. On taxi12, `PULocationID` mean = 496 / 12 = 41.333333333333336, s = 31.93838765593226.
- Average per group (application): `F.mean("tip_amount").alias("avg_tip")` = sum of the group's tips / its number of trips; zone 33: (4.47 + 6.35) / 2 = 5.41 (`m2x.fixed.best`).

## Worked examples (real outputs this module relies on)
All taxi12 outputs below are recomputed by the engine and checked against the real text (fn `realMatch`, example id in brackets).
- `trips.select("PULocationID").show()` — 12 rows 41, 97, 7, 7, 74, 33, 41, 7, 75, 74, 7, 33 — `m2.select_pu` [t12-select-pu]; two columns `m2.select_two` [t12-select-two].
- `describe("PULocationID", "DOLocationID")` — count 12/12, mean 41.333333333333336 / 175.08333333333334, stddev 31.93838765593226 / 71.73747383003635, min 7 / 41, max 97 / 261 — `m2.describe_two` [t12-describe-two].
- `groupBy("PULocationID").count()` without sort — 41:2, 7:4, 97:1, 75:1, 33:2, 74:2 — `m2.groupby_count` [t12-groupby-count].
- `orderBy(F.desc("count"))` — 7, 41, 33, 74, 97, 75 in that run (ties not guaranteed) — `m2.groupby_count_desc` [t12-groupby-desc]; with tie-break 7, 33, 41, 74, 75, 97 — `m2.groupby_count_desc_tiebreak` [t12-groupby-tiebreak], `m2x.lazy.assembly` [t12-assembly-chain]; count-along [tally-walk], [group-count-code].
- `withColumn(... cast("float")).groupby("VendorID").sum("total_amount")` — 86.25000095367432 and 132.45000076293945; without cast 86.25 and 132.45 — `m2.withcolumn_cast_sum` [t12-cast-float-sum], `m2.withcolumn_cast_sum_double` [t12-sum-double].
- `freqItems(["PULocationID"], 0.3)` — `[33, 7, 74]` (33 and 74 appear only 2/12 times; 41 also 2 but left out) — `m2.freqitems.step1` [t12-freqitems]; explode → 3 rows `step2` [t12-freqitems-explode]; drop → `freq_items` 33, 7, 74 `step3` [t12-cell63], [freq-chain-code]; support 0.2 → `[33, 7, 41, 74]` (`step1_0.2`).
- Filters: `F.col("fare_amount") > 10` → 7 (trips 1, 2, 3, 6, 7, 11, 12) `m2.filter_gt10_count` [t12-filter-gt10-count]; `& tip > 0` → 5 `m2.filter_and` [t12-filter-and]; zone 7 `|` 33 → 6 `m2.filter_or` [t12-filter-or-count]; `"total_amount > 30"` → 3 `m2.filter_sql_string` [t12-filter-sql]; `where` → 7 `m2.where_alias` [t12-where-alias]; `"total_amount > 1000"` → 0 on taxi12 `m2x.lazy.sql_gt_1000`; 5 on the full quarter `full.csv_infer.total_gt_1000` [debug-recipe-counts].
- Chain prefixes (tipped trips → select → groupBy → count → orderBy): 7 rows, 7 rows, AttributeError GroupedData (cell 43, line 5), 5 zones, sorted 7, 33, 41, 74, 97 — `m2.chain5.step1–5` [t12-chain-step2/3/4/5], [chain-prefix-rows].
- Functions: with `return` → sorted counts `m2.def_with_return` [t12-def-return]; `show(5)` `m2x.lazy.top_pickups_show5` [t12-top-pickups-show5]; without → `AttributeError: 'NoneType' object has no attribute 'show'` (cell 47, line 4) `m2.def_no_return` [t12-def-no-return].
- Imports: none → round 4.6, max 7, sum 6, `desc` NameError, `F.desc` NameError; `import desc` → `desc("count")` = `Column<'count DESC NULLS LAST'>`; `import *` → round AssertionError, max TypeError, sum AssertionError; `as F` → `F.desc("count")` = `Column<'count DESC NULLS LAST'>` — `m2x.imp.*` [import-f-scope], [import-star-scope]; truth `m2.wildcard.round` [wildcard-round-error], `m2.wildcard.max` [wildcard-max-error]; `m2.desc_without_import` [desc-without-import].
- Lazy errors: `select("PULocatonID")` → no error; `show()` → AnalysisException, suggestions `PULocationID, DOLocationID, VendorID, tip_amount, fare_amount`, plan `'Project ['PULocatonID]` — `m2.lazy.select_typo.show` [t12-typo-at-action], [receipt-parts]; same in a 4-line cell at line 4 `m2x.lazy.multiline` [t12-typo-multiline]; `filter(F.col("fare_amt") > 10)` → error at `count()` `m2.lazy.filter_typo.count` [t12-filter-typo]; `orderBy("fare_amt")` → error at `show(3)` `m2x.lazy.orderby_typo_show` [t12-orderby-typo]; `groupBy("PULocatonID")` and `trips["PULocatonID"]` → error on their own line `m2x.lazy.groupby_typo` [t12-groupby-typo-eager], `m2x.lazy.getitem_typo` [t12-getitem-typo-eager]; `trips.PULocatonID` → `PySparkAttributeError: [ATTRIBUTE_NOT_SUPPORTED] ...` `m2x.lazy.getattr_typo`; [fail-line-lazy], [fail-line-eager], [lazy-code-typo].
- Case-insensitive names: `select("PULocationId")` prints a table headed `PULocationId` — `m2.lazy.select_PULocationId.show` [t12-case-insensitive].
- Silent nulls (error zoo): INT schema for the flag → NULL in every row `m1.ddl_int.show` [ddl-int-show]; one NULL group of 12 `m1.ddl_int.groupby_flag` [ddl-int-groupby]; comparing with "Y" raises CAST_INVALID_INPUT `m1.ddl_int.count_Y`.
- TypeError: `trips.filter("total_amount" > 1000)` → `TypeError: '>' not supported between instances of 'str' and 'int'` `m2.filter_str_gt` [str-gt-typeerror].
- Inspection: `trips.columns` `m1.columns` [t12-columns]; `printSchema()` `m2x.lazy.printSchema` [t12-print-schema]; `dtypes` `m2.dtypes` [t12-dtypes].
- Discovery: `dir(F)` "hour" → `['hour', 'hours']`; "trunc" → `['date_trunc', 'trunc']`; `help(F.date_trunc)` signature `date_trunc(format: str, timestamp: 'ColumnOrName')`; `pickup_hour` 08:00:00 for trips 1–11 and 10:00:00 for trip 12 — `m2.date_trunc_alias_show` [t12-date-trunc], [date-trunc-first].
- Application (teammate notebook on taxi12, `from pyspark.sql.functions import *`): `and` → PySparkValueError `m2x.app.and`; fixed `&` keeps 6 trips `m2x.app.and_fix` [app-and-fix]; `mean("tip_amont")` waits, `show()` raises with suggestions `tip_amount, fare_amount, total_amount, VendorID, trip_distance` and plan `'Sort` / `'Aggregate` lines `m2x.app.typo_show` [app-typo-final]; `share = round(tipped.count() / trips.count(), 2)` → AssertionError `m2x.app.round`; missing return → NoneType error (cell 8, line 4) `m2x.app.no_return`; fixed notebook → zones 7 (6.0), 33 (5.41), 41 (2.46), 97 (2.0), 74 (1.86) `m2x.fixed.best` [app-best-zones]; share of tipped trips `round(tipped.count() / trips.count(), 2)` prints 0.5 (6 of 12) `m2x.fixed.share`; its plan `m2x.fixed.explain`.
- Application, more real runs: `(a > 0) and (b > 5)` and `a > 0 & b > 5` raise the same CANNOT_CONVERT_COLUMN_INTO_BOOL error (`m2x.app2.and_parens`, `amp_no_parens`) [app-and-parens], [app-amp-no-parens]; `|` keeps all 12 trips `m2x.app2.or_count` [app-or-count]; two filters in a row keep 6 `m2x.app2.two_filters` [app-two-filters]; trips behind each average at cut-off 5: 7:1, 33:2, 41:1, 74:1, 97:1 `m2x.fixed2.fare5_counts` [app-fare5-counts]; cut-off 0 → 33 (5.41), 7 (3.48 = (6.0 + 0.96) / 2), 41, 97, 74 `m2x.fixed2.fare0` [app-best-fare0], [best-zones-0]; cut-offs 10 and 20 `m2x.fixed2.fare10`, `fare20` [app-best-fare10], [app-best-fare20]; `[name for name in dir(F) if "mean" in name]` → `['mean']` `m2x.fixed2.dir_mean`. Fn `bestZones` [best-zones-5] computes any cut-off for the slider (0, 5, 10 and 20 are also real runs).
- Full quarter (quoted, not recomputed): 2,705,926 trips (`full.csv.count`); top pickup zones 74 (167,207), 41 (150,186), 75 (149,227), 7 (137,966), 82 (127,071) (`full.csv_infer.groupby_pu_desc`); plan on the Parquet folder `full.pq.explain`.
- Full quarter, the fixed teammate notebook (application atScale, quoted): 964,733 trips with a tip and a fare above 5 (`m2x.full.tipped_count`), share 0.36 (`m2x.full.share`), 236 zones (`m2x.full.count_rows`); top average tips: zone 6 (20.88875, 8 tipped trips), 115, 23, 221, 176 (2 trips) (`m2x.full.best_show5`, `best_with_n`); with at least 100 tipped trips (128 zones, `m2x.full.zones_kept`): 265, 132, 138, 31, 174 (`m2x.full.best_min100`); the plan reads only `PULocationID, fare_amount, tip_amount` from the three CSVs (`m2x.full.explain`); the typo's suggestions among 19 columns: `tip_amount, fare_amount, tolls_amount, total_amount, trip_type` (`m2x.full.typo_show`).

## Conventions & ambiguities
- **Lesson data.** taxi12 is read with `header=True, inferSchema=True`, as in the ported Session 3–4 cells (which read the full quarter). Trips are numbered 1–12 in file order. Full-quarter numbers are only quoted from truth, never recomputed.
- **Spark 4 behaviour (truth, blueprint §8).** ANSI mode on; `show()` prints `NULL`; column names are matched ignoring case and the header keeps the typed spelling.
- **Where a wrong column name raises** (PySpark 4.0.1 Spark Connect; blueprint §8.5 and the extra runs):
  - waits for an action: `select("typo")`, `filter(F.col("typo") > 10)`, `orderBy("typo")`, `withColumn("x", F.col("typo") * 2)`, `agg(F.mean("typo"))`, `groupBy("ok").agg(F.mean("typo"))` (`m2x.wait.*`);
  - raises on its own line: `groupBy("typo")`, `df["typo"]`, `df.typo` (`m2x.wait.groupby_typo_assign`, `m2x.lazy.getitem_typo`, `m2x.wait.dot_typo_assign`);
  - actions and schema look-ups raise on a broken plan: `show`, `count`, `first`, `toPandas`, `columns`, `printSchema()` (`m2x.wait.*_bad`).
  - Two subtleties the module avoids rather than teaches: (1) `groupBy("ok")` or `df["ok"]` on a table whose plan already holds a typo raises when the last step was a `select` (`m2x.wait.groupby_on_bad`), but not after a `filter` that kept its parent's cached schema (`m2x.wait.filter_typo_then_groupby`); (2) a cell that **ends** with a broken DataFrame expression raises when the notebook displays it, because the display needs the schema (`m2x.lazy.bad_then_filter`, `m2x.wait.repr_bad`). Lessons therefore assign every transformation to a variable, and the lazy-line quiz never puts `groupBy`/`[]` after a broken step (`failLine` refuses that case).
  - Taught as: "Spark builds a plan and checks most names only when an action runs. A few commands look at the column list straight away."
- **Group order.** Without `orderBy`, groups print in Spark's hash order (41, 7, 97, 75, 33, 74); the engine reproduces it. Without a tie-break, tied zones may print in any order: the real runs gave 41, 33, 74 (`m2.groupby_count_desc`, `m2x.lazy.trips2_show`). Lessons always say "not guaranteed" and add `"PULocationID"` as the tie-break.
- **freqItems support.** On taxi12 the module uses 0.3 (truth); the notebook's 0.01 on 12 rows would keep every zone. freqItems is approximate (false positives 33 and 74 at 0.3).
- **Tracebacks** are trimmed per blueprint §4 (your frame + `...` + final line). On display only the first plan line is kept (fn `firstPlanOnly`, used by `receipt`, `planView`, `errorZoo`, `realCell({plan: 1})` and `tracebackLineQ`; `REAL` keeps every plan line so `realMatch` stays byte-exact). The application's typo-waits cell keeps all four plan lines because its decision needs the `'Aggregate` line. Databricks is said to *usually* print `File <command-…>, line N` and *may* print `AnalysisException:` without the module path (not verified on Databricks; hedged in the read-the-receipt Callout titled "On Databricks (not checked here)", the glossary and the quiz). The 96-line receipt length is our local run's (its paths are a Windows venv), so the lessons say "in our local run … yours will differ". Plan attribute ids (`#276`) vary per run.
- **The receipt chips** (scene read-the-receipt) are ten real lines of the 96-line untrimmed traceback of `m2.lazy.select_typo.show`; local install paths are shortened to `…\pyspark\`.
- **explain()** output is open-source Spark 4.0.1 (`FileScan csv`); Databricks serverless may print different operator names (the shopping-list scene says so). The scene glosses `FileScan`, the two `HashAggregate` lines, `Exchange` and `Sort` in plain words. The atScale numbers and plan come from a local open-source Spark 4.0.1 run on the same three files (`m2x.full.*`), not from Databricks, and atScale says so. Plan locations are assumed to read `dbfs:/Volumes/...` on Databricks.
- **BASE** = `/Volumes/workspace/default/bdcc`; lesson file `BASE/lessons/taxi12.csv`.
- **Databricks-only behaviour** (the Assistant, menus) is described in words, never as output.
- **Engine use.** The engine throws at the call with a bad name (eager); lessons place errors where Spark Connect raises them (fns `planView`, `lazyCode`, `failLine`). Computed aggregates are always aliased.

- **Learner-facing references (2026-10-06 review, learner review X10).** Lessons, quiz, application, glossary and example sources never cite cell numbers; they name the course notebook's session and section heading, e.g. the notebook's "Session 3 › Grouping, counting and sorting" section. Headings and the ported cells under them (0-based): Session 3 intro 66–67; "Imports: borrowing tools" 68–71; "Choosing columns with `select`" 72–76; "Frequent items" 77–85 (81 = original 63, 85 = original 64); "Grouping, counting and sorting" 86–92 (87 = original 66, 91 = original 68); "Filtering rows" 93–98 (94 = original 73); "Wrapping a chain in a function" 99–100, with "Broken on purpose: the missing `return`" 101–104; "Broken on purpose: the wildcard import" 105–108; "Broken on purpose: `and` between conditions" 109–112; "Discovery: find a function nobody taught you" 113–118; "Session 3 check" 119. Session 4 intro 120–121; "Transformations, actions and the plan" 122–125 (123 = original 98); "Broken on purpose: a typo that waits" 126–129; "Databricks shows errors slightly differently" 130–133; "The four errors you will meet most" › "Broken on purpose: a `TypeError`" 134–137; "Your inspection toolkit" 138–139; "Asking the Databricks Assistant" and "Discovery: other ways to filter" 140–143; "Session 4 check" 144. Cell numbers stay in this file and in logic.js's shared engine only.
- **Lesson multiple choice is not shuffled by the site** (learner review X1), so the correct option's position is set by hand: over the 10 option predicts and 6 application decisions it sits 4 times at each of positions 1–4 (0-based 0–3), in no fixed pattern. Quiz-bank mcq templates are shuffled by the site and keep their authored order.

## Errata
- Cells 63, 64 and 66: `explode` is imported three times and `desc` only in cell 66, so later cells (Problem 1, cells 91–92) silently depend on cell 66 having run. The module teaches importing once at the top, preferably `functions as F`.
- Cells 68 and 69: `trips.total_amount.cast("float")` narrows a column that is already `double`, so sums show float artifacts (cell 68 prints `6731878.54189492`; on taxi12 `86.25000095367432` instead of `86.25`, `m2.withcolumn_cast_sum`).
- Cell 98: uses `desc` imported back in cell 66; run on its own it raises NameError. The ported cell 123 writes `F.desc`.
- Cell 66: `orderBy(desc("count"))` has no tie-break, so tied zones can swap between runs (on taxi12 zones 33, 41 and 74 tie).
- Cell 97: describes `explain` as "the directed acyclic graph (DAG) corresponding to an RDD or data frame". RDDs are cut from the course and "DAG" is not needed; the module calls it the plan.

## Beyond the notebook
- New broken-on-purpose cells with real errors: wildcard import clash, Python `and`, missing `return`, a typo that waits for an action, `"total_amount" > 1000`; plus the eager/lazy table — they make the "fix your own errors" goal concrete.
- `def`/`return` (needed for the graded problems in module spark-df-formats), the tie-break habit, the debugging recipe and the inspection toolkit.
- Discovery tasks with `dir`, `help` and the online docs; how to ask the Databricks Assistant a good question.
- taxi12 lessons and generators drawn from the twelve real trips, so every number can be checked by hand.
- The application "Fix a teammate's notebook" (real runs `m2x.app.*`, `m2x.app2.*`, `m2x.fixed.*`, `m2x.fixed2.*`, `m2x.full.*`). Bea's notebook uses `agg(mean(...).alias(...))`, which the notebook teaches only in Session 5. The typo-waits cell introduces it explicitly as Bea's own discovery, made the Session 3 way (`dir`, `help`), with every new word glossed in plain words (`agg` = one summary per group, `mean` = the average, the values added up and divided by how many there are, `alias` = names the result), and a Callout of kind `beyond`; switch-to-f then shows the real `dir(F)` search for "mean". The atScale listing that counts the trips per zone (`F.count` inside `agg`) is also beyond Sessions 3-4 and says so in its title. The connections note no longer maps `best_zones` onto a graded problem.

## Skill map
- imports: modules, `import`, the three styles, `F`, `type(F)`.
- builtin-clash: built-in functions, wildcard import, shadowing, `from builtins import ...`.
- method-chain: methods, chains in parentheses, reading a chain station by station, GroupedData, cell 63 chain.
- select-filter: `select`, conditions, `filter`/`where`, `&` `|` `~`, parentheses, the `and` error.
- group-order: `groupBy().count()`, `orderBy`, `F.desc`, tie-breaks, `cast` artifacts.
- functions-def: `def`, parameters, `return`, `None`, helper variables inside a function.
- lazy-eval: transformation, action, lazy evaluation, plan, `explain()`, Spark Connect, which commands check names at once, case-insensitive names.
- tracebacks: traceback, cell frame, last line, error class, "Did you mean", plan line, Databricks decoration.
- error-types: AnalysisException, NameError, TypeError, silent null, schema, the first check for each.
- find-help: `dir`, `help`, docs pages, `where` alias, SQL strings, `date_trunc`, the Assistant.

## Lesson plan
Path order (as built): toolbox, two-sums, [import-styles], assembly-line, [group-count-order], filter-conditions, [filter-rows], read-a-chain, [chain-steps], wrap-in-function, [function-wrap], shopping-list, [lazy-plan], read-the-receipt, error-zoo, ask-for-help, [debug-recipe], application. Each glossary term is defined once, at the first beat whose stage shows it (glossary ids in brackets).

**Scenes** (intuition.yaml; every output on stage comes from a logic fn: engine-computed or copied from REAL)
1. `toolbox` (Session 3 opener: notebook and setup-notebook links, Databricks glossed, analogy "borrowing tools from a shared toolbox") — [imports]. Beats: the opener; the twelve trips [dataframe, row, column]; a fresh cell runs `desc("count")`, predict (options) [cell]; the real NameError [name-error]; Python's own tools, answers table from `importScope` [function, built-in-function, list]; modules and the toolbox picture with `as F` (answers hidden), predict numeric `round(4.567, 1)` → 4.6 [module, import]; the named style, Choice (no star option: the star is the next scene's surprise) bound to `style`, when `imp.descWorks == true`.
2. `two-sums` (Session 3 broken cell 1) — [builtin-clash]. Code + real output via `clashCell`; predict (options) after the star import → real AssertionError [wildcard-import]; when `call == 'max' and star == true` → real TypeError [type-error]; the fix (real `m2x.app.builtins_back`: `4.6 7 6`); practice `clash-mcq` (about `sum`) with the clash cell and pickers hidden, so it is answered from memory.
3. `assembly-line` (analogy: an assembly line) — [group-order]. `stationView` + Slider [method], [method-chain]; when `upTo == 2` → GroupedData [grouped-data] (the Slider stops at station 2, so the counts cannot be read off before the predict); predict numeric zone 7 → 4, with the trips' zones on stage and the Slider hidden (explain = `zoneCount` sum); count-along StepPlayer `tallyWalk` + `tallySheet` (patch `tallyUpTo`), event done; `show()` [action]; aha: the real order of the tied zones without a tie-break (`sortView`: 41, 33, 74); predict (options) second row with the tie-break → 33 (the sort Choice appears only after it; the tally walk's last label no longer gives the tie-break order); [tie-break], when `order == 'descTie'`; practice `group-count-numeric`.
4. `filter-conditions` (Session 3 broken cell 2) — [select-filter]. [condition] (with `F.col`, `trips.fare_amount` and `trips["fare_amount"]` as three ways to name a column); predict numeric fare > 10 → 7; count-along StepPlayer `filterWalk` + `filterSheet` (patch `fUpTo`), event done; real count 7; Choice of conditions (`filterView`, the flag column shown for `~`; `==` and `>=` glossed), when `cond == 'fareTip'`; second count-along `filterWalk` on `fareTip` (`&`), event done; predict (options) Python `and` (not in the Choice, so not spoiled) → real PySparkValueError, `bool` glossed; fix with `&`; practice `filter-and-numeric`.
5. `read-a-chain` — [method-chain]. Slider k over `chainPrefix` (real `m2.chain5.*`), capped at k = 2 (state `kMax`) and hidden during the two predicts; when k == 2; predict (options) k = 3 → real GroupedData AttributeError (line 5) [attribute-error]; predict numeric k = 4 → 5 rows, with station 2's table back on stage; when k == 5 (cap lifted); reflect (why one station at a time); the cell 63 chain's new stations (`freqItems`, `withColumn`, `explode`, `drop`) on the real `m2.freqitems.step1`/`step2` outputs, preparing section chain-steps.
6. `wrap-in-function` (Session 3 broken cell 3, then Session 3's discovery task) — [functions-def]. `wrapCell`; predict (options) without `return` → real NoneType AttributeError [none]; when `withReturn == true`; helper variables (code only, no output) [variable], reflect (why the error appears at `.show()`); discovery: `dir(F)` "hour" (the list comprehension glossed), `helpView` Choice, when `topic == 'helpDateTrunc'`; predict (options) which call rounds a pickup time down to its hour (apply the signature; the solved cell stays hidden until after it); the solved discovery with `.alias` (`dateTruncView`); reflect (why the first search missed). The scene keeps skills [functions-def] so that section debug-recipe stays after ask-for-help on the Path.
7. `shopping-list` (Session 4 opener: notebook link, analogy "a shopping list") — [lazy-eval]. [transformation]; real `explain()` (`m2x.lazy.explain_cell98`) [lazy-evaluation, plan]; its words glossed (FileScan, HashAggregate, Exchange, Sort); [spark-connect] (serverless glossed; "in our Spark Connect runs"); the read line glossed (`BASE`, f-string, `header`, `inferSchema`), predict (options) `select("PULocatonID")` → no error; StepPlayer `lazyWalk` + `planView` (patch `planUpTo`), event done (Session 4 broken cell: real AnalysisException at `pu.show()`) [analysis-exception], the Did-you-mean fix; names ignore case; DropBins `eagerBins` (waits vs raises, from real runs), event solved; practice `lazy-line-numeric`.
8. `read-the-receipt` (analogy: the long receipt) — [tracebacks]. [traceback] ("in our local run … 96 lines; yours will differ"); DropBins of ten real lines (`receipt`), event solved, with the trimmed receipt hidden until the sort is done (JVM spelled out); the trimmed receipt (`...` explained), read from the bottom: the last line, the error's name, the error class and the Did-you-mean list; your frame [frame] (`tracebackParts`); predict numeric on `m2x.lazy.multiline` → line 4; the plan, last step on top, and the line that holds the misspelled name; Databricks decoration Callout (hedged); practice `traceback-line-numeric`; reflect (reading order: last line first, then your frame, as in the application, the debug-order template and the cheat sheet).
9. `error-zoo` (Session 4 broken cell 2) — [error-types]. Choice over `errorZoo` (hidden until the fourth kind, so the TypeError predict is not spoiled); NameError and its first check; predict (options) `"total_amount" > 1000` → real TypeError; the schema with the INT flag, output hidden, predict (options) what `show()` prints in the flag column → NULL in every row [schema]; the real output [silent-null] and the Choice; predict numeric rows of `groupBy(flag).count()` → 1, then the real `m1.ddl_int.groupby_flag` output and the inspection-toolkit Callout (printSchema, dtypes, show(5), columns, count, limit(10).toPandas()); practice `error-match`.
10. `ask-for-help` — [find-help]. Session 4 discovery: the real trimmed `help(trips.filter)`; the SQL string form (SQL spelled out at first use), predict numeric `filter("total_amount > 30").count()` → 3, with each trip's total in a side Matrix; `where` as an alias (another name), Choice (revealed only after the predict), when `topic == 'whereSql'`; reflect (why read the Parameters part before guessing); the Assistant (AI spelled out, described in words, tip Callout); reflect (write the Assistant question).

Totals: 10 scenes, 83 beats; predict in every scene (17 in all, 10 with options); when/event in 9 of 10 (10 when, 6 event); practice 6; reflect 6; 30 terms defined (toolbox 10, two-sums 2, assembly-line 5, filter-conditions 1, read-a-chain 1, wrap-in-function 2, shopping-list 5, read-the-receipt 2, error-zoo 2). Count-alongs: `tallyWalk`, `filterWalk` (fare > 10, then fare > 10 & tip > 0), `lazyWalk`. Aha: the tie-break (real order of tied zones) and errors appearing at the action.

**Sections** (math-code.yaml; code = ported notebook cells on the twelve trips, ≤ 15 new lines; every trace step has ops on the live widgets)
- `import-styles` [imports, builtin-clash] — ported cells 69, 71, 106 (14 lines); extraCode ported 108 (anchor `fix`); a `# next cell` comment marks where the notebook would start a new cell; live Matrix `names` (what round/max/sum/desc/F mean); trace `importCode` (10 steps; anchors builtin, import-f, fdesc, star, clash, fix). tryIt: clash-why-mcq, code-import-f, import-match.
- `group-count-order` [group-order] — ported cells 87 and 89 (original 66); step 1 glosses `groupby` and `trips["PULocationID"]`; extraCode ported 91 (original 68) with anchor `cast` and a sixth step that teaches `withColumn` and `cast`; live `trips`, `tally` and the show text; trace `groupCountCode` with `n: 5` (15 steps; anchors group, count, order, show); count(z) as a sum of 0/1 terms (`zoneCount`, state `zone`); full-quarter top zone from `q4facts`; errata cells 66 and 68. tryIt: top-zone-numeric, code-tiebreak, group-hand.
- `filter-rows` [select-filter] — ported cells 94, 98, 112 (112 written one condition per line); extraCode ported 110 (broken `and`); state x, y; trace `filterCode` (25 steps; anchors fare, tip, count). tryIt: filter-count-numeric, filter-or-numeric, code-and-fix.
- `chain-steps` [method-chain] — ported cell 81 (original 63) at support 0.3; extraCode ported 83 and 85; live `trips` and `freq`; trace `freqChainCode` (5 steps; anchors freq, explode, drop, show; support = count/n, zones 33 and 74 are approximate extras); errata repeated imports. tryIt: chain-rows-numeric, chain-order, chain-hand.
- `function-wrap` [functions-def] — ported cell 100; extraCode ported 102; live `trips` and `result`; trace `functionCode` (4 steps; anchors def, call, ret). tryIt: function-rows-numeric, code-return, none-mcq.
- `lazy-plan` [lazy-eval] — ported cells 121-129 on the lesson file; extraCode ported 131 and 133; live `vars` (each variable's plan) and the real `explain()` text; trace `lazyCode` (6 steps; anchors read, plan, explain, select, type, action); `toPandas()`/`first()` glossed; errata cells 97 and 98; examTip "the misspelled name sits in the line that raised or above it" (also true for schema look-ups such as `columns` and `printSchema()`, `m2x.wait.printSchema_bad`, `m2x.lazy.bad_columns`). tryIt: lazy-mcq, eager-mcq, code-typo-fix (the Session 4 broken cell's fix step; `action-multi` stays in the bank).
- `debug-recipe` (title "Four debugging steps") [tracebacks, error-types, find-help] — ported cells 135-143; live `types` (dtypes) and `trips` (total_amount); trace `debugCode` (6 steps; anchors broken, inspect, fix, sql). tryIt: traceback-part-multi, code-typeerror-fix, debug-order.

**Application** (application.yaml) — case `fix-teammate`, "Fix a teammate's notebook": Bea asks which pickup zone has the best average tip among the trips with a tip and a fare above 5 dollars, on taxi12. The cells follow the real session in order (cell numbers as the errors print them):
- `the-notebook` (cell 1: read + wildcard import; trips Matrix);
- `and-trap` (cell 2, real PySparkValueError; mcq: which line replaces it **and** how many trips it keeps, counted from cell 1's table: 6, not the 7 tipped trips);
- `typo-waits` (cells 4-5: `agg(mean("tip_amont"))` waits, `show()` raises; beyond Callout on `agg`; mcq: where is the mistake);
- `round-clash` (cell 7, bare AssertionError; mcq: why);
- `missing-return` (cell 8, NoneType error; mcq: where the fix goes **and** how many rows line 4 then prints: 5 zones, not 6 trips);
- `switch-to-f` (fresh notebook, `dir(F)` for "mean"; mcq: which names need `F.`);
- `fixed-notebook` (the real fixed run; live Slider for the fare cut-off through `bestZones`, kept-trips Matrix, trips per zone; mcq: is "zone 7 tips best" a finding?);
- `ask-well` (open: rewrite Bea's Assistant question).

8 cells, 7 decisions (6 mcq, 1 open). atScale: the same function on the full quarter (real `m2x.full.*`: the plan, 236 zones, tiny zones on top, the ranking with at least 100 tipped trips), two listings. tradeoffs: wildcard vs named vs `F` imports. connections: spark-df-basics (notebook and cheat sheet links), spark-df-formats. explainBack with 6 rubric points.

**logic.js map** (fn → use)
- Display: `tripsView` (Matrix cells in show() text), `realCell({key, plan})` (any real cell: code, text-fenced output, error class; `plan: 1` keeps one plan line), `firstPlanOnly` (internal), `datasetCheck`, `dtypesView`.
- Application: `bestZones({minFare})` (the fixed notebook at any fare cut-off: code, show() text, kept-trips Matrix, trips per zone, and `topMath`/`secondMath`, the arithmetic behind the top two averages that the decision model quotes), plus `realCell` and `tracebackParts`.
- Scenes: `importScope`, `clashCell`, `stationView`, `tallySheet` + `tallyWalk` (roles trips, tally; patches tallyUpTo), `zoneCount`, `sortView` (also the printed order of the tied zones), `filterView`, `filterSheet` + `filterWalk` (role trips; patches fUpTo), `chainPrefix`, `wrapCell`, `planView` + `lazyWalk` (role cells; patches planUpTo), `eagerBins`, `failLine`, `receipt`, `tracebackParts`, `errorZoo`, `helpView` (also the manual's signature line), `dateTruncView`.
- Math & Code traces: `importCode` (role names), `groupCountCode` (roles trips, tally), `filterCode` (role trips), `freqChainCode` (roles trips, freq), `functionCode` (roles trips, result), `lazyCode` (role vars), `debugCode` (roles types, trips).
- Checks: `realMatch({key})`. Every walk and trace fn has an example (its step count and final result).
- Generators: filterCountQ, filterAndQ, filterOrQ, groupCountQ, groupRowsQ, topZoneQ, chainRowsQ, functionRowsQ, lazyLineQ, tracebackLineQ (pool: `m2.chain5.step3`, `m2.def_no_return`, `m2x.lazy.multiline`, `m2x.wait.groupby_typo_assign`; no `agg` code before the application), nullGroupQ, chainHandQ, groupHandQ, orNotQ (`|` with `~`), debugChainQ (five-cell notebook: where the misspelling raises, then the fixed result), shareQ (Bea's share line on fresh trips; k is 10 or 11 so JS rounding equals Python's `round(x, 2)`).

## Session checks
- Session 3 check (ported cell 119): `clash-why-mcq` (why `round` fails after `import *`, how `F.` prevents it), `code-and-fix` (fix the `and` line), `code-tiebreak` (fix the order of tied zones). The prompts no longer carry a "Session N check" label (the other modules' check templates have none); this mapping is the record.
- Session 4 check (ported cell 144): `lazy-mcq` (why `select("PULocatonID")` runs and where the error appears), `traceback-part-multi` (the two parts of a traceback to read first), `code-typeerror-fix` (two correct versions of `filter("total_amount" > 1000)`).

## Revision 2026-12-01 (v1.4.0, exam audit)
Audit of every learner-visible claim against the original notebook (cells 53–74 and the `explain` cells) and real Spark, before the 2026-12-04 final exam.

**Cell numbers.** The original notebook now holds the Problem 1 timing table and its answer as cells 95–96. The `explain` markdown and code cells cited above as "original 97–98" are therefore now **cells 99–100**; cell 97 is "End of section for Problem 1" and cell 98 is "## Persistence". Read every "original 97/98" above as 99/100 (errata "Cell 97" → 99, "Cell 98" → 100). The content is unchanged, and learner-facing text cites headings only, so nothing learner-visible moves.

**New real runs.** Runtime: PySpark 4.0.5, **classic** Spark (not Spark Connect), `local[4]`, ANSI on, OpenJDK 17, Linux (WSL), shared recording harness, 2026-12-01. Probes `u11/probe1` and `u11/probe3` are scratch files outside the repo; taxi12 was rebuilt byte for byte from the module's CSV. The 4.0.1 Spark Connect outputs in `REAL` are unchanged. No new output text was pasted: the results are described in words.
- On classic Spark a misspelled name raises **on the transformation's own line**. `trips.select("PULocatonID")`, `trips.filter(F.col("fare_amt") > 10)`, `trips.orderBy("fare_amt")`, `trips.withColumn("double_fare", F.col("fare_amt") * 2)` and `trips["PULocatonID"]` each raised `AnalysisException [UNRESOLVED_COLUMN.WITH_SUGGESTION]` on line 1, with the same "Did you mean" lists. The failing `select` ran 0 jobs: a name check, with no data read.
- `trips.groupBy("PULocatonID")` did **not** raise on its own line on classic; the next line, `.count()`, did.
- Case-insensitive names hold on classic too: `select("PULocationId").show(3)` prints a `PULocationId` header.

**Fix.** The module taught the Spark Connect timing (most names checked at the action; `groupBy`, `[]` and `.` at once) partly as a general Spark fact. On classic Spark (the original lab's `.master("local[*]")`, and a likely frame for exam questions) that timing is reversed, both for `select`/`filter`/`orderBy` and for `groupBy`. Lazy evaluation of the *work* holds on both. Changes:
- Scene `shopping-list`: the closing rule beat now says "On Spark Connect…" and adds the classic contrast from the real run; the takeaway is hedged. The beat count stays at 10.
- Section `lazy-plan`: step 2 narration hedged; a new pitfall on the classic timing; the examTip names both.
- Glossary: `lazy-evaluation` gains a `long` ("lazy is about running, not checking"); the `spark-connect` long adds the classic contrast.
- Quiz prompts now name Spark Connect or the Databricks notebook: `lazy-mcq` (and both variants), `lazy-order`, `lazy-line-numeric`, `eager-mcq` (its explanation adds the classic reversal), `lazy-two-tier` (its feedback names classic), `lazy-explain` (model and checklist) and `debug-chain-hand`. Their answers are unchanged and right for Spark Connect.
- New template `classic-vs-connect-mcq` (its variant asks which line raises on classic).
- The application explainBack rubric line on `tip_amont` is hedged to Spark Connect.
- `and-find-error`: "₱500" → "a fare over 500 dollars", because the taxi data is in US dollars everywhere else.

**Checked and correct (no change).** Imports and the wildcard clash (the round/max/sum errors), the select and describe outputs, freqItems support and the explode chain, groupBy counts and hash order, tie-break orders, cast-to-float artifacts, the filter counts (7, 5, 6, 3), `&`/`|`/`~` and the `and` error, the GroupedData error, the missing `return`, traceback reading, the error zoo, `dir`/`help`/`where`/`date_trunc`, and the application numbers. The three misconception lints (`top-zone-numeric`, `lazy-line-numeric`, `debug-chain-hand`) predate this audit. The answer is checked first, so no answer is graded wrong; they are left for a generator pass.

**Lesson multiple choice.** No predict gate or application decision was added or reordered, so the position spread is unchanged.

## Revision 2026-12-01 (v1.5.0, mock exam)
`exam.yaml`, "Final mock: filters, groups, imports and errors" (40 min, 47 points), for the mixed BDCC final. There is
no `coding` section, because the browser cannot run PySpark.
- **One draw.** `examData(rng)` (logic.js) picks 7 to 9 of the twelve trips and a fare cut-off `x` from their fares, and
  redraws until:
  - `>` and `>=` differ, and `>`, `&` and `|` give three different counts;
  - the busiest zones tie, so the tie-break decides row 1;
  - some, but not all, zones have at least 2 trips.

  It then picks one misspelling (in `groupBy`, `orderBy` or `filter`) in a fixed six-cell notebook: read, `groupBy`,
  `.count()`, `orderBy`, `filter(F.col("count") >= 2)`, `show()`. `storyKey` = row indices + `x` + typo kind. The story
  and the three case templates use the one generator `examQ`.
- **Where the typo raises.**
  - Spark Connect: the existing `failLine` model, built from the real Spark 4.0.1 Connect runs (`m2x.wait.*`). A
    `groupBy` typo raises on its line (cell 2); an `orderBy` or `filter` typo raises at `show()` (cell 6). The notebook
    avoids the unmodelled cases (a `groupBy` or `[]` after a broken plan).
  - Classic Spark: the new `classicFailLine`, from real runs on this exact notebook (PySpark 4.0.5 classic,
    `u11/probe4`). A `groupBy` typo raises at `.count()` (cell 3); `orderBy` and `filter` typos raise on their own lines
    (cells 4 and 5).
  - The two lines always differ.
  - A local Spark Connect session could not be started in the shared runtime (grpcio is not installed, and installing
    it was not permitted), so the Connect answers rest on the recorded 4.0.1 runs.
- **Counts and tables** come from the shared engine (`dfFilter`, `sortCounts`, `dfShowBlock`), the same engine that
  reproduces the real 4.0.1 outputs (84 examples).
- **Problems.**
  - p1 `exam-d1-filter`: `>`, `&`, `|`, and the `and` error.
  - p2 `exam-d2-group`: number of rows, a zone's count, the tie-broken first row, and why ties need a second key.
  - p3 `exam-d3-typo`: Spark Connect line, classic line, and rows after the fix.
  - p4:
    - `exam-d4-imports` (static hand-calc, classic: `from builtins import round` before the star import is undone by
      it; cell 3 fails, cell 5 prints 4.6, cell 6's `max` fails; real runs, probe4);
    - `exam-d4-classic-round` (classic: `PySparkTypeError [NOT_COLUMN_OR_STR]`, against Connect's bare
      `AssertionError`, recorded in `m2.wildcard.round`);
    - `classic-vs-connect-mcq`;
    - `exam-d4-identify` (code-fill: `desc`, `where`, `explain`).
- **Runtime labels.** Every prompt opens with its runtime; `exam-d3-typo` asks for both runtimes.
- **Hand-checked, seed 1.** Trips 1, 4, 5, 9, 10, 11, 12, x = 4: `>` 6, `>=` 7, `&` 3, `|` 7. Zones 7 and 74 tie at 2,
  and the tie-break puts zone 7 first. The `orderBy` typo raises at cell 6 on Connect and at cell 4 on classic; 2 busy
  zones.
- **Shared baseline.** `apps/server/test/baseline/host-outputs.json` pins every generator's digest, so the new `examQ`
  fails `hostEquivalence` until the baseline is re-recorded. Every generator that existed before still matches it
  exactly (checked).
