// Qdigo module: spark-ml-fim-als (Spark MLlib: FPGrowth and ALS)
// logic.js = real Spark outputs (REAL, REAL_DATA; copied by build_logic.mjs from the harness JSON, never typed)
// + small engines that recompute what Spark printed (checked against REAL_DATA in examples.yaml)
// + quiz generators. Itemsets are alphabetical arrays everywhere (sdk.sortSet without an order).
export default function register(sdk) {
  const { sortSet, isSubset, powerset } = sdk;

  // ---- REAL outputs, copied by script (build_logic.mjs) from the harness JSON. Never edit by hand.
  // Each entry: { code, out, err } = what the learner types, what the cell printed (+ the echo of a last bare
  // expression), the trimmed traceback (or null). Real run: PySpark 4.0.5, Python 3.12.3, classic
  // local[4] on Linux (WSL Ubuntu 24.04), OpenJDK 17, session time zone UTC, 2026-12-01.
  const REAL = {
   "fim.import": {
    "code": "from pyspark.sql import functions as F\nfrom pyspark.sql.functions import collect_set, collect_list\nfrom pyspark.ml.fpm import FPGrowth\nimport json",
    "out": "",
    "err": null
   },
   "fim.lines": {
    "code": "lines = [\n    ('1001', 'coffee', 1), ('1001', 'pandesal', 10), ('1001', 'sugar', 1),\n    ('1002', 'coffee', 2), ('1002', 'pandesal', 6), ('1002', 'milk', 1),\n    ('1003', 'coffee', 1), ('1003', 'sugar', 2),\n    ('1004', 'pandesal', 8), ('1004', 'eggs', 6), ('1004', 'milk', 1),\n    ('1005', 'coffee', 1), ('1005', 'pandesal', 5), ('1005', 'sugar', 1), ('1005', 'milk', 2), ('1005', 'coffee', 1),\n    ('1006', 'noodles', 3), ('1006', 'eggs', 4),\n    ('1007', 'coffee', 1), ('1007', 'pandesal', 12), ('1007', 'sugar', 1),\n    ('1008', 'pandesal', 4), ('1008', 'milk', 1), ('1008', 'eggs', 12),\n    ('1009', 'coffee', 3), ('1009', 'sugar', 1), ('1009', 'noodles', 2),\n    ('1010', 'pandesal', 10), ('1010', 'eggs', 6),\n]\ndf_lines = spark.createDataFrame(lines, 'InvoiceNo STRING, item STRING, Quantity INT')\ndf_lines.count()",
    "out": "29",
    "err": null
   },
   "fim.lines_show": {
    "code": "df_lines.filter(F.col('InvoiceNo').isin('1001', '1005')).show()",
    "out": "+---------+--------+--------+\n|InvoiceNo|    item|Quantity|\n+---------+--------+--------+\n|     1001|  coffee|       1|\n|     1001|pandesal|      10|\n|     1001|   sugar|       1|\n|     1005|  coffee|       1|\n|     1005|pandesal|       5|\n|     1005|   sugar|       1|\n|     1005|    milk|       2|\n|     1005|  coffee|       1|\n+---------+--------+--------+",
    "err": null
   },
   "fim.list": {
    "code": "df_list = (df_lines.groupby('InvoiceNo')\n                   .agg(collect_list('item').alias('items')))\ndf_list.orderBy('InvoiceNo').show(truncate=False)",
    "out": "+---------+---------------------------------------+\n|InvoiceNo|items                                  |\n+---------+---------------------------------------+\n|1001     |[coffee, pandesal, sugar]              |\n|1002     |[coffee, pandesal, milk]               |\n|1003     |[coffee, sugar]                        |\n|1004     |[pandesal, eggs, milk]                 |\n|1005     |[coffee, pandesal, sugar, milk, coffee]|\n|1006     |[noodles, eggs]                        |\n|1007     |[coffee, pandesal, sugar]              |\n|1008     |[pandesal, milk, eggs]                 |\n|1009     |[coffee, sugar, noodles]               |\n|1010     |[pandesal, eggs]                       |\n+---------+---------------------------------------+",
    "err": null
   },
   "fim.list_fit": {
    "code": "FPGrowth(itemsCol='items', minSupport=0.3, minConfidence=0.65).fit(df_list)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell <cell>, line 1\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o83.fit.\n: org.apache.spark.SparkException: Job aborted due to stage failure: Task 0 in stage 15.0 failed 1 times, most recent failure: Lost task 0.0 in stage 15.0 (TID 24) (<host> executor driver): org.apache.spark.SparkException: Items in a transaction must be unique but got ArraySeq(coffee, pandesal, sugar, milk, coffee).\n\t...\n\nDriver stacktrace:\n\t...\nCaused by: org.apache.spark.SparkException: Items in a transaction must be unique but got ArraySeq(coffee, pandesal, sugar, milk, coffee).\n\t..."
   },
   "fim.set": {
    "code": "df_trans = (df_lines.groupby('InvoiceNo')\n                    .agg(collect_set('item').alias('items'))\n                    .cache())\ndf_trans.orderBy('InvoiceNo').show(truncate=False)",
    "out": "+---------+-------------------------------+\n|InvoiceNo|items                          |\n+---------+-------------------------------+\n|1001     |[coffee, sugar, pandesal]      |\n|1002     |[coffee, pandesal, milk]       |\n|1003     |[coffee, sugar]                |\n|1004     |[eggs, pandesal, milk]         |\n|1005     |[coffee, sugar, pandesal, milk]|\n|1006     |[noodles, eggs]                |\n|1007     |[coffee, sugar, pandesal]      |\n|1008     |[eggs, pandesal, milk]         |\n|1009     |[noodles, coffee, sugar]       |\n|1010     |[eggs, pandesal]               |\n+---------+-------------------------------+",
    "err": null
   },
   "fim.set_schema": {
    "code": "df_trans.printSchema()",
    "out": "root\n |-- InvoiceNo: string (nullable = true)\n |-- items: array (nullable = false)\n |    |-- element: string (containsNull = false)",
    "err": null
   },
   "fim.defaults": {
    "code": "fp0 = FPGrowth()\nprint(fp0.getItemsCol(), fp0.getMinSupport(), fp0.getMinConfidence(), fp0.getPredictionCol())",
    "out": "items 0.3 0.8 prediction",
    "err": null
   },
   "fim.fit": {
    "code": "fpgrowth = FPGrowth(itemsCol='items', minSupport=0.3, minConfidence=0.65)\nfpgrowth_trained = fpgrowth.fit(df_trans)",
    "out": "",
    "err": null
   },
   "fim.freq": {
    "code": "fpgrowth_trained.freqItemsets.orderBy('freq', ascending=False).show(truncate=False)",
    "out": "+-------------------------+----+\n|items                    |freq|\n+-------------------------+----+\n|[pandesal]               |7   |\n|[coffee]                 |6   |\n|[sugar]                  |5   |\n|[sugar, coffee]          |5   |\n|[eggs]                   |4   |\n|[milk]                   |4   |\n|[coffee, pandesal]       |4   |\n|[milk, pandesal]         |4   |\n|[eggs, pandesal]         |3   |\n|[sugar, pandesal]        |3   |\n|[sugar, coffee, pandesal]|3   |\n+-------------------------+----+",
    "err": null
   },
   "fim.freq_count": {
    "code": "fpgrowth_trained.freqItemsets.count()",
    "out": "11",
    "err": null
   },
   "fim.freq_schema": {
    "code": "fpgrowth_trained.freqItemsets.printSchema()",
    "out": "root\n |-- items: array (nullable = false)\n |    |-- element: string (containsNull = false)\n |-- freq: long (nullable = false)",
    "err": null
   },
   "fim.rules": {
    "code": "fpgrowth_trained.associationRules.orderBy('confidence', ascending=False).show(truncate=False)",
    "out": "+------------------+----------+------------------+------------------+-------+\n|antecedent        |consequent|confidence        |lift              |support|\n+------------------+----------+------------------+------------------+-------+\n|[sugar]           |[coffee]  |1.0               |1.6666666666666667|0.5    |\n|[sugar, pandesal] |[coffee]  |1.0               |1.6666666666666667|0.3    |\n|[milk]            |[pandesal]|1.0               |1.4285714285714286|0.4    |\n|[coffee]          |[sugar]   |0.8333333333333334|1.6666666666666667|0.5    |\n|[eggs]            |[pandesal]|0.75              |1.0714285714285714|0.3    |\n|[coffee, pandesal]|[sugar]   |0.75              |1.5               |0.3    |\n|[coffee]          |[pandesal]|0.6666666666666666|0.9523809523809524|0.4    |\n+------------------+----------+------------------+------------------+-------+",
    "err": null
   },
   "fim.rules_count": {
    "code": "fpgrowth_trained.associationRules.count()",
    "out": "7",
    "err": null
   },
   "fim.rules_schema": {
    "code": "fpgrowth_trained.associationRules.printSchema()",
    "out": "root\n |-- antecedent: array (nullable = false)\n |    |-- element: string (containsNull = false)\n |-- consequent: array (nullable = false)\n |    |-- element: string (containsNull = false)\n |-- confidence: double (nullable = false)\n |-- lift: double (nullable = true)\n |-- support: double (nullable = false)",
    "err": null
   },
   "fim.transform": {
    "code": "fpgrowth_trained.transform(df_trans).orderBy('InvoiceNo').show(truncate=False)",
    "out": "+---------+-------------------------------+----------+\n|InvoiceNo|items                          |prediction|\n+---------+-------------------------------+----------+\n|1001     |[coffee, sugar, pandesal]      |[]        |\n|1002     |[coffee, pandesal, milk]       |[sugar]   |\n|1003     |[coffee, sugar]                |[pandesal]|\n|1004     |[eggs, pandesal, milk]         |[]        |\n|1005     |[coffee, sugar, pandesal, milk]|[]        |\n|1006     |[noodles, eggs]                |[pandesal]|\n|1007     |[coffee, sugar, pandesal]      |[]        |\n|1008     |[eggs, pandesal, milk]         |[]        |\n|1009     |[noodles, coffee, sugar]       |[pandesal]|\n|1010     |[eggs, pandesal]               |[]        |\n+---------+-------------------------------+----------+",
    "err": null
   },
   "fim.transform_schema": {
    "code": "fpgrowth_trained.transform(df_trans).printSchema()",
    "out": "root\n |-- InvoiceNo: string (nullable = true)\n |-- items: array (nullable = false)\n |    |-- element: string (containsNull = false)\n |-- prediction: array (nullable = true)\n |    |-- element: string (containsNull = false)",
    "err": null
   },
   "fim.new": {
    "code": "df_new = spark.createDataFrame(\n    [(1, ['sugar']), (2, ['coffee']), (3, ['milk', 'eggs']),\n     (4, ['pandesal', 'sugar']), (5, ['noodles'])],\n    'basket INT, items ARRAY<STRING>')\nfpgrowth_trained.transform(df_new).orderBy('basket').show(truncate=False)",
    "out": "+------+-----------------+-----------------+\n|basket|items            |prediction       |\n+------+-----------------+-----------------+\n|1     |[sugar]          |[coffee]         |\n|2     |[coffee]         |[pandesal, sugar]|\n|3     |[milk, eggs]     |[pandesal]       |\n|4     |[pandesal, sugar]|[coffee]         |\n|5     |[noodles]        |[]               |\n+------+-----------------+-----------------+",
    "err": null
   },
   "fim.new_wrongcol": {
    "code": "df_new2 = spark.createDataFrame([(1, ['sugar']), (2, ['coffee'])], 'basket INT, trans ARRAY<STRING>')\nfpgrowth_trained.transform(df_new2).show()",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell <cell>, line 2\n  ...\npyspark.errors.exceptions.captured.IllegalArgumentException: [FIELD_NOT_FOUND] No such struct field `items` in `basket`, `trans`. SQLSTATE: 42704"
   },
   "fim.minsup_int": {
    "code": "FPGrowth(itemsCol='items', minSupport=3, minConfidence=0.65).fit(df_trans)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell <cell>, line 1\n  ...\npyspark.errors.exceptions.captured.IllegalArgumentException: FPGrowth_<uid> parameter minSupport given invalid value 3.0."
   },
   "fim.minsup_sweep": {
    "code": "for ms in [0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]:\n    m = FPGrowth(itemsCol='items', minSupport=ms).fit(df_trans)\n    fi = m.freqItemsets\n    print(ms, fi.count(), fi.agg(F.min('freq')).first()[0])",
    "out": "0.1 24 1\n0.2 16 2\n0.25 11 3\n0.3 11 3\n0.4 8 4\n0.5 4 5\n0.6 2 6\n0.7 1 7\n0.8 0 None",
    "err": null
   },
   "fim.numparts": {
    "code": "(FPGrowth(itemsCol='items', minSupport=0.3, minConfidence=0.65, numPartitions=2)\n     .fit(df_trans).freqItemsets.count())",
    "out": "11",
    "err": null
   },
   "fim.setconf": {
    "code": "m90 = fpgrowth.fit(df_trans)\nm90.setMinConfidence(0.9)\nm90.associationRules.orderBy('confidence', ascending=False).show(truncate=False)",
    "out": "+------------------+----------+------------------+------------------+-------+\n|antecedent        |consequent|confidence        |lift              |support|\n+------------------+----------+------------------+------------------+-------+\n|[sugar]           |[coffee]  |1.0               |1.6666666666666667|0.5    |\n|[sugar, pandesal] |[coffee]  |1.0               |1.6666666666666667|0.3    |\n|[milk]            |[pandesal]|1.0               |1.4285714285714286|0.4    |\n|[coffee]          |[sugar]   |0.8333333333333334|1.6666666666666667|0.5    |\n|[eggs]            |[pandesal]|0.75              |1.0714285714285714|0.3    |\n|[coffee, pandesal]|[sugar]   |0.75              |1.5               |0.3    |\n|[coffee]          |[pandesal]|0.6666666666666666|0.9523809523809524|0.4    |\n+------------------+----------+------------------+------------------+-------+",
    "err": null
   },
   "fim.setconf_transform": {
    "code": "m90.transform(df_new).orderBy('basket').show(truncate=False)",
    "out": "+------+-----------------+----------+\n|basket|items            |prediction|\n+------+-----------------+----------+\n|1     |[sugar]          |[coffee]  |\n|2     |[coffee]         |[]        |\n|3     |[milk, eggs]     |[pandesal]|\n|4     |[pandesal, sugar]|[coffee]  |\n|5     |[noodles]        |[]        |\n+------+-----------------+----------+",
    "err": null
   },
   "fim.wrong_itemscol": {
    "code": "FPGrowth(itemsCol='trans', minSupport=0.3, minConfidence=0.65).fit(df_trans)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell <cell>, line 1\n  ...\npyspark.errors.exceptions.captured.IllegalArgumentException: [FIELD_NOT_FOUND] No such struct field `trans` in `InvoiceNo`, `items`. SQLSTATE: 42704"
   },
   "als.import": {
    "code": "from pyspark.ml.recommendation import ALS\nfrom pyspark.ml.evaluation import RegressionEvaluator",
    "out": "",
    "err": null
   },
   "als.data": {
    "code": "train_rows = [\n    (1, 101, 5.0), (1, 102, 4.0), (1, 103, 1.0), (1, 104, 2.0),\n    (2, 101, 4.5), (2, 102, 5.0), (2, 104, 1.5), (2, 105, 2.0),\n    (3, 101, 1.0), (3, 103, 5.0), (3, 104, 4.5), (3, 105, 4.0),\n    (4, 102, 1.5), (4, 103, 4.0), (4, 104, 5.0), (4, 105, 4.5),\n    (5, 101, 4.0), (5, 102, 4.5), (5, 103, 2.0), (5, 105, 1.0),\n    (6, 101, 2.0), (6, 103, 4.5), (6, 104, 4.0),\n]\ntest_rows = [(1, 105, 1.5), (3, 102, 1.0), (6, 105, 4.0), (7, 101, 4.5)]\nschema = 'userId INT, movieId INT, rating FLOAT'\ndf_training = spark.createDataFrame(train_rows, schema)\ndf_test = spark.createDataFrame(test_rows, schema)\ndf_ratings = df_training.union(df_test)\nprint(df_training.count(), df_test.count(), df_ratings.count())",
    "out": "23 4 27",
    "err": null
   },
   "als.split": {
    "code": "a, b = df_ratings.randomSplit([0.8, 0.2], seed=42)\nprint(a.count(), b.count())",
    "out": "24 3",
    "err": null
   },
   "als.defaults": {
    "code": "als0 = ALS()\nprint(als0.getUserCol(), als0.getItemCol(), als0.getRatingCol(), als0.getRank(), als0.getMaxIter(),\n      als0.getRegParam(), als0.getImplicitPrefs(), als0.getAlpha(), als0.getNonnegative(),\n      als0.getColdStartStrategy())",
    "out": "user item rating 10 10 0.1 False 1.0 False nan",
    "err": null
   },
   "als.default_cols": {
    "code": "ALS(seed=42).fit(df_training)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell <cell>, line 1\n  ...\npyspark.errors.exceptions.captured.IllegalArgumentException: [FIELD_NOT_FOUND] No such struct field `user` in `userId`, `movieId`, `rating`. SQLSTATE: 42704"
   },
   "als.fit": {
    "code": "als = ALS(rank=2, maxIter=10, regParam=0.1, userCol='userId', itemCol='movieId',\n          ratingCol='rating', seed=42)\nals_trained = als.fit(df_training)",
    "out": "",
    "err": null
   },
   "als.user_factors": {
    "code": "als_trained.userFactors.orderBy('id').show(truncate=False)",
    "out": "+---+------------------------+\n|id |features                |\n+---+------------------------+\n|1  |[-1.3577915, -1.520462] |\n|2  |[-1.502905, -1.5370725] |\n|3  |[-1.9004925, 1.0231547] |\n|4  |[-1.9816674, 0.7990555] |\n|5  |[-1.3646473, -1.3587126]|\n|6  |[-1.9240745, 0.47106522]|\n+---+------------------------+",
    "err": null
   },
   "als.item_factors": {
    "code": "als_trained.itemFactors.orderBy('id').show(truncate=False)",
    "out": "+---+------------------------+\n|id |features                |\n+---+------------------------+\n|101|[-1.3997943, -1.5809847]|\n|102|[-1.4098221, -1.5871414]|\n|103|[-1.9365894, 0.8034036] |\n|104|[-1.9715323, 0.71913975]|\n|105|[-1.7779032, 0.70472527]|\n+---+------------------------+",
    "err": null
   },
   "als.factors_schema": {
    "code": "als_trained.userFactors.printSchema()",
    "out": "root\n |-- id: integer (nullable = false)\n |-- features: array (nullable = true)\n |    |-- element: float (containsNull = false)",
    "err": null
   },
   "als.predict": {
    "code": "df_predict = als_trained.transform(df_test)\ndf_predict.orderBy('userId').show()",
    "out": "+------+-------+------+----------+\n|userId|movieId|rating|prediction|\n+------+-------+------+----------+\n|     1|    105|   1.5| 1.3425139|\n|     3|    102|   1.0| 1.0554651|\n|     6|    105|   4.0|   3.75279|\n|     7|    101|   4.5|       NaN|\n+------+-------+------+----------+",
    "err": null
   },
   "als.predict_schema": {
    "code": "df_predict.printSchema()",
    "out": "root\n |-- userId: integer (nullable = true)\n |-- movieId: integer (nullable = true)\n |-- rating: float (nullable = true)\n |-- prediction: float (nullable = false)",
    "err": null
   },
   "als.rmse_nan": {
    "code": "evaluator = RegressionEvaluator(metricName='rmse', labelCol='rating',\n                                predictionCol='prediction')\nevaluator.evaluate(df_predict)",
    "out": "nan",
    "err": null
   },
   "als.drop": {
    "code": "als_trained.setColdStartStrategy('drop')\ndf_predict = als_trained.transform(df_test)\ndf_predict.orderBy('userId').show()",
    "out": "+------+-------+------+----------+\n|userId|movieId|rating|prediction|\n+------+-------+------+----------+\n|     1|    105|   1.5| 1.3425139|\n|     3|    102|   1.0| 1.0554651|\n|     6|    105|   4.0|   3.75279|\n+------+-------+------+----------+",
    "err": null
   },
   "als.rmse_drop": {
    "code": "evaluator.evaluate(df_predict)",
    "out": "0.17223147230685304",
    "err": null
   },
   "als.drop_param": {
    "code": "als_drop = ALS(rank=2, maxIter=10, regParam=0.1, userCol='userId', itemCol='movieId',\n               ratingCol='rating', seed=42, coldStartStrategy='drop')\nevaluator.evaluate(als_drop.fit(df_training).transform(df_test))",
    "out": "0.17223147230685304",
    "err": null
   },
   "als.dot": {
    "code": "u = {r['id']: r['features'] for r in als_trained.userFactors.collect()}\nv = {r['id']: r['features'] for r in als_trained.itemFactors.collect()}\nprint(u[1], v[105])\nprint(sum(a * b for a, b in zip(u[1], v[105])))",
    "out": "[-1.357791543006897, -1.5204620361328125] [-1.7779031991958618, 0.7047252655029297]\n1.3425139160522264",
    "err": null
   },
   "als.recs_all": {
    "code": "als_trained.recommendForAllUsers(3).orderBy('userId').show(truncate=False)",
    "out": "+------+------------------------------------------------------+\n|userId|recommendations                                       |\n+------+------------------------------------------------------+\n|1     |[{102, 4.3274326}, {101, 4.304456}, {104, 1.5835053}] |\n|2     |[{102, 4.55838}, {101, 4.533846}, {104, 1.8576559}]   |\n|3     |[{103, 4.5024796}, {104, 4.4826736}, {105, 4.0999346}]|\n|4     |[{104, 4.481554}, {103, 4.47964}, {105, 4.0863276}]   |\n|5     |[{102, 4.0803785}, {101, 4.058329}, {104, 1.713342}]  |\n|6     |[{104, 4.132137}, {103, 4.1045976}, {105, 3.75279}]   |\n+------+------------------------------------------------------+",
    "err": null
   },
   "als.recs_schema": {
    "code": "als_trained.recommendForAllUsers(3).printSchema()",
    "out": "root\n |-- userId: integer (nullable = false)\n |-- recommendations: array (nullable = true)\n |    |-- element: struct (containsNull = true)\n |    |    |-- movieId: integer (nullable = true)\n |    |    |-- rating: float (nullable = true)",
    "err": null
   },
   "als.recs_subset": {
    "code": "users = df_ratings.select(als.getUserCol()).distinct().orderBy('userId').limit(2)\nals_trained.recommendForUserSubset(users, 3).show(truncate=False)",
    "out": "+------+-----------------------------------------------------+\n|userId|recommendations                                      |\n+------+-----------------------------------------------------+\n|1     |[{102, 4.3274326}, {101, 4.304456}, {104, 1.5835053}]|\n|2     |[{102, 4.55838}, {101, 4.533846}, {104, 1.8576559}]  |\n+------+-----------------------------------------------------+",
    "err": null
   },
   "als.recs_new_user": {
    "code": "als_trained.recommendForUserSubset(spark.createDataFrame([(7,)], 'userId INT'), 3).show()",
    "out": "+------+---------------+\n|userId|recommendations|\n+------+---------------+\n+------+---------------+",
    "err": null
   },
   "als.recs_items": {
    "code": "als_trained.recommendForAllItems(2).orderBy('movieId').show(truncate=False)",
    "out": "+-------+--------------------------------+\n|movieId|recommendations                 |\n+-------+--------------------------------+\n|101    |[{2, 4.533846}, {1, 4.304456}]  |\n|102    |[{2, 4.55838}, {1, 4.3274326}]  |\n|103    |[{3, 4.5024796}, {4, 4.47964}]  |\n|104    |[{3, 4.4826736}, {4, 4.481554}] |\n|105    |[{3, 4.0999346}, {4, 4.0863276}]|\n+-------+--------------------------------+",
    "err": null
   },
   "als.recs_item_subset": {
    "code": "movies = df_ratings.select(als.getItemCol()).distinct().orderBy('movieId').limit(2)\nals_trained.recommendForItemSubset(movies, 2).show(truncate=False)",
    "out": "+-------+------------------------------+\n|movieId|recommendations               |\n+-------+------------------------------+\n|101    |[{2, 4.533846}, {1, 4.304456}]|\n|102    |[{2, 4.55838}, {1, 4.3274326}]|\n+-------+------------------------------+",
    "err": null
   },
   "als.string_ids": {
    "code": "df_str = df_training.withColumn('userId', F.concat(F.lit('u'), F.col('userId').cast('string')))\nALS(rank=2, maxIter=10, regParam=0.1, userCol='userId', itemCol='movieId',\n    ratingCol='rating', seed=42).fit(df_str)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell <cell>, line 3\n  ...\npyspark.errors.exceptions.captured.IllegalArgumentException: requirement failed: Column userId must be of type numeric but was actually of type string."
   },
   "als.nonneg": {
    "code": "als_nn = ALS(rank=2, maxIter=10, regParam=0.1, userCol='userId', itemCol='movieId',\n             ratingCol='rating', seed=42, nonnegative=True).fit(df_training)\nals_nn.itemFactors.orderBy('id').show(truncate=False)",
    "out": "+---+----------------+\n|id |features        |\n+---+----------------+\n|101|[0.0, 1.5771515]|\n|102|[0.0, 1.8987184]|\n|103|[0.0, 1.6992444]|\n|104|[0.0, 1.6890341]|\n|105|[0.0, 1.452421] |\n+---+----------------+",
    "err": null
   },
   "als.regparam_sweep": {
    "code": "for rp in [0.01, 0.1, 1.0]:\n    m = ALS(rank=2, maxIter=10, regParam=rp, userCol='userId', itemCol='movieId',\n            ratingCol='rating', seed=42, coldStartStrategy='drop').fit(df_training)\n    print(rp, round(evaluator.evaluate(m.transform(df_training)), 4),\n          round(evaluator.evaluate(m.transform(df_test)), 4))",
    "out": "0.01 0.3458 0.2513\n0.1 0.369 0.1722\n1.0 1.3198 0.9453",
    "err": null
   },
   "als.implicit_data": {
    "code": "view_rows = [\n    (1, 101, 3), (1, 102, 5), (1, 104, 1),\n    (2, 101, 2), (2, 102, 4), (2, 105, 1),\n    (3, 103, 6), (3, 104, 2), (3, 105, 3),\n    (4, 103, 4), (4, 104, 5), (4, 105, 2),\n    (5, 101, 4), (5, 102, 1),\n    (6, 103, 2), (6, 104, 3),\n]\ndf_views = spark.createDataFrame(view_rows, 'userId INT, movieId INT, views INT')\ndf_views.count()",
    "out": "16",
    "err": null
   },
   "als.implicit": {
    "code": "als_imp = ALS(rank=2, maxIter=10, regParam=0.1, userCol='userId', itemCol='movieId',\n              ratingCol='views', implicitPrefs=True, alpha=1.0, seed=42)\nimp_trained = als_imp.fit(df_views)\nimp_trained.transform(df_views).orderBy('userId', 'movieId').show()",
    "out": "+------+-------+-----+----------+\n|userId|movieId|views|prediction|\n+------+-------+-----+----------+\n|     1|    101|    3|0.96711165|\n|     1|    102|    5| 0.9634341|\n|     1|    104|    1| 0.5889719|\n|     2|    101|    2|0.97774017|\n|     2|    102|    4| 0.9731858|\n|     2|    105|    1| 0.5714827|\n|     3|    103|    6| 0.9895951|\n|     3|    104|    2| 1.0311981|\n|     3|    105|    3| 0.8840785|\n|     4|    103|    4|0.97720593|\n|     4|    104|    5| 1.0137138|\n|     4|    105|    2| 0.8677604|\n|     5|    101|    4| 0.9458709|\n|     5|    102|    1| 0.9367424|\n|     6|    103|    2|0.88830197|\n|     6|    104|    3| 0.8720261|\n+------+-------+-----+----------+",
    "err": null
   },
   "als.implicit_recs": {
    "code": "imp_trained.recommendForAllUsers(2).orderBy('userId').show(truncate=False)",
    "out": "+------+-------------------------------------+\n|userId|recommendations                      |\n+------+-------------------------------------+\n|1     |[{101, 0.96711165}, {102, 0.9634341}]|\n|2     |[{101, 0.97774017}, {102, 0.9731858}]|\n|3     |[{104, 1.0311981}, {103, 0.9895951}] |\n|4     |[{104, 1.0137138}, {103, 0.97720593}]|\n|5     |[{101, 0.9458709}, {102, 0.9367424}] |\n|6     |[{103, 0.88830197}, {104, 0.8720261}]|\n+------+-------------------------------------+",
    "err": null
   },
   "als.implicit_alpha": {
    "code": "imp40 = ALS(rank=2, maxIter=10, regParam=0.1, userCol='userId', itemCol='movieId',\n            ratingCol='views', implicitPrefs=True, alpha=40.0, seed=42).fit(df_views)\nimp40.transform(df_views).filter('userId = 1').orderBy('movieId').show()",
    "out": "+------+-------+-----+----------+\n|userId|movieId|views|prediction|\n+------+-------+-----+----------+\n|     1|    101|    3|0.99786407|\n|     1|    102|    5| 0.9997326|\n|     1|    104|    1| 0.9780427|\n+------+-------+-----+----------+",
    "err": null
   }
  };
  // Hidden JSON dumps of the same run (collect() of each result), used only by the checks in examples.yaml.
  const REAL_DATA = {"fim":{"freq":[[["coffee"],6],[["eggs"],4],[["milk"],4],[["pandesal"],7],[["sugar"],5],[["coffee","pandesal"],4],[["coffee","sugar"],5],[["eggs","pandesal"],3],[["milk","pandesal"],4],[["pandesal","sugar"],3],[["coffee","pandesal","sugar"],3]],"rules":[[["coffee"],["pandesal"],0.6666666666666666,0.9523809523809524,0.4],[["coffee"],["sugar"],0.8333333333333334,1.6666666666666667,0.5],[["coffee","pandesal"],["sugar"],0.75,1.5,0.3],[["eggs"],["pandesal"],0.75,1.0714285714285714,0.3],[["milk"],["pandesal"],1,1.4285714285714286,0.4],[["pandesal","sugar"],["coffee"],1,1.6666666666666667,0.3],[["sugar"],["coffee"],1,1.6666666666666667,0.5]],"transform":[["1001",["coffee","pandesal","sugar"],[]],["1002",["coffee","milk","pandesal"],["sugar"]],["1003",["coffee","sugar"],["pandesal"]],["1004",["eggs","milk","pandesal"],[]],["1005",["coffee","milk","pandesal","sugar"],[]],["1006",["eggs","noodles"],["pandesal"]],["1007",["coffee","pandesal","sugar"],[]],["1008",["eggs","milk","pandesal"],[]],["1009",["coffee","noodles","sugar"],["pandesal"]],["1010",["eggs","pandesal"],[]]],"new":[[1,["sugar"],["coffee"]],[2,["coffee"],["pandesal","sugar"]],[3,["milk","eggs"],["pandesal"]],[4,["pandesal","sugar"],["coffee"]],[5,["noodles"],[]]]},"als":{"userFactors":[[1,[-1.357791543006897,-1.5204620361328125]],[2,[-1.502905011177063,-1.5370725393295288]],[3,[-1.900492548942566,1.0231547355651855]],[4,[-1.981667399406433,0.7990555167198181]],[5,[-1.3646472692489624,-1.3587125539779663]],[6,[-1.9240745306015015,0.4710652232170105]]],"itemFactors":[[101,[-1.399794340133667,-1.5809847116470337]],[102,[-1.4098221063613892,-1.5871413946151733]],[103,[-1.9365893602371216,0.8034036159515381]],[104,[-1.9715323448181152,0.7191397547721863]],[105,[-1.7779031991958618,0.7047252655029297]]],"pred":[[1,105,1.5,1.342513918876648],[3,102,1,1.0554651021957397],[6,105,4,3.7527899742126465],[7,101,4.5,null]],"rmseDrop":0.17223147230685304,"recs":[[1,[[102,4.327432632446289],[101,4.3044562339782715],[104,1.5835052728652954]]],[2,[[102,4.558380126953125],[101,4.533845901489258],[104,1.8576558828353882]]],[3,[[103,4.502479553222656],[104,4.482673645019531],[105,4.0999345779418945]]],[4,[[104,4.48155403137207],[103,4.479640007019043],[105,4.08632755279541]]],[5,[[102,4.080378532409668],[101,4.058329105377197],[104,1.7133419513702393]]],[6,[[104,4.132136821746826],[103,4.104597568511963],[105,3.7527899742126465]]]],"itemRecs":[[101,[[2,4.533845901489258],[1,4.3044562339782715]]],[102,[[2,4.558380126953125],[1,4.327432632446289]]],[103,[[3,4.502479553222656],[4,4.479640007019043]]],[104,[[3,4.482673645019531],[4,4.48155403137207]]],[105,[[3,4.0999345779418945],[4,4.08632755279541]]]],"implicit":[[1,101,3,0.9671116471290588],[1,102,5,0.963434100151062],[1,104,1,0.5889719128608704],[2,101,2,0.9777401685714722],[2,102,4,0.9731857776641846],[2,105,1,0.5714827179908752],[3,103,6,0.9895951151847839],[3,104,2,1.0311981439590454],[3,105,3,0.8840785026550293],[4,103,4,0.9772059321403503],[4,104,5,1.0137138366699219],[4,105,2,0.867760419845581],[5,101,4,0.9458708763122559],[5,102,1,0.9367424249649048],[6,103,2,0.8883019685745239],[6,104,3,0.8720260858535767]],"nnItemFactors":[[101,[0,1.5771515369415283]],[102,[0,1.8987183570861816]],[103,[0,1.6992443799972534]],[104,[0,1.689034104347229]],[105,[0,1.452420949935913]]]}};

  // ==========================================================================================
  // helpers
  // ==========================================================================================
  const txt = (s) => '```text\n' + String(s).replace(/\n+$/, '') + '\n```';
  const r2 = (x) => Math.round(x * 100) / 100;
  const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
  const f3 = (x) => (Math.round(x * 1000) / 1000).toFixed(3);
  const esc = (s) => String(s).replace(/([#$%&_{}])/g, '\\$1');
  const tt = (s) => '\\text{' + esc(s) + '}';
  const texList = (arr) => '[' + arr.map(tt).join(',\\ ') + ']';
  const texSet = (arr) => '\\{' + arr.map(tt).join(',\\ ') + '\\}';
  const mdSet = (arr) => '{' + arr.join(', ') + '}';
  const keyOf = (arr) => sortSet(arr).join(',');
  const colOf = (arr) => sortSet(arr).join('-');
  const freqOf = (transactions, set) => transactions.reduce((n, t) => n + (isSubset(set, t.items) ? 1 : 0), 0);
  const itemsIn = (transactions) => sortSet(transactions.flatMap((t) => t.items));
  const f32 = (x) => Math.fround(x);
  // A slider can hand back 0.30000000000000004; snap to 9 decimals before Spark's ceil (exact literals are unchanged).
  const snap = (x) => Math.round(x * 1e9) / 1e9;

  function realEntry(k) {
    const e = REAL[k];
    if (!e) throw new Error('REAL has no entry ' + k);
    return e;
  }
  function realText(k) {
    const e = realEntry(k);
    return e.err ? (e.out ? e.out + '\n' : '') + e.err : e.out;
  }
  // The first exception line of a trimmed traceback (column 0, after the frames).
  function finalLine(err) {
    const ls = String(err).split('\n');
    let i = 1;
    while (i < ls.length && /^\s/.test(ls[i])) i++;
    return i < ls.length ? ls[i] : ls[ls.length - 1];
  }
  // Any REAL entry as a notebook cell: the code, what it printed (text block), the error line.
  function realCell({ key }) {
    const e = realEntry(key);
    const fl = e.err ? finalLine(e.err) : null;
    return {
      key, code: e.code, out: txt(realText(key) || '(no output)'), ok: !e.err, printed: e.out,
      final: fl, ename: fl ? fl.split(':')[0].split('.').pop() : null,
    };
  }
  // Several real cells as one Markdown block: each cell's code, then its output.
  function realCells({ keys }) {
    const parts = keys.map((k) => {
      const out = realText(k);
      return '```python\n' + realEntry(k).code + '\n```' + (out ? '\n' + txt(out) : '');
    });
    return { md: parts.join('\n\n') };
  }

  // ==========================================================================================
  // 1. Invoice lines -> baskets (collect_list keeps repeats, collect_set drops them)
  // ==========================================================================================
  // lines: table payload {columns: [InvoiceNo, item, Quantity], rows}
  function linesSheet({ lines }) {
    return {
      rows: lines.rows.map((r, i) => String(i + 1)), cols: ['InvoiceNo', 'item', 'Quantity'],
      values: lines.rows.map((r) => [tt(r[0]), tt(r[1]), r[2]]), n: lines.rows.length,
    };
  }
  // The baskets after the first `upTo` lines. mode 'list' keeps repeats (collect_list), 'set' drops them.
  function collectSheet({ lines, upTo = 0, mode = 'set' }) {
    const invoices = sortSet(lines.rows.map((r) => r[0]));
    const acc = {};
    invoices.forEach((inv) => { acc[inv] = []; });
    const k = Math.max(0, Math.min(lines.rows.length, upTo));
    let skipped = 0;
    for (let i = 0; i < k; i++) {
      const [inv, item] = lines.rows[i];
      if (mode === 'set' && acc[inv].includes(item)) { skipped++; continue; }
      acc[inv].push(item);
    }
    const dupInvoices = invoices.filter((inv) => {
      const its = lines.rows.filter((r) => r[0] === inv).map((r) => r[1]);
      return new Set(its).size !== its.length;
    });
    return {
      rows: invoices, cols: ['items'],
      values: invoices.map((inv) => [acc[inv].length ? texList(mode === 'set' ? sortSet(acc[inv]) : acc[inv]) : '']),
      baskets: invoices.map((inv) => ({ id: inv, items: acc[inv].slice() })),
      nBaskets: invoices.length, skipped, dupInvoices, nDup: dupInvoices.length, filled: k,
    };
  }
  // roles: lines (Matrix of linesSheet), sheet (Matrix of collectSheet). One step per invoice line.
  function collectWalk({ lines, mode = 'set' }) {
    const trace = [{ label: mode === 'set' ? '`collect_set`: one empty set per invoice.' : '`collect_list`: one empty list per invoice.',
      ops: [{ role: 'lines', cmd: 'clear' }], patch: { collectUpTo: 0 } }];
    const seen = {};
    lines.rows.forEach((r, i) => {
      const [inv, item] = r;
      seen[inv] = seen[inv] || [];
      const dup = seen[inv].includes(item);
      if (!dup) seen[inv].push(item);
      const what = dup
        ? (mode === 'set' ? `${item} is already in ${inv}'s set → skipped.` : `${item} again → the list now repeats it.`)
        : `add ${item} to invoice ${inv}.`;
      trace.push({
        label: `Line ${i + 1}: ${what}`,
        vars: { line: i + 1, InvoiceNo: inv, item },
        ops: [{ role: 'lines', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: dup ? 'warn' : 'accent' } },
          { role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + inv, tone: dup ? 'warn' : 'accent' } }],
        patch: { collectUpTo: i + 1 },
      });
    });
    return { trace, steps: trace.length - 1 };
  }
  // Math & Code trace: the from-scratch collect_set loop on the live tables.
  // roles: lines (Matrix), baskets (Matrix), code, formula
  function collectTrace({ lines }) {
    const trace = [{ label: 'Start with an empty set for every invoice.', code: 'init', math: 'init',
      ops: [{ role: 'lines', cmd: 'clear' }, { role: 'baskets', cmd: 'clear' }] }];
    const acc = {};
    lines.rows.forEach((r, i) => {
      const [inv, item] = r;
      acc[inv] = acc[inv] || [];
      const dup = acc[inv].includes(item);
      if (!dup) acc[inv].push(item);
      trace.push({
        label: dup ? `Line ${i + 1}: ${item} is already in invoice ${inv}; a set keeps one copy.` : `Line ${i + 1}: add ${item} to invoice ${inv}.`,
        code: 'add', math: 'add',
        vars: { InvoiceNo: inv, item, basket: '{' + sortSet(acc[inv]).join(', ') + '}' },
        ops: [{ role: 'lines', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: dup ? 'warn' : 'accent' } },
          { role: 'baskets', cmd: 'fill', args: { cell: inv + ',items', value: texList(sortSet(acc[inv])) } }],
      });
    });
    trace.push({ label: `${Object.keys(acc).length} baskets, no repeated item in any of them.`, code: 'out', math: 'out',
      vars: { baskets: Object.keys(acc).length } });
    return { trace, nBaskets: Object.keys(acc).length };
  }
  // The scene's Choice: what FPGrowth.fit does after each aggregation (real runs).
  function aggChoice({ agg = 'list' }) {
    const keys = agg === 'set' ? ['fim.set', 'fim.fit', 'fim.freq_count'] : ['fim.list', 'fim.list_fit'];
    return { md: realCells({ keys }).md, ok: agg === 'set' };
  }

  // ==========================================================================================
  // 2. Support counting and the minimum count ceil(minSupport * n)
  // ==========================================================================================
  function countItemset({ transactions, itemset }) {
    const set = sortSet(itemset);
    const hits = transactions.filter((t) => isSubset(set, t.items)).map((t) => t.id);
    return { freq: hits.length, hits, n: transactions.length, rel: hits.length / transactions.length };
  }
  // Spark: minCount = ceil(minSupport * count) in doubles; an itemset is frequent when freq >= minCount.
  function minCount({ minSupport: ms0, n }) {
    const minSupport = snap(ms0);
    const raw = minSupport * n;
    return { raw, count: Math.ceil(raw), floor: Math.floor(raw), n, minSupport };
  }
  function fpFreq({ transactions, minSupport: ms0 }) {
    const minSupport = snap(ms0);
    const n = transactions.length;
    const mc = Math.ceil(minSupport * n);
    const items = itemsIn(transactions);
    const supportMap = {};
    const frequent = [];
    for (const s of powerset(items)) {
      const f = freqOf(transactions, s);
      supportMap[keyOf(s)] = f;
      if (f >= mc && f > 0) frequent.push({ items: s, freq: f });
    }
    frequent.sort((a, b) => a.items.length - b.items.length || (keyOf(a.items) < keyOf(b.items) ? -1 : 1));
    const byLevel = [1, 2, 3, 4].map((k) => frequent.filter((x) => x.items.length === k).length);
    return {
      n, minCount: mc, raw: minSupport * n, count: frequent.length, frequent, supportMap, items, byLevel,
      nItems: byLevel[0], pct: Math.round(minSupport * 100),
      md: ['| items | freq |', '|---|---:|'].concat(frequent.map((x) => `| ${mdSet(x.items)} | ${x.freq} |`)).join('\n'),
    };
  }
  // Worksheet: baskets x itemsets, ticks for the first `upTo` cells (column by column), and a freq row.
  function tickGrid({ transactions, itemsets, upTo = 0 }) {
    const n = transactions.length;
    const cols = itemsets.map(colOf);
    const values = transactions.map(() => itemsets.map(() => ''));
    const sums = itemsets.map(() => 0);
    const done = itemsets.map(() => 0);
    let k = 0;
    itemsets.forEach((s, j) => {
      transactions.forEach((t, i) => {
        if (k < upTo) {
          const hit = isSubset(sortSet(s), t.items);
          values[i][j] = hit ? '\\checkmark' : '\\cdot';
          if (hit) sums[j]++;
          done[j]++;
        }
        k++;
      });
    });
    const freqRow = itemsets.map((s, j) => (done[j] ? sums[j] : ''));
    return {
      rows: transactions.map((t) => String(t.id)).concat(['freq']), cols,
      values: values.concat([freqRow]), sums, total: itemsets.length * n,
    };
  }
  // roles: grid (Matrix of tickGrid). One step per basket x itemset cell, column by column.
  function tickWalk({ transactions, itemsets, minSupport }) {
    const mc = Math.ceil(minSupport * transactions.length);
    const trace = [{ label: `Tick every basket that holds the itemset. The bar is ${mc} baskets.`, ops: [{ role: 'grid', cmd: 'clear' }], patch: { tickUpTo: 0 } }];
    let k = 0;
    itemsets.forEach((s0) => {
      const s = sortSet(s0);
      const parts = [];
      transactions.forEach((t, i) => {
        const hit = isSubset(s, t.items);
        parts.push(hit ? 1 : 0);
        k++;
        const sum = parts.reduce((a, b) => a + b, 0);
        let label = `${t.id} ${hit ? 'holds' : 'lacks'} ${mdSet(s)} → ${hit ? 'tick' : 'dot'}. $${parts.join('+')} = ${sum}$`;
        if (i === transactions.length - 1) label = `${mdSet(s)}: freq $= ${sum}$, ${sum >= mc ? '≥' : '<'} ${mc} → ${sum >= mc ? 'frequent' : 'not frequent'}.`;
        trace.push({
          label, vars: { itemset: mdSet(s), basket: t.id, freq: sum },
          ops: [{ role: 'grid', cmd: 'highlight', args: { sel: 'cell:' + t.id + ',' + colOf(s), tone: hit ? 'good' : 'muted' } }],
          patch: { tickUpTo: k },
        });
      });
    });
    return { trace, steps: trace.length - 1 };
  }
  // Math & Code trace: count one itemset's freq basket by basket, then the bar and the test.
  // roles: table (TransactionTable), code, formula
  function supportTrace({ transactions, itemset, minSupport }) {
    const s = sortSet(itemset);
    const n = transactions.length;
    const trace = [{ label: `Count the baskets holding ${mdSet(s)}.`, code: 'freq', math: 'freq', vars: { freq: 0 }, ops: [{ role: 'table', cmd: 'clear' }] }];
    let freq = 0;
    transactions.forEach((t) => {
      const hit = isSubset(s, t.items);
      trace.push({ label: `Basket ${t.id}: ${hit ? 'holds it' : 'does not hold it'}.`, code: 'freq', math: 'freq',
        vars: { basket: t.id, hit }, ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + t.id, tone: hit ? 'good' : 'muted' } }] });
      if (hit) {
        freq++;
        trace.push({ label: `freq $= ${freq}$`, code: 'freq', math: 'freq', vars: { basket: t.id, freq },
          ops: [{ role: 'table', cmd: 'annotate', args: { sel: 'row:' + t.id, text: '+1' } }] });
      }
    });
    const mc = Math.ceil(minSupport * n);
    trace.push({ label: `Bar: $\\lceil ${minSupport} \\times ${n} \\rceil = \\lceil ${r2(minSupport * n)} \\rceil = ${mc}$`, code: 'mincount', math: 'mincount', vars: { freq, minCount: mc } });
    trace.push({ label: `$${freq} ${freq >= mc ? '\\ge' : '<'} ${mc}$ → ${freq >= mc ? 'frequent: kept in freqItemsets' : 'not frequent: left out'}.`, code: 'keep', math: 'keep',
      vars: { freq, minCount: mc, frequent: freq >= mc } });
    return { trace, freq, minCount: mc, frequent: freq >= mc };
  }

  // ==========================================================================================
  // 3. Association rules: one item on the right, confidence, lift, support
  // ==========================================================================================
  function fpRules({ transactions, minSupport, minConfidence }) {
    const F = fpFreq({ transactions, minSupport });
    const n = F.n;
    const fm = {};
    F.frequent.forEach((x) => { fm[keyOf(x.items)] = x.freq; });
    const candidates = [];
    for (const fi of F.frequent) {
      if (fi.items.length < 2) continue;
      for (const c of fi.items) {
        const A = fi.items.filter((x) => x !== c);
        const fA = fm[keyOf(A)];
        const fB = fm[c];
        const confidence = fi.freq / fA;
        const lift = confidence / (fB / n);
        candidates.push({ antecedent: A, consequent: [c], freqAB: fi.freq, freqA: fA, freqB: fB, confidence, lift,
          support: fi.freq / n, kept: confidence >= minConfidence });
      }
    }
    const rules = candidates.filter((r) => r.kept).sort((a, b) => b.confidence - a.confidence || b.lift - a.lift
      || (keyOf(a.antecedent) < keyOf(b.antecedent) ? -1 : keyOf(a.antecedent) > keyOf(b.antecedent) ? 1 : 0)
      || (a.consequent[0] < b.consequent[0] ? -1 : 1));
    return {
      n, candidates, rules, count: rules.length, nCandidates: candidates.length,
      liftBelowOne: rules.filter((r) => r.lift < 1).length,
      md: ['| antecedent | consequent | confidence |', '|---|---|---:|']
        .concat(rules.map((r) => `| ${mdSet(r.antecedent)} | ${mdSet(r.consequent)} | ${f2(r.confidence)} |`)).join('\n'),
    };
  }
  // One rule's numbers (the antecedent and consequent need not be frequent).
  function ruleStats({ transactions, A, B }) {
    const n = transactions.length;
    const fAB = freqOf(transactions, sortSet([...A, ...B]));
    const fA = freqOf(transactions, sortSet(A));
    const fB = freqOf(transactions, sortSet(B));
    const confidence = fA ? fAB / fA : null;
    const lift = fA && fB ? confidence / (fB / n) : null;
    return { n, freqAB: fAB, freqA: fA, freqB: fB, confidence, lift, support: fAB / n, shareB: fB / n };
  }
  // Worksheet of every candidate rule (one item on the right); filled two half-steps per rule.
  function ruleSheet({ transactions, minSupport, minConfidence, upTo = 0 }) {
    const R = fpRules({ transactions, minSupport, minConfidence });
    const values = R.candidates.map((r, i) => {
      const a = upTo > 2 * i, b = upTo > 2 * i + 1;
      return [texSet(r.antecedent), texSet(r.consequent),
        a ? `\\tfrac{${r.freqAB}}{${r.freqA}} = ${f2(r.confidence)}` : '',
        b ? `\\tfrac{${f2(r.confidence)}}{${r.freqB}/${R.n}} = ${f2(r.lift)}` : '',
        b ? `\\tfrac{${r.freqAB}}{${R.n}} = ${f2(r.support)}` : '',
        b ? (r.kept ? '\\text{kept}' : '\\text{dropped}') : ''];
    });
    return { rows: R.candidates.map((r, i) => 'r' + (i + 1)), cols: ['antecedent', 'consequent', 'confidence', 'lift', 'support', 'verdict'], values, nCandidates: R.nCandidates };
  }
  // roles: rules (Matrix of ruleSheet). Two steps per candidate rule: confidence, then lift, support and the verdict.
  function ruleWalk({ transactions, minSupport, minConfidence }) {
    const R = fpRules({ transactions, minSupport, minConfidence });
    const trace = [{ label: `${R.nCandidates} candidate rules, each with one item on the right.`, ops: [{ role: 'rules', cmd: 'clear' }], patch: { ruleUpTo: 0 } }];
    R.candidates.forEach((r, i) => {
      const name = `${mdSet(r.antecedent)} → ${mdSet(r.consequent)}`;
      trace.push({ label: `${name}: confidence $= ${r.freqAB}/${r.freqA} = ${f2(r.confidence)}$`, vars: { rule: name, confidence: r2(r.confidence) },
        ops: [{ role: 'rules', cmd: 'highlight', args: { sel: 'row:r' + (i + 1) } }], patch: { ruleUpTo: 2 * i + 1 } });
      trace.push({ label: `lift $= ${f2(r.confidence)} / (${r.freqB}/${R.n}) = ${f2(r.lift)}$; ${r.kept ? 'kept' : 'dropped'} at ${minConfidence}.`,
        vars: { rule: name, lift: r2(r.lift), kept: r.kept },
        ops: [{ role: 'rules', cmd: 'highlight', args: { sel: 'row:r' + (i + 1), tone: r.kept ? 'good' : 'bad' } }], patch: { ruleUpTo: 2 * i + 2 } });
    });
    return { trace, steps: trace.length - 1, kept: R.count };
  }
  // Math & Code trace: one rule's metrics, line by line. roles: table (TransactionTable), code, formula
  function ruleTrace({ transactions, A, B }) {
    const s = ruleStats({ transactions, A, B });
    const AB = sortSet([...A, ...B]);
    const hitsAB = countItemset({ transactions, itemset: AB }).hits;
    const hitsA = countItemset({ transactions, itemset: A }).hits;
    const hitsB = countItemset({ transactions, itemset: B }).hits;
    const sel = (ids) => ids.map((id) => 'row:' + id);
    return {
      ...s,
      trace: [
        { label: `freq(A ∪ B): baskets holding ${mdSet(AB)} $= ${s.freqAB}$`, code: 'fab', math: 'fab', vars: { freq_ab: s.freqAB },
          ops: [{ role: 'table', cmd: 'clear' }, { role: 'table', cmd: 'highlight', args: { sel: sel(hitsAB), tone: 'good' } }] },
        { label: `freq(A): baskets holding ${mdSet(sortSet(A))} $= ${s.freqA}$`, code: 'fa', math: 'fa', vars: { freq_a: s.freqA },
          ops: [{ role: 'table', cmd: 'highlight', args: { sel: sel(hitsA), tone: 'accent' } }] },
        { label: `confidence $= ${s.freqAB}/${s.freqA} = ${f3(s.confidence)}$`, code: 'conf', math: 'conf', vars: { confidence: r2(s.confidence) } },
        { label: `freq(B) $= ${s.freqB}$ of ${s.n} baskets`, code: 'fb', math: 'fb', vars: { freq_b: s.freqB },
          ops: [{ role: 'table', cmd: 'highlight', args: { sel: sel(hitsB), tone: 'warn' } }] },
        { label: `lift $= ${f3(s.confidence)} / (${s.freqB}/${s.n}) = ${f3(s.lift)}$`, code: 'lift', math: 'lift', vars: { lift: r2(s.lift) } },
        { label: `support $= ${s.freqAB}/${s.n} = ${f2(s.support)}$`, code: 'sup', math: 'sup', vars: { support: r2(s.support) },
          ops: [{ role: 'table', cmd: 'highlight', args: { sel: sel(hitsAB), tone: 'good' } }] },
      ],
    };
  }

  // ==========================================================================================
  // 4. transform: the consequents of every rule whose antecedent is in the basket, minus the basket
  // ==========================================================================================
  function fpTransform({ transactions, minSupport, minConfidence, basket }) {
    const R = fpRules({ transactions, minSupport, minConfidence });
    const b = sortSet(basket);
    const fired = [];
    const pred = [];
    R.rules.forEach((r, i) => {
      if (isSubset(r.antecedent, b)) {
        fired.push(i);
        const c = r.consequent[0];
        if (!b.includes(c) && !pred.includes(c)) pred.push(c);
      }
    });
    const prediction = sortSet(pred);
    return { prediction, fired, nFired: fired.length, size: prediction.length, text: '[' + prediction.join(', ') + ']' };
  }
  // The kept rules as a Matrix (antecedent, consequent, confidence).
  function rulesView({ transactions, minSupport, minConfidence }) {
    const R = fpRules({ transactions, minSupport, minConfidence });
    return {
      rows: R.rules.map((r, i) => 'r' + (i + 1)), cols: ['antecedent', 'consequent', 'confidence'],
      values: R.rules.map((r) => [texSet(r.antecedent), texSet(r.consequent), f2(r.confidence)]), count: R.count,
    };
  }
  // baskets: [{id, items}] to predict for. Worksheet with the prediction column filled after `upTo` rule checks.
  function predictSheet({ transactions, minSupport, minConfidence, baskets, upTo = 0 }) {
    const R = fpRules({ transactions, minSupport, minConfidence });
    const m = R.rules.length;
    const values = baskets.map((bk, i) => {
      const done = Math.max(0, Math.min(m, upTo - i * m));
      const pred = [];
      for (let j = 0; j < done; j++) {
        const r = R.rules[j];
        if (isSubset(r.antecedent, bk.items) && !bk.items.includes(r.consequent[0]) && !pred.includes(r.consequent[0])) pred.push(r.consequent[0]);
      }
      return [texList(bk.items), done === m ? texList(sortSet(pred)) : (done ? texList(sortSet(pred)) + '\\ \\dots' : '')];
    });
    return { rows: baskets.map((b) => String(b.id)), cols: ['items', 'prediction'], values };
  }
  // roles: rules (Matrix of rulesView), baskets (Matrix of predictSheet). One step per basket x rule.
  function predictWalk({ transactions, minSupport, minConfidence, baskets }) {
    const R = fpRules({ transactions, minSupport, minConfidence });
    const trace = [{ label: 'For each basket, try every kept rule in turn.', ops: [{ role: 'rules', cmd: 'clear' }], patch: { predUpTo: 0 } }];
    let k = 0;
    baskets.forEach((bk) => {
      const pred = [];
      R.rules.forEach((r, j) => {
        k++;
        const fires = isSubset(r.antecedent, bk.items);
        const c = r.consequent[0];
        let what;
        if (!fires) what = `${mdSet(r.antecedent)} is not all in it → skip.`;
        else if (bk.items.includes(c)) what = `fires, but ${c} is already in the basket.`;
        else if (pred.includes(c)) what = `fires; ${c} is already predicted.`;
        else { pred.push(c); what = `fires → add ${c}.`; }
        trace.push({
          label: `Basket ${bk.id} ${mdSet(bk.items)}, rule ${j + 1}: ${what}`,
          vars: { basket: bk.id, rule: j + 1, prediction: '[' + sortSet(pred).join(', ') + ']' },
          ops: [{ role: 'rules', cmd: 'highlight', args: { sel: 'row:r' + (j + 1), tone: fires ? 'good' : 'muted' } },
            { role: 'baskets', cmd: 'highlight', args: { sel: 'row:' + bk.id } }],
          patch: { predUpTo: k },
        });
      });
    });
    return { trace, steps: trace.length - 1 };
  }
  // Math & Code trace for one basket. roles: rules (Matrix of rulesView), code, formula
  function transformTrace({ transactions, minSupport, minConfidence, basket }) {
    const R = fpRules({ transactions, minSupport, minConfidence });
    const b = sortSet(basket);
    const trace = [{ label: `Basket ${mdSet(b)}: start with an empty prediction.`, code: 'init', math: 'init', vars: { prediction: '[]' }, ops: [{ role: 'rules', cmd: 'clear' }] }];
    const pred = [];
    R.rules.forEach((r, j) => {
      const fires = isSubset(r.antecedent, b);
      trace.push({ label: `Rule ${j + 1}: is ${mdSet(r.antecedent)} inside the basket? ${fires ? 'Yes' : 'No'}.`, code: 'test', math: 'test',
        vars: { rule: j + 1, fires }, ops: [{ role: 'rules', cmd: 'highlight', args: { sel: 'row:r' + (j + 1), tone: fires ? 'good' : 'muted' } }] });
      if (fires) {
        const c = r.consequent[0];
        const add = !b.includes(c) && !pred.includes(c);
        if (add) pred.push(c);
        trace.push({ label: add ? `Add ${c}.` : `${c} is ${b.includes(c) ? 'already in the basket' : 'already predicted'}: skip.`, code: 'add', math: 'add',
          vars: { rule: j + 1, prediction: '[' + sortSet(pred).join(', ') + ']' },
          ops: add ? [{ role: 'rules', cmd: 'annotate', args: { sel: 'row:r' + (j + 1), text: '+ ' + c } }] : [] });
      }
    });
    trace.push({ label: `prediction $=$ [${sortSet(pred).join(', ')}]`, code: 'out', math: 'out', vars: { prediction: '[' + sortSet(pred).join(', ') + ']' } });
    return { trace, prediction: sortSet(pred) };
  }

  // ==========================================================================================
  // 5. ALS: the real factors, predictions as dot products, RMSE with NaN, top-k
  // ==========================================================================================
  const ALSD = REAL_DATA.als;
  const UF = {};
  const IF = {};
  ALSD.userFactors.forEach(([id, f]) => { UF[id] = f; });
  ALSD.itemFactors.forEach(([id, f]) => { IF[id] = f; });
  const USERS = ALSD.userFactors.map((x) => x[0]);
  const MOVIES = ALSD.itemFactors.map((x) => x[0]);
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

  // ratings: table payload {columns: [userId, movieId, rating, split], rows}
  function ratingsGrid({ ratings, showTest = false }) {
    const users = sortSet(ratings.rows.map((r) => r[0]));
    const movies = sortSet(ratings.rows.map((r) => r[1]));
    const values = users.map((u) => movies.map((m) => {
      const r = ratings.rows.find((x) => x[0] === u && x[1] === m);
      if (!r) return null;
      if (r[3] === 'test') return showTest ? `\\boxed{${r[2]}}` : '\\textbf{?}';
      return r[2];
    }));
    const nTrain = ratings.rows.filter((r) => r[3] === 'train').length;
    return { rows: users.map(String), cols: movies.map(String), values, nTrain, nTest: ratings.rows.length - nTrain, users, movies };
  }
  // The real factors as Matrix props (rounded to 3 decimals for display) and as MatrixProduct U (m x d), V (d x n).
  function factorView() {
    const d = ALSD.userFactors[0][1].length;
    const fcols = Array.from({ length: d }, (_, s) => 'f' + (s + 1));
    const U = { rows: USERS.map(String), cols: fcols, values: USERS.map((u) => UF[u].map((x) => Math.round(x * 1000) / 1000)) };
    const V = { rows: fcols, cols: MOVIES.map(String), values: fcols.map((_, s) => MOVIES.map((m) => Math.round(IF[m][s] * 1000) / 1000)) };
    const items = { rows: MOVIES.map(String), cols: fcols, values: MOVIES.map((m) => IF[m].map((x) => Math.round(x * 1000) / 1000)) };
    return { U, V, items, rank: d, nUsers: USERS.length, nMovies: MOVIES.length };
  }
  // Prediction = dot product of the user's and the movie's factor vectors, stored as a float.
  function alsDot({ user, item }) {
    const u = UF[user];
    const v = IF[item];
    if (!u || !v) return { pred: null, isNan: true, terms: [], u: u || null, v: v || null };
    const terms = u.map((x, s) => x * v[s]);
    const pred = f32(dot(u, v));
    return { pred, isNan: false, terms, u, v, uR: u.map((x) => r2(x)), vR: v.map((x) => r2(x)), termsR: terms.map(r2), predR: r2(pred) };
  }
  // roles: ufac (Matrix of user factors), vfac (Matrix of item factors), code, formula. One step per factor.
  function dotTrace({ user, item }) {
    const r = alsDot({ user, item });
    const trace = [{ label: `User ${user} and movie ${item}: start the sum at 0.`, code: 'init', math: 'init', vars: { acc: 0 },
      ops: [{ role: 'ufac', cmd: 'clear' }, { role: 'vfac', cmd: 'clear' }, { role: 'ufac', cmd: 'highlight', args: { sel: 'row:' + user } }, { role: 'vfac', cmd: 'highlight', args: { sel: 'row:' + item } }] }];
    if (r.isNan) {
      trace.push({ label: `User ${user} has no factor row → NaN.`, code: 'out', math: 'out', vars: { prediction: 'NaN' } });
      return { trace, pred: null };
    }
    let acc = 0;
    r.terms.forEach((t, s) => {
      acc += t;
      trace.push({ label: `Factor ${s + 1}: $${f3(r.u[s])} \\times ${f3(r.v[s])} = ${f3(t)}$; sum $= ${f3(acc)}$`, code: 'acc', math: 'acc',
        vars: { s: s + 1, u_s: r2(r.u[s]), v_s: r2(r.v[s]), acc: Math.round(acc * 1000) / 1000 },
        ops: [{ role: 'ufac', cmd: 'highlight', args: { sel: 'cell:' + user + ',f' + (s + 1), tone: 'good' } },
          { role: 'vfac', cmd: 'highlight', args: { sel: 'cell:' + item + ',f' + (s + 1), tone: 'good' } }] });
    });
    trace.push({ label: `prediction $\\approx ${f3(r.pred)}$ (Spark stores it as a 32-bit float).`, code: 'out', math: 'out', vars: { prediction: Math.round(r.pred * 1000) / 1000 } });
    return { trace, pred: r.pred };
  }
  // Every user x movie prediction (the full matrix ALS can fill).
  function predGrid({ upTo = 99 }) {
    let k = 0;
    const values = USERS.map((u) => MOVIES.map((m) => { k++; return k <= upTo ? f2(alsDot({ user: u, item: m }).pred) : ''; }));
    return { rows: USERS.map(String), cols: MOVIES.map(String), values };
  }
  // The real test rows with their real predictions (null = NaN).
  function testRows() {
    return { rows: ALSD.pred.map(([u, m, r, p]) => ({ userId: u, movieId: m, rating: r, prediction: p })) };
  }
  // RMSE over rows; strategy 'nan' keeps NaN rows (one NaN makes the whole RMSE NaN), 'drop' removes them first.
  function rmseCalc({ rows, strategy = 'drop' }) {
    const kept = strategy === 'drop' ? rows.filter((r) => r.prediction !== null) : rows;
    const hasNan = kept.some((r) => r.prediction === null);
    const errs = kept.map((r) => (r.prediction === null ? null : r.prediction - r.rating));
    const sse = hasNan ? null : errs.reduce((s, e) => s + e * e, 0);
    const mse = hasNan ? null : sse / kept.length;
    const rmse = hasNan ? null : Math.sqrt(mse);
    return { rmse, mse, sse, isNan: hasNan, n: kept.length, nAll: rows.length, nDropped: rows.length - kept.length, errs, rmseR: rmse === null ? null : r2(rmse) };
  }
  // Worksheet of the test rows: error and squared error filled for the first `upTo` rows.
  function rmseSheet({ strategy = 'drop', upTo = 0 }) {
    const rows = testRows().rows;
    let sse = 0;
    const values = rows.map((r, i) => {
      const reached = i < upTo;
      const nan = r.prediction === null;
      const e = nan ? null : r.prediction - r.rating;
      if (reached && !nan) sse += e * e;
      return [r.rating, nan ? '\\text{NaN}' : f3(r.prediction),
        reached ? (nan ? (strategy === 'drop' ? '\\text{dropped}' : '\\text{NaN}') : f3(e)) : '',
        reached ? (nan ? (strategy === 'drop' ? '' : '\\text{NaN}') : f3(e * e)) : ''];
    });
    return { rows: rows.map((r) => r.userId + '-' + r.movieId), cols: ['rating', 'prediction', 'error', 'squared'], values, sse };
  }
  // roles: sheet (Matrix of rmseSheet). One step per test row, then the mean and the square root.
  function rmseWalk({ strategy = 'drop' }) {
    const rows = testRows().rows;
    const trace = [{ label: strategy === 'drop' ? 'coldStartStrategy = drop: NaN rows leave before the average.' : 'Default nan: every row stays.',
      ops: [{ role: 'sheet', cmd: 'clear' }], patch: { rmseUpTo: 0 } }];
    let sse = 0;
    let n = 0;
    let nan = false;
    rows.forEach((r, i) => {
      const id = r.userId + '-' + r.movieId;
      let label;
      if (r.prediction === null) {
        if (strategy === 'drop') label = `User ${r.userId} is new: no prediction, so the row is dropped.`;
        else { nan = true; label = `User ${r.userId}: NaN. Any sum with NaN is NaN.`; }
      } else {
        const e = r.prediction - r.rating;
        sse += e * e;
        n++;
        label = `$${f3(r.prediction)} - ${r.rating} = ${f3(e)}$, squared $${f3(e * e)}$; total $${f3(sse)}$`;
      }
      trace.push({ label, vars: { row: id, total: nan ? 'NaN' : Math.round(sse * 1000) / 1000 },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + id, tone: r.prediction === null ? 'bad' : 'accent' } }], patch: { rmseUpTo: i + 1 } });
    });
    const res = rmseCalc({ rows, strategy });
    trace.push({ label: nan ? 'RMSE = NaN: one NaN row poisons the mean.' : `RMSE $= \\sqrt{${f3(sse)} / ${n}} = ${f3(res.rmse)}$`,
      vars: { rmse: res.rmse === null ? 'NaN' : Math.round(res.rmse * 1000) / 1000 }, patch: { rmseUpTo: rows.length } });
    return { trace, rmse: res.rmse };
  }
  // Math & Code trace: the RMSE loop. roles: sheet (Matrix of rmseSheet with upTo 0), code, formula
  function rmseTrace({ strategy = 'drop' }) {
    const rows = testRows().rows;
    const trace = [{ label: 'Start: total = 0, n = 0.', code: 'init', math: 'init', vars: { total: 0, n: 0 }, ops: [{ role: 'sheet', cmd: 'clear' }] }];
    let total = 0;
    let n = 0;
    let poisoned = false;
    rows.forEach((r) => {
      const id = r.userId + '-' + r.movieId;
      const nan = r.prediction === null;
      trace.push({ label: `Row ${id}: is the prediction NaN? ${nan ? 'Yes' : 'No'}.`, code: 'drop', math: 'drop',
        vars: { row: id, isnan: nan }, ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + id, tone: nan ? 'bad' : 'accent' } }] });
      if (nan && strategy === 'drop') {
        trace.push({ label: 'Dropped: skip to the next row.', code: 'drop', math: 'drop', vars: { row: id },
          ops: [{ role: 'sheet', cmd: 'fill', args: { cell: id + ',error', value: '\\text{dropped}' } }] });
        return;
      }
      if (nan) poisoned = true;
      const e = nan ? null : r.prediction - r.rating;
      if (!nan) total += e * e;
      n++;
      trace.push({ label: nan ? 'NaN joins the sum: the total is now NaN.' : `$(${f3(r.prediction)} - ${r.rating})^2 = ${f3(e * e)}$; total $= ${f3(total)}$`,
        code: 'acc', math: 'acc', vars: { row: id, total: poisoned ? 'NaN' : Math.round(total * 10000) / 10000, n },
        ops: [{ role: 'sheet', cmd: 'fill', args: { cell: id + ',error', value: nan ? '\\text{NaN}' : f3(e) } },
          { role: 'sheet', cmd: 'fill', args: { cell: id + ',squared', value: nan ? '\\text{NaN}' : f3(e * e) } }] });
    });
    const rmse = poisoned ? null : Math.sqrt(total / n);
    trace.push({ label: poisoned ? 'RMSE = NaN.' : `RMSE $= \\sqrt{${f3(total)} / ${n}} = ${f3(rmse)}$`, code: 'out', math: 'out',
      vars: { rmse: poisoned ? 'NaN' : Math.round(rmse * 10000) / 10000 } });
    return { trace, rmse };
  }
  // Top-k for one user: score every movie by dot product, sort high to low, keep k. Rated movies are NOT removed.
  function topK({ ratings, user, k = 3 }) {
    if (!UF[user]) return { recs: [], scores: [], rated: [], nRatedInTop: 0, empty: true };
    const scores = MOVIES.map((m) => ({ movieId: m, score: alsDot({ user, item: m }).pred }));
    const sorted = scores.slice().sort((a, b) => b.score - a.score || a.movieId - b.movieId);
    const recs = sorted.slice(0, k);
    const rated = ratings ? sortSet(ratings.rows.filter((r) => r[0] === user && r[3] === 'train').map((r) => r[1])) : [];
    return {
      recs, scores, rated, empty: false, top: recs[0].movieId, topScore: recs[0].score,
      nRatedInTop: recs.filter((r) => rated.includes(r.movieId)).length,
      text: '[' + recs.map((r) => `{${r.movieId}, ${f3(r.score)}}`).join(', ') + ']',
    };
  }
  // Worksheet: one user's score for every movie, filled for the first `upTo` movies; rank column at the end.
  function topKSheet({ ratings, user, upTo = 0, k = 3 }) {
    const T = topK({ ratings, user, k });
    if (T.empty) return { rows: MOVIES.map(String), cols: ['dot product', 'score', 'rated', 'rank'], values: MOVIES.map(() => ['', '', '', '']), empty: true };
    const rankOf = {};
    T.scores.slice().sort((a, b) => b.score - a.score || a.movieId - b.movieId).forEach((s, i) => { rankOf[s.movieId] = i + 1; });
    const values = MOVIES.map((m, i) => {
      const reached = i < upTo;
      const r = alsDot({ user, item: m });
      return [reached ? `${f2(r.u[0])}\\cdot${f2(r.v[0])} + ${f2(r.u[1])}\\cdot${f2(r.v[1])}` : '', reached ? f3(r.pred) : '',
        T.rated.includes(m) ? '\\text{yes}' : '\\text{no}', upTo > MOVIES.length ? rankOf[m] : ''];
    });
    return { rows: MOVIES.map(String), cols: ['dot product', 'score', 'rated', 'rank'], values };
  }
  // roles: sheet (Matrix of topKSheet). One step per movie, then the sort.
  function topKWalk({ ratings, user, k = 3 }) {
    const T = topK({ ratings, user, k });
    if (T.empty) return { trace: [{ label: `User ${user} has no factors: nothing to score.` }], top: [] };
    const trace = [{ label: `User ${user}: score every movie with a dot product.`, ops: [{ role: 'sheet', cmd: 'clear' }], patch: { topUpTo: 0 } }];
    MOVIES.forEach((m, i) => {
      const r = alsDot({ user, item: m });
      trace.push({ label: `Movie ${m}: $${f2(r.u[0])}\\times${f2(r.v[0])} + ${f2(r.u[1])}\\times${f2(r.v[1])} = ${f3(r.pred)}$`,
        vars: { movie: m, score: Math.round(r.pred * 1000) / 1000 },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + m } }], patch: { topUpTo: i + 1 } });
    });
    trace.push({ label: `Sort high to low and keep ${k}: ${T.recs.map((r) => r.movieId).join(', ')}.`, vars: { top: T.recs.map((r) => r.movieId).join(', ') },
      ops: T.recs.map((r) => ({ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + r.movieId, tone: 'good' } })), patch: { topUpTo: MOVIES.length + 1 } });
    return { trace, top: T.recs.map((r) => r.movieId) };
  }
  // Math & Code trace for top-k. roles: sheet (Matrix of topKSheet with upTo 0), code, formula
  function topKTrace({ ratings, user, k = 3 }) {
    const T = topK({ ratings, user, k });
    if (T.empty) return { trace: [{ label: `User ${user} has no factors: nothing to score.`, code: 'out', math: 'out' }], top: [] };
    const trace = [{ label: `User ${user}: an empty list of scores.`, code: 'init', math: 'init', vars: { user }, ops: [{ role: 'sheet', cmd: 'clear' }] }];
    MOVIES.forEach((m) => {
      const r = alsDot({ user, item: m });
      trace.push({ label: `score(${m}) $= ${f3(r.pred)}$`, code: 'score', math: 'score', vars: { movie: m, score: Math.round(r.pred * 1000) / 1000 },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + m } }, { role: 'sheet', cmd: 'fill', args: { cell: m + ',score', value: f3(r.pred) } }] });
    });
    trace.push({ label: 'Sort the scores from high to low.', code: 'sort', math: 'sort', vars: { order: T.scores.slice().sort((a, b) => b.score - a.score).map((s) => s.movieId).join(', ') } });
    trace.push({ label: `Keep the first ${k}: ${T.recs.map((r) => r.movieId).join(', ')} (rated ones included).`, code: 'out', math: 'out', vars: { top: T.recs.map((r) => r.movieId).join(', ') },
      ops: T.recs.map((r) => ({ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + r.movieId, tone: 'good' } })) });
    return { trace, top: T.recs.map((r) => r.movieId) };
  }
  // Implicit feedback (Hu, Koren and Volinsky, as Spark's docs describe): preference p = 1 if r > 0, confidence c = 1 + alpha * r.
  function implicitConf({ r, alpha }) {
    return { p: r > 0 ? 1 : 0, c: 1 + alpha * r };
  }
  // The real implicit predictions as a Matrix (users x movies, only the observed pairs).
  function implicitGrid({ views, showPred = false }) {
    const users = sortSet(views.rows.map((r) => r[0]));
    const movies = sortSet(views.rows.map((r) => r[1]));
    const P = {};
    ALSD.implicit.forEach(([u, m, , p]) => { P[u + ',' + m] = p; });
    const values = users.map((u) => movies.map((m) => {
      const r = views.rows.find((x) => x[0] === u && x[1] === m);
      if (!r) return null;
      return showPred ? `${r[2]} \\to ${f3(P[u + ',' + m])}` : r[2];
    }));
    const preds = ALSD.implicit.map((x) => x[3]);
    return { rows: users.map(String), cols: movies.map(String), values, maxPred: Math.max(...preds), minPred: Math.min(...preds), nAboveOne: preds.filter((p) => p > 1).length };
  }

  // ==========================================================================================
  // 6. Checks against the real run (examples.yaml)
  // ==========================================================================================
  function checkFim({ transactions }) {
    const D = REAL_DATA.fim;
    const F = fpFreq({ transactions, minSupport: 0.3 });
    const eng = F.frequent.map((x) => keyOf(x.items) + ':' + x.freq).sort();
    const real = D.freq.map(([s, f]) => keyOf(s) + ':' + f).sort();
    const freqMismatch = eng.length !== real.length ? Math.max(eng.length, real.length) : eng.filter((x, i) => x !== real[i]).length;
    const R = fpRules({ transactions, minSupport: 0.3, minConfidence: 0.65 });
    const rk = (a, c) => keyOf(a) + '=>' + keyOf(c);
    const realRules = {};
    D.rules.forEach(([a, c, conf, lift, sup]) => { realRules[rk(a, c)] = [conf, lift, sup]; });
    let ruleMismatch = Math.abs(R.rules.length - D.rules.length);
    let maxRuleErr = 0;
    R.rules.forEach((r) => {
      const x = realRules[rk(r.antecedent, r.consequent)];
      if (!x) { ruleMismatch++; return; }
      maxRuleErr = Math.max(maxRuleErr, Math.abs(x[0] - r.confidence), Math.abs(x[1] - r.lift), Math.abs(x[2] - r.support));
    });
    let transformMismatch = 0;
    D.transform.forEach(([inv, items, pred]) => {
      const p = fpTransform({ transactions, minSupport: 0.3, minConfidence: 0.65, basket: items }).prediction;
      if (keyOf(p) !== keyOf(pred)) transformMismatch++;
    });
    let newMismatch = 0;
    D.new.forEach(([id, items, pred]) => {
      const p = fpTransform({ transactions, minSupport: 0.3, minConfidence: 0.65, basket: items }).prediction;
      if (keyOf(p) !== keyOf(pred)) newMismatch++;
    });
    // The minSupport sweep printed by the real run: "minSupport count minFreq" per line.
    let sweepMismatch = 0;
    const sweep = realEntry('fim.minsup_sweep').out.trim().split('\n').map((l) => l.trim().split(/\s+/));
    sweep.forEach(([ms, cnt, mn]) => {
      const e = fpFreq({ transactions, minSupport: Number(ms) });
      const minF = e.frequent.length ? Math.min(...e.frequent.map((x) => x.freq)) : 'None';
      if (e.count !== Number(cnt) || String(minF) !== mn) sweepMismatch++;
    });
    // setMinConfidence(0.9): transform on the new baskets (real run fim.setconf_transform uses the new value).
    const new90 = D.new.map(([id, items]) => fpTransform({ transactions, minSupport: 0.3, minConfidence: 0.9, basket: items }).text);
    return {
      freqCount: F.count, ruleCount: R.count, freqMismatch, ruleMismatch, maxRuleErr, transformMismatch, newMismatch,
      sweepMismatch, sweepRows: sweep.length, new90,
    };
  }
  function checkAls({ ratings }) {
    let maxDotErr = 0;
    ALSD.pred.forEach(([u, m, , p]) => {
      if (p === null) return;
      maxDotErr = Math.max(maxDotErr, Math.abs(alsDot({ user: u, item: m }).pred - p));
    });
    const rm = rmseCalc({ rows: testRows().rows, strategy: 'drop' });
    const rmseErr = Math.abs(rm.rmse - ALSD.rmseDrop);
    let recsMismatch = 0;
    let maxRecErr = 0;
    ALSD.recs.forEach(([u, list]) => {
      const T = topK({ ratings, user: u, k: list.length });
      list.forEach(([m, s], i) => {
        if (T.recs[i].movieId !== m) recsMismatch++;
        maxRecErr = Math.max(maxRecErr, Math.abs(T.recs[i].score - s));
      });
    });
    let itemRecsMismatch = 0;
    ALSD.itemRecs.forEach(([m, list]) => {
      const ranked = USERS.map((u) => ({ u, s: alsDot({ user: u, item: m }).pred })).sort((a, b) => b.s - a.s);
      list.forEach(([u], i) => { if (ranked[i].u !== u) itemRecsMismatch++; });
    });
    // How many of each user's real top-3 they had already rated in training.
    const ratedInTop = ALSD.recs.map(([u, list]) => {
      const rated = ratings.rows.filter((r) => r[0] === u && r[3] === 'train').map((r) => r[1]);
      return list.filter(([m]) => rated.includes(m)).length;
    });
    const imp = implicitGrid({ views: { rows: ALSD.implicit.map(([u, m, v]) => [u, m, v]) } });
    return {
      maxDotErr, rmse: rm.rmse, rmseErr, nKept: rm.n, recsMismatch, maxRecErr, itemRecsMismatch,
      ratedInTop, ratedInTopAll: ratedInTop.reduce((a, b) => a + b, 0), implicitMax: imp.maxPred, implicitAboveOne: imp.nAboveOne,
      nnMinFactor: Math.min(...ALSD.nnItemFactors.flatMap((x) => x[1])),
    };
  }

  // ==========================================================================================
  // GENERATORS (quiz). Every answer comes from the fns above.
  // ==========================================================================================
  const POOLS = {
    store: ['bread', 'coffee', 'eggs', 'milk', 'sugar'],
    pharmacy: ['alcohol', 'bandage', 'mask', 'paracetamol', 'vitamin-c'],
    hardware: ['brush', 'hammer', 'nails', 'paint', 'tape'],
  };
  const MS = [0.2, 0.25, 0.3, 0.35, 0.4, 0.45];
  // Spark's bar in doubles vs the exact bar in integers (minSupport = k/100); they must agree.
  const exactCeil = (ms, n) => { const k = Math.round(ms * 100); return Math.floor((k * n + 99) / 100); };
  function drawBaskets(rng, pool, n, lo, hi) {
    return Array.from({ length: n }, (_, i) => ({ id: i + 1, items: sortSet(rng.sample(pool, rng.int(lo, hi))) }));
  }
  const tableMd = (transactions) => ['| basket | items |', '|---:|---|'].concat(transactions.map((t) => `| ${t.id} | ${t.items.join(', ')} |`)).join('\n');

  // The minimum count from minSupport and the number of baskets.
  function minCountQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? rng.int(8, 30) : rng.int(31, 400);
      const k = rng.pick([3, 4, 5, 6, 7, 8, 12, 15, 18, 22, 25, 30, 35, 45]);
      const ms = k / 100;
      const m = minCount({ minSupport: ms, n });
      if (m.count !== exactCeil(ms, n)) continue;
      if (Number.isInteger(m.raw) || (k * n) % 100 === 0) continue;
      if (m.count - m.raw < 0.1) continue;
      return {
        vars: { n, minSupport: ms, raw: m.raw, rawR: Math.round(m.raw * 100) / 100, count: m.count, floor: m.floor, pct: k },
        misconceptions: [
          { var: 'floor', for: 'count', feedback: 'You rounded **down**. Spark uses the ceiling: a basket count must reach $\\text{minSupport} \\times n$, so it rounds **up**.' },
          { var: 'raw', for: 'count', feedback: 'That is $\\text{minSupport} \\times n$ before rounding. A count of baskets is a whole number: round **up**.' },
        ],
      };
    }
  }
  // Frequent itemsets on a small table at a fractional minSupport.
  function freqCore(rng, difficulty, pool) {
    for (;;) {
      const n = difficulty === 1 ? 6 : 8;
      const transactions = drawBaskets(rng, difficulty === 1 ? pool.slice(0, 4) : pool, n, 2, 3);
      const ms = rng.pick(MS);
      const mc = Math.ceil(ms * n);
      if (mc !== exactCeil(ms, n) || Number.isInteger(ms * n)) continue;
      const F = fpFreq({ transactions, minSupport: ms });
      if (F.count < 3 || F.count > 11 || F.nItems < 2 || F.count === F.nItems) continue;
      const Ff = fpFreq({ transactions, minSupport: (mc - 1) / n });
      if (mc - 1 < 1 || Ff.count === F.count) continue;
      const pair = sortSet(rng.sample(itemsIn(transactions), 2));
      const pf = freqOf(transactions, pair);
      const fa = freqOf(transactions, [pair[0]]);
      if (pf === 0 || pf === fa) continue;
      return {
        transactions, n, ms, mc, raw: ms * n, count: F.count, nItems: F.nItems, countFloor: Ff.count, singles: F.nItems,
        pair, pairFreq: pf, pairFirstFreq: fa, pairEither: transactions.filter((t) => pair.some((x) => t.items.includes(x))).length, pairFrequent: pf >= mc ? 1 : 0, freqMd: F.md, table: tableMd(transactions),
      };
    }
  }
  function freqQ({ rng, difficulty }) {
    const v = freqCore(rng, difficulty, POOLS.store);
    return {
      vars: { ...v, pairText: mdSet(v.pair), rawR: Math.round(v.raw * 100) / 100 },
      misconceptions: [
        { var: 'countFloor', for: 'count', feedback: 'You used a bar of $\\lfloor \\text{minSupport} \\times n \\rfloor$. Spark rounds **up**, so fewer itemsets pass.' },
        { var: 'singles', for: 'count', feedback: 'Those are only the single items. `freqItemsets` also lists every frequent pair and triple.' },
        { var: 'pairFirstFreq', for: 'pairFreq', feedback: 'That counts baskets holding the first item alone. The pair needs **both** items in the same basket.' },
        { var: 'pairEither', for: 'pairFreq', feedback: 'You counted baskets holding **either** item. freq counts baskets holding **both**.' },
      ],
    };
  }
  // One rule A -> B on a small table: freq counts, confidence, lift, support, and a find-the-error worked solution.
  function ruleCore(rng, difficulty, pool) {
    for (;;) {
      const n = difficulty === 1 ? 6 : 8;
      const transactions = drawBaskets(rng, pool, n, 2, difficulty === 3 ? 4 : 3);
      const [a1, a2, b] = rng.sample(pool, 3);
      const A = difficulty === 3 ? sortSet([a1, a2]) : [a1];
      const B = [b];
      const s = ruleStats({ transactions, A, B });
      if (s.freqA < 2 || s.freqAB < 1 || s.freqAB === s.freqA || s.freqB === n || s.freqB === s.freqA || s.freqB < 1) continue;
      const wrongRev = s.freqAB / s.freqB;
      const liftWrongA = s.confidence / (s.freqA / n);
      const liftNoDiv = s.confidence;
      const supWrongA = s.freqA / n;
      const far = (x, y) => Math.abs(x - y) > 0.03;
      if (!far(wrongRev, s.confidence) || !far(s.support, s.confidence) || !far(liftWrongA, s.lift) || !far(liftNoDiv, s.lift) || !far(supWrongA, s.support)) continue;
      const ms = rng.pick([0.2, 0.25, 0.3]);
      const mc = Math.ceil(ms * n);
      if (mc !== exactCeil(ms, n)) continue;
      const mconf = rng.pick([0.5, 0.6, 0.7]);
      if (Math.abs(s.confidence - mconf) < 0.02) continue;
      const kept = s.freqAB >= mc && s.confidence >= mconf;
      // find-the-error: either the confidence divides by freq(B), or the lift divides by A's share.
      const wrongAt = rng.pick([2, 4]);
      const confShown = wrongAt === 2 ? wrongRev : s.confidence;
      const liftShown = wrongAt === 2 ? confShown / (s.freqB / n) : liftWrongA;
      const steps = [
        `Baskets holding every item of ${mdSet(sortSet([...A, ...B]))}: freq(A ∪ B) $= ${s.freqAB}$.`,
        `Baskets holding ${mdSet(A)}: freq(A) $= ${s.freqA}$.`,
        wrongAt === 2 ? `confidence $= ${s.freqAB} / ${s.freqB} = ${f2(confShown)}$` : `confidence $= ${s.freqAB} / ${s.freqA} = ${f2(confShown)}$`,
        `Share of baskets holding ${mdSet(B)}: $${s.freqB} / ${n} = ${f2(s.freqB / n)}$.`,
        wrongAt === 4 ? `lift $= ${f2(confShown)} / (${s.freqA}/${n}) = ${f2(liftShown)}$` : `lift $= ${f2(confShown)} / ${f2(s.freqB / n)} = ${f2(liftShown)}$`,
      ];
      return {
        transactions, n, A, B, ...s, wrongRev, liftWrongA, liftNoDiv, supWrongA, ms, mc, mconf, kept, keptIdx: kept ? 0 : 1,
        frequentIdx: s.freqAB >= mc ? 0 : 1, steps, wrongAt, fixVal: wrongAt === 2 ? s.confidence : s.lift,
        table: tableMd(transactions), Atext: mdSet(A), Btext: mdSet(B), ruleText: `${mdSet(A)} → ${mdSet(B)}`,
      };
    }
  }
  function ruleMis(v) {
    return [
      { var: 'wrongRev', for: 'confidence', feedback: 'You divided by freq(B). Confidence divides by the **antecedent** count, freq(A).' },
      { var: 'support', for: 'confidence', feedback: 'You divided by the number of baskets: that is the rule\'s **support** column, not its confidence.' },
      { var: 'liftWrongA', for: 'lift', feedback: 'Lift divides confidence by the share of baskets holding the **consequent** B, not A.' },
      { var: 'liftNoDiv', for: 'lift', feedback: 'That is the confidence. Lift compares it with how common B is in **all** baskets.' },
      { var: 'supWrongA', for: 'support', feedback: 'Spark\'s `support` for a rule counts baskets holding A **and** B, divided by all baskets.' },
      { var: 'confidence', for: 'support', feedback: 'That is the confidence. The `support` column divides by **all** baskets.' },
    ];
  }
  const ruleVars = (v) => ({ ...v, confR: r2(v.confidence), liftR: r2(v.lift), supR: r2(v.support), shareB: v.freqB / v.n, shareBR: r2(v.freqB / v.n), fixR: r2(v.fixVal), pct: Math.round(v.ms * 100) });
  function ruleQ({ rng, difficulty }) { const v = ruleCore(rng, difficulty, POOLS.store); return { vars: ruleVars(v), misconceptions: ruleMis(v) }; }
  function rulePharmacyQ({ rng, difficulty }) { const v = ruleCore(rng, difficulty, POOLS.pharmacy); return { vars: ruleVars(v), misconceptions: ruleMis(v) }; }
  // Which items does transform predict for a basket, given the kept rules?
  function transformCore(rng, pool) {
    for (;;) {
      const transactions = drawBaskets(rng, pool, 8, 2, 3);
      const ms = 0.25;
      const mconf = rng.pick([0.5, 0.6]);
      const R = fpRules({ transactions, minSupport: ms, minConfidence: mconf });
      if (R.count < 3 || R.count > 7) continue;
      if (R.candidates.some((r) => Math.abs(r.confidence - mconf) < 1e-9)) continue;
      const basket = sortSet(rng.sample(pool, rng.int(1, 2)));
      const T = fpTransform({ transactions, minSupport: ms, minConfidence: mconf, basket });
      if (T.size === 0) continue;
      const answer = pool.map((it, i) => (T.prediction.includes(it) ? i : -1)).filter((i) => i >= 0);
      return { transactions, basket, basketText: mdSet(basket), rulesMd: R.md, prediction: T.prediction, predText: T.text,
        options: pool.slice(), answer, nRules: R.count, mconf };
    }
  }
  function transformQ({ rng }) {
    const v = transformCore(rng, POOLS.store);
    return { vars: v, options: v.options.map((x) => '`' + x + '`'), answer: v.answer };
  }
  function transformHardwareQ({ rng }) {
    const v = transformCore(rng, POOLS.hardware);
    return { vars: v, options: v.options.map((x) => '`' + x + '`'), answer: v.answer };
  }
  // A prediction from two (or three) factors.
  function dotQ({ rng, difficulty }) {
    const d = difficulty === 1 ? 2 : 3;
    for (;;) {
      const u = Array.from({ length: d }, () => rng.int(-20, 20) / 10);
      const v = Array.from({ length: d }, () => rng.int(-20, 20) / 10);
      const pred = dot(u, v);
      const sumAll = u.reduce((a, b) => a + b, 0) + v.reduce((a, b) => a + b, 0);
      const firstOnly = u[0] * v[0];
      const sumProd = u.reduce((a, b) => a + b, 0) * v.reduce((a, b) => a + b, 0);
      const far = (x) => Math.abs(x - pred) > 0.05;
      if (Math.abs(pred) < 0.5 || !far(sumAll) || !far(firstOnly) || !far(sumProd)) continue;
      if (u.some((x) => x === 0) || v.some((x) => x === 0)) continue;
      return {
        vars: { d, u, v, pred: Math.round(pred * 10000) / 10000, sumAll, firstOnly, sumProd, uText: '(' + u.join(', ') + ')', vText: '(' + v.join(', ') + ')',
          user: rng.int(1, 9), movie: rng.pick([201, 202, 203, 204, 205]) },
        misconceptions: [
          { var: 'sumAll', for: 'pred', feedback: 'You added all the numbers. A dot product **multiplies** matching entries first, then adds the products.' },
          { var: 'firstOnly', for: 'pred', feedback: 'That is only the first factor\'s product. Add the products of **every** factor.' },
          { var: 'sumProd', for: 'pred', feedback: 'You multiplied the two sums. Multiply entry by entry, then add.' },
        ],
      };
    }
  }
  // RMSE of a test set with one cold-start row, after coldStartStrategy = 'drop'.
  function rmseCore(rng) {
    for (;;) {
      const m = rng.int(4, 5);
      const rows = [];
      for (let i = 0; i < m - 1; i++) {
        const rating = rng.int(2, 10) / 2;
        const prediction = Math.round((rating + rng.int(-90, 90) / 100) * 100) / 100;
        rows.push({ userId: i + 1, movieId: rng.pick([301, 302, 303, 304]), rating, prediction });
      }
      const at = rng.int(0, m - 1);
      rows.splice(at, 0, { userId: 9, movieId: rng.pick([301, 302, 303, 304]), rating: rng.int(2, 10) / 2, prediction: null });
      const R = rmseCalc({ rows, strategy: 'drop' });
      const mae = R.errs.filter((e) => e !== null).reduce((s, e) => s + Math.abs(e), 0) / R.n;
      const allRows = Math.sqrt(R.sse / m);
      const far = (x) => Math.abs(x - R.rmse) > 0.02;
      if (R.rmse < 0.15 || !far(R.mse) || !far(mae) || !far(allRows)) continue;
      const md = ['| userId | movieId | rating | prediction |', '|---:|---:|---:|---:|'].concat(rows.map((r) => `| ${r.userId} | ${r.movieId} | ${r.rating} | ${r.prediction === null ? 'NaN' : r.prediction.toFixed(2)} |`)).join('\n');
      return { rows, m, kept: R.n, sse: R.sse, mse: R.mse, rmse: R.rmse, mae, allRows, md, sseR: Math.round(R.sse * 10000) / 10000 };
    }
  }
  function rmseMis() {
    return [
      { var: 'mse', for: 'rmse', feedback: 'That is the mean squared error. RMSE takes its **square root**.' },
      { var: 'allRows', for: 'rmse', feedback: 'You divided by every row, including the dropped one. After `drop`, only rows with a prediction count.' },
      { var: 'mae', for: 'rmse', feedback: 'That is the mean of the absolute errors (MAE). RMSE squares the errors, averages, then takes the root.' },
    ];
  }
  function rmseQ({ rng }) { const v = rmseCore(rng); return { vars: v, misconceptions: rmseMis() }; }
  // Top-1 recommendation for one user from 2-factor vectors.
  function topkCore(rng) {
    const titles = ['A', 'B', 'C', 'D'];
    for (;;) {
      const u = [rng.int(-15, 15) / 10, rng.int(-15, 15) / 10];
      const items = titles.map((t) => ({ t, v: [rng.int(-15, 15) / 10, rng.int(-15, 15) / 10] }));
      const scored = items.map((x) => ({ ...x, s: dot(u, x.v) })).sort((a, b) => b.s - a.s);
      if (scored[0].s - scored[1].s < 0.1 || u.some((x) => Math.abs(x) < 0.3)) continue;
      const maxFirst = items.slice().sort((a, b) => b.v[0] - a.v[0])[0].t;
      const maxSum = items.slice().sort((a, b) => (b.v[0] + b.v[1]) - (a.v[0] + a.v[1]))[0].t;
      if (maxFirst === scored[0].t && maxSum === scored[0].t) continue;
      const md = ['| movie | factor 1 | factor 2 |', '|---|---:|---:|'].concat(items.map((x) => `| ${x.t} | ${x.v[0]} | ${x.v[1]} |`)).join('\n');
      return { u, uText: '(' + u.join(', ') + ')', md, top: scored[0].t, topScore: Math.round(scored[0].s * 10000) / 10000, second: scored[1].t,
        answer: titles.indexOf(scored[0].t), scores: scored.map((x) => `${x.t}: ${f2(x.s)}`).join(', ') };
    }
  }
  function topkQ({ rng }) {
    const v = topkCore(rng);
    return { vars: v, options: ['Movie A', 'Movie B', 'Movie C', 'Movie D'], answer: v.answer };
  }
  // Implicit confidence c = 1 + alpha * r.
  function implicitQ({ rng }) {
    for (;;) {
      const r = rng.int(2, 20);
      const alpha = rng.pick([0.5, 2, 5, 10, 40]);
      const { c } = implicitConf({ r, alpha });
      const ar = alpha * r;
      const onePlusR = 1 + r;
      if (Math.abs(ar - c) < 0.5 || Math.abs(onePlusR - c) < 0.5) continue;
      return {
        vars: { r, alpha, c, ar, onePlusR },
        misconceptions: [
          { var: 'ar', for: 'c', feedback: 'Add the 1: even an item watched once gets the base confidence of 1 before α scales the count.' },
          { var: 'onePlusR', for: 'c', feedback: 'Multiply the count by α first: $c = 1 + \\alpha r$.' },
        ],
      };
    }
  }

  // ==========================================================================================
  // MOCK EXAM (exam.yaml). One seed -> one dataset: examQ calls examData(rng) before any other rng use.
  // Every answer comes from the engines above (fpFreq, fpRules, ruleStats, fpTransform, rmseCalc, dot).
  // ==========================================================================================
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); };
  const EX_POOL = ['bread', 'coffee', 'eggs', 'milk', 'sugar'];
  const EX_USERS = [1, 2, 3];
  const EX_MOVIES = [11, 12, 13, 14];
  const d0Has = (rows, u, m) => rows.some((r) => r.userId === u && r.movieId === m);
  function examData(rng) {
    let fim = null;
    for (let tries = 0; tries < 5000 && !fim; tries++) {
      // ---- FPGrowth part
      const transactions = drawBaskets(rng, EX_POOL, 8, 2, 4);
      const ms = rng.pick([0.25, 0.3, 0.35, 0.4]);
      const n = transactions.length;
      if (Math.ceil(ms * n) !== exactCeil(ms, n)) continue;
      const mconf = rng.pick([0.6, 0.7]);
      const F = fpFreq({ transactions, minSupport: ms });
      if (F.count < 6 || F.count > 14 || F.byLevel[1] < 2) continue;
      const R = fpRules({ transactions, minSupport: ms, minConfidence: mconf });
      if (R.count < 3 || R.count > 8 || R.count === R.nCandidates) continue;
      if (R.candidates.some((r) => Math.abs(r.confidence - mconf) < 1e-9)) continue;
      const singles = R.candidates.filter((r) => r.antecedent.length === 1);
      if (!singles.length) continue;
      const rule = rng.pick(singles);
      const rs = ruleStats({ transactions, A: rule.antecedent, B: rule.consequent });
      if (Math.abs(rs.lift - rs.confidence) < 0.03 || Math.abs(rs.freqAB / rs.freqB - rs.confidence) < 0.03) continue;
      const pair = sortSet(rng.sample(EX_POOL, 2));
      const pairFreq = freqOf(transactions, pair);
      const basket = sortSet(rng.sample(EX_POOL, rng.int(1, 2)));
      const T = fpTransform({ transactions, minSupport: ms, minConfidence: mconf, basket });
      if (T.size === 0) continue;
      fim = { transactions, n, ms, mconf, F, R, rule, rs, pair, pairFreq, basket, T };
    }
    if (!fim) throw new Error('examData: no basket draw');
    for (let tries = 0; tries < 5000; tries++) {
      // ---- ALS part: the fitted model's factors (rank 2), the test rows, one cold-start user (4)
      const U = {};
      const V = {};
      EX_USERS.forEach((u) => { U[u] = [rng.int(-5, 20) / 10, rng.int(-5, 20) / 10]; });
      EX_MOVIES.forEach((m) => { V[m] = [rng.int(-5, 20) / 10, rng.int(-5, 20) / 10]; });
      const pred = (u, m) => (U[u] ? dot(U[u], V[m]) : null);
      const pairs = rng.shuffle(EX_USERS.flatMap((u) => EX_MOVIES.map((m) => [u, m])));
      const rated = {};
      EX_USERS.forEach((u) => { rated[u] = sortSet(rng.sample(EX_MOVIES, 2)); });
      const testPairs = pairs.filter(([u, m]) => !rated[u].includes(m)).slice(0, 3);
      const rows = testPairs.map(([u, m]) => {
        const p = Math.round(pred(u, m) * 100) / 100;
        return { userId: u, movieId: m, rating: Math.min(5, Math.max(0.5, Math.round((p + rng.int(-6, 6) / 10) * 2) / 2)), prediction: p };
      });
      if (rows.some((r) => r.prediction < 0.5 || r.prediction > 5.5)) continue;
      rows.push({ userId: 4, movieId: rng.pick(EX_MOVIES), rating: rng.int(2, 10) / 2, prediction: null });
      const drop = rmseCalc({ rows, strategy: 'drop' });
      if (drop.rmse < 0.1 || Math.abs(drop.mse - drop.rmse) < 0.03 || Math.abs(Math.sqrt(drop.sse / rows.length) - drop.rmse) < 0.03) continue;
      const askU = rng.pick(EX_USERS);
      const askM = rng.pick(EX_MOVIES);
      if (d0Has(rows, askU, askM)) continue;
      const askPred = pred(askU, askM);
      const recU = rng.pick(EX_USERS);
      const scores = EX_MOVIES.map((m) => ({ m, s: pred(recU, m) })).sort((a, b) => b.s - a.s || a.m - b.m);
      if (scores[0].s - scores[1].s < 0.1 || scores[1].s - scores[2].s < 0.1) continue;
      const top2 = scores.slice(0, 2).map((x) => x.m);
      return {
        ...fim,
        U, V, rated, rows, drop, askU, askM, askPred, recU, scores, top2, ratedInTop2: top2.filter((m) => rated[recU].includes(m)).length,
      };
    }
    throw new Error('examData: no draw');
  }
  function examQ({ rng }) {
    const d = examData(rng);
    const fmtF = (f) => '(' + f.join(', ') + ')';
    const factorsMd = ['| id | features |', '|---|---|']
      .concat(EX_USERS.map((u) => `| user ${u} | ${fmtF(d.U[u])} |`))
      .concat(EX_MOVIES.map((m) => `| movie ${m} | ${fmtF(d.V[m])} |`)).join('\n');
    const ratedMd = EX_USERS.map((u) => `user ${u}: ${d.rated[u].join(', ')}`).join(' · ');
    const testMd = ['| userId | movieId | rating |', '|---:|---:|---:|'].concat(d.rows.map((r) => `| ${r.userId} | ${r.movieId} | ${r.rating} |`)).join('\n');
    const predMd = ['| userId | movieId | rating | prediction |', '|---:|---:|---:|---:|'].concat(d.rows.map((r) => `| ${r.userId} | ${r.movieId} | ${r.rating} | ${r.prediction === null ? 'NaN' : r.prediction.toFixed(2)} |`)).join('\n');
    const ruleTxt = mdSet(d.rule.antecedent) + ' → ' + mdSet(d.rule.consequent);
    return {
      vars: {
        storyKey: fnv(JSON.stringify(d.transactions) + JSON.stringify(d.U) + JSON.stringify(d.V) + JSON.stringify(d.rows)),
        // FPGrowth
        transactions: d.transactions, table: tableMd(d.transactions), n: d.n, ms: d.ms, mconf: d.mconf, pct: Math.round(d.ms * 100),
        raw: d.ms * d.n, rawR: Math.round(d.ms * d.n * 100) / 100, mc: d.F.minCount, nFreq: d.F.count, nItems: d.F.nItems, nPairs: d.F.byLevel[1],
        freqMd: d.F.md, pairText: mdSet(d.pair), pairFreq: d.pairFreq, pairFreqOk: d.pairFreq >= d.F.minCount ? 1 : 0,
        nCand: d.R.nCandidates, nRules: d.R.count, rulesMd: d.R.md,
        ruleText: ruleTxt, freqAB: d.rs.freqAB, freqA: d.rs.freqA, freqB: d.rs.freqB, conf: d.rs.confidence, lift: d.rs.lift, sup: d.rs.support,
        confR: r2(d.rs.confidence), liftR: r2(d.rs.lift), supR: r2(d.rs.support), ruleKept: d.rule.kept ? 1 : 0,
        wrongRev: d.rs.freqAB / d.rs.freqB, liftNoDiv: d.rs.confidence,
        basketText: mdSet(d.basket), predText: d.T.text, predSize: d.T.size,
        // ALS
        factorsMd, ratedMd, testMd, predMd, askU: d.askU, askM: d.askM, askPred: d.askPred, askPredR: r2(d.askPred),
        askU0: d.U[d.askU][0], askU1: d.U[d.askU][1], askV0: d.V[d.askM][0], askV1: d.V[d.askM][1],
        nTest: d.rows.length, nKept: d.drop.n, sse: d.drop.sse, sseR: Math.round(d.drop.sse * 10000) / 10000, rmse: d.drop.rmse, mse: d.drop.mse,
        rmseAll: Math.sqrt(d.drop.sse / d.rows.length),
        recU: d.recU, recTop: d.top2[0], recTopScore: d.scores[0].s, recTopScoreR: r2(d.scores[0].s), recSecond: d.top2[1],
        ratedInTop2: d.ratedInTop2, scoresTxt: d.scores.map((x) => `${x.m}: ${f2(x.s)}`).join(', '),
      },
    };
  }

  return {
    fns: {
      realCell, realCells, linesSheet, collectSheet, collectWalk, collectTrace, aggChoice,
      countItemset, minCount, fpFreq, tickGrid, tickWalk, supportTrace,
      fpRules, ruleStats, ruleSheet, ruleWalk, ruleTrace,
      fpTransform, rulesView, predictSheet, predictWalk, transformTrace,
      ratingsGrid, factorView, alsDot, dotTrace, predGrid, testRows, rmseCalc, rmseSheet, rmseWalk, rmseTrace,
      topK, topKSheet, topKWalk, topKTrace, implicitConf, implicitGrid,
      checkFim, checkAls,
    },
    generators: { minCountQ, freqQ, ruleQ, rulePharmacyQ, transformQ, transformHardwareQ, dotQ, rmseQ, topkQ, implicitQ, examQ },
  };
}
