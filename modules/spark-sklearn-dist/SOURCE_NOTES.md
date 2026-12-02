# Source notes — Distributed scikit-learn with Spark

## Source
- File: `Spark MLlib.ipynb` (course lab notebook by Christian Alis, 86 cells, folder `distributed-ml-exercises/`) | Section: "Distributed scikit-learn using Spark", cells 69–84.
- Subsections: Distributed inference (cells 70–74), Distributed training (75–79), Distributed hyperparameter tuning (80–84). Cell 85 is empty.
- **No saved outputs.** None of cells 69–84 has an output in the notebook file, so every output in the module comes from our own real runs (below).
- The notebook reads `/mnt/data/public/nyctaxi/all/yellow_tripdata_2017-12.csv` on the course server (not available here).
- At cell 74, `df_taxi` is the cell-51 DataFrame: `spark.read.csv(..., header=True).limit(10000)` with only `total_amount` cast by `astype('float')`, then `.cache()`. With `header=True` and no `inferSchema`, every other column is a STRING. That is why cell 78's schema says `PULocationID STRING`.
- The notebook's driver sample is `pd.read_csv(..., nrows=1000)` (cell 72), while the Spark table is 10,000 rows. The module uses the same 36 trips for both.
- The notebook's session is `.master('local[*]')` (cell 4). Our runs use classic `local[4]`.

## Recording runtime vs. the course's runtime
- **Recorded on:** PySpark 4.0.5 (classic `local[4]`, not Spark Connect), Python 3.12.3, scikit-learn 1.9.1, pandas 2.3.3, pyarrow 26.0.1, numpy 2.5.5, joblib 1.6.0, joblibspark 0.6.0, OpenJDK 17, Ubuntu 24.04 under WSL. Date 2026-12-01.
- **Target:** the course's Jojie / EMR-style classic Spark with a SparkContext (`sc`), Python 3.12. It is not Databricks serverless: `sc.broadcast` and joblibspark both need a classic SparkContext.
- **Packages installed for this module** in the shared runtime `/opt/spark-rt/venv`: `joblibspark==0.6.0` (the notebook imports it) and `packaging==26.4`. joblibspark 0.6.0 imports `packaging` but does not declare it, so without it `register_spark()` fails with `ImportError: To use the spark.distributed backend you must install the pyspark and packages.` (first attempt, not shown to learners).
- Hidden harness setup, not shown to learners: session time zone UTC, Spark UI off, log level OFF, `spark.sql.execution.arrow.pyspark.enabled=true`.
- joblibspark printed two UserWarnings on stderr during the grid search ("Spark local mode doesn't support stage-level scheduling." and "Spark session is not provided. Tags will not be inherited."). The harness records stdout only, so they are not in REAL. A notebook shows them in a warning box. They are local-mode notes, not errors.

## Real runs (how every learner-visible output was made)
- Cells file and harness output live in the build scratchpad (`run/cells1.py`, `run/final.json`), outside the repo. One complete run, in one shared namespace, in file order. `build/build_logic.mjs` copies the JSON into `REAL` and `REAL_NUM` in logic.js (never typed by hand).
- The CSV is copied into the harness work directory as `yellow_tripdata_2017-12.csv` by a hidden setup cell. Learners see that relative path instead of `/mnt/data/public/...`.
- **Traceback trimming:** the harness already turns frames outside a cell into `  ...` and local paths into `<work>`. For errors raised on the Python worker (`PythonException`), the build script also collapses each run of library frames (pyspark, pyarrow, scikit-learn) into one `  ...` line, keeping frames from our cells (e.g. `File "<cell inf.def>", line 3, in lr_predict`) and every exception line. `Cell inf.all_columns` and `<cell inf.def>` are the harness's cell names, not notebook numbers.
- Timings were measured but are not used anywhere. Up to 12 sessions shared the VM.
- The grid-search section's "plain loops" version (`grid_search`, KFold + clone + strict `>`) was run separately without Spark (scratch `run/cells2.py` → `run/loops.json`): it picks (5, 50) with mean R² 0.9460619558933823, the same as GridSearchCV, and the same test score (both checks True).

## Data
- `trips36`: 36 synthetic trips in the shape of the yellow-taxi file (8 of its 17 columns: PULocationID, DOLocationID, passenger_count, trip_distance, payment_type, fare_amount, tip_amount, total_amount). They come from a seeded script (`build/gen_data.mjs`, seed 20171205). There are 3 pickup zones × 12 trips: 161 Midtown Center, 237 Upper East Side South, 138 LaGuardia Airport. Fares are about 2.5 + 2.55 × miles plus noise, rounded to 0.50. Card trips (payment_type 1) get a 15–25% tip; cash tips are 0. total = fare + 1.30 + tip.
- File order interleaves the zones (161, 237, 138, 161, …). Trips are numbered 1–36 in file order.

## Concept inventory (notebook order)
1. Fit a scikit-learn LinearRegression on the driver from a pandas DataFrame and predict (cell 72) — `inf.fit`, `inf.coef`.
2. Distributed inference: an iterator function that yields one pandas DataFrame per batch (cell 73) — `inf.def`. Score with `mapInPandas(lr_predict, "prediction DOUBLE")` after `select` (cell 74) — `inf.show`.
3. Distributed training: `fit_models(pdf)` returns one row [zone, coef_, intercept_] (cell 77); `groupby('PULocationID').applyInPandas(fit_models, schema)` (cell 78); `show()` (cell 79) — `train.def`, `train.apply`, `train.show`.
4. Distributed hyperparameter tuning: `from joblib import parallel_backend`, `from joblibspark import register_spark` (cell 82), `register_spark()` (cell 83), GridSearchCV over RandomForestRegressor with `max_depth` [2, 5, 10] × `n_estimators` [20, 50, 100], `cv=5`, inside `with parallel_backend('spark', n_jobs=4)` (cell 84) — `tune.import`, `tune.register`, `tune.fit`.

## Formulas
- Linear prediction: `\hat y = b_0 + b_1 x_{pc} + b_2 x_{dist} + b_3 x_{pay}`.
- Batches: `\text{batches} = \sum_p \lceil n_p / B \rceil`, with B = `spark.sql.execution.arrow.maxRecordsPerBatch` (default 10,000). Calls = number of partitions.
- One model per group: output rows = number of groups G.
- R²: `1 - SS_{res}/SS_{tot}`.
- Grid search: candidates = product of the list lengths; fits = candidates × cv + 1 (the refit, `refit=True` by default).
- train_test_split: `n_{test} = \lceil 0.25 n \rceil`; KFold: the first `n_train mod k` folds get one extra row.
- n_jobs slots: some slot runs at least `\lceil \text{fits} / n_{jobs} \rceil` fits.

## Worked examples (real outputs; engine checks in examples.yaml)
- Schema after the notebook's read: every column STRING except `total_amount: float` — `inf.read`.
- Driver fit on all 36 trips: coef [0.0672, 2.8726, −2.7567], intercept 7.7989; first five predictions 12.664, 9.476, 25.046, 4.431, 7.294 — `inf.fit`, `inf.coef` [driver-fit-real, predict-trip-1].
- mapInPandas predictions equal the driver's (`np.allclose` → True) — `inf.show`, `inf.compare`.
- Inside the function, the three columns arrive as pandas `object` (text) values `'1'`, `'2.63'`, `'1'`; scikit-learn converts them to numbers itself — `inf.dtypes`.
- `df_taxi` has 1 partition (`inf.partitions`) → one batch of 36 (`inf.batches_one`). After `repartition(3)`: 12 rows per partition; with maxRecordsPerBatch 5 → batches 5, 5, 2 per partition, 9 in all (`inf.batches`) [batches-real]; default size → one batch of 12 each (`inf.batches_default`). Each partition holds 4 trips of every zone (`inf.zones_in_partitions`): partitions are not zones.
- Mistakes (real errors): mapInPandas on all 8 columns → `ValueError: The feature names should match those that were passed during fit` (`inf.all_columns`); `return` instead of `yield` → `[UDF_RETURN_TYPE] ... iterator of pandas.DataFrame, but is iterator of int` (`inf.return_not_yield`); yielding a column named `pred` for schema `prediction DOUBLE` → `[RESULT_COLUMN_NAMES_MISMATCH] ... Missing: prediction. Unexpected: pred.` (`inf.wrong_name`).
- Per-zone fits (Spark, FLOAT target): 138 [0.3921, 2.8179, −5.5293] + 11.8718; 161 [−0.3093, 2.5361, −0.5083] + 5.9535; 237 [0.2143, 2.7431, −1.8619] + 6.6507; 3 rows (`train.show`, `train.show_full`, `train.count`) [zone-fits-real]. The same fits on the driver with pandas groupby agree to 4 decimals (`train.driver_check`). Each group's pandas index starts at 0, so `pdf['PULocationID'][0]` works (`train.index`). R² per zone 0.9872, 0.9383, 0.9522 (`train.metrics`) [zone-r2-real].
- Schema mistakes (real errors): `coef DOUBLE` → `Failed to convert the value of the column 'coef' with type 'object' to Arrow type 'double'` (`train.bad_schema`); `PULocationID INT` with text zone ids → `... 'PULocationID' with type 'object' to Arrow type 'int32'` (`train.int_key`); `applyInPandas` without `groupby` → `[ATTRIBUTE_NOT_SUPPORTED] Attribute applyInPandas is not supported.. Did you mean: 'mapInPandas'?` (`train.no_groupby`).
- Tuning: train/test 27/9 rows (`tune.shapes`), folds 6, 6, 5, 5, 5 (`tune.folds`) [split-36]; 9 candidates, 5 splits (`tune.count`) [grid-46]; best max_depth 5, n_estimators 50, mean CV R² 0.9461 (`tune.fit`, `tune.best`, `tune.results`) [grid-best-real]; test R² 0.9783 (`tune.test_score`); refit ran (`tune.refit` → (True, True)); the same search without the Spark backend gives the same best parameters and the same scores (`tune.serial` → (True, True)); a misspelt backend name → `ValueError: Invalid backend: sparkk, expected one of [...]` (`tune.unknown_backend`).

## Conventions & ambiguities
- **Float targets.** In the Spark table `total_amount` is FLOAT (32-bit), so `applyInPandas` fits use 32-bit-rounded targets. The driver fit (pandas `read_csv`) uses 64-bit values. logic.js applies `Math.fround` only to the per-zone fits and reproduces both sets of real coefficients to about 1e-15.
- **Hand-computable vs shown.** Least-squares coefficients, per-zone R² values and cross-validated scores are not solved on stage. They are real outputs (or the engine's copy checked against them). What learners compute by hand: a prediction from given coefficients, batch counts, output rows per group, candidates × folds + refit, split and fold sizes, and R² on a tiny generated example. This is the §7.5 count-along for this topic.
- **Rounded coefficients.** The lessons show coefficients to 4 decimals. A prediction from the rounded values (trip 1: 12.6643) matches the real `predict` (12.66434) to 4 decimals.
- **Group order.** `show()` printed zones 138, 161, 237; no gate depends on that order (Spark does not guarantee it). Worksheets list zones in ascending order.
- **Partition sizes.** Only `repartition(3)` of the 36 trips (12 each) was recorded. Lessons let the learner change the batch size (the count follows exactly) but not the partition count.
- **Claims kept to what runs show.** The model reaches the executors because Spark pickles the function together with the variables it uses; the module says only that, and shows `sc.broadcast` as the explicit way to send it once per executor (beyond the notebook). It makes no claim about size thresholds or copies per task. "Code before the `for` loop runs once per partition, code inside it once per batch" follows from Python and the batch table. "Same results as serial" comes from `tune.serial`. "At most n_jobs fits at once" is what `n_jobs` means. The refit runs once after the search.

## Errata
- None found in the notebook's code for this section. The cells run as written on PySpark 4.0.5 once joblibspark is installed.

## Beyond the notebook
- Probes added to show what happens: `inf.dtypes`, `inf.partitions`, `inf.batches*`, `inf.zones_in_partitions`, `inf.compare`, `train.count`, `train.driver_check`, `train.index`, `train.metrics` (R² per zone), `tune.shapes`, `tune.folds`, `tune.results`, `tune.count`, `tune.best`, `tune.test_score`, `tune.refit`, `tune.serial`.
- Real mistakes: `inf.all_columns`, `inf.return_not_yield`, `inf.wrong_name`, `train.bad_schema`, `train.int_key`, `train.no_groupby`, `tune.unknown_backend`.
- `sc.broadcast` and an iterator pandas UDF that reads `bc_model.value` once per partition (`inf.broadcast`, `inf.pandas_udf`) are marked `beyond`.
- The "which tool" comparison (plain scikit-learn vs distributed scikit-learn vs MLlib) is our synthesis, marked `beyond`.
- The notebook's graded Problems 1–2 (Spearman `corr`, `predict_payment_type`) belong to the MLlib part and are not used.

## Skill map
- sklearn-fit-predict: concept 1; scene one-machine-model; section linear-predict.
- map-in-pandas-scoring: concept 2; scenes score-on-spark, three-mistakes; section map-in-pandas.
- partitions-batches: concept 2 (batches); scene partitions-and-batches; section count-batches.
- model-shipping: concept 2 (closure), broadcast (beyond); scene ship-the-model; section broadcast-once.
- per-group-training: concept 3; scene one-model-per-zone; sections fit-per-group, r2-per-group.
- result-schema: concept 3 (schema string); scene schema-must-match; section fit-per-group.
- grid-search-cv: concept 4; scene grid-of-settings; section grid-search.
- joblib-spark: concept 4 (joblibspark); scene joblib-on-spark; section joblib-backend.
- choose-approach: synthesis; scene which-tool; section joblib-backend.
