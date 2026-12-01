# Source notes — Spark MLlib: Frequent Itemsets (FPGrowth) and Recommendations (ALS)

## Source
- File: `Spark MLlib.ipynb` (course lab notebook, 86 cells, folder `distributed-ml-exercises/`).
- Sections used: "Frequent itemset mining" (cells 63–65) and "Collaborative filtering" (cells 66–68). The notebook's
  setup cell (4) builds `SparkSession.builder.master('local[*]')`. The other sections are left to other modules:
  statistics, features, models and pipelines, tuning, and distributed scikit-learn.
- The notebook reads `/mnt/data/public/retaildata/Online Retail.csv` and `/mnt/data/public/movielens/20m/ml-20m/ratings.csv`
  on the course server. Neither file is available here.
- **The notebook has no saved outputs for cells 65 and 68**, so there are no notebook-vs-run differences to report.
  Every output shown in the module comes from our own real runs, listed below.

## Recording runtime vs. the course's runtime
- **Recorded on:** PySpark 4.0.5, Python 3.12.3, OpenJDK 17.0.21, pandas 2.3.3, pyarrow 26.0.1. Classic (not Spark
  Connect) `local[4]` on Linux (WSL Ubuntu 24.04). Session time zone UTC, Spark UI off, log level OFF. Date 2026-12-01.
- **Target:** the course's Jojie / EMR-style classic Spark (Python 3.12, Spark 4.0 era), not Databricks serverless.
  Error classes (`FIELD_NOT_FOUND`, `IllegalArgumentException`, `SparkException`) are Spark 4.0's.
- **ALS depends on the seed and on partitioning.** Every ALS run uses `seed=42` on `local[4]` with the default 10
  user and 10 item blocks. Another core count or block count can give other factors (same quality, different
  numbers). FPGrowth results do not depend on this: the `numPartitions=2` run gave the same 11 itemsets.

## Real runs (how every learner-visible output was made)
- Harness: the shared `/opt/spark-rt/harness.py` (cells split by `# %% key`, one shared namespace). Cells file
  `cells.py` and run JSON `out1.json` are kept outside the repo, in the build scratch folder `u4-fim-als/`. Script
  `build_logic.mjs` copies the JSON into `REAL` (learner-visible cells) and `REAL_DATA` (hidden `collect()` dumps,
  keys `data.fim` and `data.als`) in logic.js. Nothing is typed by hand.
- **Scrubbing done by the build script:**
  - Spark ML uids (`FPGrowth_af07e05fa0a8`) become `FPGrowth_<uid>`, because they are random per run.
  - The WSL host IP in the executor line becomes `<host>`.
  - Harness cell names in tracebacks (`Cell fim.list_fit, line 1`) become `Cell <cell>, line 1`.
  - Each run of JVM stack frames (`\tat …`, `\t... n more`) becomes one `\t...` line.

  The harness already turns Python frames outside the cell into `  ...` and local paths into `<work>` /
  `<site-packages>`. The `o83` in `calling o83.fit` is a Py4J object number and is left as recorded.
- 54 learner-visible cells and 2 data dumps; all ran, and the 6 errors are the intended wrong calls.

## Data (all module-built; no course data and no graded answers)
- `invoices`: 29 synthetic invoice lines (`InvoiceNo`, `item`, `Quantity`), shaped like Online Retail. Invoice 1005 has
  coffee on two lines on purpose (the duplicate that makes `collect_list` fail).
- `baskets`: the 10 `collect_set` baskets (items listed alphabetically; Spark's own order inside a set is arbitrary,
  see real run `fim.set`). `newbaskets`: the 5 baskets of `df_new` (`fim.new`).
- `ratings`: 27 synthetic MovieLens-shaped ratings (userId INT, movieId INT, rating FLOAT in half stars). They are
  split by hand into 23 training rows and 4 test rows, so that user 7 (one test rating, no training rating) is a
  certain cold start. The notebook uses `randomSplit([0.8, 0.2])` with no seed. We record `randomSplit(..., seed=42)`
  counts as `als.split` (24/3) but teach on the fixed split.
- `movies`: made-up titles for 101–105 (two action films, three romances). `views`: 16 synthetic view counts for the
  implicit run.

## Concept inventory (notebook order)
1. Baskets: `groupby('InvoiceNo').agg(collect_set(...))` (cell 65). Added: `collect_list` and its real failure
   (`fim.list`, `fim.list_fit`).
2. `FPGrowth(itemsCol, minSupport, minConfidence)` and `fit` (cell 65). Defaults: `fim.defaults` (items, 0.3, 0.8,
   prediction). `numPartitions`: `fim.numparts`.
3. `freqItemsets.orderBy('freq', ascending=False).show()` (cell 65): `fim.freq`, `fim.freq_count`, `fim.freq_schema`.
4. `associationRules.orderBy(...)` (cell 65; the notebook orders by support, we order by confidence): `fim.rules`,
   `fim.rules_count`, `fim.rules_schema`.
5. `transform` (cell 65, on the training baskets): `fim.transform`, `fim.transform_schema`; on new baskets: `fim.new`.
6. `ALS(maxIter, regParam, userCol, itemCol, ratingCol)`, `fit`, `transform` (cell 68): `als.fit`, `als.predict`.
7. `recommendForUserSubset`, `recommendForItemSubset` (cell 68): `als.recs_subset`, `als.recs_item_subset`. Added:
   `recommendForAllUsers` (`als.recs_all`), `recommendForAllItems` (`als.recs_items`).
8. Added: `userFactors`/`itemFactors`, `RegressionEvaluator` rmse, `coldStartStrategy`, `implicitPrefs`/`alpha`,
   `nonnegative`, `rank`, `seed` (the notebook evaluates nothing and sets no seed).

## Formulas
- Minimum count: `\lceil \text{minSupport} \times n \rceil`. Real run `fim.minsup_sweep`: at 0.25 on 10 baskets the
  smallest freq is 3, so Spark rounds up. Itemsets with freq ≥ the count are kept.
- Rule metrics (Spark, consequent = one item): conf = freq(A∪B)/freq(A); lift = conf / (freq(B)/n); support = freq(A∪B)/n.
  All 7 real rules match these to the last bit (`fim-matches-real-run`, maxRuleErr 0).
- transform: prediction(t) = { b : A → b kept, A ⊆ t, b ∉ t } (as a set; Spark's array order is not guaranteed).
- ALS prediction: dot product of the user's and item's `features` arrays, stored as float32. Max difference between our
  double-precision dot product (rounded to float32) and Spark's prediction: 2.4e-7.
- RMSE: `sqrt(mean((prediction − rating)²))` over the rows kept. With `drop` it is 0.17223147230685304 (our engine
  matches to 3e-17).
- Implicit confidence: `c = 1 + α r` (Hu, Koren and Volinsky, the method Spark's docs cite for implicitPrefs). Marked
  as a model of what ALS does; it is not printed by Spark.

## Worked examples (real outputs; engine checks in examples.yaml)
- 29 lines → 10 baskets, 1 repeat removed (`collect-set-baskets`); collect_list keeps it (`collect-list-keeps-repeats`).
- freqItemsets at 0.3: 11 rows (5 singles, 5 pairs, 1 triple) (`freq-at-03`, `fim-matches-real-run`).
- minSupport sweep 0.1 → 24, 0.2 → 16, 0.25 and 0.3 → 11, 0.4 → 8, 0.5 → 4, 0.6 → 2, 0.7 → 1, 0.8 → 0 (`sweepMismatch 0`).
- 13 candidate rules, 7 kept at 0.65 (`rules-at-065`); {coffee}→{sugar} 0.8333/1.6667/0.5 (`rule-coffee-sugar`);
  {coffee}→{pandesal} 0.6667/0.9524/0.4, the lift-below-1 trap (`rule-coffee-pandesal`).
- transform on df_new: [coffee] → [pandesal, sugar], [noodles] → [] (`transform-coffee`, `transform-noodles`).
- `setMinConfidence(0.9)` on the fitted model: `transform` used 0.9 (basket 2 → []), but the PySpark
  `associationRules` property still printed the seven 0.65 rules (`fim.setconf`, `fim.setconf_transform`,
  `set-min-confidence-transform`). Shown as a warning in scene predict-baskets. A likely cause, not verified: the
  Python-side param is passed to Java on `transform`, not on the property read.
- ALS (rank 2, maxIter 10, regParam 0.1, seed 42): user 1 × movie 105 = 1.3425139 (`als-dot-user1-movie105`). User 7 → NaN;
  RMSE nan (`rmse-nan`), with drop 0.17223147230685304 (`rmse-drop`). The same value comes from
  `setColdStartStrategy('drop')` on the model and from `coldStartStrategy='drop'` in ALS (`als.drop_param`).
- recommendForAllUsers(3): user 1 → 102, 101, 104, all rated in training. 16 of the 18 slots are rated movies
  (`topk-user1`, `als-matches-real-run`). User 7 in recommendForUserSubset → empty table (`topk-new-user`).
- Implicit (alpha 1.0): 16 scores from 0.571 to 1.031, two above 1 (`implicit-scores`); alpha 40 pushes user 1's to
  0.978–0.9997.
- nonnegative=True: every item's first factor is 0.0 (`nnMinFactor 0`).
- regParam sweep (drop): 0.01 → train 0.3458 / test 0.2513; 0.1 → 0.369 / 0.1722; 1.0 → 1.3198 / 0.9453 (Application
  cell 8). We use the test set to choose here; the cell says a real project would use a validation split.

## Conventions & ambiguities
- Itemsets are alphabetical arrays in logic.js and in the datasets; Spark prints them in its own order
  (`[sugar, coffee]`). The module says the order inside an array is not guaranteed and compares as sets.
- Rule order: we sort by confidence, then lift; the real show uses `orderBy('confidence', ascending=False)`, whose ties
  are in Spark's order. No lesson relies on tie order.
- Factor signs: every first factor came out negative. The module says sign and names are arbitrary (the explain-factors
  template).
- Spark's ALS objective (λ scaled by each user's and item's rating count) is not written as a formula, to avoid
  claiming a form we have not checked; the module describes regParam in words only.

## Errata
- None in the notebook's code for these two sections. Note for learners (not an error): the notebook's ALS cell sets no
  seed and uses an unseeded `randomSplit`, so its results change on every run.

## Beyond the notebook
- collect_list failure, minSupport as a count, wrong itemsCol / transform column, ALS default column names, text ids,
  coldStartStrategy, RegressionEvaluator, userFactors/itemFactors, recommendForAllUsers/AllItems, nonnegative,
  implicitPrefs/alpha, the regParam sweep, setMinConfidence on a fitted model. Each is a real run.

## Skill map
- fim-input: concept 1; scene invoices-to-baskets; section baskets-collect-set.
- fpgrowth-params: 2; scene min-support; section min-count-freq.
- freq-itemsets: 3; scene min-support; section min-count-freq.
- assoc-rules: 4; scene rules; section rule-metrics.
- fim-transform: 5; scene predict-baskets; section transform-predict.
- als-setup: 6, 8; scenes ratings-to-factors, implicit; section als-predict.
- als-factors: 6, 8; scene ratings-to-factors; section als-predict.
- cold-start: 8; scene cold-start; section rmse-cold-start.
- als-recommend: 7; scene recommend; section top-k.
