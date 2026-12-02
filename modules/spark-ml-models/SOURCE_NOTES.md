# Source notes — Spark MLlib: Classification, Regression, Pipelines and Saving Models

## Source
- File: `Spark MLlib.ipynb` (course lab notebook, 86 cells, folder `distributed-ml-exercises/`) | Date: 2026-12-01 (file date)
- Sections used: "Transformers and Estimators" (cells 10–11, background), "Classification and Regression" (43–48),
  "Pipelines" (49–51), "Saving and loading models" (52–56). Feature transformers (cells 12–42) belong to the
  features module; clustering, tuning, FPGrowth, ALS and distributed scikit-learn belong to other modules.
- `Assignment 3.ipynb`, Problem 2: only the **technique** is used, the proportional chance criterion (PCC) of a
  class label and the rule "test accuracy should be at least 1.25 × PCC". Its dataset (Amazon reviews),
  `star_rating`, word2vec and every number are not used.
- The notebook reads `/mnt/data/public/nyctaxi/...` on the course server (Jojie). It has **no saved outputs**.

## Recording runtime vs. the course's runtime
- **Recorded on:** PySpark 4.0.5, Python 3.12.3, OpenJDK 17, classic `local[4]` on Linux (WSL Ubuntu 24.04),
  pandas 2.3.3, pyarrow 26. Date 2026-12-01. Session time zone UTC.
- **The course runs:** classic Spark on Jojie and on EMR (not Databricks serverless, not Spark Connect).
  The notebook's own builder is `master('local[*]')`. Spark 4.0 is the course's era (the SQL notebook's tracebacks
  show `py4j-0.10.9.9` and Python 3.12).
- Text that depends on the version: error classes and messages (`FIELD_NOT_FOUND`, `USER_RAISED_EXCEPTION`,
  `FAILED_EXECUTE_UDF`) are Spark 4.0.5's. Stage uids (`StringIndexer_<random hex>`) and file names
  (`part-00000-<uuid>-c000.txt`) are random per run; the module shows them but never asks about them.

## Real runs (how every learner-visible output was made)
- Harness: the shared Qdigo recording harness (`harness.py`); each cell runs in one shared namespace, in order. It
  records stdout, the echo of a last bare expression (Jupyter's Out[]) and a trimmed traceback (frames outside the
  cell become `  ...`). Cells file: `cells.py`; run JSON: `out4.json` (build scratchpad, outside the repo).
- `build_logic.mjs` copies the run into `logic.js`: `REAL[key] = {code, out, err}` (out = stdout then the echo),
  `DATA` = the JSON printed by six data cells (full-precision predictions, coefficients), and `RIDES_CSV` = the
  exact CSV Spark read. Nothing is typed by hand.
- **Java-side errors are trimmed.** For `Py4JJavaError`s (save onto an existing path, an unseen category, the
  multinomial `coefficients`), the JVM stack frames (`\tat org.apache...`, dozens of lines) are cut after the
  message and replaced by one `\t...` line. The message lines themselves are unchanged.
- Hidden setup, not shown to learners: a first cell writes `rides40.csv` into the work folder (so no local path
  appears in any output). Everything else is shown as recorded.
- Seeds: `randomSplit(..., seed=143)`, `RandomForestClassifier(seed=143)`, `GBTClassifier(seed=143)`,
  `RandomForestRegressor(seed=143)`. The notebook's own forest has no seed (cell 45) and its pipeline split has no
  seed (cell 51); the module always sets one so that every claim stays true on a re-run.
- One run is shipped, `out4.json`. Earlier recordings gave the same numbers and differed only in random uids:
  `out1.json` lacked `pcc.weak`, `pcc.majority`, `pcc.test_levels` and a working `save.metadata`; `out2.json` lacked
  `lr.predict_vector` (added after review: a fitted model's `predict` takes a single vector); `out3.json` lacked
  `lr.predict_df` (added for the mock exam: `lr_model.predict(test_v)` fails with a ClassCastException).

## Data
- `rides40`: 40 synthetic trips in the shape of the course NYC taxi data, made by a seeded script (`gen_data.mjs`,
  seed 12): `trip_id, pickup` (Manhattan / Brooklyn / Queens), `hour, passengers, distance` (miles), labels
  `tip_level` (0 none, 1 small, 2 big; 18 / 13 / 9 rows), `tipped` (1 when tip_level > 0) and `total` (dollars).
  The course's taxi files are not available outside the course server. The notebook's own target (`total_amount`,
  `payment_type`) is replaced by `total` and `tip_level`; `payment_type` is not used, because Problem 2 of the
  notebook asks for a graded payment-type classifier.
- Features for every model: `VectorAssembler(inputCols=['distance', 'passengers', 'hour'])`; the pipeline adds
  `pickup_idx` from a `StringIndexer`.

## Concept inventory (notebook order)
1. Estimators and transformers; `fit` returns a model of a different class; scoring a DataFrame is `transform`
   (cells 11, 22) — `lr.fit` (types), `lr.predict_missing` (the estimator has no `predict`: AttributeError),
   `lr.transform`, `lr.unchanged`, `lr.predict_vector` (a fitted model's `predict` takes one features vector → 1.0).
   The notebook says "There is no `predict` or `fit_predict` methods"; that holds for estimators and for scoring
   DataFrames, while PySpark 3+ models do have `predict(vector)` for a single row. The module says exactly this.
2. `randomSplit` with a seed; "setting the seed will result in the same splitting, it is dependent on the
   partitions" (cell 44) — `split.seed` 25/15, `split.again` same rows, `split.seed2020` 29/11,
   `split.partitions` 1, `split.repart` 26/14 with other rows, `split.weights` ([7, 3] = [0.7, 0.3]),
   `split.overlap` 0.
3. Classification and regression models (cell 45 uses `RandomForestRegressor` with `featuresCol`, `labelCol`,
   `maxBins`) — here `LogisticRegression` (multinomial: `lr.family` auto, `lr.coef`, `lr.coefficients_error`),
   `DecisionTreeClassifier` (`dt.fit` debug string, `dt.raw`), `RandomForestClassifier` (`rf.fit`, `rf.raw`,
   `rf.trees`), `GBTClassifier` (`gbt.multi` error, `gbt.binary`), `LinearRegression` and `RandomForestRegressor`
   (`reg.*`).
4. Evaluators (beyond these notebook sections; the notebook's clustering part uses `ClusteringEvaluator`):
   `MulticlassClassificationEvaluator` (`eval.acc`, `eval.f1` default metric `f1`, `eval.wrong_label`),
   `BinaryClassificationEvaluator` (`auc.lr` default `areaUnderROC` on `rawPrediction`, `auc.gbt`),
   `RegressionEvaluator` (`reg.eval` default `rmse`, r2, mae).
5. PCC (Assignment 3 technique) — `pcc.shares`, `pcc.value`, `pcc.weak`, `pcc.majority`, `pcc.test_levels`.
6. `Pipeline(stages=[...])`, `fit` → `PipelineModel` (cells 50–51) — `pipe.build`, `pipe.stages`,
   `pipe.labels`, `pipe.predict`, `pipe.twice` (features column already exists), `pipe.unseen` (Unseen label:
   Bronx), `pipe.keep` (`handleInvalid='keep'` → index 3.0), `pipe.all_labels`.
7. `save` / `load` (cells 53–56) — `save.both`, `save.listing`, `save.pipe_listing`, `save.metadata`,
   `save.again` (path exists), `save.overwrite`, `load.model`, `load.same`, `load.pipe`, `load.wrong`,
   `load.wrong_stage`, `load.fit_loaded_pipe`, `save.lr`, `load.lr`.

## Formulas
- Split: part $i$ gets each row with probability $p_i = w_i / \sum_j w_j$; expected rows $n p_i$, typical miss
  $\sqrt{n p_i (1 - p_i)}$ (binomial). Beyond the notebook; it explains why 40 rows at [0.7, 0.3] gave 25 / 15.
- Logistic regression (multinomial): $z_k = b_k + \sum_j \beta_{kj} x_j$ (rawPrediction),
  $p_k = e^{z_k} / \sum_m e^{z_m}$ (probability), prediction $= \arg\max_k z_k$.
- Forest: rawPrediction = sum over trees of each tree's class-share vector; probability = rawPrediction / numTrees.
- Accuracy $= \sum_k C_{kk} / n$. Weighted F1 $= \sum_k (n_k / n) F1_k$, $n_k$ = test rows whose **true** label is $k$.
- AUC $= (\text{wins} + \tfrac12\,\text{ties}) / (n_{+} n_{-})$ over all (positive, negative) pairs of
  `rawPrediction[1]`.
- PCC $= \sum_k p_k^2$, $p_k$ = share of class $k$ among all labelled rows; bar $= 1.25 \times \text{PCC}$.
- RMSE $= \sqrt{\tfrac1n \sum (y - \hat y)^2}$, MAE $= \tfrac1n \sum |y - \hat y|$, $R^2 = 1 - \text{SSE}/\text{SST}$.

## Worked examples (real numbers; engine checks in examples.yaml)
- Split sizes 25 / 15 (`split.seed`) vs expected 28 / 12 ± 2.9 [split-expect-40, check-test-size].
- Trip 1 under logistic regression: z = (0.3079, 0.5074, −0.8153), p = (0.3928, 0.4795, 0.1277), prediction 1.0
  (`lr.show`) [softmax-trip1]; all 15 test rows agree with Spark to 1e-15 [check-softmax].
- Decision tree (`dt.fit`): parsed from the debug string, it reproduces all 15 test predictions [tree-agree];
  trip 1 goes left twice to "predict 0.0" [tree-trip1].
- Forest trip 1: raw [9.1667, 10.8333, 0] over 20 trees → p = (0.4583, 0.5417, 0), prediction 1.0 (`rf.raw`) [rf-trip1].
- Logistic regression on 15 test trips: confusion [[6,1,0],[4,0,2],[0,0,2]], accuracy 0.5333 (`eval.acc`),
  weighted F1 0.4183 (`eval.f1`) [confusion-lr, check-acc-lr, check-f1-lr]; train accuracy 0.84 (`eval.train_acc`).
- Tree, forest and pipeline also score 0.5333 [check-acc-dt, check-acc-rf, check-acc-pipe]; weak model
  (passengers + hour) 0.4667 [check-acc-weak], equal to always guessing "no tip" on this test split (`pcc.majority`).
- AUC: logistic regression on `tipped` 0.8036 (45 wins of 56 pairs), GBT 0.6964 (two distinct scores, many ties)
  [auc-lr, check-auc-lr, check-auc-gbt].
- PCC: shares 0.45 / 0.325 / 0.225 → 0.35875, bar 0.4484 (`pcc.value`) [pcc-lesson, check-pcc].
- Regression: linear RMSE 1.5178, MAE 1.1827, R² 0.9710; forest RMSE 4.8152, R² 0.7079 (`reg.eval`, `reg.rf`)
  [reg-lin, check-rmse-lin, check-r2-lin, check-mae-lin, check-rmse-rf, check-r2-rf].
- Pipeline.fit on 3 stages: 2 fits, 2 transforms [pipeline-fit]. Saved PipelineModel: 11 folders, 2 `data`
  folders; saved Pipeline: 9 folders, no `data` (`save.listing`, `save.pipe_listing`) [layout-model, layout-pipe].

## Conventions & ambiguities
- **Weighted F1.** Spark's `f1` weights each class by its count of true labels in the evaluated rows; a class that
  was never predicted has precision 0 and F1 0. Reproduces 0.4183006535947712 exactly.
- **AUC.** Computed from `rawPrediction` (the evaluator's default column) with ties counted ½; reproduces both
  Spark values. For logistic regression the ranking by rawPrediction equals the ranking by probability.
- **PCC rows.** The class shares come from all 40 labelled rows (as the Assignment computes PCC for the whole
  dataset), not from the test split. The test split's own majority share is 7/15 = 0.4667.
- **The 1.25 rule on a tiny test set.** One test trip is 1/15 = 0.067 of accuracy, so the weak model clears the bar
  (0.4667 ≥ 0.4484) while being no better than always guessing "no tip". The Application uses this as a judgment
  call, and the lessons say the rule is a minimum, not proof of a useful model.
- **Order of rows.** `show()` outputs are in the order Spark printed; the module numbers test trips by `trip_id`.

## Errata
- None in the notebook's code for these sections. Its prose says "estimators accept a dataframe and returns a
  transformer"; for a Pipeline the result is a `PipelineModel` (a transformer), which the real `pipe.build` shows.

## Beyond the notebook
- Logistic regression, decision tree, forest classifier, GBT, linear regression and all three evaluators (the
  notebook's sections show only `RandomForestRegressor`); the binomial spread of split sizes; the repartition demo;
  the misuse errors (`predict`, `coefficients`, wrong `labelCol`, GBT with 3 classes, transforming twice, unseen
  category, saving twice, loading with the wrong class); the on-disk listing and metadata file.
- The notebook's Problem 2 (payment-type random forest, seed 2020, maxBins 1000) and Assignment 3 Problem 2's
  answer are not solved or reproduced. `randomSplit(seed=2020)` appears only as "another seed".

## Mock exam (exam.yaml)
- Mixed, like the final: "predict what Spark returns" case problems worked by hand, plus MCQ and identification.
  No `coding` section: the browser cannot run PySpark.
- One generator `examQ` for every item; it calls `examData(rng)` first (split size and weights, class counts,
  15 test pairs, three logistic scores, forest votes over 20 trees, 8 binary scores, 5 regression rows) and returns
  `storyKey` = a hash of that draw. Every answer comes from the same fns the examples check against Spark
  (`splitExpect`, `softmax`, `scoreClasses`, `pcc`, `aucPairs`, `regMetrics`).
- API facts in the MCQs are real runs: the estimator has no `predict` (`lr.predict_missing`), `model.predict` on a
  DataFrame fails (`lr.predict_df`), `Pipeline.load` / `LogisticRegressionModel.load` on a saved PipelineModel fail
  (`load.wrong`, `load.wrong_stage`).

## Skill map
- split-data: concept 2; scene hold-out; section split-sizes.
- fit-transform: concept 1; scene ask-a-model; sections softmax-columns, pipeline-fit.
- prob-columns: concept 3 (LR); scene three-scores; section softmax-columns.
- tree-models: concept 3 (trees); scene trees-vote; section tree-walk.
- class-metrics: concept 4; scene score-card; sections confusion-f1, auc-pairs.
- chance-baseline: concept 5; scene beat-chance; section pcc-bar.
- regression-metrics: concepts 3–4; scene how-far-off; section rmse-r2.
- pipelines: concept 6; scene pipeline-to-disk; section pipeline-fit.
- save-load: concept 7; scene pipeline-to-disk; section saved-layout.
