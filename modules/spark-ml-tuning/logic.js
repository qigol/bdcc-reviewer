// Qdigo module: spark-ml-tuning (Clustering and hyperparameter tuning in Spark MLlib)
// logic.js = real Spark outputs (REAL, copied by a build script from the harness JSON) + this module's fns.
// Real runs: PySpark 4.0.5, classic local[4] on Linux (WSL Ubuntu 24.04), Python 3.12.3, OpenJDK 17, UTC.
export default function register(sdk) {
  // ==========================================================================================
  // REAL outputs, copied by script (build/build_logic.mjs) from the harness JSON (run/out1-3.json).
  // Each entry: { code, out, err } = what the learner types, what the cell printed (stdout, then the
  // repr of a last bare expression, as Jupyter's Out[]), and the trimmed error (or null).
  // Errors are trimmed: frames outside the cell become "  ...", Java stack lines ("\tat ...") are dropped.
  // ==========================================================================================
  const REAL = {
   "km.read": {
    "code": "from pyspark.ml.feature import VectorAssembler\npickups = spark.read.csv('pickups8.csv', header=True, inferSchema=True)\npickups.printSchema()",
    "out": "root\n |-- trip: integer (nullable = true)\n |-- east_km: integer (nullable = true)\n |-- north_km: integer (nullable = true)\n\n",
    "err": null
   },
   "km.assemble": {
    "code": "assembler = VectorAssembler(inputCols=['east_km', 'north_km'], outputCol='features')\npoints = assembler.transform(pickups)\npoints.show()",
    "out": "+----+-------+--------+----------+\n|trip|east_km|north_km|  features|\n+----+-------+--------+----------+\n|   1|      1|       1| [1.0,1.0]|\n|   2|      3|       1| [3.0,1.0]|\n|   3|      2|       4| [2.0,4.0]|\n|   4|      8|       6| [8.0,6.0]|\n|   5|     10|       7|[10.0,7.0]|\n|   6|      9|       8| [9.0,8.0]|\n|   7|      2|       9| [2.0,9.0]|\n|   8|      4|       9| [4.0,9.0]|\n+----+-------+--------+----------+\n\n",
    "err": null
   },
   "km.defaults": {
    "code": "from pyspark.ml.clustering import KMeans\nkmeans = KMeans()\nprint('k =', kmeans.getK())\nprint('maxIter =', kmeans.getMaxIter())\nprint('initMode =', kmeans.getInitMode())\nprint('initSteps =', kmeans.getInitSteps())\nprint('tol =', kmeans.getTol())\nprint('distanceMeasure =', kmeans.getDistanceMeasure())\nprint('featuresCol =', kmeans.getFeaturesCol())\nprint('predictionCol =', kmeans.getPredictionCol())",
    "out": "k = 2\nmaxIter = 20\ninitMode = k-means||\ninitSteps = 2\ntol = 0.0001\ndistanceMeasure = euclidean\nfeaturesCol = features\npredictionCol = prediction\n",
    "err": null
   },
   "km.fit3": {
    "code": "kmeans = KMeans(k=3, seed=1)\nmodel = kmeans.fit(points)\ntype(model)",
    "out": "<class 'pyspark.ml.clustering.KMeansModel'>\n",
    "err": null
   },
   "km.centers3": {
    "code": "for c in model.clusterCenters():\n    print(c)",
    "out": "[3. 9.]\n[2. 2.]\n[9. 7.]\n",
    "err": null
   },
   "km.predict3": {
    "code": "pred = model.transform(points)\npred.select('trip', 'features', 'prediction').show()",
    "out": "+----+----------+----------+\n|trip|  features|prediction|\n+----+----------+----------+\n|   1| [1.0,1.0]|         1|\n|   2| [3.0,1.0]|         1|\n|   3| [2.0,4.0]|         1|\n|   4| [8.0,6.0]|         2|\n|   5|[10.0,7.0]|         2|\n|   6| [9.0,8.0]|         2|\n|   7| [2.0,9.0]|         0|\n|   8| [4.0,9.0]|         0|\n+----+----------+----------+\n\n",
    "err": null
   },
   "km.summary3": {
    "code": "s = model.summary\nprint('k =', s.k)\nprint('clusterSizes =', s.clusterSizes)\nprint('trainingCost =', s.trainingCost)\nprint('numIter =', s.numIter)",
    "out": "k = 3\nclusterSizes = [2, 3, 3]\ntrainingCost = 14.0\nnumIter = 1\n",
    "err": null
   },
   "km.fit2": {
    "code": "model2 = KMeans(k=2, seed=1).fit(points)\nfor c in model2.clusterCenters():\n    print(c)\nmodel2.transform(points).select('trip', 'prediction').show()\nprint('trainingCost =', model2.summary.trainingCost)",
    "out": "[2.   3.75]\n[7.75 7.5 ]\n+----+----------+\n|trip|prediction|\n+----+----------+\n|   1|         0|\n|   2|         0|\n|   3|         0|\n|   4|         1|\n|   5|         1|\n|   6|         1|\n|   7|         0|\n|   8|         1|\n+----+----------+\n\ntrainingCost = 70.5\n",
    "err": null
   },
   "km.seeds": {
    "code": "for seed in [1, 2, 3]:\n    m = KMeans(k=3, seed=seed).fit(points)\n    labels = [r.prediction for r in m.transform(points).select('prediction').collect()]\n    print('seed', seed, 'labels', labels, 'cost', m.summary.trainingCost)",
    "out": "seed 1 labels [1, 1, 1, 2, 2, 2, 0, 0] cost 14.0\nseed 2 labels [1, 1, 1, 0, 0, 0, 2, 2] cost 14.0\nseed 3 labels [1, 1, 1, 0, 0, 0, 2, 2] cost 14.0\n",
    "err": null
   },
   "km.random_init": {
    "code": "m = KMeans(k=3, seed=1, initMode='random').fit(points)\nfor c in m.clusterCenters():\n    print(c)\nprint('clusterSizes =', m.summary.clusterSizes)\nprint('trainingCost =', m.summary.trainingCost)",
    "out": "[5. 5.]\n[2. 2.]\n[6.6 7.8]\nclusterSizes = [0, 3, 5]\ntrainingCost = 62.0\n",
    "err": null
   },
   "ev.silhouette3": {
    "code": "from pyspark.ml.evaluation import ClusteringEvaluator\nevaluator = ClusteringEvaluator()\nevaluator.evaluate(pred)",
    "out": "0.8639279173797884\n",
    "err": null
   },
   "ev.params": {
    "code": "print('metricName =', evaluator.getMetricName())\nprint('distanceMeasure =', evaluator.getDistanceMeasure())\nprint('featuresCol =', evaluator.getFeaturesCol())\nprint('predictionCol =', evaluator.getPredictionCol())\nprint('isLargerBetter =', evaluator.isLargerBetter())",
    "out": "metricName = silhouette\ndistanceMeasure = squaredEuclidean\nfeaturesCol = features\npredictionCol = prediction\nisLargerBetter = True\n",
    "err": null
   },
   "ev.by_hand": {
    "code": "import numpy as np\nX = np.array([[r.east_km, r.north_km] for r in pred.orderBy('trip').collect()], dtype=float)\nlab = np.array([r.prediction for r in pred.orderBy('trip').collect()])\ndef silhouette_sq(X, lab):\n    s = []\n    for i in range(len(X)):\n        d2 = ((X - X[i]) ** 2).sum(axis=1)\n        own = (lab == lab[i])\n        if own.sum() == 1:\n            s.append(0.0); continue\n        a = d2[own].sum() / (own.sum() - 1)\n        b = min(d2[lab == c].mean() for c in set(lab) if c != lab[i])\n        s.append((b - a) / max(a, b))\n    return np.array(s)\nper_point = silhouette_sq(X, lab)\nprint([round(v, 4) for v in per_point])\nprint('mean =', per_point.mean())",
    "out": "[np.float64(0.8986), np.float64(0.8923), np.float64(0.6296), np.float64(0.8571), np.float64(0.9352), np.float64(0.9079), np.float64(0.9226), np.float64(0.8681)]\nmean = 0.8639279173797886\n",
    "err": null
   },
   "ev.sklearn": {
    "code": "from sklearn.metrics import silhouette_score\nprint('sqeuclidean:', silhouette_score(X, lab, metric='sqeuclidean'))\nprint('euclidean:  ', silhouette_score(X, lab, metric='euclidean'))",
    "out": "sqeuclidean: 0.8639279173797886\neuclidean:   0.6472752956107206\n",
    "err": null
   },
   "ev.cosine": {
    "code": "ClusteringEvaluator(distanceMeasure='cosine').evaluate(pred)",
    "out": "0.2555697503472693\n",
    "err": null
   },
   "ev.silhouette2": {
    "code": "evaluator.evaluate(model2.transform(points))",
    "out": "0.5766382703634945\n",
    "err": null
   },
   "ev.choose_k": {
    "code": "for k in [2, 3, 4, 5]:\n    m = KMeans(k=k, seed=1).fit(points)\n    sil = evaluator.evaluate(m.transform(points))\n    print(k, round(sil, 4), m.summary.trainingCost)",
    "out": "2 0.5766 70.5\n3 0.8639 14.0\n4 0.6674 11.0\n5 0.5174 10.0\n",
    "err": null
   },
   "ev.one_cluster": {
    "code": "from pyspark.sql import functions as F\nevaluator.evaluate(pred.withColumn('prediction', F.lit(0)))",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell ev.one_cluster, line 2\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o590.evaluate.\n: java.lang.AssertionError: assertion failed: Number of clusters must be greater than one."
   },
   "km.k1_fit": {
    "code": "KMeans(k=1).fit(points)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell km.k1_fit, line 1\n  ...\npyspark.errors.exceptions.captured.IllegalArgumentException: KMeans_0a7e9e0477f1 parameter k given invalid value 1."
   },
   "nb.cluster": {
    "code": "from pyspark.ml import Pipeline\nfrom pyspark.ml.feature import VectorAssembler\nfrom pyspark.ml.clustering import KMeans\nfrom pyspark.ml.evaluation import ClusteringEvaluator\n\ndf_taxi2 = (spark.read.csv('pickups24.csv',\n                          header=True)\n                .limit(10000))\ndf_taxi2 = (df_taxi2.withColumn('pickup_longitude',\n                                df_taxi2['pickup_longitude'].astype('float'))\n                    .withColumn('pickup_latitude',\n                                df_taxi2['pickup_latitude'].astype('float'))\n                    .cache())\n\nkmeans = KMeans(k=8)\npipe = Pipeline(stages=[\n    VectorAssembler(inputCols=['pickup_longitude', 'pickup_latitude'],\n                    outputCol='features'),\n    kmeans\n])\n\nmodel_trained = pipe.fit(df_taxi2)\ndf_predict = model_trained.transform(df_taxi2)\n\nevaluator = ClusteringEvaluator()\n\nprint('Silhouette score: ', evaluator.evaluate(df_predict))\n\ndf_predict[['features', 'prediction']].show()",
    "out": "Silhouette score:  0.5478411207210507\n+--------------------+----------+\n|            features|prediction|\n+--------------------+----------+\n|[-73.987098693847...|         3|\n|[-73.982200622558...|         3|\n|[-73.984901428222...|         3|\n|[-73.981002807617...|         3|\n|[-73.988700866699...|         3|\n|[-73.985801696777...|         3|\n|[-74.011299133300...|         6|\n|[-74.007102966308...|         7|\n|[-74.009803771972...|         6|\n|[-74.005500793457...|         0|\n|[-74.012397766113...|         7|\n|[-74.008201599121...|         7|\n|[-73.784599304199...|         5|\n|[-73.778999328613...|         1|\n|[-73.781196594238...|         1|\n|[-73.785896301269...|         5|\n|[-73.780097961425...|         1|\n|[-73.783401489257...|         5|\n|[-73.871200561523...|         2|\n|[-73.874900817871...|         4|\n+--------------------+----------+\nonly showing top 20 rows\n",
    "err": null
   },
   "nb.stages": {
    "code": "model_trained.stages",
    "out": "[VectorAssembler_2ecf582212d3, KMeansModel: uid=KMeans_d96d8ee087cc, k=8, distanceMeasure=euclidean, numFeatures=2]\n",
    "err": null
   },
   "nb.sizes8": {
    "code": "print(model_trained.stages[-1].summary.clusterSizes)",
    "out": "[1, 3, 4, 6, 2, 3, 2, 3]\n",
    "err": null
   },
   "nb.cv": {
    "code": "from pyspark.ml.tuning import CrossValidator, ParamGridBuilder\n\nparamGrid = (ParamGridBuilder()\n                .addGrid(kmeans.k, [2, 4, 8])\n                .build())\n\ncv = CrossValidator(estimator=pipe,\n                    estimatorParamMaps=paramGrid,\n                    evaluator=evaluator)\ncv_trained = cv.fit(df_taxi2)",
    "out": "",
    "err": null
   },
   "cv.avg": {
    "code": "cv_trained.avgMetrics",
    "out": "[np.float64(0.7021615451972903), np.float64(0.9492149158423991), np.float64(0.5485155363616202)]\n",
    "err": null
   },
   "cv.std": {
    "code": "cv_trained.stdMetrics",
    "out": "[np.float64(0.06533988812381722), np.float64(0.06632803908906716), np.float64(0.293484857570504)]\n",
    "err": null
   },
   "cv.best": {
    "code": "best = cv_trained.bestModel\nprint(type(best).__name__)\nprint('best k =', best.stages[-1].getK())\nprint('sizes =', best.stages[-1].summary.clusterSizes)",
    "out": "PipelineModel\nbest k = 4\nsizes = [6, 6, 6, 6]\n",
    "err": null
   },
   "cv.defaults": {
    "code": "print('numFolds =', cv.getNumFolds())\nprint('parallelism =', cv.getParallelism())\nprint('collectSubModels =', cv.getCollectSubModels())\nprint('foldCol =', repr(cv.getFoldCol()))",
    "out": "numFolds = 3\nparallelism = 1\ncollectSubModels = False\nfoldCol = ''\n",
    "err": null
   },
   "cv.grid_len": {
    "code": "len(paramGrid)",
    "out": "3\n",
    "err": null
   },
   "cv.grid_show": {
    "code": "[{p.name: v for p, v in m.items()} for m in paramGrid]",
    "out": "[{'k': 2}, {'k': 4}, {'k': 8}]\n",
    "err": null
   },
   "cv.count": {
    "code": "calls = []\nclass CountingKMeans(KMeans):\n    def _fit(self, dataset):\n        calls.append(self.getK())\n        return super()._fit(dataset)\n\ncounting = CountingKMeans(k=8)\npipe_c = Pipeline(stages=[\n    VectorAssembler(inputCols=['pickup_longitude', 'pickup_latitude'], outputCol='features'),\n    counting])\ngrid_c = ParamGridBuilder().addGrid(counting.k, [2, 4, 8]).build()\nCrossValidator(estimator=pipe_c, estimatorParamMaps=grid_c,\n               evaluator=evaluator).fit(df_taxi2)\nprint('fits:', len(calls))\nprint('k of each fit:', calls)",
    "out": "fits: 10\nk of each fit: [2, 4, 8, 2, 4, 8, 2, 4, 8, 4]\n",
    "err": null
   },
   "cv.count5": {
    "code": "calls.clear()\nCrossValidator(estimator=pipe_c, estimatorParamMaps=grid_c,\n               evaluator=evaluator, numFolds=5).fit(df_taxi2)\nprint('fits:', len(calls))",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell cv.count5, line 3\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o255.evaluate.\n: java.lang.AssertionError: assertion failed: Number of clusters must be greater than one."
   },
   "cv.submodels": {
    "code": "cv_sub = CrossValidator(estimator=pipe, estimatorParamMaps=paramGrid,\n                        evaluator=evaluator, collectSubModels=True).fit(df_taxi2)\nprint(len(cv_sub.subModels), 'folds')\nprint(len(cv_sub.subModels[0]), 'models per fold')",
    "out": "3 folds\n3 models per fold\n",
    "err": null
   },
   "cv.grid2": {
    "code": "grid2 = (ParamGridBuilder()\n            .addGrid(kmeans.k, [2, 4, 8])\n            .addGrid(kmeans.maxIter, [5, 20])\n            .build())\nprint(len(grid2))\nfor m in grid2:\n    print({p.name: v for p, v in m.items()})",
    "out": "6\n{'k': 2, 'maxIter': 5}\n{'k': 2, 'maxIter': 20}\n{'k': 4, 'maxIter': 5}\n{'k': 4, 'maxIter': 20}\n{'k': 8, 'maxIter': 5}\n{'k': 8, 'maxIter': 20}\n",
    "err": null
   },
   "cv.grid2_count": {
    "code": "calls.clear()\ngrid2_c = (ParamGridBuilder()\n              .addGrid(counting.k, [2, 4, 8])\n              .addGrid(counting.maxIter, [5, 20])\n              .build())\nCrossValidator(estimator=pipe_c, estimatorParamMaps=grid2_c,\n               evaluator=evaluator).fit(df_taxi2)\nprint('fits:', len(calls))",
    "out": "fits: 19\n",
    "err": null
   },
   "cv.wrong_parent": {
    "code": "other = KMeans()\ngrid_other = ParamGridBuilder().addGrid(other.k, [2, 4, 8]).build()\ncv_other = CrossValidator(estimator=pipe, estimatorParamMaps=grid_other,\n                          evaluator=evaluator).fit(df_taxi2)\nprint(cv_other.avgMetrics)\nprint('best k =', cv_other.bestModel.stages[-1].getK())",
    "out": "[np.float64(0.5485155363616202), np.float64(0.5485155363616202), np.float64(0.5485155363616202)]\nbest k = 8\n",
    "err": null
   },
   "cv.nobuild": {
    "code": "grid_nb = ParamGridBuilder().addGrid(kmeans.k, [2, 4, 8])\nCrossValidator(estimator=pipe, estimatorParamMaps=grid_nb,\n               evaluator=evaluator).fit(df_taxi2)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell cv.nobuild, line 3\n  ...\nTypeError: object of type 'ParamGridBuilder' has no len()"
   },
   "cv.transform": {
    "code": "cv_trained.transform(df_taxi2).select('pickup_longitude', 'pickup_latitude', 'prediction').show(6)",
    "out": "+----------------+---------------+----------+\n|pickup_longitude|pickup_latitude|prediction|\n+----------------+---------------+----------+\n|        -73.9871|        40.7562|         3|\n|        -73.9822|        40.7604|         3|\n|        -73.9849|        40.7551|         3|\n|         -73.981|        40.7589|         3|\n|        -73.9887|         40.761|         3|\n|        -73.9858|        40.7577|         3|\n+----------------+---------------+----------+\nonly showing top 6 rows\n",
    "err": null
   },
   "cv.parallel": {
    "code": "cv_par = CrossValidator(estimator=pipe, estimatorParamMaps=paramGrid,\n                        evaluator=evaluator, parallelism=3).fit(df_taxi2)\ncv_par.avgMetrics",
    "out": "[np.float64(0.7021615451972903), np.float64(0.9492149158423991), np.float64(0.5485155363616202)]\n",
    "err": null
   },
   "cv.seed7": {
    "code": "cv_s7 = CrossValidator(estimator=pipe, estimatorParamMaps=paramGrid,\n                       evaluator=evaluator, seed=7).fit(df_taxi2)\ncv_s7.avgMetrics",
    "out": "[np.float64(0.71559939395818), np.float64(0.7749370136781403), np.float64(0.24591767004419438)]\n",
    "err": null
   },
   "tvs.fit": {
    "code": "from pyspark.ml.tuning import TrainValidationSplit\ntvs = TrainValidationSplit(estimator=pipe, estimatorParamMaps=paramGrid,\n                           evaluator=evaluator, trainRatio=0.75)\ntvs_trained = tvs.fit(df_taxi2)\nprint(tvs_trained.validationMetrics)\nprint('best k =', tvs_trained.bestModel.stages[-1].getK())",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell tvs.fit, line 4\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o255.evaluate.\n: java.lang.AssertionError: assertion failed: Number of clusters must be greater than one."
   },
   "tvs.defaults": {
    "code": "print('trainRatio =', TrainValidationSplit().getTrainRatio())",
    "out": "trainRatio = 0.75\n",
    "err": null
   },
   "tvs.count": {
    "code": "calls.clear()\nTrainValidationSplit(estimator=pipe_c, estimatorParamMaps=grid_c,\n                     evaluator=evaluator, trainRatio=0.75).fit(df_taxi2)\nprint('fits:', len(calls))",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell tvs.count, line 3\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o255.evaluate.\n: java.lang.AssertionError: assertion failed: Number of clusters must be greater than one."
   },
   "reg.cv": {
    "code": "from pyspark.ml.regression import LinearRegression\nfrom pyspark.ml.evaluation import RegressionEvaluator\ntrips = spark.read.csv('taxi12.csv', header=True, inferSchema=True)\nlr = LinearRegression(featuresCol='features', labelCol='fare_amount')\nreg_pipe = Pipeline(stages=[\n    VectorAssembler(inputCols=['trip_distance'], outputCol='features'),\n    lr])\nreg_grid = ParamGridBuilder().addGrid(lr.regParam, [0.0, 1.0, 10.0]).build()\nrmse = RegressionEvaluator(labelCol='fare_amount', metricName='rmse')\nreg_cv = CrossValidator(estimator=reg_pipe, estimatorParamMaps=reg_grid,\n                        evaluator=rmse, numFolds=3, seed=42).fit(trips)\nprint(reg_cv.avgMetrics)\nprint('best regParam =', reg_cv.bestModel.stages[-1].getRegParam())",
    "out": "[np.float64(1.6257451516905406), np.float64(1.9898547779410052), np.float64(5.658355330416388)]\nbest regParam = 0.0\n",
    "err": null
   },
   "reg.larger": {
    "code": "print('rmse:', RegressionEvaluator(metricName='rmse').isLargerBetter())\nprint('r2:  ', RegressionEvaluator(metricName='r2').isLargerBetter())",
    "out": "rmse: False\nr2:   True\n",
    "err": null
   },
   "reg.r2": {
    "code": "r2 = RegressionEvaluator(labelCol='fare_amount', metricName='r2')\nreg_cv_r2 = CrossValidator(estimator=reg_pipe, estimatorParamMaps=reg_grid,\n                           evaluator=r2, numFolds=3, seed=42).fit(trips)\nprint(reg_cv_r2.avgMetrics)\nprint('best regParam =', reg_cv_r2.bestModel.stages[-1].getRegParam())",
    "out": "[np.float64(0.8178118624058915), np.float64(0.5412899296887633), np.float64(-2.586960781104963)]\nbest regParam = 0.0\n",
    "err": null
   },
   "reg.coef": {
    "code": "best_lr = reg_cv.bestModel.stages[-1]\nprint('slope =', best_lr.coefficients[0])\nprint('intercept =', best_lr.intercept)",
    "out": "slope = 3.3180919560198356\nintercept = 3.8669415830876193\n",
    "err": null
   },
   "tvs.seed_search": {
    "code": "ok = []\nfor seed in range(1, 13):\n    try:\n        m = TrainValidationSplit(estimator=pipe, estimatorParamMaps=paramGrid,\n                                 evaluator=evaluator, trainRatio=0.75, seed=seed).fit(df_taxi2)\n        ok.append(seed)\n        print(seed, [round(v, 4) for v in m.validationMetrics], m.bestModel.stages[-1].getK())\n    except Exception as e:\n        print(seed, 'error')",
    "out": "1 [0.7997, 0.7997, 0.4662] 2\n2 [0.6666, 0.6666, 0.6666] 2\n3 [0.7377, 0.8967, 0.3733] 4\n4 [0.7669, 0.6664, 0.6664] 2\n5 [0.9788, 0.4998, 0.4998] 2\n6 error\n7 [0.754, 0.5939, 0.9954] 8\n8 error\n9 error\n10 [0.9742, 0.9971, 0.9971] 4\n11 [0.8679, 0.6246, 0.6246] 2\n12 error\n",
    "err": null
   },
   "tvs.reg": {
    "code": "tvs = TrainValidationSplit(estimator=reg_pipe, estimatorParamMaps=reg_grid,\n                           evaluator=rmse, trainRatio=0.75, seed=42)\ntvs_trained = tvs.fit(trips)\nprint(tvs_trained.validationMetrics)\nprint('best regParam =', tvs_trained.bestModel.stages[-1].getRegParam())",
    "out": "[2.135628566763242, 1.601355768093738, 5.288784067860013]\nbest regParam = 1.0\n",
    "err": null
   },
   "tvs.count_reg": {
    "code": "calls = []\nclass CountingLR(LinearRegression):\n    def _fit(self, dataset):\n        calls.append(self.getRegParam())\n        return super()._fit(dataset)\n\ncounting_lr = CountingLR(featuresCol='features', labelCol='fare_amount')\npipe_lr = Pipeline(stages=[VectorAssembler(inputCols=['trip_distance'], outputCol='features'), counting_lr])\ngrid_lr = ParamGridBuilder().addGrid(counting_lr.regParam, [0.0, 1.0, 10.0]).build()\nTrainValidationSplit(estimator=pipe_lr, estimatorParamMaps=grid_lr,\n                     evaluator=rmse, trainRatio=0.75, seed=42).fit(trips)\nprint('fits:', len(calls))\nprint('regParam of each fit:', calls)",
    "out": "fits: 4\nregParam of each fit: [0.0, 1.0, 10.0, 1.0]\n",
    "err": null
   },
   "cv.count_reg5": {
    "code": "calls.clear()\nCrossValidator(estimator=pipe_lr, estimatorParamMaps=grid_lr,\n               evaluator=rmse, numFolds=5, seed=42).fit(trips)\nprint('fits:', len(calls))",
    "out": "fits: 16\n",
    "err": null
   }
  };

  // ==========================================================================================
  // Conventions (SOURCE_NOTES.md):
  // - Points are [east, north]; trips are numbered 1..n in file order; clusters 0..k-1.
  // - Distances are SQUARED Euclidean (what KMeans minimises and what ClusteringEvaluator's default
  //   distanceMeasure 'squaredEuclidean' uses); ties go to the lower cluster number.
  // - Silhouette, Spark's way: a = sum of squared distances to the other members of the own cluster
  //   / (size - 1); b = smallest mean squared distance to another cluster; s = (b - a) / max(a, b);
  //   a point alone in its cluster scores 0; the score is the mean over all points.
  // - Lloyd's algorithm: assign every point, then move every center to the mean of its points (an
  //   empty cluster keeps its center); stop after a pass in which no center moves.
  // - Tuning: ParamGridBuilder varies the FIRST added parameter slowest; CrossValidator fits
  //   folds x grid models, then refits the best parameters on all rows (+1); TrainValidationSplit
  //   fits grid models, then refits (+1). Best = max of the metric if isLargerBetter, else min.
  // ==========================================================================================

  // ---- real cells ----------------------------------------------------------------------------
  function realEntry(k) {
    const e = REAL[k];
    if (!e) throw new Error('REAL has no entry ' + k);
    return e;
  }
  const fence = (s) => '```text\n' + s + '\n```';
  function realText(k) {
    const e = realEntry(k);
    const out = e.out.replace(/\n+$/, '');
    return e.err ? (out ? out + '\n' : '') + e.err : out;
  }
  function finalLine(err) {
    const ls = String(err).split('\n').filter((l) => l.trim() !== '');
    for (let i = ls.length - 1; i >= 0; i--) if (!/^\s/.test(ls[i])) return ls[i].replace(/^:\s*/, '');
    return ls[ls.length - 1];
  }
  // Any REAL entry as a notebook cell: its code, and what it printed as a ```text block.
  function realCell({ key }) {
    const e = realEntry(key);
    const t = realText(key);
    const fl = e.err ? finalLine(e.err) : null;
    return {
      key, code: e.code, ok: !e.err, printed: e.out.replace(/\n+$/, ''),
      out: t ? fence(t) : '_(prints nothing)_',
      final: fl, ename: fl ? fl.split(':')[0].split('.').pop() : null,
    };
  }
  // Several real cells as one Markdown block: each cell's code in a python fence, then its output.
  function realCells({ keys }) {
    const parts = keys.map((k) => {
      const e = realEntry(k);
      const t = realText(k);
      return '```python\n' + e.code + '\n```' + (t ? '\n' + fence(t) : '');
    });
    return { md: parts.join('\n\n') };
  }

  // ---- parsing numbers out of real outputs ---------------------------------------------------
  const NUM = /-?\d+(?:\.\d*)?(?:e-?\d+)?/g;
  function numsIn(s) { return (String(s).match(NUM) || []).map(Number); }
  // The floats of a printed Python list such as [np.float64(0.70), np.float64(0.94)] or [1.6, 2.0].
  function listFloats(line) {
    const inner = String(line).replace(/np\.float64\(/g, '(');
    return numsIn(inner);
  }
  function lineAfter(text, prefix) {
    const l = String(text).split('\n').find((x) => x.startsWith(prefix));
    if (l === undefined) throw new Error('no line starting with ' + prefix);
    return l.slice(prefix.length);
  }
  // Centers printed by `for c in model.clusterCenters(): print(c)` -> [[x, y], ...]
  function realCenters(key) {
    return realEntry(key).out.split('\n').filter((l) => /^\[/.test(l) && !/^\[\d+,/.test(l) && l.indexOf('|') < 0)
      .map((l) => numsIn(l));
  }
  // Last integer column of a show() table (the prediction column), rows in order.
  function realPredictions(key) {
    return realEntry(key).out.split('\n').filter((l) => /^\|\s*\d+\|/.test(l))
      .map((l) => { const cells = l.split('|').filter((c) => c.trim() !== ''); return Number(cells[cells.length - 1]); });
  }

  // ---- geometry --------------------------------------------------------------------------------
  function toPts(src) {
    if (Array.isArray(src)) {
      return {
        ids: src.map((p, i) => (p && p.id !== undefined ? p.id : i + 1)),
        pts: src.map((p) => (Array.isArray(p) ? [p[0], p[1]] : [p.x, p.y])),
      };
    }
    const c = src.columns;
    const ix = c.indexOf('east_km'), iy = c.indexOf('north_km'), it = c.indexOf('trip');
    return { ids: src.rows.map((r, i) => (it >= 0 ? r[it] : i + 1)), pts: src.rows.map((r) => [r[ix], r[iy]]) };
  }
  const d2 = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]);
  const dE = (a, b) => Math.sqrt(d2(a, b));
  const r2 = (x) => Math.round(x * 100) / 100;
  const r4 = (x) => Math.round(x * 10000) / 10000;
  // Short decimal text for labels: 6.25, 7.33, 14
  const nf = (x) => String(r2(x));
  const nf4 = (x) => String(r4(x));
  const ptTex = (p) => '(' + nf(p[0]) + ',\\ ' + nf(p[1]) + ')';
  function nearest(p, centers) {
    let best = 0;
    const ds = centers.map((c) => d2(p, c));
    for (let j = 1; j < ds.length; j++) if (ds[j] < ds[best]) best = j;
    return { label: best, ds };
  }

  // ---- k-means -----------------------------------------------------------------------------
  // Assignment step: every point goes to its nearest center (squared distance; ties -> lower number).
  function assign({ points, centers }) {
    const { ids, pts } = toPts(points);
    const rows = pts.map((p) => nearest(p, centers));
    return { ids, labels: rows.map((r) => r.label), dists: rows.map((r) => r.ds), best: rows.map((r) => r.ds[r.label]) };
  }
  // Update step: every center moves to the mean of its points; an empty cluster keeps its center.
  function updateCenters({ points, labels, centers }) {
    const { ids, pts } = toPts(points);
    const k = centers.length;
    const members = Array.from({ length: k }, () => []);
    labels.forEach((l, i) => members[l].push(i));
    const out = members.map((m, j) => (m.length === 0 ? centers[j].slice()
      : [m.reduce((s, i) => s + pts[i][0], 0) / m.length, m.reduce((s, i) => s + pts[i][1], 0) / m.length]));
    return { centers: out, members: members.map((m) => m.map((i) => ids[i])), sizes: members.map((m) => m.length) };
  }
  // Training cost: the sum over points of the squared distance to the center of the point's cluster.
  // roles: pts (Matrix of the points), code, formula
  function kmeansCost({ points, centers, labels }) {
    const { ids, pts } = toPts(points);
    const lab = labels || pts.map((p) => nearest(p, centers).label);
    const per = pts.map((p, i) => d2(p, centers[lab[i]]));
    const cost = per.reduce((s, v) => s + v, 0);
    const trace = [{ label: 'Start the total at 0.', code: 'total', math: 'total', vars: { cost: 0 },
      ops: [{ role: 'pts', cmd: 'clear' }] }];
    let run = 0;
    per.forEach((v, i) => {
      run += v;
      const c = centers[lab[i]];
      trace.push({
        label: 'Trip ' + ids[i] + ': $(' + nf(pts[i][0]) + '-' + nf(c[0]) + ')^2+(' + nf(pts[i][1]) + '-' + nf(c[1]) + ')^2 = ' + nf(v) + '$; total ' + nf(run),
        code: 'term', math: 'term', vars: { trip: ids[i], cluster: lab[i], d2: r4(v), cost: r4(run) },
        ops: [{ role: 'pts', cmd: 'highlight', args: { sel: 'row:' + ids[i] } }, { role: 'pts', cmd: 'annotate', args: { sel: 'row:' + ids[i], text: nf(v) } }],
      });
    });
    trace.push({ label: 'Training cost $= ' + nf(cost) + '$', code: 'total', math: 'total', vars: { cost: r4(cost) },
      ops: [{ role: 'pts', cmd: 'highlight', args: { sel: ids.map((t) => 'row:' + t), tone: 'good' } }] });
    return { labels: lab, per, cost, termsTex: per.map(nf).join(' + '), trace };
  }
  // Lloyd's algorithm from given starting centers.
  function lloydRun(pts, init, maxIter) {
    let centers = init.map((c) => c.slice());
    let prev = null;
    const passes = [];
    for (let t = 1; t <= maxIter; t++) {
      const rows = pts.map((p) => nearest(p, centers));
      const labels = rows.map((r) => r.label);
      const k = centers.length;
      const members = Array.from({ length: k }, () => []);
      labels.forEach((l, i) => members[l].push(i));
      const after = members.map((m, j) => (m.length === 0 ? centers[j].slice()
        : [m.reduce((s, i) => s + pts[i][0], 0) / m.length, m.reduce((s, i) => s + pts[i][1], 0) / m.length]));
      const moved = after.map((c, j) => d2(c, centers[j]) > 1e-12);
      const switched = prev ? labels.map((l, i) => (l !== prev[i] ? i : -1)).filter((i) => i >= 0) : [];
      passes.push({ pass: t, before: centers, labels, dists: rows.map((r) => r.ds), after, members, moved, switched });
      centers = after;
      prev = labels;
      if (!moved.some((m) => m)) break;
    }
    const last = passes[passes.length - 1];
    const cost = pts.reduce((s, p, i) => s + d2(p, centers[last.labels[i]]), 0);
    return { passes, centers, labels: last.labels, cost };
  }
  // roles: pts (Matrix of the points, rows = trip numbers), code, formula
  function lloyd({ points, init, maxIter = 20 }) {
    const { ids, pts } = toPts(points);
    const run = lloydRun(pts, init, maxIter);
    const trace = [];
    run.passes.forEach((ps) => {
      trace.push({ label: 'Pass ' + ps.pass + ': centers ' + ps.before.map((c, j) => 'c' + j + ' $' + ptTex(c) + '$').join(', '),
        code: 'loop', math: 'loop', vars: { pass: ps.pass },
        ops: [{ role: 'pts', cmd: 'clear' }] });
      ps.labels.forEach((l, i) => {
        trace.push({
          label: 'Trip ' + ids[i] + ': $d^2$ = ' + ps.dists[i].map(nf).join(', ') + ' → cluster ' + l,
          code: 'assign', math: 'assign', vars: { pass: ps.pass, trip: ids[i], d2: ps.dists[i].map(r4), cluster: l },
          ops: [{ role: 'pts', cmd: 'highlight', args: { sel: 'row:' + ids[i] } }, { role: 'pts', cmd: 'annotate', args: { sel: 'row:' + ids[i], text: 'cluster ' + l } }],
        });
      });
      ps.after.forEach((c, j) => {
        const m = ps.members[j];
        trace.push({
          label: m.length ? 'c' + j + ' = mean of trips ' + m.map((i) => ids[i]).join(', ') + ' = $' + ptTex(c) + '$' : 'c' + j + ' has no trips: it stays put',
          code: 'update', math: 'update', vars: { pass: ps.pass, cluster: j, center: [r4(c[0]), r4(c[1])] },
          ops: m.length ? [{ role: 'pts', cmd: 'highlight', args: { sel: m.map((i) => 'row:' + ids[i]), tone: 'good' } }] : [],
        });
      });
      const anyMoved = ps.moved.some((x) => x);
      trace.push({ label: anyMoved ? 'Some center moved, so run another pass.' : 'No center moved: stop. ' + ps.pass + ' passes.',
        code: 'stop', math: 'stop', vars: { pass: ps.pass, moved: anyMoved },
        ops: [{ role: 'pts', cmd: 'clear' }] });
    });
    return {
      ids, centers: run.centers, labels: run.labels, cost: run.cost, passes: run.passes.length,
      sizes: run.centers.map((c, j) => run.labels.filter((l) => l === j).length),
      history: run.passes.map((p) => ({ pass: p.pass, labels: p.labels, after: p.after, switched: p.switched.map((i) => ids[i]) })),
      trace,
    };
  }

  // ---- Lloyd worksheet + walk (Intuition count-along) ----------------------------------------
  function lloydEvents(pts, init) {
    const run = lloydRun(pts, init, 20);
    const ev = [];
    run.passes.forEach((ps, pi) => {
      pts.forEach((p, i) => ev.push({ kind: 'assign', pi, i }));
      ps.after.forEach((c, j) => ev.push({ kind: 'update', pi, j }));
    });
    return { run, ev };
  }
  // The pass being worked at progress upTo (0..events), how many of its points are assigned,
  // and the centers as they stand.
  function lloydState(pts, init, upTo) {
    const { run, ev } = lloydEvents(pts, init);
    const n = pts.length;
    const u = Math.max(0, Math.min(upTo, ev.length));
    const lastDone = u > 0 ? ev[u - 1] : null;
    let pi = lastDone ? lastDone.pi : 0;
    let assigned = 0, updated = 0;
    if (lastDone) {
      if (lastDone.kind === 'assign') { assigned = lastDone.i + 1; updated = 0; }
      else { assigned = n; updated = lastDone.j + 1; }
    }
    const ps = run.passes[pi];
    const centers = ps.before.map((c, j) => (j < updated ? ps.after[j] : c));
    return { run, ev, pi, ps, assigned, updated, centers, done: u === ev.length, total: ev.length };
  }
  function lloydSheet({ points, init, upTo }) {
    const { ids, pts } = toPts(points);
    const st = lloydState(pts, init, upTo);
    const k = init.length;
    const cols = ['east', 'north'].concat(Array.from({ length: k }, (_, j) => 'd2_c' + j)).concat(['cluster']);
    const values = pts.map((p, i) => {
      const filled = i < st.assigned;
      return [p[0], p[1]].concat(st.ps.dists[i].map((d) => (filled ? r4(d) : null))).concat([filled ? st.ps.labels[i] : null]);
    });
    // Chart: each point coloured by its latest label (this pass if assigned, else the previous pass).
    const prevLabels = st.pi > 0 ? st.run.passes[st.pi - 1].labels : null;
    const lab = pts.map((p, i) => (i < st.assigned ? st.ps.labels[i] : prevLabels ? prevLabels[i] : null));
    const series = [];
    for (let j = 0; j < k; j++) {
      const m = pts.filter((p, i) => lab[i] === j);
      series.push({ name: 'cluster ' + j, x: m.map((p) => p[0]), y: m.map((p) => p[1]) });
    }
    const wait = pts.filter((p, i) => lab[i] === null);
    if (wait.length) series.push({ name: 'not yet assigned', x: wait.map((p) => p[0]), y: wait.map((p) => p[1]) });
    series.push({ name: 'centers', x: st.centers.map((c) => r4(c[0])), y: st.centers.map((c) => r4(c[1])) });
    return {
      rows: ids.map(String), cols, values, pass: st.ps.pass, total: st.total, done: st.done,
      centerRows: st.centers.map((c, j) => 'c' + j), centerCols: ['east', 'north'], centerValues: st.centers.map((c) => [r4(c[0]), r4(c[1])]),
      series,
    };
  }
  // roles: sheet (the worksheet Matrix), centers (the centers Matrix)
  function lloydWalk({ points, init }) {
    const { ids, pts } = toPts(points);
    const { run, ev } = lloydEvents(pts, init);
    const trace = ev.map((e, s) => {
      const ps = run.passes[e.pi];
      if (e.kind === 'assign') {
        const ds = ps.dists[e.i];
        const l = ps.labels[e.i];
        const was = e.pi > 0 ? run.passes[e.pi - 1].labels[e.i] : null;
        const note = was === null ? '' : was === l ? ' (no change)' : ' (was ' + was + ')';
        return {
          label: 'Pass ' + ps.pass + ', trip ' + ids[e.i] + ': $d^2$ = ' + ds.map(nf).join(', ') + ' → cluster ' + l + note,
          patch: { lloydUpTo: s + 1 }, vars: { pass: ps.pass, trip: ids[e.i], cluster: l },
          ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + ids[e.i] } }],
        };
      }
      const m = ps.members[e.j];
      const c = ps.after[e.j];
      const lbl = m.length
        ? 'c' + e.j + ' moves to the mean of trips ' + m.map((i) => ids[i]).join(', ') + ': $' + ptTex(c) + '$'
        : 'c' + e.j + ' has no trips and stays put';
      const stop = e.j === ps.after.length - 1 && !ps.moved.some((x) => x) ? '. Nothing moved: done.' : '';
      return { label: lbl + stop, patch: { lloydUpTo: s + 1 }, vars: { pass: ps.pass, center: e.j },
        ops: [{ role: 'centers', cmd: 'highlight', args: { sel: 'row:c' + e.j, tone: 'good' } }] };
    });
    return { trace, steps: trace.length, passes: run.passes.length, cost: run.cost };
  }

  // ---- views of the lesson tables --------------------------------------------------------------
  function pointsView({ points, labels }) {
    const { ids, pts } = toPts(points);
    const cols = labels ? ['east', 'north', 'cluster'] : ['east', 'north'];
    return { rows: ids.map(String), cols, values: pts.map((p, i) => (labels ? [p[0], p[1], labels[i]] : [p[0], p[1]])) };
  }
  // Scatter series: one per cluster (or one 'trips' series), plus the centers if given.
  function scatter({ points, labels, centers }) {
    const { pts } = toPts(points);
    const series = [];
    if (labels) {
      const k = Math.max.apply(null, labels) + 1;
      for (let j = 0; j < k; j++) {
        const m = pts.filter((p, i) => labels[i] === j);
        series.push({ name: 'cluster ' + j, x: m.map((p) => p[0]), y: m.map((p) => p[1]) });
      }
    } else series.push({ name: 'trips', x: pts.map((p) => p[0]), y: pts.map((p) => p[1]) });
    if (centers) series.push({ name: 'centers', x: centers.map((c) => r4(c[0])), y: centers.map((c) => r4(c[1])) });
    return { series };
  }
  // The real Spark k = 3 run on pickups8: centers, labels, cost (parsed from REAL).
  function sparkK3() {
    const centers = realCenters('km.centers3');
    const labels = realPredictions('km.predict3');
    const cost = Number(lineAfter(realEntry('km.summary3').out, 'trainingCost = '));
    return { centers, labels, cost, k: centers.length };
  }
  function sparkRun({ which }) {
    if (which === 'k3') return sparkK3();
    if (which === 'k2') {
      const out = realEntry('km.fit2').out;
      return { centers: realCenters('km.fit2'), labels: realPredictions('km.fit2'), cost: Number(lineAfter(out, 'trainingCost = ')), k: 2 };
    }
    if (which === 'random') {
      const out = realEntry('km.random_init').out;
      return { centers: realCenters('km.random_init'), sizes: listFloats(lineAfter(out, 'clusterSizes = ')),
        cost: Number(lineAfter(out, 'trainingCost = ')), k: 3 };
    }
    throw new Error('unknown run ' + which);
  }

  // ---- silhouette (Spark's ClusteringEvaluator: squaredEuclidean by default) ------------------
  function silPoint(pts, labels, i, dist) {
    const own = labels[i];
    const ks = Array.from(new Set(labels)).sort((a, b) => a - b);
    const ownIdx = pts.map((p, j) => j).filter((j) => labels[j] === own && j !== i);
    if (ownIdx.length === 0) return { a: 0, b: null, s: 0, own, nearest: null, single: true, ownIdx, others: [] };
    const a = ownIdx.reduce((s, j) => s + dist(pts[i], pts[j]), 0) / ownIdx.length;
    const others = ks.filter((c) => c !== own).map((c) => {
      const idx = pts.map((p, j) => j).filter((j) => labels[j] === c);
      return { cluster: c, idx, mean: idx.reduce((s, j) => s + dist(pts[i], pts[j]), 0) / idx.length };
    });
    let nb = others[0];
    others.forEach((o) => { if (o.mean < nb.mean) nb = o; });
    const b = nb.mean;
    const s = a < b ? 1 - a / b : a > b ? b / a - 1 : 0;
    return { a, b, s, own, nearest: nb.cluster, single: false, ownIdx, others };
  }
  // roles: sheet (Matrix of trips with a, b, s columns), code, formula
  function silhouette({ points, labels, distance = 'squaredEuclidean' }) {
    const { ids, pts } = toPts(points);
    const dist = distance === 'euclidean' ? dE : d2;
    const per = pts.map((p, i) => silPoint(pts, labels, i, dist));
    const mean = per.reduce((s, v) => s + v.s, 0) / per.length;
    const trace = [{ label: 'For every trip: a (own cluster), b (nearest other cluster), then s.', code: 'loop', math: 'loop', vars: {},
      ops: [{ role: 'sheet', cmd: 'clear' }] }];
    let run = 0;
    per.forEach((v, i) => {
      run += v.s;
      trace.push({ label: 'Trip ' + ids[i] + ': a = ' + nf(v.a) + (v.single ? ' (alone: s = 0)' : ', b = ' + nf(v.b) + ' (cluster ' + v.nearest + ')'),
        code: 'ab', math: 'ab', vars: { trip: ids[i], a: r4(v.a), b: v.b === null ? null : r4(v.b) },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + ids[i] } }] });
      trace.push({ label: 'Trip ' + ids[i] + ': $s = ' + (v.single ? '0' : '(' + nf(v.b) + '-' + nf(v.a) + ')/' + nf(Math.max(v.a, v.b)) + ' = ' + nf4(v.s)) + '$',
        code: 's', math: 's', vars: { trip: ids[i], s: r4(v.s), sumS: r4(run) },
        ops: [{ role: 'sheet', cmd: 'annotate', args: { sel: 'row:' + ids[i], text: 's = ' + nf4(v.s) } }] });
    });
    trace.push({ label: 'Mean of the ' + per.length + ' scores: $' + nf4(run) + '/' + per.length + ' = ' + nf4(mean) + '$', code: 'mean', math: 'mean', vars: { score: r4(mean) },
      ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: ids.map((t) => 'row:' + t), tone: 'good' } }] });
    return {
      ids, per: per.map((v, i) => ({ trip: ids[i], a: v.a, b: v.b, s: v.s, cluster: v.own, nearest: v.nearest })),
      s: per.map((v) => v.s), mean, lowest: ids[per.reduce((m, v, i) => (v.s < per[m].s ? i : m), 0)], trace,
    };
  }
  // One point's silhouette written out term by term (Formula steps + numbers for gates).
  function silhouetteDetail({ points, labels, trip }) {
    const { ids, pts } = toPts(points);
    const i = ids.indexOf(trip);
    const v = silPoint(pts, labels, i, d2);
    const ownTerms = v.ownIdx.map((j) => nf(d2(pts[i], pts[j])));
    const oth = v.others.map((o) => ({ cluster: o.cluster, terms: o.idx.map((j) => nf(d2(pts[i], pts[j]))), n: o.idx.length, mean: o.mean }));
    const aTex = 'a = \\frac{' + ownTerms.join(' + ') + '}{' + ownTerms.length + '} = ' + nf(v.a);
    const bTex = oth.map((o) => '\\text{to cluster ' + o.cluster + '}: \\frac{' + o.terms.join(' + ') + '}{' + o.n + '} = ' + nf(o.mean)).join(',\\quad ');
    const sTex = 's = \\frac{b - a}{\\max(a, b)} = \\frac{' + nf(v.b) + ' - ' + nf(v.a) + '}{' + nf(Math.max(v.a, v.b)) + '} = ' + nf4(v.s);
    return { trip, a: v.a, b: v.b, s: v.s, own: v.own, nearest: v.nearest, ownTerms, others: oth, aTex, bTex, sTex };
  }
  // Worksheet: a, b, s for trips 1..upTo; the mean once every trip is done.
  function silSheet({ points, labels, upTo: u1 = 0, upTo2 = 0 }) {
    const upTo = Math.max(u1, upTo2);
    const { ids, pts } = toPts(points);
    const per = pts.map((p, i) => silPoint(pts, labels, i, d2));
    const values = per.map((v, i) => (i < upTo ? [labels[i], r4(v.a), v.b === null ? null : r4(v.b), r4(v.s)] : [labels[i], null, null, null]));
    const done = upTo >= pts.length;
    const mean = per.reduce((s, v) => s + v.s, 0) / per.length;
    return { rows: ids.map(String), cols: ['cluster', 'a', 'b', 's'], values, done, mean: done ? mean : null, meanText: done ? nf4(mean) : '?' };
  }
  // roles: sheet
  function silWalk({ points, labels, from = 0 }) {
    const { ids, pts } = toPts(points);
    const per = pts.map((p, i) => silPoint(pts, labels, i, d2));
    const trace = [];
    for (let i = from; i < pts.length; i++) {
      const v = per[i];
      trace.push({
        label: v.single ? 'Trip ' + ids[i] + ' is alone in its cluster: s = 0'
          : 'Trip ' + ids[i] + ': a = ' + nf(v.a) + ', b = ' + nf(v.b) + ', $s = (' + nf(v.b) + '-' + nf(v.a) + ')/' + nf(Math.max(v.a, v.b)) + ' = ' + nf4(v.s) + '$',
        patch: { silUpTo: i + 1 }, vars: { trip: ids[i], s: r4(v.s) },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + ids[i] } }],
      });
    }
    const mean = per.reduce((s, v) => s + v.s, 0) / per.length;
    trace.push({ label: 'Average of the ' + pts.length + ' scores = ' + nf4(mean), patch: { silUpTo: pts.length }, vars: { score: r4(mean) } });
    return { trace, steps: trace.length, mean };
  }

  // ---- choosing k: the real sweep (silhouette and training cost for k = 2..5) ---------------
  function kSweep() {
    const rows = realEntry('ev.choose_k').out.split('\n').filter((l) => /^\d/.test(l)).map(numsIn);
    const ks = rows.map((r) => r[0]);
    const sil = rows.map((r) => r[1]);
    const cost = rows.map((r) => r[2]);
    let bi = 0;
    sil.forEach((v, i) => { if (v > sil[bi]) bi = i; });
    return { ks, sil, cost, bestK: ks[bi], bestSil: sil[bi],
      silSeries: [{ name: 'silhouette', x: ks, y: sil }], costSeries: [{ name: 'training cost', x: ks, y: cost }] };
  }
  // The sweep at one k (for a slider): silhouette and cost.
  function kAt({ k }) {
    const s = kSweep();
    const i = s.ks.indexOf(k);
    return { k, sil: i >= 0 ? s.sil[i] : null, cost: i >= 0 ? s.cost[i] : null };
  }

  // ---- tuning ---------------------------------------------------------------------------------
  // ParamGridBuilder: the first added parameter varies slowest (as the real build() lists them).
  function gridEnumerate({ params }) {
    let maps = [{}];
    params.forEach((p) => {
      const next = [];
      maps.forEach((m) => p.values.forEach((v) => { const o = Object.assign({}, m); o[p.name] = v; next.push(o); }));
      maps = next;
    });
    const counts = params.map((p) => p.values.length);
    const size = counts.reduce((a, b) => a * b, 1);
    const names = params.map((p) => p.name);
    const rows = maps.map((m, i) => 'map' + (i + 1));
    const trace = params.map((p, i) => ({
      label: 'addGrid(' + p.name + ', ' + p.values.length + ' values): grid so far $' + counts.slice(0, i + 1).join(' \\times ') + ' = ' + counts.slice(0, i + 1).reduce((a, b) => a * b, 1) + '$',
      code: 'add', math: 'add', vars: { param: p.name, values: p.values.length },
      ops: [{ role: 'maps', cmd: 'highlight', args: { sel: 'col:' + p.name } }] }));
    maps.forEach((m, i) => trace.push({ label: 'Map ' + (i + 1) + ': ' + names.map((n) => n + ' = ' + m[n]).join(', '), code: 'build', math: 'build',
      vars: { map: i + 1 }, ops: [{ role: 'maps', cmd: 'highlight', args: { sel: 'row:map' + (i + 1) } }] }));
    trace.push({ label: 'build() returns a list of ' + size + ' parameter maps', code: 'build', math: 'build', vars: { size },
      ops: [{ role: 'maps', cmd: 'highlight', args: { sel: rows.map((r) => 'row:' + r), tone: 'good' } }] });
    return { maps, size, counts, text: maps.map((m) => '{' + Object.keys(m).map((k) => k + ': ' + m[k]).join(', ') + '}'),
      rows, cols: names, values: maps.map((m) => names.map((n) => (typeof m[n] === 'number' ? m[n] : '\\text{' + String(m[n]).replace(/'/g, '') + '}'))), trace };
  }
  // Fits and evaluations of a tuner.
  // roles: none (code, formula)
  function tuneCount({ method = 'cv', folds = 3, gridSize }) {
    const rounds = method === 'cv' ? folds : 1;
    const evals = rounds * gridSize;
    const fits = evals + 1;
    const trace = [
      { label: method === 'cv' ? folds + ' folds: each grid point is trained on the other ' + (folds - 1) + ' folds' : 'One split: each grid point is trained once on the training part',
        code: 'rounds', math: 'rounds', vars: { rounds }, ops: [{ role: 'plan', cmd: 'highlight', args: { sel: 'item:0' } }] },
      { label: rounds + ' × ' + gridSize + ' = ' + evals + ' models, each scored once by the evaluator', code: 'evals', math: 'evals', vars: { evals }, ops: [{ role: 'plan', cmd: 'highlight', args: { sel: 'item:1' } }] },
      { label: 'Plus 1 refit of the best parameters on all the rows: ' + fits + ' fits', code: 'refit', math: 'refit', vars: { fits }, ops: [{ role: 'plan', cmd: 'highlight', args: { sel: 'item:2' } }] },
    ];
    return { rounds, evals, fits, trace };
  }
  // The order of fits, as the counting estimator saw it: fold by fold, every grid value, then the refit.
  function fitOrder({ folds, values, bestIndex }) {
    const order = [];
    for (let f = 0; f < folds; f++) values.forEach((v) => order.push(v));
    order.push(values[bestIndex]);
    return { order, fits: order.length };
  }
  // Fold x grid worksheet for the cross-validation scene: ticks fill as fits happen.
  function cvSheet({ folds, values, upTo, bestIndex }) {
    const cols = values.map((v) => 'k' + v);
    const rows = Array.from({ length: folds }, (_, f) => 'fold' + (f + 1));
    const g = values.length;
    const valuesM = rows.map((r, f) => values.map((v, j) => (f * g + j < upTo ? '\\checkmark' : '\\cdot')));
    const done = Math.min(upTo, folds * g);
    const refit = upTo > folds * g;
    return { rows, cols, values: valuesM, done, refit, fits: done + (refit ? 1 : 0), bestK: values[bestIndex] };
  }
  // roles: sheet
  function cvWalk({ folds, values, bestIndex }) {
    const g = values.length;
    const trace = [];
    for (let f = 0; f < folds; f++) {
      values.forEach((v, j) => {
        trace.push({ label: 'Fold ' + (f + 1) + ' held out: fit k = ' + v + ' on the other ' + (folds - 1) + ' folds, score it on fold ' + (f + 1) + '. Fit ' + (f * g + j + 1) + '.',
          patch: { cvUpTo: f * g + j + 1 }, vars: { fold: f + 1, k: v, fits: f * g + j + 1 },
          ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'cell:fold' + (f + 1) + ',k' + v } }] });
      });
    }
    trace.push({ label: 'Average each column, pick k = ' + values[bestIndex] + ', refit it on all rows. Fit ' + (folds * g + 1) + '.',
      patch: { cvUpTo: folds * g + 1 }, vars: { fits: folds * g + 1 },
      ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'col:k' + values[bestIndex], tone: 'good' } }] });
    return { trace, steps: trace.length, fits: folds * g + 1 };
  }
  // Pick the best metric: max if larger is better, else min (the first one wins a tie).
  // roles: none (code, formula)
  function pickBest({ metrics, largerBetter: lbIn, values, labels }) {
    const largerBetter = lbIn === true || lbIn === 'yes' || lbIn === 'True' || lbIn === 'true';
    let bi = 0;
    const rows = labels || metrics.map((m, i) => 'v' + i);
    const hl = (i, tone) => [{ role: 'metrics', cmd: 'highlight', args: tone ? { sel: 'row:' + rows[i], tone } : { sel: 'row:' + rows[i] } }];
    const trace = [{ label: 'Start with the first value: ' + nf4(metrics[0]), code: 'start', math: 'start', vars: { best: r4(metrics[0]), index: 0 }, ops: hl(0) }];
    for (let i = 1; i < metrics.length; i++) {
      const better = largerBetter ? metrics[i] > metrics[bi] : metrics[i] < metrics[bi];
      if (better) bi = i;
      trace.push({ label: nf4(metrics[i]) + (better ? (largerBetter ? ' is larger' : ' is smaller') + ': new best' : ': keep ' + nf4(metrics[bi])),
        code: 'compare', math: 'compare', vars: { i, metric: r4(metrics[i]), best: r4(metrics[bi]), index: bi }, ops: hl(i) });
    }
    const vals = values || metrics.map((m, i) => i);
    trace.push({ label: 'Best: index ' + bi + (values ? ' → ' + values[bi] : ''), code: 'result', math: 'result', vars: { index: bi }, ops: hl(bi, 'good') });
    return { bestIndex: bi, best: metrics[bi], bestValue: vals[bi], rows, cols: ['metric'], values: metrics.map((m) => [r4(m)]), trace };
  }
  // A real metric list (avgMetrics or validationMetrics) from REAL, as numbers.
  function realMetrics({ key, line }) {
    const e = realEntry(key);
    const text = line === undefined ? e.out.trim().split('\n').pop() : e.out.split('\n')[line];
    return { metrics: listFloats(text) };
  }
  // A grid of real results ready for a table: value, metric.
  function realTune({ key, values, largerBetter, line, param }) {
    const m = realMetrics({ key, line }).metrics;
    const pb = pickBest({ metrics: m, largerBetter, values });
    return { metrics: m, metricsText: m.map(nf4), bestIndex: pb.bestIndex, bestValue: pb.bestValue, best: pb.best,
      md: mdTable([param || 'value', 'metric'], values.map((v, i) => [i === pb.bestIndex ? '**' + v + '**' : String(v), i === pb.bestIndex ? '**' + nf4(m[i]) + '**' : nf4(m[i])])) };
  }

  // ---- cross-checks against the real runs (examples.yaml) ------------------------------------
  const INIT = [[2, 4], [1, 1], [8, 6]]; // the lesson's start: trips 3, 1, 4 (numbered to match Spark's clusters)
  function crossCheck({ name, points }) {
    const k3 = sparkK3();
    if (name === 'centers3') {
      const L = lloyd({ points, init: INIT });
      const diff = Math.max.apply(null, L.centers.map((c, j) => Math.max(Math.abs(c[0] - k3.centers[j][0]), Math.abs(c[1] - k3.centers[j][1]))));
      return { logic: L.centers, spark: k3.centers, diff };
    }
    if (name === 'labels3') {
      const L = lloyd({ points, init: INIT });
      return { logic: L.labels, spark: k3.labels, diff: L.labels.filter((l, i) => l !== k3.labels[i]).length };
    }
    if (name === 'cost3') {
      const c = kmeansCost({ points, centers: k3.centers }).cost;
      return { logic: c, spark: k3.cost, diff: Math.abs(c - k3.cost) };
    }
    if (name === 'sil3') {
      const s = silhouette({ points, labels: k3.labels }).mean;
      const sp = Number(realEntry('ev.silhouette3').out.trim());
      return { logic: s, spark: sp, diff: Math.abs(s - sp) };
    }
    if (name === 'sil3-euclid') {
      const s = silhouette({ points, labels: k3.labels, distance: 'euclidean' }).mean;
      const sp = Number(lineAfter(realEntry('ev.sklearn').out, 'euclidean:'));
      return { logic: s, spark: sp, diff: Math.abs(s - sp) };
    }
    if (name === 'sil2') {
      const k2 = sparkRun({ which: 'k2' });
      const s = silhouette({ points, labels: k2.labels }).mean;
      const sp = Number(realEntry('ev.silhouette2').out.trim());
      return { logic: s, spark: sp, diff: Math.abs(s - sp) };
    }
    if (name === 'cost2') {
      const k2 = sparkRun({ which: 'k2' });
      const c = kmeansCost({ points, centers: k2.centers, labels: k2.labels }).cost;
      return { logic: c, spark: k2.cost, diff: Math.abs(c - k2.cost) };
    }
    if (name === 'random') {
      const rr = sparkRun({ which: 'random' });
      const c = kmeansCost({ points, centers: rr.centers }).cost;
      return { logic: c, spark: rr.cost, diff: Math.abs(c - rr.cost) };
    }
    throw new Error('unknown check ' + name);
  }
  // Real fit counts printed by the counting estimators.
  function realFits({ key }) {
    return { fits: Number(lineAfter(realEntry(key).out, 'fits: ')) };
  }

  // ==========================================================================================
  // GENERATORS (quiz). Every answer comes from the fns above.
  // ==========================================================================================
  const mdTable = (cols, rows) => ['| ' + cols.join(' | ') + ' |', '|' + cols.map(() => ' ---: ').join('|') + '|']
    .concat(rows.map((r) => '| ' + r.join(' | ') + ' |')).join('\n');
  const ptsTable = (ids, pts, extra) => mdTable(['point', 'x', 'y'].concat(extra ? extra.head : []),
    pts.map((p, i) => [ids[i], p[0], p[1]].concat(extra ? extra.cells[i] : [])));
  const far = (a, b, tol) => Math.abs(a - b) >= 3 * tol;
  const SCEN = [
    { place: 'delivery riders in Makati', thing: 'drop-offs' },
    { place: 'jeepney stops in Cebu', thing: 'stops' },
    { place: 'food stalls at a weekend market', thing: 'stalls' },
    { place: 'bike-share docks in Iloilo', thing: 'docks' },
  ];

  // Squared distance from a point to a center, and which center is nearest.
  function assignQ({ rng, difficulty }) {
    for (;;) {
      const k = difficulty === 1 ? 2 : 3;
      const centers = Array.from({ length: k }, () => [rng.int(0, 10), rng.int(0, 10)]);
      const p = [rng.int(0, 10), rng.int(0, 10)];
      const ds = centers.map((c) => d2(p, c));
      const sorted = ds.slice().sort((a, b) => a - b);
      if (sorted[1] - sorted[0] < 2 || sorted[0] === 0) continue;
      if (centers.some((c, j) => centers.some((e, i) => i < j && d2(c, e) < 4))) continue;
      const lab = nearest(p, centers).label;
      const t = rng.int(0, k - 1);
      const dTarget = ds[t];
      const eu = Math.sqrt(dTarget);
      const man = Math.abs(p[0] - centers[t][0]) + Math.abs(p[1] - centers[t][1]);
      const noSq = (p[0] - centers[t][0]) + (p[1] - centers[t][1]);
      if (!far(eu, dTarget, 0.01) || !far(man, dTarget, 0.01) || Math.abs(dTarget - man) < 1) continue;
      return {
        vars: {
          px: p[0], py: p[1], k, target: t, d2target: dTarget, eu: r4(eu), man, noSq, cluster: lab,
          centersMd: mdTable(['center', 'x', 'y'], centers.map((c, j) => ['c' + j, c[0], c[1]])),
          dsText: ds.map((d, j) => 'c' + j + ': ' + d).join(', '),
        },
        options: centers.map((c, j) => 'cluster ' + j + ' (center c' + j + ')'),
        answer: lab,
        misconceptions: [
          { var: 'eu', feedback: 'You took the square root. KMeans compares **squared** distances: stop before the square root.', for: 'd2target' },
          { var: 'man', feedback: 'You added the gaps without squaring them. Square each gap first, then add.', for: 'd2target' },
        ],
      };
    }
  }
  // New center after an assignment step.
  function updateQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? 3 : 4;
      const pts = Array.from({ length: n }, () => [rng.int(0, 12), rng.int(0, 12)]);
      const old = [rng.int(0, 12), rng.int(0, 12)];
      const mx = pts.reduce((s, p) => s + p[0], 0) / n;
      const my = pts.reduce((s, p) => s + p[1], 0) / n;
      const withOld = (pts.reduce((s, p) => s + p[0], 0) + old[0]) / (n + 1);
      const xs = pts.map((p) => p[0]).sort((a, b) => a - b);
      const med = n % 2 ? xs[(n - 1) / 2] : (xs[n / 2 - 1] + xs[n / 2]) / 2;
      const halfway = (old[0] + mx) / 2;
      if (!far(mx, withOld, 0.01) || !far(mx, med, 0.01) || !far(mx, halfway, 0.01)) continue;
      return {
        vars: { n, ptsMd: ptsTable(pts.map((p, i) => 'P' + (i + 1)), pts), oldX: old[0], oldY: old[1],
          newX: mx, newY: my, withOld: r4(withOld), med, halfway: r4(halfway),
          sumX: pts.reduce((s, p) => s + p[0], 0), sumY: pts.reduce((s, p) => s + p[1], 0) },
        misconceptions: [
          { var: 'withOld', feedback: 'You counted the old center as one of the points. The new center is the mean of the **assigned points only**.', for: 'newX' },
          { var: 'med', feedback: 'That is the median. The update step uses the **mean** (add the coordinates, divide by how many).', for: 'newX' },
          { var: 'halfway', feedback: 'You moved halfway from the old center. k-means jumps all the way to the mean of its points.', for: 'newX' },
        ],
      };
    }
  }
  // Training cost of a small clustering.
  function costQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? 4 : 6;
      const centers = [[rng.int(1, 4), rng.int(1, 4)], [rng.int(7, 10), rng.int(7, 10)]];
      const pts = Array.from({ length: n }, (_, i) => { const c = centers[i % 2]; return [c[0] + rng.int(-2, 2), c[1] + rng.int(-2, 2)]; });
      const r = kmeansCost({ points: pts, centers });
      const sumEu = pts.reduce((s, p, i) => s + dE(p, centers[r.labels[i]]), 0);
      const meanCost = r.cost / n;
      if (r.cost < 4 || !far(r.cost, sumEu, 0.01) || !far(r.cost, meanCost, 0.01)) continue;
      const sc = rng.pick(SCEN);
      return {
        vars: { n, place: sc.place, thing: sc.thing, ptsMd: ptsTable(pts.map((p, i) => 'P' + (i + 1)), pts, { head: ['cluster'], cells: r.labels.map((l) => [l]) }),
          centersMd: mdTable(['center', 'x', 'y'], centers.map((c, j) => ['c' + j, c[0], c[1]])),
          cost: r.cost, sumEu: r4(sumEu), meanCost: r4(meanCost), termsText: r.per.join(' + ') },
        misconceptions: [
          { var: 'sumEu', feedback: 'You added plain distances. The training cost adds **squared** distances.', for: 'cost' },
          { var: 'meanCost', feedback: 'You divided by the number of points. The training cost is the **sum**, not the average.', for: 'cost' },
        ],
      };
    }
  }
  // Silhouette of one point (Spark's squared-distance version).
  function silQ({ rng, difficulty }) {
    for (;;) {
      const k = difficulty === 3 ? 3 : 2;
      const n = difficulty === 1 ? 5 : 6;
      const bases = [[rng.int(0, 3), rng.int(0, 3)], [rng.int(6, 9), rng.int(0, 4)], [rng.int(2, 6), rng.int(7, 10)]].slice(0, k);
      const labels = Array.from({ length: n }, (_, i) => i % k);
      const pts = labels.map((l) => [bases[l][0] + rng.int(0, 2), bases[l][1] + rng.int(0, 2)]);
      const keyset = new Set(pts.map((p) => p.join(',')));
      if (keyset.size < n) continue;
      const i = rng.int(0, n - 1);
      const v = silPoint(pts, labels, i, d2);
      if (v.single || v.s <= 0.05) continue;
      const vE = silPoint(pts, labels, i, dE);
      const ownAll = (v.ownIdx.reduce((s, j) => s + d2(pts[i], pts[j]), 0)) / (v.ownIdx.length + 1);
      const sSelf = ownAll < v.b ? 1 - ownAll / v.b : v.b / ownAll - 1;
      let farB = v.others[0];
      v.others.forEach((o) => { if (o.mean > farB.mean) farB = o; });
      const sFar = v.a < farB.mean ? 1 - v.a / farB.mean : farB.mean / v.a - 1;
      const tol = 0.006;
      if (!far(v.s, vE.s, tol) || !far(v.s, sSelf, tol)) continue;
      if (k === 3 && !far(v.s, sFar, tol)) continue;
      if (Math.abs(v.a - Math.round(v.a * 100) / 100) > 1e-9 || Math.abs(v.b - Math.round(v.b * 100) / 100) > 1e-9) continue;
      const ids = pts.map((p, j) => 'P' + (j + 1));
      const mis = [
        { var: 'sEuclid', feedback: 'You used plain distances. Spark\'s ClusteringEvaluator uses **squared** distances by default (squaredEuclidean).', for: ['s', 'sv'] },
        { var: 'sSelf', feedback: 'You divided a by the whole cluster size, counting the point itself. Divide by the **other** members only (size − 1).', for: ['s', 'sv'] },
      ];
      if (k === 3) mis.push({ var: 'sFar', feedback: 'b uses the **nearest** other cluster (the smallest mean), not the farthest.', for: ['s', 'sv'] });
      return {
        vars: { k, n, ptsMd: ptsTable(ids, pts, { head: ['cluster'], cells: labels.map((l) => [l]) }), pi: 'P' + (i + 1),
          a: v.a, b: v.b, s: v.s, sv: v.s, nearest: v.nearest, own: v.own, sEuclid: r4(vE.s), sSelf: r4(sSelf), sFar: r4(sFar),
          ownTerms: v.ownIdx.map((j) => d2(pts[i], pts[j])).join(' + '), ownN: v.ownIdx.length,
          otherText: v.others.map((o) => 'cluster ' + o.cluster + ': (' + o.idx.map((j) => d2(pts[i], pts[j])).join(' + ') + ') / ' + o.idx.length + ' = ' + nf(o.mean)).join('; '),
          maxab: Math.max(v.a, v.b) },
        misconceptions: mis,
      };
    }
  }
  // Grid size, fits and evaluations for a tuning plan (one draw for several templates).
  const PARAMS = [
    { est: 'KMeans', name: 'k', pool: [[2, 3, 4], [2, 4, 8], [3, 4, 5, 6], [2, 3, 4, 5, 6]] },
    { est: 'KMeans', name: 'maxIter', pool: [[5, 20], [10, 20, 50]] },
    { est: 'KMeans', name: 'initMode', pool: [["'k-means||'", "'random'"]] },
    { est: 'LinearRegression', name: 'regParam', pool: [['0.0', '0.1', '1.0'], ['0.0', '0.01', '0.1', '1.0'], ['0.0', '1.0', '10.0']] },
    { est: 'LinearRegression', name: 'elasticNetParam', pool: [['0.0', '0.5', '1.0'], ['0.0', '1.0']] },
    { est: 'LinearRegression', name: 'maxIter', pool: [[10, 100], [5, 50, 100]] },
  ];
  function planQ({ rng, difficulty }) {
    for (;;) {
      const est = rng.pick(['KMeans', 'LinearRegression']);
      const avail = PARAMS.filter((p) => p.est === est);
      const np = difficulty === 1 ? 1 : difficulty === 2 ? 2 : Math.min(3, avail.length);
      const chosen = rng.shuffle(avail.slice()).slice(0, np).map((p) => ({ name: p.name, values: rng.pick(p.pool) }));
      const folds = rng.pick([2, 3, 4, 5, 10]);
      const g = gridEnumerate({ params: chosen });
      const cv = tuneCount({ method: 'cv', folds, gridSize: g.size });
      const tvs = tuneCount({ method: 'tvs', gridSize: g.size });
      const sumVals = g.counts.reduce((a, b) => a + b, 0);
      if (np >= 2 && sumVals === g.size) continue;
      if (cv.fits === tvs.fits * folds || folds * g.size === (folds - 1) * g.size + 1) continue;
      const v = est === 'KMeans' ? 'kmeans' : 'lr';
      const lines = ['grid = (ParamGridBuilder()'].concat(chosen.map((p) => '        .addGrid(' + v + '.' + p.name + ', [' + p.values.join(', ') + '])'))
        .concat(['        .build())']);
      return {
        vars: {
          est, v, folds, gridCode: lines.join('\n'), gridSize: g.size, counts: g.counts.join(' × '), np,
          cvFits: cv.fits, cvEvals: cv.evals, tvsFits: tvs.fits, tvsEvals: tvs.evals,
          sumVals, gridPlus1: g.size + 1, noRefit: cv.evals, foldsMinus: (folds - 1) * g.size + 1, tvsPlusOne: g.size + 1, tvsWrongCv: folds * g.size,
          firstMap: g.text[0], lastMap: g.text[g.text.length - 1],
        },
        misconceptions: [
          { var: 'sumVals', feedback: 'You added the value counts. A grid tries **every combination**, so multiply them.', for: 'gridSize' },
          { var: 'noRefit', feedback: 'You forgot the last fit: after scoring, CrossValidator refits the best parameters on **all** rows (+1).', for: 'cvFits' },
          { var: 'foldsMinus', feedback: 'Each fold is held out once, so there are k rounds (not k − 1); every round trains every grid point.', for: 'cvFits' },
          { var: 'gridSize', feedback: 'That is just the grid. TrainValidationSplit fits each grid point once, then refits the best on all rows (+1).', for: 'tvsFits' },
          { var: 'tvsWrongCv', feedback: 'TrainValidationSplit has no folds: it splits once. Each grid point is fitted once, plus the refit.', for: 'tvsFits' },
          { var: 'cvFits', feedback: 'The evaluator scores each fold-model once; the final refit is not scored. Leave out the +1.', for: 'cvEvals' },
          { var: 'gridPlus1', feedback: 'The +1 belongs to the fit count (the refit). The grid itself is just the product of the value counts.', for: 'gridSize' },
          { var: 'gridSize', feedback: 'That counts each map once. Cross-validation scores every map once **per fold**.', for: 'cvEvals' },
        ],
      };
    }
  }
  // Which grid value does the tuner pick? (direction of the metric)
  const METRICS = [
    { ev: 'ClusteringEvaluator()', metric: 'silhouette', larger: true, est: 'KMeans', param: 'k', pool: [[2, 3, 4], [2, 4, 8], [3, 4, 5, 6]], lo: 0.3, hi: 0.95 },
    { ev: "RegressionEvaluator(metricName='rmse')", metric: 'rmse', larger: false, est: 'LinearRegression', param: 'regParam', pool: [['0.0', '0.1', '1.0'], ['0.0', '1.0', '10.0'], ['0.0', '0.01', '0.1', '1.0']], lo: 1.5, hi: 6 },
    { ev: "RegressionEvaluator(metricName='mae')", metric: 'mae', larger: false, est: 'LinearRegression', param: 'regParam', pool: [['0.0', '0.1', '1.0'], ['0.0', '1.0', '10.0']], lo: 1, hi: 5 },
    { ev: "RegressionEvaluator(metricName='r2')", metric: 'r2', larger: true, est: 'LinearRegression', param: 'regParam', pool: [['0.0', '0.1', '1.0'], ['0.0', '1.0', '10.0']], lo: 0.2, hi: 0.9 },
    { ev: 'BinaryClassificationEvaluator()', metric: 'areaUnderROC', larger: true, est: 'LogisticRegression', param: 'regParam', pool: [['0.0', '0.1', '1.0'], ['0.0', '0.01', '0.1']], lo: 0.6, hi: 0.95 },
  ];
  function bestQ({ rng }) {
    for (;;) {
      const m = rng.pick(METRICS);
      const values = rng.pick(m.pool);
      const metrics = values.map(() => Math.round((m.lo + rng.float() * (m.hi - m.lo)) * 1000) / 1000);
      const uniq = new Set(metrics);
      if (uniq.size < metrics.length) continue;
      const pb = pickBest({ metrics, largerBetter: m.larger, values });
      const wrong = pickBest({ metrics, largerBetter: !m.larger, values });
      if (wrong.bestIndex === pb.bestIndex) continue;
      const gap = Math.abs(metrics[pb.bestIndex] - metrics.filter((x, i) => i !== pb.bestIndex).reduce((b, x) => (m.larger ? Math.max(b, x) : Math.min(b, x)), m.larger ? -Infinity : Infinity));
      if (gap < 0.01) continue;
      const opts = values.map((v) => m.param + ' = ' + v);
      return {
        vars: { ev: m.ev, metric: m.metric, larger: m.larger ? 'True' : 'False', est: m.est, param: m.param,
          listText: '[' + metrics.join(', ') + ']', gridText: '[' + values.join(', ') + ']',
          bestValue: pb.bestValue, bestMetric: pb.best, wrongValue: wrong.bestValue, rule: m.larger ? 'the **largest**' : 'the **smallest**',
          dirWord: m.larger ? 'larger' : 'smaller', bestIndex: pb.bestIndex, wrongIndex: wrong.bestIndex },
        options: opts,
        answer: pb.bestIndex,
      };
    }
  }
  // Find the error in a worked fit count.
  function fitErrorQ({ rng }) {
    for (;;) {
      const kv = rng.pick([[2, 3, 4], [2, 4, 8], [3, 4, 5, 6]]);
      const mv = rng.pick([[5, 20], [10, 20, 50]]);
      const folds = rng.pick([3, 4, 5]);
      const g = kv.length * mv.length;
      const kind = rng.pick(['sum', 'norefit', 'folds']);
      const wrongG = kind === 'sum' ? kv.length + mv.length : g;
      const rounds = kind === 'folds' ? folds - 1 : folds;
      const evals = rounds * wrongG;
      const fits = kind === 'norefit' ? evals : evals + 1;
      if (wrongG === g && kind === 'sum') continue;
      const steps = [
        'The grid has ' + kv.length + ' values of `k` and ' + mv.length + ' values of `maxIter`.',
        kind === 'sum' ? 'Grid size $= ' + kv.length + ' + ' + mv.length + ' = ' + wrongG + '$ parameter maps.' : 'Grid size $= ' + kv.length + ' \\times ' + mv.length + ' = ' + g + '$ parameter maps.',
        kind === 'folds' ? 'With ' + folds + ' folds there are $' + folds + ' - 1 = ' + rounds + '$ training rounds.' : 'With ' + folds + ' folds there are ' + folds + ' training rounds (each fold is held out once).',
        'Models trained and scored $= ' + rounds + ' \\times ' + wrongG + ' = ' + evals + '$.',
        kind === 'norefit' ? 'Total fits $= ' + evals + '$; the best model is one of these.' : 'Total fits $= ' + evals + ' + 1 = ' + fits + '$ (the refit on all rows).',
      ];
      const wrong = kind === 'sum' ? 1 : kind === 'folds' ? 2 : 4;
      const correct = folds * g + 1;
      return {
        vars: { steps, wrong, correct, folds, kText: '[' + kv.join(', ') + ']', mText: '[' + mv.join(', ') + ']', g, shownFits: fits,
          fixVal: kind === 'sum' ? g : kind === 'folds' ? folds : correct },
        misconceptions: [{ var: 'shownFits', feedback: 'That is the number the worked solution reached. Fix the wrong step and carry it through.', for: 'fixVal' }],
      };
    }
  }
  // Case: a full tuning plan in a new setting (grid -> fits -> pick).
  function caseQ({ rng }) {
    for (;;) {
      const sc = rng.pick(SCEN);
      const kv = rng.pick([[2, 3, 4], [3, 4, 5, 6], [2, 4, 6, 8]]);
      const mv = rng.pick([[10, 20], [5, 20, 50]]);
      const folds = rng.pick([3, 4, 5]);
      const g = kv.length * mv.length;
      const metrics = kv.map(() => Math.round((0.35 + rng.float() * 0.55) * 1000) / 1000);
      if (new Set(metrics).size < metrics.length) continue;
      const pb = pickBest({ metrics, largerBetter: true, values: kv });
      const lo = pickBest({ metrics, largerBetter: false, values: kv });
      const sorted = metrics.slice().sort((a, b) => b - a);
      if (sorted[0] - sorted[1] < 0.02) continue;
      return {
        vars: { place: sc.place, thing: sc.thing, kText: '[' + kv.join(', ') + ']', mText: '[' + mv.join(', ') + ']', folds, g,
          fits: folds * g + 1, evals: folds * g, sumG: kv.length + mv.length, noRefit: folds * g,
          avgText: '[' + metrics.join(', ') + ']', bestK: pb.bestValue, worstK: lo.bestValue,
          kn: kv.length, mn: mv.length },
        misconceptions: [
          { var: 'sumG', feedback: 'Multiply the value counts: every k is tried with every maxIter.', for: 'g' },
          { var: 'noRefit', feedback: 'Add the final refit of the best parameters on all rows.', for: 'fits' },
          { var: 'worstK', feedback: 'Silhouette is better when **larger** (isLargerBetter is True), so take the largest average.', for: 'bestK' },
        ],
      };
    }
  }
  // Transfer: TVS on a new data set: fits and which value wins.
  function tvsQ({ rng }) {
    for (;;) {
      const sc = rng.pick(SCEN);
      const values = rng.pick([[2, 3, 4, 5], [3, 4, 5], [2, 4, 6, 8, 10]]);
      const ratio = rng.pick([0.7, 0.75, 0.8]);
      const rows = rng.pick([200, 400, 1000, 2000]);
      const train = Math.round(rows * ratio);
      const t = tuneCount({ method: 'tvs', gridSize: values.length });
      if (train === rows - train) continue;
      return { vars: { place: sc.place, thing: sc.thing, kText: '[' + values.join(', ') + ']', ratio, rows, train, valid: rows - train,
        fits: t.fits, g: values.length, cvLike: 3 * values.length + 1, wrongValid: train },
        misconceptions: [
          { var: 'g', feedback: 'Add the refit: once the best k is known, TrainValidationSplit fits it again on all rows.', for: 'fits' },
          { var: 'cvLike', feedback: 'That is 3-fold CrossValidator. TrainValidationSplit splits **once**.', for: 'fits' },
          { var: 'train', feedback: 'That is the training part. The validation part is the rest: rows × (1 − trainRatio).', for: 'valid' },
        ] };
    }
  }

  // ==========================================================================================
  // MOCK EXAM (exam.yaml). One seed → one dataset: examQ draws everything with examData(rng) first.
  // Every answer comes from the engine above (lloydRun, silPoint, tuneCount, pickBest), which matches
  // the real Spark runs on the lesson data. The metric lists in problem 4 are hypothetical ("suppose").
  // ==========================================================================================
  function fnv(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16);
  }
  function examData(rng) {
    for (let tries = 0; tries < 2000; tries++) {
      const bases = [[rng.int(0, 3), rng.int(0, 3)], [rng.int(7, 10), rng.int(1, 5)], [rng.int(1, 5), rng.int(7, 10)]];
      const sizes = rng.shuffle([3, 3, 2]);
      const raw = [];
      sizes.forEach((n, g) => { for (let i = 0; i < n; i++) raw.push([bases[g][0] + rng.int(0, 2), bases[g][1] + rng.int(0, 2)]); });
      const P = rng.shuffle(raw.map((p, i) => i)).map((i) => raw[i]);
      if (new Set(P.map((p) => p.join(','))).size < P.length) continue;
      const initIdx = rng.sample([0, 1, 2, 3, 4, 5, 6, 7], 3);
      const init = initIdx.map((i) => P[i].slice());
      const run = lloydRun(P, init, 20);
      if (run.passes.length < 3 || run.passes.length > 5) continue;
      let tie = false;
      run.passes.forEach((ps) => ps.dists.forEach((ds) => { const m = Math.min.apply(null, ds); if (ds.filter((d) => d === m).length > 1) tie = true; }));
      if (tie) continue;
      const finalSizes = [0, 1, 2].map((j) => run.labels.filter((l) => l === j).length);
      if (finalSizes.some((s) => s < 2)) continue;
      const p1 = run.passes[0];
      if (p1.members.some((m) => m.length === 0)) continue;
      // pass-1 question point (not a starting center) and the center whose move is asked
      const qCand = [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => initIdx.indexOf(i) < 0);
      const q = rng.pick(qCand);
      const t = rng.int(0, 2);
      if (p1.dists[q][t] < 4) continue;
      const uCand = [0, 1, 2].filter((j) => p1.members[j].length >= 2);
      if (!uCand.length) continue;
      const u = rng.pick(uCand);
      // silhouette point at convergence
      const r = rng.int(0, 7);
      const sv = silPoint(P, run.labels, r, d2);
      if (sv.single || Math.abs(sv.s) < 0.05) continue;
      if (Math.abs(silPoint(P, run.labels, r, dE).s - sv.s) < 0.02) continue;
      // tuning plan
      const kVals = rng.pick([[2, 3, 4], [2, 3, 4, 5], [2, 4, 6], [3, 4, 5, 6]]);
      const mVals = rng.pick([[10, 20], [5, 20, 50]]);
      const folds = rng.pick([3, 4, 5]);
      const sil = kVals.map(() => Math.round((0.35 + rng.float() * 0.55) * 1000) / 1000);
      if (new Set(sil).size < sil.length) continue;
      const sSorted = sil.slice().sort((a, b) => b - a);
      if (sSorted[0] - sSorted[1] < 0.02) continue;
      const regVals = ['0.0', '0.1', '1.0'];
      const rmse = regVals.map(() => Math.round((1.5 + rng.float() * 4) * 1000) / 1000);
      if (new Set(rmse).size < 3) continue;
      const rSorted = rmse.slice().sort((a, b) => a - b);
      if (rSorted[1] - rSorted[0] < 0.05) continue;
      if (pickBest({ metrics: rmse, largerBetter: false }).bestIndex === pickBest({ metrics: rmse, largerBetter: true }).bestIndex) continue;
      return { P, initIdx, init, run, q, t, u, r, sv, kVals, mVals, folds, sil, regVals, rmse };
    }
    throw new Error('examData: no draw');
  }
  function examQ({ rng }) {
    const d = examData(rng);
    const ids = d.P.map((p, i) => 'D' + (i + 1));
    const p1 = d.run.passes[0];
    const P = d.P;
    const ptsMd = mdTable(['drop-off', 'east_km', 'north_km'], P.map((p, i) => [ids[i], p[0], p[1]]));
    const finalMd = mdTable(['drop-off', 'east_km', 'north_km', 'cluster'], P.map((p, i) => [ids[i], p[0], p[1], d.run.labels[i]]));
    const centersMd = (cs) => mdTable(['center', 'east', 'north'], cs.map((c, j) => ['c' + j, nf(c[0]), nf(c[1])]));
    const qd = p1.dists[d.q];
    const uMem = p1.members[d.u];
    const newU = p1.after[d.u];
    const cost = P.reduce((s, p, i) => s + d2(p, d.run.centers[d.run.labels[i]]), 0);
    const sE = silPoint(P, d.run.labels, d.r, dE).s;
    const g = d.kVals.length * d.mVals.length;
    const cv = tuneCount({ method: 'cv', folds: d.folds, gridSize: g });
    const tvs = tuneCount({ method: 'tvs', gridSize: g });
    const pbK = pickBest({ metrics: d.sil, largerBetter: true, values: d.kVals });
    const pbKwrong = pickBest({ metrics: d.sil, largerBetter: false, values: d.kVals });
    const pbR = pickBest({ metrics: d.rmse, largerBetter: false, values: d.regVals });
    const pbRwrong = pickBest({ metrics: d.rmse, largerBetter: true, values: d.regVals });
    return {
      vars: {
        storyKey: fnv(JSON.stringify([d.P, d.initIdx, d.q, d.t, d.u, d.r, d.kVals, d.mVals, d.folds, d.sil, d.rmse])),
        ptsMd, finalMd, initMd: centersMd(d.init), finalCentersMd: centersMd(d.run.centers),
        initText: d.initIdx.map((i, j) => 'c' + j + ' = ' + ids[i]).join(', '),
        q: ids[d.q], qx: P[d.q][0], qy: P[d.q][1], t: d.t, qd2: qd[d.t], qdText: qd.map((x, j) => 'c' + j + ': ' + nf(x)).join(', '),
        qEu: r4(Math.sqrt(qd[d.t])), qCluster: p1.labels[d.q],
        u: d.u, uMembers: uMem.map((i) => ids[i]).join(', '), uN: uMem.length, uSumX: uMem.reduce((s, i) => s + P[i][0], 0),
        newUx: newU[0], newUy: newU[1], passes: d.run.passes.length, passesMinus: d.run.passes.length - 1,
        cost, costEu: r4(P.reduce((s, p, i) => s + dE(p, d.run.centers[d.run.labels[i]]), 0)),
        rPt: ids[d.r], sA: d.sv.a, sB: d.sv.b, sS: d.sv.s, sEuclid: r4(sE),
        sOwnText: d.sv.ownIdx.map((j) => nf(d2(P[d.r], P[j]))).join(' + '), sOwnN: d.sv.ownIdx.length,
        sOtherText: d.sv.others.map((o) => 'cluster ' + o.cluster + ': (' + o.idx.map((j) => nf(d2(P[d.r], P[j]))).join(' + ') + ') / ' + o.idx.length + ' = ' + nf(o.mean)).join('; '),
        kText: '[' + d.kVals.join(', ') + ']', mText: '[' + d.mVals.join(', ') + ']', kn: d.kVals.length, mn: d.mVals.length, folds: d.folds,
        g, gSum: d.kVals.length + d.mVals.length, cvFits: cv.fits, cvEvals: cv.evals, tvsFits: tvs.fits, cvNoRefit: cv.evals,
        silText: '[' + d.sil.join(', ') + ']', bestK: pbK.bestValue, wrongK: pbKwrong.bestValue,
        rmseText: '[' + d.rmse.join(', ') + ']', bestReg: Number(pbR.bestValue), wrongReg: Number(pbRwrong.bestValue), bestRegText: pbR.bestValue,
      },
      misconceptions: [
        { var: 'qEu', for: 'qd2', feedback: 'You took the square root. k-means compares **squared** distances.' },
        { var: 'passesMinus', for: 'passes', feedback: 'Count the last pass too: k-means only knows it is done after a pass in which no center moves.' },
        { var: 'costEu', for: 'cost', feedback: 'You added plain distances. The training cost adds squared distances.' },
        { var: 'sEuclid', for: 'sS', feedback: 'You used plain distances. ClusteringEvaluator squares them by default.' },
        { var: 'gSum', for: 'g', feedback: 'Multiply the value counts: every k is tried with every maxIter.' },
        { var: 'cvNoRefit', for: 'cvFits', feedback: 'Add the final refit of the best map on all rows.' },
        { var: 'cvFits', for: 'cvEvals', feedback: 'The refit is not scored: evaluator calls are folds × grid.' },
        { var: 'g', for: 'tvsFits', feedback: 'Add the refit: TrainValidationSplit also refits the best map on all rows.' },
        { var: 'wrongK', for: 'bestK', feedback: 'The silhouette is larger-is-better: keep the largest average.' },
        { var: 'wrongReg', for: 'bestReg', feedback: 'RMSE is an error: isLargerBetter is False, so keep the smallest.' },
      ],
    };
  }

  // Real numbers for static questions (no draw: every seed gives the same vars).
  function realQ() {
    const reg = realTune({ key: 'reg.cv', values: ['0.0', '1.0', '10.0'], largerBetter: false, line: 0, param: 'regParam' });
    const r2 = realTune({ key: 'reg.r2', values: ['0.0', '1.0', '10.0'], largerBetter: true, line: 0, param: 'regParam' });
    const tv = realTune({ key: 'tvs.reg', values: ['0.0', '1.0', '10.0'], largerBetter: false, line: 0, param: 'regParam' });
    const cv = realTune({ key: 'cv.avg', values: [2, 4, 8], largerBetter: true, param: 'k' });
    const ks = kSweep();
    return { vars: {
      regText: '[' + reg.metricsText.join(', ') + ']', r2Text: '[' + r2.metricsText.join(', ') + ']', tvsText: '[' + tv.metricsText.join(', ') + ']',
      cvText: '[' + cv.metricsText.join(', ') + ']', cvBest: cv.bestValue,
      sweepMd: mdTable(['k', 'silhouette', 'training cost'], ks.ks.map((k, i) => [k, nf4(ks.sil[i]), nf(ks.cost[i])])), sweepBest: ks.bestK,
    } };
  }

  return {
    fns: {
      realCell, realCells, realMetrics, realTune, realFits, assign, updateCenters, kmeansCost, lloyd, lloydSheet, lloydWalk,
      pointsView, scatter, sparkRun, silhouette, silhouetteDetail, silSheet, silWalk, kSweep, kAt,
      gridEnumerate, tuneCount, fitOrder, cvSheet, cvWalk, pickBest, crossCheck,
    },
    generators: { examQ, realQ, assignQ, updateQ, costQ, silQ, planQ, bestQ, fitErrorQ, caseQ, tvsQ },
  };
}
