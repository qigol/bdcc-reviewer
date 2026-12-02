# Source notes — Spark DataFrames I: Notebooks, Reading Data and Schemas

## Source
- File: `Spark DataFrame API.ipynb` (lab notebook, 171 cells) | Sessions: 1–2 | Date: 2026-10-05 | Cells used: original 0–52 (Sessions 1–2 of the six-session plan).
- Ported notebook: `spark-dataframes-free-edition.ipynb` (Databricks Free Edition, serverless, Spark Connect). Sessions 1–2 are its cells 0–65. Below, "cell N" is the **original** notebook's 0-based cell index and "ported cell N" is the Free Edition notebook's index.
- Real outputs: Real Spark 4.0.1 runs (harness) — local Spark Connect, `local[4]`, ANSI mode on, session time zone UTC, case-insensitive names — on a mirror of the learner's volume:
  - `truth.json` entries `m1.*` (lesson file), `full.csv.*`, `full.csv_infer.*`, `full.ddl_*` (full Q4 2017 data);
  - the executed ported notebook (`spark-dataframes-free-edition.executed.ipynb`, cells 9–63);
  - two probes of the 2026-10-06 review pass: `fix_m1/probe_fix.json` (partial or out-of-order schema strings fill the wrong columns by position; a read of a missing path returns at once and `.columns` raises `[PATH_NOT_FOUND]`; the `count()` plan `partial_count` → `Exchange SinglePartition` → `count`; `show(3, truncate=5)`; `String` accepted as a DDL type; FAILFAST `count()` 12 then `show()` error) and `fix_m1/probe_ff3.json` (the fail-loudly scene's three cells, read / `count()` / `show()`, in a fresh session for FAILFAST and PERMISSIVE);
  - three probes run for this module: `m1/probe_m1.json` (every column read as INT, DOUBLE or TIMESTAMP; `count()` without a header), `m1/probe_order.json` (four run orders of the cells `BASE = ...`, `trips = spark.read.csv(...)`, `trips.show()`) and `m1/probe_app.json` (`m1/probe_app.py`, for the application: on the full data, `describe("fare_amount", "PULocationID", "lpep_pickup_datetime")` on the inferSchema read, pickups before 2017-10-01 (94) and on or after 2018-01-01 (127), fares < 0 (6,523) and > 1000 (5); the ported cell 48 schema with `mode="FAILFAST"`: printSchema, `count()` 2,705,926, `describe("fare_amount", "PULocationID")` (FLOAT mean 12.018858043372008), `Y` count 3,650, `describe().show()` and a full `noop` write, all without an error).
- Lesson data: `taxi12` = 12 real green-taxi trips of 2 October 2017 (10 of 19 columns), file `BASE/lessons/taxi12.csv`; checked 1:1 against the TLC October file (`truth/lessons_check.json`). The setup notebook's Step 5b writes it (and M3's `gh8.jsonl`) byte for byte from `truth/`. Full data: 2,705,926 trips in three monthly CSV files under `BASE/nyctaxi/`.

## Concept inventory (session order)
Session 1 — Meet Spark and your first DataFrame
1. Apache Spark, cluster, driver, cluster manager, executors — cells 0–1 (ported cell 4) — the restaurant kitchen: driver = head chef, executors = line cooks, `spark` = waiter; on serverless the kitchen is already open and, with Spark Connect, in another building. For `count()` each executor task computes a partial count and one task (on an executor) adds them after an `Exchange SinglePartition`; the driver hands back the total (probe `count_plan`), so the lessons no longer say the driver adds the counts.
2. DataFrame API over RDDs; the SparkSession creates the context — cells 2–3 (ported cell 4).
3. `SparkSession.builder.getOrCreate()` without `.master("local[*]")` — cells 4–6 (ported cells 5–8); `type(spark)` shows a Spark Connect session (truth `m1.type_spark`).
4. Notebook, cell, variable, run order; NameError from a skipped cell — not in the original (ported cells 2, 3, 9, 10); real error `m1.nameerror_fresh`.
5. Reading CSV from a volume path with a glob, `sep`, `header` — cells 7–11 (ported cells 11–13). Without `header=True`: columns `_c0`…`_c9`, the names line is a data row (truth `m1.noheader.*`; `count()` = 13, probe).
6. `show()` is an action; `show(n)`, `truncate`, `vertical` — cells 14–18 (ported cells 14–16).
7. Rows have no fixed order; sort to fix it — cell 19 (ported cell 17). `monotonically_increasing_id` (cells 20–21) is cut.
8. `columns` is a list; `trips["VendorID"]` / `trips.VendorID` are Column objects, not data — cells 22–27 (ported cells 18–22).
9. `count()`; no `shape` — cells 43–44 (ported cells 22–24). Full data now 2,705,926 (cell 44 printed 2,706,150).
10. Discovery: `type()` on four objects; `help(trips.show)` → what `truncate` does with a number, `trips.show(3, truncate=5)` — ported cells 25–29 (truth `m1.type_*`, `m1.help_show`; probe `show_truncate5`). The vertical layout is taught one scene earlier, so the discovery targets something not yet taught.

Session 2 — What's inside? Schemas, types, inspection
11. `printSchema()`, data types (string, integer, double/float, timestamp), `nullable`; CSV columns are strings by default; `dtypes` — cells 28–30 (ported cells 33–37).
12. `inferSchema=True` costs an extra pass and picks the narrowest type that fits every value — cells 28, 37–38 (ported cells 49–52).
13. Explicit schema: StructType (cells 31–33, **cut**), DDL schema string (cells 34–36; ported cells 37–40).
14. The cell-35 schema declares `store_and_fwd_flag INT` → every flag NULL (silent null), `describe` count 0; comparing with `"Y"` raises `[CAST_INVALID_INPUT]` under ANSI mode; fix `STRING` → `Y` = 3,650 — ported cells 41–49.
15. Data-quality note: `payment_type`, `trip_type` declared STRING although they hold integers — cell 35 (ported cell 49).
16. `toPandas()` is an action that copies every row out of Spark into the notebook's own Python (the Spark Connect client builds the pandas frame; the notebook is not the driver); `limit(10)` first; rows cannot be picked by position — cells 39–42 (ported cells 52–53). `spark.conf.set(...arrow...)` (cell 41) and `createDataFrame(pdf)` (cells 46–48) are cut.
17. `summary()` and `describe()`: count, mean, stddev, min, max (+ 25/50/75%) — cells 49–52 (ported cells 54–58); dates are skipped.
18. Aha: on an all-string read, `min`/`max` compare text ("8.5" beats "34.5"; PULocationID max "99") while `mean`/`stddev` are still numeric — ported cells 59–60 (truth `m1.describe_fare_string`, `full.csv.describe_pu_string`).
19. Discovery: `help(spark.read.csv)` lists `mode` but sends readers to the online "Data Source Option" page; `mode="FAILFAST"` fails loudly — ported cells 60–64 (truth `m1.help_read_csv`, `m1.failfast.*`).

## Formulas (key code patterns and the few real formulas)
- Session: `spark = SparkSession.builder.getOrCreate()` — cells 4–5 (`.master("local[*]")` removed).
- Read: `trips = spark.read.csv(f"{BASE}/nyctaxi/green_tripdata_2017-1*.csv", sep=",", header=True)` — cell 10; lesson file `spark.read.csv(f"{BASE}/lessons/taxi12.csv", header=True)`.
- Look: `trips.show(n=20, truncate=True, vertical=False)`, `trips.columns`, `trips["VendorID"]`, `trips.count()`, `type(x)`, `help(x)` — cells 16, 18, 24, 26, 27, 44.
- Types: `trips.printSchema()`, `trips.dtypes`, `inferSchema=True` — cells 29, 37–38.
- DDL schema: `schema = """VendorID INT, ..., store_and_fwd_flag STRING, ..."""`, `spark.read.csv(path, header=True, schema=schema)` — cell 35 (flag fixed).
- Fail loudly: `spark.read.csv(..., schema=schema, mode="FAILFAST")` — beyond the notebook (Session 2 discovery).
- Summaries: `trips.summary().show()`, `trips.describe().toPandas()`, `trips.limit(10).toPandas()` — cells 42, 50–52.
- count: `\text{count} = \#\{i : x_i \ne \text{NULL}\}` (non-null values only).
- mean: `\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i` over the non-null values.
- sample standard deviation (Spark's `stddev` = `stddev_samp`): `s = \sqrt{\frac{\sum_{i=1}^{n}(x_i - \bar{x})^2}{n - 1}}`.

## Worked examples (real outputs the module relies on)
All are asserted in `examples.yaml`; texts are copied from the sources named there.
- Lesson file, all-string read: `show()` (12 rows, no footer; integers print `22`, `2`) — `m1.read_header.show` (→ string-read-show); `show(5)` — `m1.read_header.show5` (→ string-read-show5); `show(3, truncate=False, vertical=True)` — `m1.read_header.show3_vertical` (→ string-read-vertical); `show(3, truncate=5)` — probe `show_truncate5` (→ show-truncate5).
- No header: `show(3)` with `_c0`…`_c9` and the names line as a row; `columns`; `count()` = 13 — `m1.noheader.*`, probe (→ noheader-read).
- `columns`, `printSchema()` (all string), `dtypes` — `m1.columns`, `m1.printSchema_default`, `m1.dtypes_default` (→ string-read-columns-schema).
- inferSchema: integer / timestamp / string / double; `show()` now prints `22.0`, `2.0` — `m1.infer.*` (→ infer-read, infer-walk).
- DDL INT: printSchema `store_and_fwd_flag: integer`; `show()` NULL in all 12 rows; null count 12; groupBy → one NULL group of 12; `filter(... == "Y").count()` → real `[CAST_INVALID_INPUT]` traceback (`<cell 4>`) — `m1.ddl_int.*` (→ ddl-int-read, flag-int-check, cast-walk-flag).
- DDL STRING (fix): `Y` count 1 — `m1.ddl_string.*` (→ ddl-string-read, flag-string-check). Full data: 3,650 (`full.ddl_string.count_Y`); INT nulls 2,705,926 (`full.ddl_int.count_null`).
- FAILFAST: `count()` 12 (no error); `show()` → `[FAILED_READ_FILE.NO_HINT] ... taxi12.csv.` with `Caused by:` `MALFORMED_RECORD_IN_PARSING` and `For input string: "N"` — `m1.failfast.show` (→ failfast-check).
- describe: inferred fare count 12, mean 15.416666666666666, stddev 10.714971118048151, min 4.0, max 34.5 — `m1.infer.describe_fare` (→ describe-fare-infer, describe-walk-fare); text read: min `10.5`, max `8.5` — `m1.describe_fare_string` (→ describe-fare-string, describe-walk-fare-text); all columns — `m1.describe_all_string`, `m1.infer.describe_all`, `m1.infer.summary` (→ describe-all-string, describe-all-infer, summary-infer).
- toPandas: `limit(5)` on both reads — `m1.infer.limit5_toPandas`, `m1.limit5_toPandas_string` (→ topandas-infer, topandas-string).
- Python objects: `Column<'VendorID'>`, `DataFrame[VendorID: string]`, the five `type()` strings — `m1.column_bracket`, `m1.select_repr`, `m1.type_*` (→ type-of-*).
- Run order: fresh-session `trips.show()` → `NameError` (`<cell 1>`, caret under `trips`) — `m1.nameerror_fresh` (→ nameerror-fresh); orders base/read/show, read/base/show, base/show/read — probe (→ run-order-works, run-order-read-first, run-order-show-early).
- Wrong INT on decimals: fare_amount INT keeps 22, 4, 29, 12, 8, 8, 6, 31 and turns 11.5, 34.5, 8.5, 10.5 into NULL; describe count 8 — probe (→ cast-walk-fare-int; also drives the null-count and describe-null generators).
- Application (full data, examples `app-*`): `printSchema()` of the 19 columns for the text read (`full.csv.printSchema_default`), inferSchema (`full.csv_infer.printSchema`), the notebook's DDL schema (executed ported cell 40) and the fixed schema (probe); the flag tables (`full.ddl_int.groupby_flag`, `full.csv_infer.vendor_flag`) and describe counts (executed ported cell 44: 0; probe: 2,705,926); the FAILFAST traceback naming `green_tripdata_2017-10.csv` (executed ported cell 63); describe on the text read (executed ported cell 59) and on the inferSchema read (probe; Spark leaves the timestamp column out); 221 pickups outside the quarter and 6,523 negative fares (probe). Each fn rebuilds the text from `q4facts` values, and the example compares it byte for byte with the real output; the code shown is compared with the ported cells (12, 38, 50, 59, 63).
- Full data facts (dataset `q4facts`): 2,705,926 rows; vendor × flag counts 484,123 / 3,650 / 2,218,153 (`full.csv_infer.vendor_flag`, → vendor-flag-full); pickups from 2008-12-31 18:56:40 to 2018-03-26 16:00:22; 5 trips with `total_amount > 1000`; fare mean 12.018858043420222, stddev 10.500679661371395, min −400.09, max 6003.5 (executed ported cell 55); text-read fare min `-0.01`, max `99.5` (executed ported cell 59); PULocationID 1–265 vs text max `99`.

## Conventions & ambiguities
- **Engine.** All lesson output is computed live by the shared mini-DataFrame engine (pasted verbatim in `logic.js`), which reproduces Spark 4 `show()`, `printSchema()`, `describe()`, `toPandas()` and error texts byte for byte (60 examples; 498 engine checks). Nothing is typed by hand except texts copied from the real runs: two quiz prompts quote `m1.ddl_int.count_Y` (trimmed) and `m1.describe_fare_string` verbatim, and the describe-stats code types the 12 lesson fares (example describe-code-trace checks the list); the application's tradeoffs table, decision prompts and atScale code comments quote real numbers from `q4facts` / `m1/probe_app.json`; and the two `help()` excerpts in logic.js (`HELP`) are copied line by line from `m1.help_show` / `m1.help_read_csv` (examples `help-show-excerpt`, `help-csv-excerpt` rebuild them from truth.json). Outputs that only the engine computed (e.g. `show(3)` of the all-string read) are never labelled "real output"; that label is kept for truth-backed texts.
- **ANSI mode on** (Spark 4 default; assumed, not verified, on serverless). Learners are told that Spark 4 turns it on by default and that our run had it on; with it off the count would be a quiet 0. With the INT flag, `show()`, `describe()` and `groupBy` stay silent (NULL / count 0 / one NULL group), but comparing the column with `"Y"` raises `[CAST_INVALID_INPUT]`. Lessons teach the silent symptom with `show`/`describe` and mention the comparison error; they never claim the count is "quietly 0" on Databricks (that would be ANSI off).
- **PERMISSIVE CSV mode** (default): a field that does not parse as its declared type becomes NULL (`"N"` as INT, `"11.5"` as INT, `"2"` as TIMESTAMP — probe).
- **Case-insensitive column names** (`spark.sql.caseSensitive=false`): `select("PULocationId")` works. Typo lessons belong to Module 2 and use real misspellings.
- **Lazy vs eager.** With Spark Connect the read cell sends nothing and returns at once (probe: a missing path raises only at `.columns`). Spark reads the names line, or makes the extra `inferSchema` pass, when a later command first needs the schema (`columns`, `printSchema()`, `df[...]`, or the first action). `show()`, `count()`, `toPandas()`, `describe().show()` are actions. FAILFAST errors appear at `show()`, not at the read; `count()` returns 12 without parsing the flag. (Where a wrong column name raises is a Module 2 topic.)
- **Spark 4 prints `NULL`** (capitals) in `show()`; pandas shows `NaN`/`None`; Python reprs show `None`.
- **Paths.** `BASE = "/Volumes/workspace/default/bdcc"`. Error messages and file metadata show `dbfs:/Volumes/...` (mapped from the local mirror; assumed for Databricks, not verified).
- **Tracebacks** are trimmed per blueprint §4: the `<cell N>` frame (with Python 3.12's caret when printed), `  ...` for skipped frames and the final exception line. The three `== DataFrame ==` call-site lines of the `[CAST_INVALID_INPUT]` error are cut (they name `__eq__`, which the module never teaches). Cell numbers count the cells run in that session. Databricks prints `File <command-…>` instead (said in Module 2).
- **CSV text format.** The volume CSVs (and taxi12) write short numbers (`22`, `0`) where the 2017 TLC files wrote `22.00`/`.00`, so the all-string `show()` prints `22` and `0`; inferSchema prints `22.0`.
- **Spark's `stddev` is the sample standard deviation** (divides by n − 1); `count`, `mean` and `stddev` skip NULLs; `min`/`max` of a string column compare by code point.
- **Group order** of an unsorted `groupBy` is Spark's hash order (single file); only the INT-flag single NULL group and the sorted full-data vendor table are shown in this module.
- **Notebook cell numbers** in cited code follow the ported notebook's structure: each session starts with a cell that loads what it needs (ported cell 32 re-reads the all-string table for Session 2).
- **Learner-facing citations** (learner-review pass, 2026-10-06). Lessons, Math & Code, quiz, application and the examples' sources cite the course notebook by session and section heading, never by cell number; cell numbers live only in this file. Heading → ported cells: "Notebook basics" 2–3; "What is Spark?" and "The SparkSession: your waiter" 4–7; "Broken on purpose: run order" 8–10; "Reading CSV files" 11–12; "Displaying a DataFrame with `show`" 13–16; "DataFrame columns" 17–21; "Counting rows" 22–23; "Discovery: what kind of thing is it?" 24–29; "Column types" 33–36; "Giving Spark a schema" 37–44; "Broken on purpose: counting the "Y" trips" 45–48; "Letting Spark guess the types" 49–51; "Spark DataFrames and pandas" 52–53; "Summary statistics: `summary` and `describe`" 54–57; "Aha: summaries of text columns" 58–59; "Discovery: make Spark fail loudly" 60–64. The lessons' own "cell 1 / cell 2 / cell 3" labels (run-order and fail-loudly scenes) number the cells of that small example, as the real `<cell N>` traceback frames do.
- **Lesson multiple choice is not shuffled by the site** (predict gates, application decisions). Correct positions are spread by hand: 4 / 4 / 4 / 5 over positions 1–4 across the 17 lesson questions. Quiz-bank mcq/multi templates are shuffled by the site and keep their authored order.

## Errata
- Cells 32 and 35: `store_and_fwd_flag` is declared `IntegerType()` / `INT`, but the files hold the letters N and Y, so every flag reads as NULL (truth `m1.ddl_int.show`, `full.ddl_int.count_null` = 2,705,926). The notebook never shows it, because cell 37 re-reads the data with inferSchema before any `show()`. Should be STRING. Kept on purpose as the Session 2 broken cell; shown with an errata note in the `ddl-schema` section.
- Cells 32 and 35: `payment_type` and `trip_type` are declared STRING but hold integers (cell 38 infers integer; cell 50 shows numeric means 1.48 and 1.02). No nulls result; INT would fit better. Data-quality note only.
- Cell 3: "Spark DataFrames are created from a SparkSession and automatically creates a SparkContext" — the verb does not agree, and it is the SparkSession, not the DataFrame, that creates the context. On Spark Connect there is no SparkContext at all. The lessons say only that the session carries commands to Spark.
- Cell 11: "The default value of `header` is `None` ... different from the pandas default" — imprecise: PySpark's `None` means "not set", so Spark's default `false` applies (names line read as data, truth `m1.noheader.*`); pandas defaults to `header='infer'`.
- Cell 44 printed 2,706,150 rows; TLC's republished files give 2,705,926 (a data change, not an error in the notebook; stated in the lessons).

## Beyond the notebook
- Notebook basics (cell, variable, run order) and the real NameError of a skipped cell — the audience starts from zero (blueprint §5, Session 1 broken cell).
- `mode="FAILFAST"` and the "Data Source Option" docs page — Session 2 discovery task (blueprint §5, §8.3).
- The all-string `describe()` aha (text min/max) — blueprint §5 Session 2.
- Hand computation of count, mean and sample standard deviation on the 12 fares (solve-along).
- Wrong-INT reads of decimal columns (fare, tip, distance) as generator material — verified by a real run (probe).
- Full-data checks for the application: vendor × flag counts, the 2008/2018 pickup dates (94 + 127 trips outside the quarter), negative fares (6,523), the typed describe without the timestamp column, the fixed schema passing FAILFAST, FLOAT vs double means (real outputs, `m1/probe_app.json`). The TLC republication (224 fewer trips) is stated in ported cell 24.
- Assets: `assets/00-setup-data.ipynb` is identical to `SCRATCH/out/notebooks/00-setup-data.ipynb` (Step 5b, lesson files, added in the review pass and run with `nbrun.run_notebook` on an isolated copy of the volume mirror, `fix_m1/run_setup_iso.py`); `assets/spark-dataframes-free-edition.ipynb` started as a copy of `SCRATCH/out/notebooks/` and was edited in place in the review pass (markdown of cells 4, 10, 13, 19, 22, 26, 28, 30, 37, 39, 47, 49, 52, 60, 64, 65, 66, 130; comments of code cells 29 and 63; cell count and order unchanged), so the scratch copy and the solutions notebook lag behind it; `assets/spark-cheatsheet.md` (one page, all six sessions) quotes error lines from truth `m1.nameerror_fresh`, `m2.desc_without_import`, `m2.lazy.select_typo.show`, `m1.ddl_int.count_Y`, `m1.failfast.show`, `m2.wildcard.round`/`max`/`sum`, `m2.filter_str_gt`, `m2.filter_python_and`, `m2.chain5.step3`, `m2.def_no_return`, `m3.assert.len`, `m2.dir_F_hour`; `ATTRIBUTE_NOT_SUPPORTED` from `m2x/extra_truth.json` (`m2x.lazy.getattr_typo`) and `NOT_NUMERIC_COLUMNS` from `engine/probe/probe2.json` (`cast.sum_str`), both real runs; the lazy/eager table follows blueprint §8.5; the Assistant template follows ported cell 140. Error texts drop the `pyspark.errors.exceptions...` prefix; the `AssertionError` of `m3.assert.len` spans three lines in the real output.

## Skill map
- run-order: concepts 4 (cells, variables, run order, NameError, traceback); ported cells 2–3, 9–10.
- spark-session: concepts 1–3 (cluster, driver, executors, SparkSession, getOrCreate, Spark Connect).
- read-csv: concept 5 (CSV, volume, `spark.read.csv`, `header`, DataFrame, columns).
- show-inspect: concepts 6–7, 9 (show, vertical/truncate, actions, count, no row order).
- column-objects: concepts 8, 10 (`columns` list, Column object, `type()`, `help()`).
- schema-types: concepts 11–12, 18 (printSchema, data types, inferSchema, text min/max).
- ddl-schema: concepts 13–15, 19 (DDL schema string, declared types, FAILFAST).
- silent-nulls: concepts 14, 19 (null, cast, silent null, ANSI comparison error, FAILFAST).
- pandas-describe: concepts 16–18 (summary statistics, mean, standard deviation, toPandas, limit, driver memory).

## Lesson plan
Scenes (Intuition) in Path order; 9 scenes, 28 terms each `define`d once. Gates: P = predict, W = when, E = event, Pr = practice, R = reflect. The notebook download link (absolute `/api/modules/spark-df-basics/files/assets/spark-dataframes-free-edition.ipynb`) opens Session 1 (`kitchen` b1) and Session 2 (`all-strings` b1).

Session 1
1. `kitchen` — analogy: restaurant kitchen (Tree cluster → driver → executors, revealed by `expand`). b1 Databricks, notebook, setup link; b2 [cluster]; b3 [driver]; b4 [executor] + P (how one total comes back); b5 [sparksession] (Code, ported cell 5); b6 [spark-connect], serverless, real `type(spark)`; b7 E DropBins solved; b8 Pr `count-flow-order`.
2. `run-order` — broken cell. Code widget = the cells as run (`runCells`); b1 [cell]; b2 [variable]; b3 restart → P; b4 [traceback, name-error] + real NameError (Text, ```text); b5 [run-order] + W Choice of 4 orders (`r.ok`); b6 the read-first order fails twice (real); b7 Pr `run-order-numeric`.
3. `first-read` — b1 [csv] (raw lines; the setup notebook wrote the file); b2 [volume] + f-string; b3 [dataframe, row]; b4 [column] + panel of column meanings; b5 P (`_c0`); b6 W header off (`trips.count()` glossed); b7 W header back on (count 13 → 12); b8 Pr `header-count-numeric`.
4. `show-and-count` — b1 [action]; b2 W Slider n < 12 (footer); b3 P numeric `count()` = 12; b4 Readout 2,705,926 vs 2,706,150, no row order; b5 W vertical layout; b6 Pr `show-rows-numeric`.
5. `column-not-data` — b1 `columns` (command vs value); b2 P `Column<'VendorID'>`; b3 [column-object] (contrast with column); b4 E DropBins by `type()` (dropdown shows real `type()` output); b5 [parameter] + R discovery `help(trips.show)` → `truncate` as a number; b6 real help excerpt, signature syntax, real `show(3, truncate=5)`; b7 Pr `type-of-mcq`.

Session 2
6. `all-strings` — analogy: the printed form. b1 [schema]; b2 [data-type]; b3 P (`string`, schema still hidden); b4 reveal printSchema; b5 [infer-schema] + W; b6 E StepPlayer `inferWalk` on `inferSheet` (patches `inferUpTo`); b7 `22` → `22.0`; b8 Pr `infer-type-match`.
7. `ddl-schema` — broken cell. b1 [ddl-schema-string] + type words + P (which line is wrong); b2 P what `show()` prints in the flag column; b3 [null-value] (reveal NULLs); b4 [cast] + E `castWalk` (patches `castUpTo`); b5 [silent-null] (the clerk leaves the box blank); b6 P count of Y → error (ANSI hedged); b7 real `[CAST_INVALID_INPUT]` + W flag STRING; b8 R why a silent null is worse than an error; b9 E second `castWalk` on `fare_amount INT` (key `fareUpTo`: 11.5 → NULL, not 11); b10 Pr `null-count-numeric`.
8. `fail-loudly` (added in stage 2 so the Session 2 discovery task gets its own scene; skills [silent-nulls, ddl-schema]) — b1 R discovery `help(spark.read.csv)` → `mode`, Data Source Option page (model: 34 parameters, real signature text); b2 real help excerpt; b3 P which of three cells fails (read, `count()` 12, `show()`); b4 W PERMISSIVE → FAILFAST (real outputs, `<cell 3>`); b5 real `Caused by:` lines; b6 Pr `failfast-mcq`.
9. `describe-and-pandas` — aha scene. b1 [summary-statistics]; b2 P numeric mean 15.42 (contrast with `trips.count()`); b3 Σ named, [standard-deviation] + E `describeWalk` (bound to the read mode; patches `descUpTo`, Formula steps); b4 s and √ named, real `describe()`; b5 P text max "8.5"; b6 W text read (min "10.5", max "8.5"; the walk's last steps compare text); b7 dates 2008-12-31 / 2018-03-26 (real, `q4facts`); b8 [pandas] (`limit(5).toPandas()`, rows land in the notebook); b9 R `toPandas()` on 2.7 million rows; b10 Pr `stddev-hand`.

Sections (Math & Code), each placed after the first scene that covers its skills. Code = the ported notebook cells (BASE paths) with `# @a` anchors; live example on the lesson file; one trace step per executed line and per loop iteration, ops on the live widgets (highlight, mask, annotate):
- `get-session` — ported cells 3, 5, 7; trace `sessionCode` (4 steps, Matrix of the names Python knows, `mask` per line) — tryIt [code-getorcreate, getorcreate-mcq, nameerror-mcq].
- `read-csv` — ported cell 12; trace `readCode` (path, sep, header, assignment) — tryIt [header-count-numeric, code-read-csv].
- `show-count` — ported cells 14–23; trace `showCode` (6 lines) — tryIt [code-show-vertical, action-multi, column-object-mcq] (show-rows-numeric and type-of-mcq are practice gates in the scenes).
- `print-schema` — ported cells 34, 36, 50, 51; trace `inferCode` (2 lines + 10 columns + final schema); live Choice of the column for the last TeX step — tryIt [code-infer-schema, infer-cost-mcq].
- `ddl-schema` — ported cells 38–44 (30 lines); extraCode: ported cells 46 (broken), 48 (fix; the FAILFAST cell 63 is left to the fail-loudly scene and the application, so the section does not give the discovery away); trace `castCode` (2 schema lines + 12 casts + show + describe); live Choice INT/STRING; errata — tryIt [code-ddl-fix, silent-null-mcq, two-ways-multi] (null-count-numeric is the scene's practice gate).
- `describe-stats` — ported cells 55, 56, 59 plus 11 straight-line Python lines on the list of 12 fares (no `def`/`return`, which Module 2 teaches; examples check the typed list against the data); TeX count, mean, sample stddev (n − 1), text min/max; trace `describeCode` (29 steps) — tryIt [mean-numeric, stddev-hand, string-max-numeric].
- `limit-topandas` — ported cell 53, then the same two steps on two lines; trace `limitCode` — tryIt [code-limit-topandas, topandas-mcq, stats-match].

Application case `new-month-check` ("Is the new data safe to use?"), on the full data (dataset `q4facts`), 8 cells, each with a decision (5 mcq, 3 open): `land-the-file` (real NameError of a skipped read, then `count()` 2,705,926 vs 2,706,150; mcq), `check-the-schema` (Choice of read → computed `printSchema()` of 19 columns; mcq: which schema line damages data), `hunt-silent-nulls` (Choice INT/STRING → describe count, NULL flags, `Y` count or `[CAST_INVALID_INPUT]`, real flag tables; mcq), `make-it-loud` (ported cell 63 and its real FAILFAST error; mcq), `summarize-and-sanity-check` (Choice text/typed → real describe; mcq on odd fares), `bad-clock-dates` (2008/2018 pickups, 94 + 127 trips; open), `sample-for-report` (`limit(10).toPandas()`; mcq), `decide` (open). atScale: the check on Databricks Free Edition, asset links, read costs, two code blocks whose comments are real results (probe); tradeoffs: header-only vs inferSchema vs DDL schema string (7 rows, real numbers); connections to `spark-df-debugging` and `spark-df-formats`; explainBack with 6 rubric lines. The quiz templates `flag-share-hand` and `silent-null-debug-order` point to `hunt-silent-nulls`.

Logic fns: `readTaxi` (also `readCode`, `call`, `headerLines`, `matrix`), `rawCsv`, `describeTaxi`, `pandasTaxi`, `flagCheck` (also `code`, `yText`), `failfastCheck({mode})` (FAILFAST or PERMISSIVE), `helpExcerpt`, `runCells` (also `code`, `outputTitle`), `typeOf` (also `view`), `vendorFlagTable`, `taxiFromDataset`, `cellsNeeded`; walks `inferSheet`/`inferWalk` (roles: sheet; patches inferUpTo), `castSheet`/`castWalk` (roles: sheet; patches castUpTo), `describeSheet`/`describeWalk` (roles: sheet; patches descUpTo); Math & Code traces `sessionCode` (names), `readCode` (table), `showCode` (grid, facts), `inferCode` (types), `castCode` (cast, facts), `describeCode` (sheet, stats), `limitCode` (rows, facts). Application fns: `fullRead({mode})`, `fullFlag({flagType, facts})`, `fullFailfast()`, `fullDescribe({read, facts})`, `fullChecks({facts})`. Every walk and trace fn has an example (step count + results from truth), and every application fn has one (`app-*`).

Note: `00-setup-data.ipynb` Step 5b writes `BASE/lessons/taxi12.csv` and `BASE/lessons/gh8.jsonl` byte for byte from `truth/`, and its final check counts them (12 and 8), so every lesson-file cell runs in the learner's notebook too.

## Session checks
Three quiz templates per session, used as the facilitator guide's "Session N check" (they mirror the ported notebook's check questions, cells 30 and 65):
Wired as section `tryIt`: Session 1 check in `get-session` (nameerror-mcq) and `show-count` (action-multi, column-object-mcq); Session 2 check in `ddl-schema` (silent-null-mcq, two-ways-multi) and `limit-topandas` (topandas-mcq). The notebook's check cells (30, 65) point learners to these sections.
- Session 1 check: `nameerror-mcq` (after a restart, `trips.count()` alone), `column-object-mcq` (what `trips["VendorID"]` gives), `action-multi` (which commands make Spark do the work).
- Session 2 check: `two-ways-multi` (two ways to get number types), `silent-null-mcq` (NULL in every flag row, and why that is worse than an error), `topandas-mcq` (why `limit(10)` before `toPandas()`).

## Revision 2026-12-01 (v1.3.0, exam audit)
Audit of every learner-visible claim against the original notebook (cells 0–52) and real Spark, before the 2026-12-04 final exam.

**New real runs.** Runtime: PySpark 4.0.5, **classic** Spark (not Spark Connect), `local[4]`, ANSI on, OpenJDK 17, Linux (WSL), shared recording harness, 2026-12-01. Lessons label them "PySpark 4.0.5" or "classic" wherever they are used. The existing Spark 4.0.1 Spark Connect outputs are unchanged, and no output text was pasted from the new runs: results are described in words or in code comments. Probes (scratch, outside the repo): `u11/probe1` (taxi12 rebuilt byte for byte from `DF_TAXI12_CSV`), `u11/probe2`, `u11/probe3`.
- 4-column schema `"VendorID INT, PULocationID INT, fare_amount DOUBLE, store_and_fwd_flag INT"` on the 10-column lesson file: columns are filled by position, so `store_and_fwd_flag` holds the pickup zones (41, 97, 7, …), `PULocationID` and `fare_amount` are NULL, and `filter(isNotNull()).count()` = **12**, not 0.
- Full 10-column schema in file order (decimals DOUBLE): flag INT → `isNotNull` count 0; flag STRING → 12.
- A full StructType and the matching DDL string give equal schemas (`a.schema == b.schema` → True; printSchema identical; 12 NULL flags with INT).
- `spark.createDataFrame(pd.DataFrame({"a": [1, 4], "b": [2, 5], "c": [3, 6]})).show()` prints the 2-row a/b/c table of original cell 48.
- Classic read timing: `spark.read.csv(header=True)` runs 1 job in the read cell, `inferSchema=True` runs 2; `.columns` afterwards runs 0; a missing path raises `[PATH_NOT_FOUND]` on the read line. (On Spark Connect, the 4.0.1 runs, the read cell returns at once and reads nothing.)
- FAILFAST on classic: `count()` returns the row count, `show()` fails (same as Spark Connect).
- A text column with the value `"1,250"`: inferSchema keeps it `string`; the `describe` mean (172.0) skips it because it cannot be cast.

**Fixes (factual or ambiguous).**
- Quiz `schema-find-error`: the schema listed 4 of the 10 columns, so (real run above) the count was 12, not 0, and the item contradicted the module's own "by position" rule. It now uses the full 10-column schema in file order, and the filter uses `trips.store_and_fwd_flag.isNotNull()` (no `F`, which this module never imports). The prompt now says it counts trips whose flag holds a value, which removes the "flagged = Y" ambiguity, and the explanation gives the real counts (0, then 12).
- Quiz `transfer-describe` variant: min "1,250" → "1250". With a thousands comma, neither inferSchema nor a DOUBLE schema makes the value a number, so the keyed fix did not fix it.
- FAILFAST wording (fail-loudly takeaway, `failfast-mcq` explanation): "the first action" → "the first action that converts the values, such as `show()`", because the scene itself shows `count()` (an action) returning 12.
- Read timing is now stated as Spark Connect behaviour, with the classic contrast: math-code `read-csv` step and link, application atScale "What each read costs", `action-multi` feedback, `lazy-read-two-tier` feedback, and the fail-loudly predict explanation. "Reads no trips yet" holds on both; "reads nothing" holds only on Spark Connect.
- `toPandas()` and the driver: the lessons said only "with Spark Connect your notebook is not the driver". The original lab (cell 40) says the rows go to the driver, which is right for classic Spark, where the notebook's Python is the driver. Both are now stated (limit-topandas summary and step, glossary `pandas` long).
- Glossary: `csv`, `volume` and `parameter` still have no `related` links (3 pre-existing lints). They are left as they are because `apps/server/test/baseline/validate-reports.json` pins this module's lint list, and that shared file is outside this audit's scope. The two new terms are appended at the end of glossary.yaml for the same reason, so the pinned `terms[n]` paths stay valid. Proposed follow-up: link them and re-record the baseline.

**Notebook content that was missing (added).**
- Cell 1, the cluster manager (Standalone, YARN, Kubernetes): new term `cluster-manager`, defined in a new `kitchen` beat; quiz `cluster-manager-mcq` (its variant asks what `local[*]` means).
- Cells 5–6, local mode (`local[*]`: driver and executor work in one JVM, one thread per core): a second new `kitchen` beat and the `get-session` step 3 narration.
- Cells 11–13 and 19, partitions and why rows have no fixed order: new term `partition`, defined in a new `show-and-count` beat (the old beat was split so each stays under 60 words); `show-count` pitfall; quiz `partition-order-mcq`. `rdd.getNumPartitions()` itself stays cut (Spark Connect has no RDD API).
- Cells 31–33, StructType/StructField: `ddl-schema` extraCode (all 10 lesson columns, flag STRING), a pitfall on partial or out-of-order schemas, and quiz `structtype-mcq`.
- Cell 43, "no `shape`": `show-count` pitfall. Cell 40, "no slicing, `loc` or `iloc`": `limit-topandas` pitfall and glossary `pandas` long.
- Cells 46–48, `spark.createDataFrame(pdf)`: `limit-topandas` extraCode and quiz `create-dataframe-mcq`.
- Still cut on purpose: `monotonically_increasing_id` (cells 20–21) and Arrow (cell 41).

**Checked and correct (no change).** Kitchen roles and the count plan; NameError and run order; header and no-header counts (12/13, `_c0`…); show/truncate/vertical; Column objects and `type()`; printSchema, dtypes and the inferSchema order; INT flag → NULL and the ANSI `[CAST_INVALID_INPUT]` on `== "Y"`; fare INT → 4 NULLs; describe count, mean, sample stddev and text min/max ("10.5"/"8.5"); summary percentiles; every other quiz key.

**Lesson multiple choice.** No predict gate or application decision was added or reordered, so the 4/4/4/5 spread of correct positions still holds. The new quiz-bank mcqs are shuffled by the site.

## Revision 2026-12-01 (v1.4.0, mock exam)
`exam.yaml`, "Final mock: reading, schemas and summaries" (35 min, 42 points), for the mixed BDCC final (notebook-style
problems plus multiple choice and short answer). There is no `coding` section, because the browser cannot run PySpark.
- **One draw.** `examData(rng)` (logic.js) picks 6 or 7 of the twelve real trips, the 6 columns `VendorID,
  store_and_fwd_flag, PULocationID, trip_distance, fare_amount, tip_amount` in file order, and one money column `w`
  (fare, tip or distance) that the teammate's DDL schema wrongly declares INT. It redraws until `w` has 1 to k − 2
  decimal values, the `describe` mean of the survivors differs from both "divide by every row" and "mean of every
  value" by at least 0.02, and the text min and max of `fare_amount` differ from the numeric min and max. `storyKey` =
  row indices + `w`. The story and all three case templates use the one generator `examQ`, so the validator's 25-seed
  check holds.
- **Answers** all come from the shared engine (`dfReadCsv` with the DDL schema, `dfDescribe`, `dfFilter`, `dfAgg`).
  That engine reproduces the real Spark 4.0.1 outputs byte for byte (60 examples), and its PERMISSIVE cast-to-NULL,
  `describe` and text min/max behaviour is the same on classic Spark (probes in the audit revision above).
- **Problems.** p1 `exam-b1-read` (count with and without a header, number of columns, `_c0`); p2 `exam-b2-schema` (NULL
  flags, NULLs in `w`, `describe` count and mean); p3 `exam-b3-describe` (string-read mean, text min and max, then the
  inferSchema max); p4 static items: `exam-b4-failfast` (show fails, count does not: real runs on both runtimes),
  `exam-b4-read-timing` (classic makes the inferSchema pass in the read cell: probe2, 2 jobs),
  `exam-b4-topandas` (classic: the notebook's Python is the driver), and `exam-b4-identify` (code-fill:
  `inferSchema`, `FAILFAST`, `createDataFrame`).
- **Runtime labels.** Every prompt opens with its runtime. Where classic Spark and Spark Connect agree, the prompt says
  so; `exam-b4-read-timing` and `exam-b4-topandas` say explicitly that they mean classic Spark.
- Misconceptions are keyed with `for` (header line counted, divide by every row, mean of every value, numeric instead
  of text min or max, and the reverse). Case MCQ parts use static options whose answer every draw guarantees; the site
  shuffles them.
- Hand-checked, seed 1: trips 2, 4, 5, 7, 8, 11, 12, `w = fare_amount`. The INT NULLs are 8.5 and 10.5, count 5,
  mean 77 / 5 = 15.4; text min "10.5" and max "8.5"; numeric min 4 and max 31; string-read mean 96 / 7 = 13.71.
- The shared `apps/server/test/baseline/host-outputs.json` pins every generator's output digest, so the new `examQ`
  fails `hostEquivalence` until the baseline is re-recorded. Every generator that existed before still matches it
  exactly (checked).
