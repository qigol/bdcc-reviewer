# Source notes — Clustering and Hyperparameter Tuning in Spark MLlib

## Source
- File: `Spark MLlib.ipynb` (course lab notebook, 86 cells, folder `distributed-ml-exercises/`) | Sections used: **Clustering** (cells 57–59) and **Hyperparameter tuning** (cells 60–62).
- Cell 59: reads `yellow_tripdata_2016-01.csv` (`header=True`, `.limit(10000)`), casts `pickup_longitude` and `pickup_latitude` to `float`, builds `Pipeline([VectorAssembler(['pickup_longitude', 'pickup_latitude'] → 'features'), KMeans(k=8)])`, fits it, transforms, prints `ClusteringEvaluator().evaluate(df_predict)` as "Silhouette score" and shows `features`, `prediction`.
- Cell 61 (prose): MLlib has cross-validation and grid search; "we can use it to pick the best value for k based on the silhouette coefficient".
- Cell 62: `ParamGridBuilder().addGrid(kmeans.k, [2, 4, 8]).build()`, `CrossValidator(estimator=pipe, estimatorParamMaps=paramGrid, evaluator=evaluator)`, `cv.fit(df_taxi2)`.
- The notebook has **no saved outputs** (every cell's output list is empty) and reads `/mnt/data/public/...` on the course server, which is not available here. No numbers from the notebook exist to reproduce; every number in this module comes from real runs on module-built data (below).
- These two sections have no graded Problem. The graded Problems 1–2 of the same notebook (correlation, payment-type prediction) are in other sections and are not used.
- Other sections belong to sibling modules and are only referred to: features (`VectorAssembler`, `StringIndexer`…), classifiers/regressors, `Pipeline` and save/load, FPGrowth, ALS, distributed scikit-learn (including its joblib hyperparameter search, which is **not** this module's tuning).

## Recording runtime vs. the course's runtime
- **Recorded on:** PySpark 4.0.5, Python 3.12.3, OpenJDK 17.0.21, numpy (numpy 2 reprs such as `np.float64(0.70…)`), scikit-learn 1.9.1, classic `local[4]` on Linux (WSL Ubuntu 24.04), session time zone UTC. Date 2026-12-01.
- **Target:** the course's Jojie/EMR-style classic Spark (a `SparkSession` built with `.master(...)`, as cell 4 does). Not Databricks serverless and not Spark Connect.
- The notebook builds its session with `local[*]`; the harness uses `local[4]`. KMeans, k-fold splits and the train/validation split depend on how rows are partitioned, so a different master or data size can give other cluster numbers, fold contents and metrics. The lessons say so wherever a number depends on it (fold metrics, TVS seeds, cluster numbering).
- `avgMetrics` print as `np.float64(...)` because the runtime has numpy 2; older numpy prints bare floats. Same values.

## Real runs (how every learner-visible output was made)
- Harness: `/opt/spark-rt/harness.py` (shared runtime). Cells split by `# %% key` run in one namespace, like a notebook kernel. Records stdout, the repr of a last bare expression, and a trimmed traceback (frames outside the cell become `  ...`).
- Cells files and outputs live in the build scratchpad: `run/cells1.py` → `run/out1.json` (KMeans and silhouette on `pickups8`), `run/cells2.py` → `run/out2.json` (the notebook's own cells on `pickups24`, tuning, fit counts, regression tuning on `taxi12`), `run/cells3.py` → `run/out3.json` (TrainValidationSplit). `build/build_logic.mjs` copies them into `REAL` in logic.js (never typed by hand). Cells keyed `data.*` only write the CSV files and are not shown. `km.k1` (a repr with a random uid) is not copied. When a key appears in two runs, the later run wins (`km.random_init` from run 2, which also prints the centres).
- Java stack frames (`\tat ...` lines) in Py4J errors are dropped by the build script; the Python part and the Java exception line are kept.
- The notebook's file path is replaced by the module file name (`pickups24.csv`); otherwise cells `nb.cluster` and `nb.cv` are the notebook's cells 59 and 62 verbatim.
- **Counting fits:** `cv.count`, `cv.grid2_count`, `tvs.count_reg`, `cv.count_reg5` subclass the estimator (`CountingKMeans`, `CountingLR`) and append to a list in `_fit`. PySpark's `CrossValidator`/`TrainValidationSplit` are Python-side and call `fit` on copies of the estimator (copies keep the class), so the list records every real fit. Results: 3 folds × 3 values + 1 = **10** (k of each fit `[2, 4, 8, 2, 4, 8, 2, 4, 8, 4]`); 3 × 6 + 1 = **19**; TVS 3 + 1 = **4**; 5 × 3 + 1 = **16**.

## Data
- `pickups8` (synthetic, made for this module): 8 pickups on a km grid (`trip`, `east_km`, `north_km`), whole numbers so every squared distance is hand-computable. Three natural groups: trips 1–3, 4–6, 7–8.
- `pickups24` (synthetic): 24 yellow-taxi pickups in the columns of the notebook's `yellow_tripdata_2016-01` file (7 of its columns), six around each of Midtown, Lower Manhattan, JFK and LaGuardia. The notebook's cells 59 and 62 run on it unchanged (path aside).
- `taxi12`: the 12 real green-taxi trips used by the other BDCC Spark modules (identical rows). Used only to show tuning with a regression evaluator (`fare_amount` from `trip_distance`).

## Concept inventory (notebook order, plus what the lessons need)
1. KMeans as an Estimator in a Pipeline after a VectorAssembler (cell 59) — `nb.cluster`, `km.assemble`, `km.fit3`.
2. KMeans parameters and defaults: `k=2`, `maxIter=20`, `initMode='k-means||'`, `initSteps=2`, `tol=0.0001`, `distanceMeasure='euclidean'`, `featuresCol='features'`, `predictionCol='prediction'` — `km.defaults`. `k=1` is rejected at fit time — `km.k1_fit`.
3. The fitted `KMeansModel`: `clusterCenters()`, `transform` adds `prediction` (a cluster number), `summary.k`, `clusterSizes`, `trainingCost`, `numIter` — `km.centers3`, `km.predict3`, `km.summary3`.
4. Lloyd's algorithm (assign to nearest centre, move centres to the mean, repeat) — beyond the notebook, needed to read `trainingCost`/`numIter`; checked against the real centres.
5. Starts matter: other seeds give the same groups with other numbers (`km.seeds`); `initMode='random'` gets stuck at cost 62 with an empty cluster (`km.random_init`).
6. `ClusteringEvaluator` defaults: `metricName='silhouette'`, `distanceMeasure='squaredEuclidean'`, `isLargerBetter() == True` — `ev.params`; score `ev.silhouette3`; hand computation `ev.by_hand`; sklearn cross-check `ev.sklearn`; cosine `ev.cosine`; one cluster fails `ev.one_cluster`.
7. Choosing k: silhouette and training cost for k = 2..5 — `ev.choose_k`.
8. `ParamGridBuilder().addGrid(...).build()` (cell 62) — `cv.grid_len`, `cv.grid_show`, two parameters `cv.grid2`; forgetting `.build()` `cv.nobuild`; grid on another estimator's param `cv.wrong_parent`.
9. `CrossValidator` (cell 62): defaults `numFolds=3`, `parallelism=1`, `collectSubModels=False`, `foldCol=''` (`cv.defaults`); `avgMetrics` (`cv.avg`), `stdMetrics` (`cv.std`), `bestModel` (`cv.best`), `subModels` (`cv.submodels`), `transform` with the best model (`cv.transform`), `parallelism=3` gives the same metrics (`cv.parallel`), `seed=7` other metrics, same pick (`cv.seed7`); fit counts (above). With 5 folds on 24 rows a validation fold received one predicted cluster and the evaluator failed (`cv.count5`).
10. `TrainValidationSplit`: `trainRatio` default 0.75 (`tvs.defaults`); on `pickups24` the pick depends on the split seed (k = 2, 4 or 8; four seeds fail with one predicted cluster) (`tvs.seed_search`, `tvs.fit` fails without a seed); on `taxi12` with RMSE it picks regParam 1.0 (`tvs.reg`).
11. Evaluator direction: `RegressionEvaluator` rmse `isLargerBetter()` False, r2 True (`reg.larger`); CV with rmse picks the smallest (`reg.cv`), with r2 the largest (`reg.r2`); best slope and intercept (`reg.coef`).

## Formulas
- Squared distance: `d^2(x, c) = (x_1 - c_1)^2 + (x_2 - c_2)^2`.
- Assignment: `\text{cluster}(x) = \arg\min_j d^2(x, c_j)` (ties → lower number).
- Update: `c_j = \frac{1}{|C_j|}\sum_{x \in C_j} x`.
- Training cost: `\text{cost} = \sum_i d^2(x_i, c_{\text{cluster}(x_i)})`.
- Silhouette (Spark's squaredEuclidean): `a(i) = \frac{1}{|C_i|-1}\sum_{j \in C_i, j \ne i} d^2(x_i, x_j)`, `b(i) = \min_{C \ne C_i} \frac{1}{|C|}\sum_{j \in C} d^2(x_i, x_j)`, `s(i) = \frac{b(i) - a(i)}{\max(a(i), b(i))}`, `s(i) = 0` if `|C_i| = 1`; score = mean of `s(i)`.
- Grid size: `G = \prod_p n_p` (values per parameter).
- CrossValidator fits: `F \cdot G + 1`; evaluations `F \cdot G`. TrainValidationSplit fits: `G + 1`; evaluations `G`.
- Best: `\arg\max` of the average metric if `isLargerBetter()`, else `\arg\min`.

## Worked examples (real outputs; checked in examples.yaml)
- pickups8, `KMeans(k=3, seed=1)`: centres `[3. 9.]`, `[2. 2.]`, `[9. 7.]`; predictions trips 1–3 → 1, 4–6 → 2, 7–8 → 0; `clusterSizes = [2, 3, 3]`, `trainingCost = 14.0`, `numIter = 1` [centers3, labels3, cost3].
- Lloyd from trips 3, 1, 4 (logic.js, numbered to match Spark's clusters) reaches the same centres in 4 passes (trip 8 switches in pass 2, trip 3 in pass 3) [lloyd-passes, lloyd-cost].
- `KMeans(k=2, seed=1)`: centres (2, 3.75), (7.75, 7.5); cost 70.5 [cost2]; silhouette 0.5766382703634945 [sil2].
- Seeds 1, 2, 3: the same three groups, numbered differently, cost 14.0 each (`km.seeds`).
- `initMode='random'`, seed 1: centres (5, 5) [empty], (2, 2), (6.6, 7.8); sizes [0, 3, 5]; cost 62.0 [random-cost].
- Silhouette k = 3: 0.8639279173797884; per trip 0.8986, 0.8923, 0.6296, 0.8571, 0.9352, 0.9079, 0.9226, 0.8681 (trip 3 lowest) [sil3, sil3-trip1, sil3-lowest]; plain Euclidean (sklearn) 0.6473 [sil3-euclid].
- Sweep k = 2..5: silhouette 0.5766, 0.8639, 0.6674, 0.5174; cost 70.5, 14.0, 11.0, 10.0 [ksweep-best].
- pickups24, notebook cell 59 (`k=8`): silhouette 0.5478411207210507; cluster sizes [1, 3, 4, 6, 2, 3, 2, 3].
- pickups24, notebook cell 62: `avgMetrics` [0.7022, 0.9492, 0.5485] for k = 2, 4, 8 → best k = 4 [cv-best]; `stdMetrics` [0.0653, 0.0663, 0.2935]; best model sizes [6, 6, 6, 6]; grid built on another KMeans → all three 0.5485 (k = 8 every time) [wrong-parent].
- Fit counts 10, 19, 4, 16 [fits-cv, fits-cv-grid2, fits-tvs, fits-cv5].
- taxi12, rmse CV: [1.6257, 1.9899, 5.6584] for regParam 0.0, 1.0, 10.0 → 0.0 [reg-best]; r2 CV [0.8178, 0.5413, −2.587] → 0.0 [r2-best]; TVS rmse [2.1356, 1.6014, 5.2888] → 1.0 [tvs-best].

## Conventions & ambiguities
- **Squared distances in the silhouette.** Spark's `ClusteringEvaluator` defaults to `distanceMeasure='squaredEuclidean'`. The real score 0.8639… equals the hand formula with squared distances and sklearn's `metric='sqeuclidean'`; plain Euclidean gives 0.6473 (`ev.sklearn`). The lessons teach the squared version and name the difference.
- **Own-cluster average excludes the point itself** (divide by size − 1); a point alone in its cluster scores 0. Matches the real per-point values to 4 dp.
- **Cluster numbers are names.** Spark numbered the k = 3 clusters 1 (trips 1–3), 2 (4–6), 0 (7–8). The Lloyd walk starts from trips 3, 1, 4 so its numbers match Spark's; other seeds renumber (`km.seeds`).
- **Lloyd's stopping rule** in logic.js: stop after a pass in which no centre moves. Spark stops when every centre moves less than `tol`; on this data both stop at the same centres. Spark's own run needed 1 iteration (`numIter = 1`) because `k-means||` started near the answer; the lesson's start needs 4 passes.
- **Grid order:** `build()` varies the first added parameter slowest (`cv.grid2`).
- **Fold metrics** depend on the random fold split (`cv.seed7` gives other averages but the same best k); the module never presents fold contents.
- **Float cast:** the notebook casts coordinates to `float` (32-bit), so `features` shows −73.987098693847… for −73.9871 (`nb.cluster`).

## Errata
- None in the notebook's code. Notes:
  - Cell 61 says CV picks k "based on the silhouette coefficient". True, but with clustering each validation fold must contain at least two predicted clusters, or the evaluator raises an assertion error (`cv.count5`, `tvs.fit`). Not an error on the course's 10,000-row data, but it happens on small data.
  - The notebook prints "Silhouette score" without saying Spark uses squared distances; the lesson says so.

## Beyond the notebook
- Lloyd's algorithm by hand, training cost, the k sweep, `initMode='random'`, seeds, cosine distance, `stdMetrics`, `subModels`, `parallelism`, `TrainValidationSplit`, regression evaluators and `isLargerBetter`, the fit-counting estimators, the wrong-parent and missing-`build()` traps. Each is a real run; sections that go past the notebook are marked `beyondSlides: true`.

## Mock exam (exam.yaml)
- The BDCC final mixes notebook-style problems with multiple choice and short answer. The browser cannot run PySpark, so the mock has no `coding` section: it asks the learner to predict what Spark returns, by hand.
- One generator (`examQ`) draws per attempt: 8 drop-offs in three groups on an integer km grid, 3 starting centers on drop-offs, and a tuning plan. Draws are rejected when any pass has a tie, when the run takes fewer than 3 or more than 5 passes, when a final cluster has fewer than 2 members, when the asked pass-1 squared distance is below 4, or when the squared and plain silhouettes of the asked point are within 0.02.
- Every answer comes from the engine (`lloydRun`, `silPoint`, `tuneCount`, `pickBest`), which reproduces the real Spark runs on the lesson data (examples crossCheck, fits-*). The `avgMetrics` lists in problem 4 are hypothetical, and the prompt says so ("given here, not run"). No Spark output is invented.
- The seed-renumbering and wrong-parent MCQs restate real lesson runs (`km.seeds`, `cv.wrong_parent`).

## Skill map
- kmeans-steps: concept 4; scene groups-by-hand; section lloyd-step.
- kmeans-api: concepts 1–3, 5; scene kmeans-in-spark; section spark-kmeans.
- training-cost: concept 3 (`trainingCost`); scene kmeans-in-spark; section cost.
- silhouette: concept 6; scene silhouette; section silhouette-score.
- choose-k: concept 7; scene choosing-k; section silhouette-score (pitfalls) and the Application.
- param-grid: concept 8; scene param-grid; section grid-size.
- cross-validator: concept 9; scene cross-validation; section tuner-fits.
- train-validation-split: concept 10; scene split-once; section tuner-fits.
- evaluator-choice: concept 11; scene split-once; section pick-best.
