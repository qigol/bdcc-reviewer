// Qdigo module: spark-sklearn-dist (Distributed scikit-learn on Spark)
// logic.js = real PySpark outputs (REAL, REAL_NUM; copied by a build script) + this module's fns.
// Every output a learner sees is copied from REAL, or computed here and checked against REAL_NUM in examples.yaml.
// Conventions (SOURCE_NOTES.md): trips are numbered 1-36 in file order; the Spark table stores total_amount as a
// 32-bit FLOAT (the notebook casts it with astype('float')), so per-zone fits use Math.fround(total_amount),
// while the driver fit (pandas read_csv) uses 64-bit values.
export default function register(sdk) {
  const { solve } = sdk;
  // ---- REAL: copied by build_logic.mjs from the harness JSON (scratch run/final.json). Never edit by hand.
  // Real runs: PySpark 4.0.5, classic local[4], Python 3.12.3, scikit-learn 1.9.1,
  // pandas 2.3.3, pyarrow 26.0.1, joblib 1.6.0, joblibspark 0.6.0, OpenJDK 17, Linux (WSL), 2026-12-01.
  // Each entry: { code, out, err } = the cell, what it printed (plus the echo of a last bare expression), the
  // trimmed traceback or null. Worker tracebacks: library frames collapsed to "  ...".
  const REAL = {
   "inf.read": {
    "code": "df_taxi = (spark.read.csv('yellow_tripdata_2017-12.csv',\n                          header=True)\n                .limit(10000))\ndf_taxi = (df_taxi.withColumn('total_amount',\n                             df_taxi['total_amount'].astype('float'))\n                  .cache())\ndf_taxi.printSchema()",
    "out": "root\n |-- PULocationID: string (nullable = true)\n |-- DOLocationID: string (nullable = true)\n |-- passenger_count: string (nullable = true)\n |-- trip_distance: string (nullable = true)\n |-- payment_type: string (nullable = true)\n |-- fare_amount: string (nullable = true)\n |-- tip_amount: string (nullable = true)\n |-- total_amount: float (nullable = true)\n\n",
    "err": null
   },
   "inf.fit": {
    "code": "import pandas as pd\nfrom sklearn.linear_model import LinearRegression\npdf_trip = pd.read_csv(\n    'yellow_tripdata_2017-12.csv',\n    nrows=1000\n)\nlr_model = LinearRegression()\nlr_model.fit(\n    pdf_trip[['passenger_count', 'trip_distance', 'payment_type']],\n    pdf_trip['total_amount']\n)\nlr_model.predict(\n    pdf_trip[['passenger_count', 'trip_distance', 'payment_type']].iloc[:5]\n)",
    "out": "array([12.66434251,  9.47572694, 25.04634498,  4.43124607,  7.2935123 ])\n",
    "err": null
   },
   "inf.coef": {
    "code": "print(lr_model.coef_)\nprint(lr_model.intercept_)",
    "out": "[ 0.0672242   2.87262665 -2.75673996]\n7.798850196079545\n",
    "err": null
   },
   "inf.def": {
    "code": "def lr_predict(iterator):\n    for pdf in iterator:\n        yield pd.DataFrame(lr_model.predict(pdf))",
    "out": "",
    "err": null
   },
   "inf.show": {
    "code": "(df_taxi\n .select('passenger_count', 'trip_distance', 'payment_type')\n .mapInPandas(lr_predict, \"prediction DOUBLE\")\n .show())",
    "out": "+------------------+\n|        prediction|\n+------------------+\n|12.664342514398435|\n| 9.475726937394413|\n|25.046344975773817|\n|  4.43124606872194|\n| 7.293512303805474|\n| 23.88811138959726|\n|   6.7852295595332|\n|11.237800860755033|\n|24.826306513429234|\n|11.544018122478104|\n|14.914762967570482|\n| 23.87735810293314|\n|10.424282472092425|\n|10.193883598881804|\n| 33.14617050001887|\n| 8.911954894868614|\n|13.384069534753214|\n| 32.67834892620294|\n|10.912629001903852|\n|14.159089987624947|\n+------------------+\nonly showing top 20 rows\n",
    "err": null
   },
   "inf.partitions": {
    "code": "df_taxi.rdd.getNumPartitions()",
    "out": "1\n",
    "err": null
   },
   "inf.dtypes": {
    "code": "def peek(iterator):\n    for pdf in iterator:\n        yield pd.DataFrame({'column': pdf.columns,\n                            'dtype': [str(t) for t in pdf.dtypes],\n                            'first_value': [repr(v) for v in pdf.iloc[0]]})\n\n(df_taxi\n .select('passenger_count', 'trip_distance', 'payment_type')\n .mapInPandas(peek, 'column STRING, dtype STRING, first_value STRING')\n .show())",
    "out": "+---------------+------+-----------+\n|         column| dtype|first_value|\n+---------------+------+-----------+\n|passenger_count|object|        '1'|\n|  trip_distance|object|     '2.63'|\n|   payment_type|object|        '1'|\n+---------------+------+-----------+\n\n",
    "err": null
   },
   "inf.batches": {
    "code": "from pyspark import TaskContext\n\ndef batch_sizes(iterator):\n    part = TaskContext.get().partitionId()\n    for i, pdf in enumerate(iterator):\n        yield pd.DataFrame({'partition': [part], 'batch': [i], 'rows': [len(pdf)]})\n\nspark.conf.set('spark.sql.execution.arrow.maxRecordsPerBatch', 5)\n(df_taxi\n .repartition(3)\n .mapInPandas(batch_sizes, 'partition INT, batch INT, rows INT')\n .orderBy('partition', 'batch')\n .show())",
    "out": "+---------+-----+----+\n|partition|batch|rows|\n+---------+-----+----+\n|        0|    0|   5|\n|        0|    1|   5|\n|        0|    2|   2|\n|        1|    0|   5|\n|        1|    1|   5|\n|        1|    2|   2|\n|        2|    0|   5|\n|        2|    1|   5|\n|        2|    2|   2|\n+---------+-----+----+\n\n",
    "err": null
   },
   "inf.zones_in_partitions": {
    "code": "from pyspark.sql.functions import spark_partition_id\n(df_taxi\n .repartition(3)\n .withColumn('partition', spark_partition_id())\n .groupBy('partition', 'PULocationID')\n .count()\n .orderBy('partition', 'PULocationID')\n .show())",
    "out": "+---------+------------+-----+\n|partition|PULocationID|count|\n+---------+------------+-----+\n|        0|         138|    4|\n|        0|         161|    4|\n|        0|         237|    4|\n|        1|         138|    4|\n|        1|         161|    4|\n|        1|         237|    4|\n|        2|         138|    4|\n|        2|         161|    4|\n|        2|         237|    4|\n+---------+------------+-----+\n\n",
    "err": null
   },
   "inf.batches_default": {
    "code": "spark.conf.unset('spark.sql.execution.arrow.maxRecordsPerBatch')\n(df_taxi\n .repartition(3)\n .mapInPandas(batch_sizes, 'partition INT, batch INT, rows INT')\n .orderBy('partition', 'batch')\n .show())",
    "out": "+---------+-----+----+\n|partition|batch|rows|\n+---------+-----+----+\n|        0|    0|  12|\n|        1|    0|  12|\n|        2|    0|  12|\n+---------+-----+----+\n\n",
    "err": null
   },
   "inf.batches_one": {
    "code": "(df_taxi\n .mapInPandas(batch_sizes, 'partition INT, batch INT, rows INT')\n .show())",
    "out": "+---------+-----+----+\n|partition|batch|rows|\n+---------+-----+----+\n|        0|    0|  36|\n+---------+-----+----+\n\n",
    "err": null
   },
   "inf.all_columns": {
    "code": "(df_taxi\n .mapInPandas(lr_predict, \"prediction DOUBLE\")\n .show())",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell inf.all_columns, line 3\n  ...\npyspark.errors.exceptions.captured.PythonException: \n  An exception was thrown from the Python worker. Please see the stack trace below.\nTraceback (most recent call last):\n  File \"<cell inf.def>\", line 3, in lr_predict\n  ...\nValueError: The feature names should match those that were passed during fit.\nFeature names unseen at fit time:\n- DOLocationID\n- PULocationID\n- fare_amount\n- tip_amount\n- total_amount"
   },
   "inf.return_not_yield": {
    "code": "def lr_predict_return(iterator):\n    for pdf in iterator:\n        return pd.DataFrame(lr_model.predict(pdf))\n\n(df_taxi\n .select('passenger_count', 'trip_distance', 'payment_type')\n .mapInPandas(lr_predict_return, \"prediction DOUBLE\")\n .show())",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell inf.return_not_yield, line 8\n  ...\npyspark.errors.exceptions.captured.PythonException: \n  An exception was thrown from the Python worker. Please see the stack trace below.\nTraceback (most recent call last):\n  ...\npyspark.errors.exceptions.base.PySparkTypeError: [UDF_RETURN_TYPE] Return type of the user-defined function should be iterator of pandas.DataFrame, but is iterator of int."
   },
   "inf.wrong_name": {
    "code": "def lr_predict_named(iterator):\n    for pdf in iterator:\n        yield pd.DataFrame({'pred': lr_model.predict(pdf)})\n\n(df_taxi\n .select('passenger_count', 'trip_distance', 'payment_type')\n .mapInPandas(lr_predict_named, \"prediction DOUBLE\")\n .show())",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell inf.wrong_name, line 8\n  ...\npyspark.errors.exceptions.captured.PythonException: \n  An exception was thrown from the Python worker. Please see the stack trace below.\nTraceback (most recent call last):\n  ...\npyspark.errors.exceptions.base.PySparkRuntimeError: [RESULT_COLUMN_NAMES_MISMATCH] Column names of the returned data do not match specified schema. Missing: prediction. Unexpected: pred."
   },
   "inf.compare": {
    "code": "import numpy as np\nspark_pred = (df_taxi\n              .select('passenger_count', 'trip_distance', 'payment_type')\n              .mapInPandas(lr_predict, \"prediction DOUBLE\")\n              .toPandas()['prediction'])\ndriver_pred = lr_model.predict(\n    pdf_trip[['passenger_count', 'trip_distance', 'payment_type']])\nnp.allclose(spark_pred, driver_pred)",
    "out": "True\n",
    "err": null
   },
   "inf.broadcast": {
    "code": "bc_model = sc.broadcast(lr_model)\n\ndef lr_predict_bc(iterator):\n    model = bc_model.value\n    for pdf in iterator:\n        yield pd.DataFrame({'prediction': model.predict(pdf)})\n\n(df_taxi\n .select('passenger_count', 'trip_distance', 'payment_type')\n .mapInPandas(lr_predict_bc, 'prediction DOUBLE')\n .show(5))",
    "out": "+------------------+\n|        prediction|\n+------------------+\n|12.664342514398435|\n| 9.475726937394413|\n|25.046344975773817|\n|  4.43124606872194|\n| 7.293512303805474|\n+------------------+\nonly showing top 5 rows\n",
    "err": null
   },
   "inf.pandas_udf": {
    "code": "from typing import Iterator, Tuple\nfrom pyspark.sql.functions import pandas_udf\n\n@pandas_udf('double')\ndef predict_udf(batches: Iterator[Tuple[pd.Series, pd.Series, pd.Series]]) -> Iterator[pd.Series]:\n    model = bc_model.value\n    for pc, td, pt in batches:\n        X = pd.DataFrame({'passenger_count': pc,\n                          'trip_distance': td,\n                          'payment_type': pt})\n        yield pd.Series(model.predict(X))\n\n(df_taxi\n .withColumn('prediction',\n             predict_udf('passenger_count', 'trip_distance', 'payment_type'))\n .select('PULocationID', 'trip_distance', 'total_amount', 'prediction')\n .show(5))",
    "out": "+------------+-------------+------------+------------------+\n|PULocationID|trip_distance|total_amount|        prediction|\n+------------+-------------+------------+------------------+\n|         161|         2.63|       12.38|12.664342514398435|\n|         237|         1.52|        8.31| 9.475726937394413|\n|         138|          7.9|        23.3|25.046344975773817|\n|         161|         0.63|         5.3|  4.43124606872194|\n|         237|         1.72|         7.8| 7.293512303805474|\n+------------+-------------+------------+------------------+\nonly showing top 5 rows\n",
    "err": null
   },
   "train.def": {
    "code": "def fit_models(pdf):\n    lr_model = LinearRegression()\n    lr_model.fit(\n        pdf[['passenger_count', 'trip_distance', 'payment_type']],\n        pdf['total_amount']\n    )\n    return pd.DataFrame(\n        [[pdf['PULocationID'][0], lr_model.coef_, lr_model.intercept_]],\n        columns=['PULocationID', 'coef', 'intercept']\n    )",
    "out": "",
    "err": null
   },
   "train.apply": {
    "code": "df_lr_models_trained = (df_taxi\n .groupby('PULocationID')\n .applyInPandas(\n     fit_models,\n     \"\"\"\n     PULocationID STRING,\n     coef ARRAY<DOUBLE>,\n     intercept DOUBLE\n     \"\"\"\n ))",
    "out": "",
    "err": null
   },
   "train.show": {
    "code": "df_lr_models_trained.show()",
    "out": "+------------+--------------------+-----------------+\n|PULocationID|                coef|        intercept|\n+------------+--------------------+-----------------+\n|         138|[0.39213080229879...|11.87180570900997|\n|         161|[-0.3093064691677...|5.953523773552602|\n|         237|[0.21434157864128...|6.650673840466624|\n+------------+--------------------+-----------------+\n\n",
    "err": null
   },
   "train.show_full": {
    "code": "df_lr_models_trained.show(truncate=False)",
    "out": "+------------+-------------------------------------------------------------+-----------------+\n|PULocationID|coef                                                         |intercept        |\n+------------+-------------------------------------------------------------+-----------------+\n|138         |[0.3921308022987954, 2.8178922473109256, -5.529310587875193] |11.87180570900997|\n|161         |[-0.3093064691677657, 2.536052263056869, -0.5082775145051808]|5.953523773552602|\n|237         |[0.21434157864128747, 2.743082961342694, -1.8619302629558285]|6.650673840466624|\n+------------+-------------------------------------------------------------+-----------------+\n\n",
    "err": null
   },
   "train.count": {
    "code": "df_lr_models_trained.count()",
    "out": "3\n",
    "err": null
   },
   "train.driver_check": {
    "code": "for zone, g in pdf_trip.groupby('PULocationID'):\n    m = LinearRegression().fit(\n        g[['passenger_count', 'trip_distance', 'payment_type']],\n        g['total_amount'])\n    print(zone, m.coef_.round(4), round(m.intercept_, 4))",
    "out": "138 [ 0.3921  2.8179 -5.5293] 11.8718\n161 [-0.3093  2.5361 -0.5083] 5.9535\n237 [ 0.2143  2.7431 -1.8619] 6.6507\n",
    "err": null
   },
   "train.index": {
    "code": "def group_info(pdf):\n    return pd.DataFrame({'PULocationID': [pdf['PULocationID'][0]],\n                         'rows': [len(pdf)],\n                         'first_index': [int(pdf.index[0])]})\n\n(df_taxi\n .groupby('PULocationID')\n .applyInPandas(group_info, 'PULocationID STRING, rows INT, first_index INT')\n .orderBy('PULocationID')\n .show())",
    "out": "+------------+----+-----------+\n|PULocationID|rows|first_index|\n+------------+----+-----------+\n|         138|  12|          0|\n|         161|  12|          0|\n|         237|  12|          0|\n+------------+----+-----------+\n\n",
    "err": null
   },
   "train.metrics": {
    "code": "def fit_score(pdf):\n    X = pdf[['passenger_count', 'trip_distance', 'payment_type']]\n    y = pdf['total_amount']\n    m = LinearRegression().fit(X, y)\n    return pd.DataFrame({'PULocationID': [pdf['PULocationID'][0]],\n                         'n': [len(pdf)],\n                         'r2': [m.score(X, y)]})\n\n(df_taxi\n .groupby('PULocationID')\n .applyInPandas(fit_score, 'PULocationID STRING, n INT, r2 DOUBLE')\n .orderBy('PULocationID')\n .show())",
    "out": "+------------+---+------------------+\n|PULocationID|  n|                r2|\n+------------+---+------------------+\n|         138| 12|0.9871735600268478|\n|         161| 12|0.9383065957198164|\n|         237| 12|0.9522135610116563|\n+------------+---+------------------+\n\n",
    "err": null
   },
   "train.bad_schema": {
    "code": "(df_taxi\n .groupby('PULocationID')\n .applyInPandas(fit_models,\n                'PULocationID STRING, coef DOUBLE, intercept DOUBLE')\n .show())",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell train.bad_schema, line 5\n  ...\npyspark.errors.exceptions.captured.PythonException: \n  An exception was thrown from the Python worker. Please see the stack trace below.\nTraceback (most recent call last):\n  ...\npyarrow.lib.ArrowInvalid: Could not convert array([ 0.3921308 ,  2.81789225, -5.52931059]) with type numpy.ndarray: tried to convert to double\n\nThe above exception was the direct cause of the following exception:\n\nTraceback (most recent call last):\n  ...\npyspark.errors.exceptions.base.PySparkValueError: Failed to convert the value of the column 'coef' with type 'object' to Arrow type 'double'."
   },
   "train.int_key": {
    "code": "(df_taxi\n .groupby('PULocationID')\n .applyInPandas(fit_models,\n                'PULocationID INT, coef ARRAY<DOUBLE>, intercept DOUBLE')\n .show())",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell train.int_key, line 5\n  ...\npyspark.errors.exceptions.captured.PythonException: \n  An exception was thrown from the Python worker. Please see the stack trace below.\nTraceback (most recent call last):\n  ...\npyarrow.lib.ArrowInvalid: Could not convert '138' with type str: tried to convert to int32\n\nThe above exception was the direct cause of the following exception:\n\nTraceback (most recent call last):\n  ...\npyspark.errors.exceptions.base.PySparkValueError: Failed to convert the value of the column 'PULocationID' with type 'object' to Arrow type 'int32'."
   },
   "train.no_groupby": {
    "code": "df_taxi.applyInPandas(fit_models, 'PULocationID STRING, coef ARRAY<DOUBLE>, intercept DOUBLE')",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell train.no_groupby, line 1\n  ...\npyspark.errors.exceptions.base.PySparkAttributeError: [ATTRIBUTE_NOT_SUPPORTED] Attribute `applyInPandas` is not supported.. Did you mean: 'mapInPandas'?"
   },
   "tune.import": {
    "code": "from joblib import parallel_backend\nfrom joblibspark import register_spark",
    "out": "",
    "err": null
   },
   "tune.register": {
    "code": "register_spark()",
    "out": "",
    "err": null
   },
   "tune.fit": {
    "code": "from sklearn.model_selection import train_test_split, GridSearchCV\nfrom sklearn.ensemble import RandomForestRegressor\nX_train, X_test, y_train, y_test = train_test_split(\n    pdf_trip[['passenger_count', 'trip_distance', 'payment_type']],\n    pdf_trip['total_amount'],\n    random_state=143\n)\n\nrf = RandomForestRegressor(random_state=143)\ngscv = GridSearchCV(\n    rf,\n    {\n        'max_depth': [2, 5, 10],\n        'n_estimators': [20, 50, 100]\n    },\n    cv=5\n)\n\nwith parallel_backend('spark', n_jobs=4):\n    gscv.fit(X_train, y_train)\n\nprint(gscv.best_estimator_.get_params())",
    "out": "{'bootstrap': True, 'ccp_alpha': 0.0, 'criterion': 'squared_error', 'max_depth': 5, 'max_features': 1.0, 'max_leaf_nodes': None, 'max_samples': None, 'min_impurity_decrease': 0.0, 'min_samples_leaf': 1, 'min_samples_split': 2, 'min_weight_fraction_leaf': 0.0, 'monotonic_cst': None, 'n_estimators': 50, 'n_jobs': None, 'oob_score': False, 'random_state': 143, 'verbose': 0, 'warm_start': False}\n",
    "err": null
   },
   "tune.shapes": {
    "code": "print(X_train.shape, X_test.shape)",
    "out": "(27, 3) (9, 3)\n",
    "err": null
   },
   "tune.folds": {
    "code": "from sklearn.model_selection import KFold\n[len(test) for _, test in KFold(5).split(X_train)]",
    "out": "[6, 6, 5, 5, 5]\n",
    "err": null
   },
   "tune.results": {
    "code": "pd.set_option('display.width', 200)\n(pd.DataFrame(gscv.cv_results_)\n [['param_max_depth', 'param_n_estimators', 'mean_test_score', 'rank_test_score']])",
    "out": "   param_max_depth  param_n_estimators  mean_test_score  rank_test_score\n0                2                  20         0.910477                9\n1                2                  50         0.926448                7\n2                2                 100         0.922422                8\n3                5                  20         0.932077                6\n4                5                  50         0.946062                1\n5                5                 100         0.941877                3\n6               10                  20         0.941282                5\n7               10                  50         0.944535                2\n8               10                 100         0.941571                4\n",
    "err": null
   },
   "tune.refit": {
    "code": "gscv.refit, hasattr(gscv, 'refit_time_')",
    "out": "(True, True)\n",
    "err": null
   },
   "tune.count": {
    "code": "len(gscv.cv_results_['params']), gscv.n_splits_",
    "out": "(9, 5)\n",
    "err": null
   },
   "tune.best": {
    "code": "gscv.best_params_, gscv.best_score_",
    "out": "({'max_depth': 5, 'n_estimators': 50}, np.float64(0.9460619558933823))\n",
    "err": null
   },
   "tune.test_score": {
    "code": "gscv.score(X_test, y_test)",
    "out": "0.9782914717976231\n",
    "err": null
   },
   "tune.serial": {
    "code": "gscv_serial = GridSearchCV(\n    RandomForestRegressor(random_state=143),\n    {'max_depth': [2, 5, 10], 'n_estimators': [20, 50, 100]},\n    cv=5\n)\ngscv_serial.fit(X_train, y_train)\n(gscv_serial.best_params_ == gscv.best_params_,\n np.allclose(gscv_serial.cv_results_['mean_test_score'],\n             gscv.cv_results_['mean_test_score']))",
    "out": "(True, True)\n",
    "err": null
   },
   "tune.unknown_backend": {
    "code": "with parallel_backend('sparkk', n_jobs=4):\n    gscv.fit(X_train, y_train)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell tune.unknown_backend, line 1\n  ...\nValueError: Invalid backend: sparkk, expected one of ['loky', 'multiprocessing', 'sequential', 'spark', 'threading']"
   }
  };
  // Full-precision numbers printed by hidden cells of the same run.
  const REAL_NUM = {
   "driver": {
    "coef": [
     0.06722420225037432,
     2.8726266459495697,
     -2.7567399627788527
    ],
    "intercept": 7.798850196079545,
    "pred": [
     12.664342514398435,
     9.475726937394413,
     25.046344975773817,
     4.43124606872194,
     7.293512303805474,
     23.88811138959726,
     6.7852295595332,
     11.237800860755033,
     24.826306513429234,
     11.544018122478104,
     14.914762967570482,
     23.87735810293314,
     10.424282472092425,
     10.193883598881804,
     33.14617050001887,
     8.911954894868614,
     13.384069534753214,
     32.67834892620294,
     10.912629001903852,
     14.159089987624947,
     37.39765793602423,
     9.992799733665336,
     8.01225770682752,
     39.10227932646586,
     9.77433163018814,
     9.992799733665336,
     25.17981176294183,
     5.608434252026612,
     9.007905363578486,
     27.325491695405358,
     7.263804420013244,
     7.033994288337279,
     24.700648160927138,
     11.975893736703274,
     14.360173852841415,
     35.416527167651765
    ]
   },
   "zones": {
    "138": {
     "coef": [
      0.3921308022987954,
      2.8178922473109256,
      -5.529310587875193
     ],
     "intercept": 11.87180570900997,
     "n": 12,
     "r2": 0.9871735600268478
    },
    "161": {
     "coef": [
      -0.3093064691677657,
      2.536052263056869,
      -0.5082775145051808
     ],
     "intercept": 5.953523773552602,
     "n": 12,
     "r2": 0.9383065957198164
    },
    "237": {
     "coef": [
      0.21434157864128747,
      2.743082961342694,
      -1.8619302629558285
     ],
     "intercept": 6.650673840466624,
     "n": 12,
     "r2": 0.9522135610116563
    }
   },
   "cv": {
    "scores": [
     0.9104769148949075,
     0.9264477292062399,
     0.9224215781627867,
     0.9320765963588787,
     0.9460619558933823,
     0.9418767212295496,
     0.9412818230103068,
     0.9445349057964206,
     0.9415711943916236
    ],
    "ranks": [
     9,
     7,
     8,
     6,
     1,
     3,
     5,
     2,
     4
    ],
    "params": [
     [
      2,
      20
     ],
     [
      2,
      50
     ],
     [
      2,
      100
     ],
     [
      5,
      20
     ],
     [
      5,
      50
     ],
     [
      5,
      100
     ],
     [
      10,
      20
     ],
     [
      10,
      50
     ],
     [
      10,
      100
     ]
    ],
    "best": 0.9460619558933823,
    "test": 0.9782914717976231
   },
   "versions": {
    "python": "3.12.3",
    "pyspark": "4.0.5",
    "sklearn": "1.9.1",
    "joblib": "1.6.0",
    "pyarrow": "26.0.1",
    "pandas": "2.3.3",
    "numpy": "2.5.5",
    "date": "2026-12-01"
   }
  };

  const FEATURES = ['passenger_count', 'trip_distance', 'payment_type'];
  const SHORT = ['pc', 'dist', 'pay'];
  const TARGET = 'total_amount';
  const ZONES = ['138', '161', '237'];
  const ZONE_NAMES = { 138: 'LaGuardia Airport', 161: 'Midtown Center', 237: 'Upper East Side South' };

  // ---- small helpers ---------------------------------------------------------------------
  const rnd = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
  const t4 = (x) => String(rnd(x, 4));
  const fence = (s) => '```text\n' + String(s).replace(/\n+$/, '') + '\n```';
  const ci = (t, name) => {
    const i = t.columns.indexOf(name);
    if (i < 0) throw new Error('no column ' + name);
    return i;
  };
  const sumOf = (a) => a.reduce((s, v) => s + v, 0);
  const ceilDiv = (a, b) => Math.floor((a + b - 1) / b);

  // ---- real cells --------------------------------------------------------------------------
  const realEntry = (k) => {
    const e = REAL[k];
    if (!e) throw new Error('REAL has no entry ' + k);
    return e;
  };
  const realText = (k) => {
    const e = realEntry(k);
    return e.err ? (e.out ? e.out : '') + e.err : e.out;
  };
  // The exception line: the last line at column 0 that names an error class.
  function finalLine(err) {
    const ls = String(err).split('\n').filter((l) => /^[A-Za-z_][\w.]*(Error|Exception|Invalid)\b/.test(l));
    return ls.length ? ls[ls.length - 1] : null;
  }
  // One real cell: its code, what it printed (as a text fence), and the error class if it failed.
  function realCell({ key }) {
    const e = realEntry(key);
    const fl = e.err ? finalLine(e.err) : null;
    return {
      key, code: e.code, out: fence(realText(key)), ok: !e.err, printed: e.out.replace(/\n+$/, ''),
      final: fl, ename: fl ? fl.split(':')[0].split('.').pop() : null,
    };
  }
  // Several real cells as one Markdown block: each cell's code in a python fence, then its output.
  function realCells({ keys }) {
    const parts = keys.map((k) => {
      const e = realEntry(k);
      const out = realText(k).replace(/\n+$/, '');
      return '```python\n' + e.code + '\n```' + (out ? '\n' + fence(out) : '');
    });
    return { md: parts.join('\n\n') };
  }

  // ---- the lesson table ----------------------------------------------------------------------
  // Matrix props for some columns of trips36; `zone` keeps one pickup zone; `n` keeps the first n trips.
  function tripsView({ table, cols = ['PULocationID', 'passenger_count', 'trip_distance', 'payment_type', 'total_amount'], zone = null, n = 36 }) {
    const idx = cols.map((c) => ci(table, c));
    const rows = [];
    const values = [];
    table.rows.forEach((r, i) => {
      if (zone !== null && String(r[0]) !== String(zone)) return;
      if (rows.length >= n) return;
      rows.push(String(i + 1));
      values.push(idx.map((j) => r[j]));
    });
    return { rows, cols, values, count: rows.length };
  }
  function xyOf(table, zone, f32) {
    const fi = FEATURES.map((c) => ci(table, c));
    const ti = ci(table, TARGET);
    const X = [];
    const y = [];
    const trips = [];
    table.rows.forEach((r, i) => {
      if (zone !== null && String(r[0]) !== String(zone)) return;
      X.push(fi.map((j) => Number(r[j])));
      y.push(f32 ? Math.fround(Number(r[ti])) : Number(r[ti]));
      trips.push(i + 1);
    });
    return { X, y, trips };
  }
  // Ordinary least squares with an intercept, as LinearRegression fits it (centre, then solve).
  function ols(X, y) {
    const n = X.length;
    const p = X[0].length;
    const xm = Array.from({ length: p }, (_, j) => sumOf(X.map((r) => r[j])) / n);
    const ym = sumOf(y) / n;
    const A = Array.from({ length: p }, () => Array(p).fill(0));
    const b = Array(p).fill(0);
    for (let i = 0; i < n; i++) {
      const xc = X[i].map((v, j) => v - xm[j]);
      const yc = y[i] - ym;
      for (let j = 0; j < p; j++) {
        b[j] += xc[j] * yc;
        for (let k = 0; k < p; k++) A[j][k] += xc[j] * xc[k];
      }
    }
    const coef = solve(A, b);
    const intercept = ym - sumOf(coef.map((c, j) => c * xm[j]));
    const pred = X.map((r) => intercept + sumOf(r.map((v, j) => v * coef[j])));
    const ssRes = sumOf(y.map((v, i) => (v - pred[i]) ** 2));
    const ssTot = sumOf(y.map((v) => (v - ym) ** 2));
    return { coef, intercept, pred, n, mean: ym, ssRes, ssTot, r2: 1 - ssRes / ssTot };
  }
  const maxAbs = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

  // ==========================================================================================
  // 1. One model on the driver: LinearRegression on all 36 trips (64-bit target, as pandas reads it)
  // ==========================================================================================
  function driverFit({ table }) {
    const { X, y } = xyOf(table, null, false);
    const f = ols(X, y);
    const R = REAL_NUM.driver;
    return {
      coef: f.coef, intercept: f.intercept, n: f.n, pred: f.pred,
      coef4: R.coef.map((c) => rnd(c, 4)), intercept4: rnd(R.intercept, 4),
      coefDiff: maxAbs(f.coef, R.coef), interceptDiff: Math.abs(f.intercept - R.intercept),
      predDiff: maxAbs(f.pred, R.pred),
    };
  }
  // The prediction for one trip with the real coefficients rounded to 4 decimals (what the lesson shows).
  // roles: formula, code, table (live Matrix of tripsView; selectors cell:<trip>,<column>)
  function predictTrip({ table, trip = 1 }) {
    const R = REAL_NUM.driver;
    const b = [rnd(R.intercept, 4), ...R.coef.map((c) => rnd(c, 4))];
    const r = table.rows[trip - 1];
    const x = FEATURES.map((c) => Number(r[ci(table, c)]));
    const terms = x.map((v, j) => b[j + 1] * v);
    const y = b[0] + sumOf(terms);
    const yReal = R.pred[trip - 1];
    const names = ['passengers', 'distance', 'payment type'];
    const trace = [
      { label: `Start from the intercept: $b_0 = ${b[0]}$.`, math: 'b0', code: 'b0', vars: { y: rnd(b[0], 4) },
        ops: [{ role: 'table', cmd: 'clear' }, { role: 'table', cmd: 'highlight', args: { sel: 'row:' + trip } }] },
    ];
    let acc = b[0];
    x.forEach((v, j) => {
      acc += terms[j];
      trace.push({
        label: `Add ${names[j]}: $${b[j + 1]} \\times ${v} = ${t4(terms[j])}$. Running total $${t4(acc)}$.`,
        math: 'b' + (j + 1), code: 'b' + (j + 1), vars: { x: v, term: rnd(terms[j], 4), y: rnd(acc, 4) },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: `cell:${trip},${FEATURES[j]}` } }],
      });
    });
    trace.push({ label: `$\\hat y = ${t4(y)}$; the real \`predict\` gave ${t4(yReal)}.`, math: 'yhat', code: 'yhat',
      vars: { yhat: rnd(y, 4) }, ops: [{ role: 'table', cmd: 'annotate', args: { sel: 'row:' + trip, text: '$\\hat y = ' + rnd(y, 2) + '$' } }] });
    return { trip, b, x, terms, y, yReal, diff: Math.abs(y - yReal), actual: Number(r[ci(table, TARGET)]), trace };
  }

  // ==========================================================================================
  // 2. Partitions and batches: the function runs once per partition, its loop once per Arrow batch
  // ==========================================================================================
  function splitBatches(n, B) {
    const out = [];
    for (let left = n; left > 0; left -= B) out.push(Math.min(B, left));
    return out;
  }
  function batchPlan({ sizes = [12, 12, 12], batchSize = 10000 }) {
    const batches = sizes.map((n) => splitBatches(n, batchSize));
    const perPartition = batches.map((b) => b.length);
    return { batches, perPartition, total: sumOf(perPartition), calls: sizes.length, rows: sumOf(sizes),
      perText: perPartition.join(' + '), sizesText: sizes.join(', ') };
  }
  // Worksheet: partitions × batches, the first `upTo` batches (partition by partition) filled with their row counts.
  function batchSheet({ sizes = [12, 12, 12], batchSize = 10000, upTo = 999 }) {
    const plan = batchPlan({ sizes, batchSize });
    const width = Math.max(...plan.perPartition);
    let k = 0;
    const values = plan.batches.map((bs) => Array.from({ length: width }, (_, j) => {
      if (j >= bs.length) return null;
      k += 1;
      return k <= upTo ? bs[j] : '';
    }));
    return { rows: sizes.map((_, p) => 'p' + p), cols: Array.from({ length: width }, (_, j) => 'batch-' + j), values,
      total: plan.total, calls: plan.calls, shown: Math.min(upTo, plan.total) };
  }
  // roles: sheet (Matrix of batchSheet). One step per batch, in the order the real table lists them.
  function batchWalk({ sizes = [12, 12, 12], batchSize = 5 }) {
    const plan = batchPlan({ sizes, batchSize });
    const trace = [{ label: `${sizes.length} partitions of ${plan.sizesText} rows; at most ${batchSize} rows per batch.`,
      ops: [{ role: 'sheet', cmd: 'clear' }], patch: { batchUpTo: 0 } }];
    let k = 0;
    plan.batches.forEach((bs, p) => {
      let start = 1;
      bs.forEach((m, j) => {
        k += 1;
        trace.push({
          label: `Partition ${p}, batch ${j}: rows ${start}–${start + m - 1} of ${sizes[p]}, so ${m} rows. Batches so far: ${k}.`,
          vars: { partition: p, batch: j, rows: m, batches: k },
          ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: `cell:p${p},batch-${j}` } }],
          patch: { batchUpTo: k },
        });
        start += m;
      });
    });
    return { trace, total: plan.total, steps: trace.length - 1 };
  }
  // Math & Code trace of lr_predict over the partitions. roles: table (Matrix of batchSheet with upTo 0), code, formula
  function mapTrace({ sizes = [12, 12, 12], batchSize = 5 }) {
    const plan = batchPlan({ sizes, batchSize });
    const trace = [{ label: 'Spark starts one task per partition.', code: 'call', math: 'call', ops: [{ role: 'table', cmd: 'clear' }] }];
    let done = 0;
    plan.batches.forEach((bs, p) => {
      trace.push({ label: `Partition ${p}: Spark calls \`lr_predict\` once and hands it an iterator.`, code: 'call', math: 'call',
        vars: { partition: p }, ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:p' + p } }] });
      bs.forEach((m, j) => {
        trace.push({ label: `The \`for\` loop takes batch ${j}: a pandas DataFrame of ${m} rows.`, code: 'batch', math: 'batch',
          vars: { partition: p, batch: j, rows: m }, ops: [{ role: 'table', cmd: 'highlight', args: { sel: `cell:p${p},batch-${j}` } }] });
        done += m;
        trace.push({ label: `\`predict\` gives ${m} numbers; \`yield\` sends them back. Rows scored: ${done}.`, code: 'yield', math: 'yield',
          vars: { partition: p, batch: j, rows: m, scored: done },
          ops: [{ role: 'table', cmd: 'fill', args: { cell: `p${p},batch-${j}`, value: m } }] });
      });
    });
    trace.push({ label: `Spark stacks every yielded DataFrame: ${plan.rows} predictions in all.`, code: 'concat', math: 'concat', vars: { scored: done } });
    return { trace, total: plan.total, rows: plan.rows };
  }
  // Math & Code trace of the batch-count probe. roles: table (Matrix of batchSheet with upTo 0), code, formula
  function batchCountTrace({ sizes = [12, 12, 12], batchSize = 5 }) {
    const plan = batchPlan({ sizes, batchSize });
    const trace = [{ label: `The batch size is set to $B = ${batchSize}$.`, code: 'size', math: 'size', vars: { B: batchSize }, ops: [{ role: 'table', cmd: 'clear' }] }];
    let k = 0;
    plan.batches.forEach((bs, p) => {
      trace.push({ label: `Partition ${p} holds $n_${p} = ${sizes[p]}$ rows.`, code: 'part', math: 'part', vars: { partition: p, rows: sizes[p] },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:p' + p } }] });
      bs.forEach((m, j) => {
        k += 1;
        trace.push({ label: `Batch ${j} takes ${m} rows. Batches so far: ${k}.`, code: 'split', math: 'split',
          vars: { partition: p, batch: j, rows: m, batches: k },
          ops: [{ role: 'table', cmd: 'fill', args: { cell: `p${p},batch-${j}`, value: m } }] });
      });
    });
    trace.push({ label: `Total: $${plan.perText} = ${plan.total}$ batches.`, code: 'total', math: 'total', vars: { batches: plan.total } });
    return { trace, total: plan.total };
  }
  // Where a setup line runs: before the loop (once per partition) or inside it (once per batch).
  // roles: table (Matrix of batchSheet with upTo 0), code, formula
  function setupPlan({ sizes = [12, 12, 12], batchSize = 5 }) {
    const plan = batchPlan({ sizes, batchSize });
    const trace = [{ label: '`sc.broadcast` sends the model once to every executor.', code: 'bc', math: 'bc', ops: [{ role: 'table', cmd: 'clear' }] }];
    let setups = 0;
    let loops = 0;
    plan.batches.forEach((bs, p) => {
      setups += 1;
      trace.push({ label: `Partition ${p}: \`model = bc_model.value\` runs once. Setups so far: ${setups}.`, code: 'setup', math: 'setup',
        vars: { partition: p, setups }, ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:p' + p } }] });
      bs.forEach((m, j) => {
        loops += 1;
        trace.push({ label: `Batch ${j} (${m} rows): only \`predict\` runs. Loop passes so far: ${loops}.`, code: 'loop', math: 'loop',
          vars: { partition: p, batch: j, setups, loops },
          ops: [{ role: 'table', cmd: 'fill', args: { cell: `p${p},batch-${j}`, value: m } }] });
      });
    });
    trace.push({ label: `Setups: ${setups} (one per partition). Loop passes: ${loops} (one per batch).`, code: 'udf', math: 'udf', vars: { setups, loops } });
    return { trace, before: plan.calls, inside: plan.total };
  }

  // ==========================================================================================
  // 3. One model per pickup zone: groupby('PULocationID').applyInPandas(fit_models, schema)
  //    The Spark table holds total_amount as FLOAT (32-bit), so the target is Math.fround-ed.
  // ==========================================================================================
  function zoneFitsAll(table) {
    return ZONES.map((z) => {
      const { X, y, trips } = xyOf(table, z, true);
      const f = ols(X, y);
      return { zone: z, name: ZONE_NAMES[z], trips, n: f.n, coef: f.coef, intercept: f.intercept, r2: f.r2, pred: f.pred, y, mean: f.mean, ssRes: f.ssRes, ssTot: f.ssTot };
    });
  }
  // Worksheet: one row per zone, filled for the first `upTo` zones.
  function zoneSheet({ table, upTo = 3, withR2 = false }) {
    const fits = zoneFitsAll(table);
    const cols = ['trips', 'pc', 'dist', 'pay', 'intercept'].concat(withR2 ? ['R2'] : []);
    const values = fits.map((g, i) => {
      if (i >= upTo) return cols.map(() => '');
      const v = [g.n, ...g.coef.map(t4), t4(g.intercept)];
      if (withR2) v.push(t4(g.r2));
      return v;
    });
    return { rows: ZONES, cols, values, groups: fits.length, filled: Math.min(upTo, fits.length) };
  }
  // A prediction from one zone's model (coefficients rounded to 4 decimals, as shown), with the results of common slips.
  function zonePredict({ table, zone = '138', other = '161', x = [1, 9, 1] }) {
    const fits = zoneFitsAll(table);
    const pred = (z, noB0) => {
      const g = fits.find((f) => f.zone === String(z));
      return (noB0 ? 0 : rnd(g.intercept, 4)) + sumOf(g.coef.map((c, j) => rnd(c, 4) * x[j]));
    };
    const y = pred(zone, false);
    return { y, noIntercept: pred(zone, true), otherZone: pred(other, false), signSlip: y - 2 * rnd(fits.find((f) => f.zone === String(zone)).coef[2], 4) * x[2] };
  }
  // roles: sheet (Matrix of zoneSheet), trips (Matrix of tripsView). Two steps per zone.
  function zoneWalk({ table }) {
    const fits = zoneFitsAll(table);
    const trace = [{ label: 'groupby collects each zone\'s trips; applyInPandas calls `fit_models` once per zone.', ops: [{ role: 'sheet', cmd: 'clear' }], patch: { zoneUpTo: 0 } }];
    fits.forEach((g, i) => {
      trace.push({ label: `Zone ${g.zone} (${g.name}): its ${g.n} trips arrive as one pandas DataFrame.`, vars: { zone: g.zone, rows: g.n },
        ops: [{ role: 'trips', cmd: 'highlight', args: { sel: g.trips.map((t) => 'row:' + t) } }, { role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + g.zone } }] });
      trace.push({ label: `Fit on those ${g.n} trips only: distance coefficient ${t4(g.coef[1])}. One row comes back.`,
        vars: { zone: g.zone, dist: rnd(g.coef[1], 4), intercept: rnd(g.intercept, 4) },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + g.zone, tone: 'good' } }], patch: { zoneUpTo: i + 1 } });
    });
    return { trace, groups: fits.length, steps: trace.length - 1 };
  }
  // Math & Code trace of fit_models per group. roles: table (Matrix of zoneSheet upTo 0), code, formula
  function fitModelsTrace({ table }) {
    const fits = zoneFitsAll(table);
    const trace = [{ label: 'Spark splits the rows by `PULocationID`.', code: 'group', math: 'group', ops: [{ role: 'table', cmd: 'clear' }] }];
    fits.forEach((g) => {
      trace.push({ label: `Group ${g.zone}: \`pdf\` holds its ${g.n} trips.`, code: 'group', math: 'group', vars: { zone: g.zone, rows: g.n },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + g.zone } }, { role: 'table', cmd: 'fill', args: { cell: g.zone + ',trips', value: g.n } }] });
      trace.push({ label: `\`fit\` on ${g.n} rows: coefficients ${g.coef.map(t4).join(', ')}.`, code: 'fit', math: 'fit',
        vars: { zone: g.zone, coef: g.coef.map((c) => rnd(c, 4)), intercept: rnd(g.intercept, 4) },
        ops: SHORT.map((s, j) => ({ role: 'table', cmd: 'fill', args: { cell: g.zone + ',' + s, value: t4(g.coef[j]) } }))
          .concat([{ role: 'table', cmd: 'fill', args: { cell: g.zone + ',intercept', value: t4(g.intercept) } }]) });
      trace.push({ label: `Return one row: [${g.zone}, coef, intercept].`, code: 'row', math: 'row', vars: { zone: g.zone } });
    });
    trace.push({ label: `${fits.length} groups, so ${fits.length} rows in the result.`, code: 'rows', math: 'rows', vars: { rows: fits.length } });
    return { trace, groups: fits.length };
  }
  // Engine vs real: largest gaps between these fits and the real Spark fits (coef, intercept, R²).
  function zoneFitVsReal({ table }) {
    const fits = zoneFitsAll(table);
    let coefDiff = 0;
    let interceptDiff = 0;
    let r2Diff = 0;
    for (const g of fits) {
      const R = REAL_NUM.zones[g.zone];
      coefDiff = Math.max(coefDiff, maxAbs(g.coef, R.coef));
      interceptDiff = Math.max(interceptDiff, Math.abs(g.intercept - R.intercept));
      r2Diff = Math.max(r2Diff, Math.abs(g.r2 - R.r2));
    }
    return { groups: fits.length, coefDiff, interceptDiff, r2Diff, sizes: fits.map((g) => g.n) };
  }
  // R² from actual and predicted values. roles: table (Matrix of r2Sheet), code, formula
  function r2Calc({ y, yhat }) {
    const n = y.length;
    const mean = sumOf(y) / n;
    const ssTot = sumOf(y.map((v) => (v - mean) ** 2));
    const ssRes = sumOf(y.map((v, i) => (v - yhat[i]) ** 2));
    return { n, mean, ssTot, ssRes, r2: 1 - ssRes / ssTot };
  }
  // One zone's 12 trips: actual total, the zone model's prediction, squared residual, squared deviation.
  function r2Sheet({ table, zone = '161' }) {
    const g = zoneFitsAll(table).find((f) => f.zone === String(zone));
    const values = g.trips.map((t, i) => [t4(g.y[i]), t4(g.pred[i]), t4((g.y[i] - g.pred[i]) ** 2), t4((g.y[i] - g.mean) ** 2)]);
    return { rows: g.trips.map(String), cols: ['total', 'predicted', 'res2', 'dev2'], values, mean: g.mean, ssRes: g.ssRes, ssTot: g.ssTot, r2: g.r2, zone: g.zone };
  }
  // roles: table (Matrix of r2Sheet), code, formula. One step per trip, then the ratio.
  function r2Trace({ table, zone = '161' }) {
    const s = r2Sheet({ table, zone });
    const g = zoneFitsAll(table).find((f) => f.zone === String(zone));
    const trace = [{ label: `Mean total of zone ${s.zone}: $\\bar y = ${t4(s.mean)}$.`, code: 'mean', math: 'mean', vars: { mean: rnd(s.mean, 4) }, ops: [{ role: 'table', cmd: 'clear' }] }];
    let res = 0;
    let tot = 0;
    s.rows.forEach((t, i) => {
      res += (g.y[i] - g.pred[i]) ** 2;
      tot += (g.y[i] - g.mean) ** 2;
      trace.push({ label: `Trip ${t}: add its squared miss and squared spread. Sums so far ${t4(res)} and ${t4(tot)}.`, code: 'sums', math: 'sums',
        vars: { trip: Number(t), ssRes: rnd(res, 4), ssTot: rnd(tot, 4) }, ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + t } }] });
    });
    trace.push({ label: `$R^2 = 1 - ${t4(s.ssRes)} / ${t4(s.ssTot)} = ${t4(s.r2)}$.`, code: 'r2', math: 'r2', vars: { r2: rnd(s.r2, 4) } });
    return { trace, r2: s.r2 };
  }

  // ==========================================================================================
  // 4. Grid search with cross-validation (GridSearchCV), run through joblib's Spark backend
  // ==========================================================================================
  const DEPTHS = [2, 5, 10];
  const TREES = [20, 50, 100];
  // 3×3 grid of the real mean cross-validated R² scores, the first `upTo` candidates filled (cv_results_ order).
  function gridSheet({ upTo = 9 }) {
    const C = REAL_NUM.cv;
    const values = DEPTHS.map((d) => TREES.map((n) => {
      const i = C.params.findIndex((p) => p[0] === d && p[1] === n);
      return i < upTo ? t4(C.scores[i]) : '';
    }));
    const bi = C.ranks.indexOf(1);
    return { rows: DEPTHS.map((d) => 'depth-' + d), cols: TREES.map((n) => 'trees-' + n), values,
      bestDepth: C.params[bi][0], bestTrees: C.params[bi][1], best: C.best, test: C.test, candidates: C.params.length };
  }
  // roles: grid (Matrix of gridSheet). One step per candidate: 5 fits, one mean score.
  function gridWalk({ cv = 5 }) {
    const C = REAL_NUM.cv;
    const trace = [{ label: `9 candidates, ${cv} folds each.`, ops: [{ role: 'grid', cmd: 'clear' }], patch: { gridUpTo: 0 } }];
    C.params.forEach(([d, n], i) => {
      trace.push({ label: `max_depth ${d}, n_estimators ${n}: ${cv} fits, mean $R^2$ ${t4(C.scores[i])}. Fits so far: ${(i + 1) * cv}.`,
        vars: { max_depth: d, n_estimators: n, fits: (i + 1) * cv },
        ops: [{ role: 'grid', cmd: 'highlight', args: { sel: `cell:depth-${d},trees-${n}` } }], patch: { gridUpTo: i + 1 } });
    });
    return { trace, fits: C.params.length * cv };
  }
  function gridPlan({ sizes = [3, 3], cv = 5, refit = true }) {
    const candidates = sizes.reduce((p, s) => p * s, 1);
    return { candidates, searchFits: candidates * cv, fits: candidates * cv + (refit ? 1 : 0) };
  }
  // Math & Code trace of the search loops. roles: table (Matrix of gridSheet with upTo 0), code, formula
  function gridTrace({ cv = 5 }) {
    const C = REAL_NUM.cv;
    const trace = [{ label: 'Build every combination of the two lists: 3 × 3 = 9 candidates.', code: 'grid', math: 'grid', ops: [{ role: 'table', cmd: 'clear' }] }];
    let fits = 0;
    C.params.forEach(([d, n], i) => {
      trace.push({ label: `Candidate max_depth ${d}, n_estimators ${n}.`, code: 'grid', math: 'grid', vars: { max_depth: d, n_estimators: n },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: `cell:depth-${d},trees-${n}` } }] });
      for (let k = 0; k < cv; k++) {
        fits += 1;
        trace.push({ label: `Fold ${k + 1}: fit on the other ${cv - 1} folds, score on this one. Fits: ${fits}.`, code: 'fold', math: 'fold',
          vars: { max_depth: d, n_estimators: n, fold: k + 1, fits } });
      }
      trace.push({ label: `Mean of the ${cv} scores: ${t4(C.scores[i])}.`, code: 'mean', math: 'mean', vars: { mean: rnd(C.scores[i], 4), fits },
        ops: [{ role: 'table', cmd: 'fill', args: { cell: `depth-${d},trees-${n}`, value: t4(C.scores[i]) } }] });
    });
    const bi = C.ranks.indexOf(1);
    fits += 1;
    trace.push({ label: `Best: max_depth ${C.params[bi][0]}, n_estimators ${C.params[bi][1]}. Refit it on all training rows: fit ${fits}.`,
      code: 'refit', math: 'refit', vars: { fits },
      ops: [{ role: 'table', cmd: 'highlight', args: { sel: `cell:depth-${C.params[bi][0]},trees-${C.params[bi][1]}`, tone: 'good' } }] });
    return { trace, fits };
  }
  // train_test_split (test_size 0.25) and KFold sizes, as scikit-learn computes them.
  function splitPlan({ n = 36, testSize = 0.25, cv = 5 }) {
    const nTest = Math.ceil(testSize * n);
    const nTrain = n - nTest;
    const base = Math.floor(nTrain / cv);
    const extra = nTrain % cv;
    const folds = Array.from({ length: cv }, (_, k) => base + (k < extra ? 1 : 0));
    return { nTest, nTrain, folds, foldText: folds.join(', '), first: folds[0], last: folds[cv - 1] };
  }
  // At most n_jobs fits run at once, so some slot runs at least ceil(fits / n_jobs) of them.
  function slotPlan({ fits = 45, nJobs = 4 }) {
    return { busiest: ceilDiv(fits, nJobs), fits, nJobs };
  }
  // Slots × rounds, if every fit took the same time: fit k goes to slot (k mod n_jobs). Filled up to `upTo` fits.
  function slotSheet({ fits = 45, nJobs = 4, upTo = 999 }) {
    const rounds = ceilDiv(fits, nJobs);
    const values = Array.from({ length: nJobs }, (_, s) => Array.from({ length: rounds }, (_, r) => {
      const k = r * nJobs + s + 1;
      if (k > fits) return null;
      return k <= upTo ? k : '';
    }));
    return { rows: Array.from({ length: nJobs }, (_, s) => 'slot-' + (s + 1)), cols: Array.from({ length: rounds }, (_, r) => 'round-' + (r + 1)), values, rounds };
  }
  // roles: table (Matrix of slotSheet with upTo 0), code, formula. One step per round of n_jobs fits.
  function slotTrace({ fits = 45, nJobs = 4 }) {
    const rounds = ceilDiv(fits, nJobs);
    const trace = [{ label: "`register_spark()` adds the 'spark' backend; the `with` block selects it.", code: 'backend', math: 'backend', ops: [{ role: 'table', cmd: 'clear' }] }];
    for (let r = 0; r < rounds; r++) {
      const a = r * nJobs + 1;
      const b = Math.min(fits, (r + 1) * nJobs);
      const ops = [];
      for (let k = a; k <= b; k++) ops.push({ role: 'table', cmd: 'fill', args: { cell: `slot-${(k - 1) % nJobs + 1},round-${r + 1}`, value: k } });
      trace.push({ label: `Round ${r + 1}: fits ${a}–${b} run side by side (at most ${nJobs} at once).`, code: 'jobs', math: 'jobs', vars: { round: r + 1, done: b }, ops });
    }
    trace.push({ label: `${fits} fits in ${rounds} rounds; then the refit runs once more.`, code: 'fits', math: 'fits', vars: { fits, rounds } });
    return { trace, rounds };
  }

  // ==========================================================================================
  // GENERATORS (quiz). Every answer comes from the fns above.
  // ==========================================================================================
  const listText = (a) => (a.length === 1 ? String(a[0]) : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  const mdRow = (cells) => '| ' + cells.join(' | ') + ' |';

  // ŷ = b0 + b1·passengers + b2·distance + b3·payment for one trip.
  function predictQ({ rng, difficulty }) {
    for (;;) {
      const b0 = rng.int(5, 16) / 2;
      const b1 = rng.int(1, 8) * 5 / 100;
      const b2 = rng.int(20, 30) / 10;
      const b3 = -rng.int(1, 6) / 2;
      const pc = rng.int(1, 4);
      const dist = rng.int(5, 99) / 10;
      const pay = difficulty === 1 ? 1 : rng.pick([1, 2]);
      const t1 = b1 * pc;
      const t2 = b2 * dist;
      const t3 = b3 * pay;
      const y = b0 + t1 + t2 + t3;
      const noIntercept = y - b0;
      const swapped = b0 + b1 * pc + b2 * pay + b3 * dist;
      const signFlip = y - 2 * t3;
      if (y <= 1) continue;
      if ([noIntercept, swapped, signFlip].some((w) => Math.abs(w - y) < 0.05)) continue;
      if (Math.abs(b2 * pay - t2) < 0.05 || Math.abs(b3 * dist - t3) < 0.05) continue;
      return {
        vars: { b0, b1, b2, b3, pc, dist, pay, t1, t2, t3, y, noIntercept, swapped, signFlip, t3flip: -t3, t2swap: b2 * pay, t3swap: b3 * dist },
        misconceptions: [
          { var: 'noIntercept', for: ['y'], feedback: 'You left out the intercept $b_0$. A linear model starts from $b_0$, then adds each coefficient times its feature.' },
          { var: 'swapped', for: ['y'], feedback: 'You paired the coefficients with the wrong features. `coef_` follows the column order used in `fit`: passengers, distance, payment type.' },
          { var: 'signFlip', for: ['y'], feedback: 'The payment coefficient is negative, so its term **lowers** the prediction. Keep the minus sign.' },
          { var: 't3flip', for: ['t3'], feedback: 'The coefficient is negative, so the term is negative too. Keep the minus sign.' },
          { var: 't2swap', for: ['t2'], feedback: 'The distance coefficient multiplies the **distance**, not the payment code.' },
          { var: 't3swap', for: ['t3'], feedback: 'The payment coefficient multiplies the **payment code** (1 or 2), not the distance.' },
        ],
      };
    }
  }

  // Batches over partitions: sum of ceil(n_p / B).
  function drawBatches(rng, difficulty) {
    for (;;) {
      const P = difficulty === 1 ? 2 : rng.int(3, 4);
      const sizes = Array.from({ length: P }, () => rng.int(6, 24));
      const B = rng.int(3, 8);
      const plan = batchPlan({ sizes, batchSize: B });
      const N = plan.rows;
      const pooled = ceilDiv(N, B);
      const floorSum = sumOf(sizes.map((n) => Math.floor(n / B)));
      const remainders = sizes.filter((n) => n % B !== 0).length;
      if (remainders < 1 || floorSum === plan.total) continue;
      if (new Set([P, plan.total, N, pooled]).size < 4) continue; // calls-mcq shows these four as options
      return { P, sizes, B, N, plan, pooled, floorSum };
    }
  }
  function batchesQ({ rng, difficulty }) {
    const d = drawBatches(rng, difficulty);
    return {
      vars: { P: d.P, sizesText: listText(d.sizes), B: d.B, N: d.N, total: d.plan.total, perText: d.plan.perText,
        perList: d.plan.perPartition.map((b, p) => `partition ${p}: ⌈${d.sizes[p]}/${d.B}⌉ = ${b}`).join('; '),
        pooled: d.pooled, calls: d.P, floorSum: d.floorSum, setupsBefore: d.P, setupsInside: d.plan.total },
      options: [String(d.P), String(d.plan.total), String(d.N), String(d.pooled)],
      answer: 0,
      misconceptions: [
        { var: 'pooled', for: ['total', 'setupsInside'], feedback: 'You divided all the rows at once. Batches never cross partitions: split each partition on its own, then add.' },
        { var: 'calls', for: ['total', 'setupsInside'], feedback: 'That is the number of **calls** (one per partition). The loop inside each call runs once per batch.' },
        { var: 'floorSum', for: ['total', 'setupsInside'], feedback: 'You dropped the last, smaller batch of a partition. A partition of 12 rows at 5 per batch gives 5, 5 and 2: three batches.' },
        { var: 'setupsInside', for: ['setupsBefore'], feedback: 'A line **before** the `for` loop runs once per call, that is once per partition, not once per batch.' },
        { var: 'N', for: ['setupsBefore', 'setupsInside'], feedback: 'The function never runs once per row: it gets whole batches.' },
      ],
    };
  }
  // Find the error: one partition counted with floor (the last partial batch forgotten).
  function batchErrorQ({ rng, difficulty }) {
    for (;;) {
      const d = drawBatches(rng, Math.max(2, difficulty));
      const cand = d.sizes.map((n, p) => (n % d.B !== 0 ? p : -1)).filter((p) => p >= 0);
      if (!cand.length) continue;
      const bad = rng.pick(cand);
      const per = d.sizes.map((n, p) => (p === bad ? Math.floor(n / d.B) : ceilDiv(n, d.B)));
      const steps = [`${d.P} partitions hold ${listText(d.sizes)} rows; at most ${d.B} rows per batch.`];
      d.sizes.forEach((n, p) => steps.push(`Partition ${p}: $${n} / ${d.B}$ gives **${per[p]}** batches.`));
      steps.push(`Total batches: $${per.join(' + ')} = ${sumOf(per)}$.`);
      return {
        vars: { steps, wrong: bad + 1, fixVal: ceilDiv(d.sizes[bad], d.B), badRows: d.sizes[bad], B: d.B, wrongVal: per[bad], total: d.plan.total, badPart: bad },
        misconceptions: [{ var: 'wrongVal', feedback: 'That is the step\'s own (wrong) value. The leftover rows still form one more batch.' }],
      };
    }
  }

  // Groups of a small table: applyInPandas returns one row per group.
  const ZPOOL = ['48', '79', '138', '161', '186', '230', '237'];
  function groupsQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? 6 : rng.int(8, 10);
      const pool = rng.sample(ZPOOL, difficulty === 1 ? 3 : 4);
      const zones = Array.from({ length: n }, () => rng.pick(pool));
      const dists = Array.from({ length: n }, () => rng.int(5, 120) / 10);
      const G = new Set(zones).size;
      const counts = {};
      zones.forEach((z) => { counts[z] = (counts[z] || 0) + 1; });
      const biggest = Math.max(...Object.values(counts));
      if (G < 2 || G >= n - 1 || biggest === G || biggest === n) continue;
      const tableMd = [mdRow(['trip', 'PULocationID', 'trip_distance']), mdRow(['---:', '---:', '---:']),
        ...zones.map((z, i) => mdRow([String(i + 1), z, String(dists[i])]))].join('\n');
      return {
        vars: { n, G, biggest, tableMd, zonesText: listText([...new Set(zones)].sort((a, b) => Number(a) - Number(b))) },
        misconceptions: [
          { var: 'n', for: ['G'], feedback: 'applyInPandas does not keep the input rows: `fit_models` returns **one** row per group.' },
          { var: 'biggest', for: ['G'], feedback: 'That is the size of the biggest group, the rows one fit sees. Count the groups instead.' },
        ],
      };
    }
  }

  // Grid search fits: product of the list lengths × folds, + 1 refit.
  const HP = [
    { name: 'max_depth', vals: [2, 3, 5, 8, 10] },
    { name: 'n_estimators', vals: [20, 50, 100, 200] },
    { name: 'min_samples_leaf', vals: [1, 2, 4, 8] },
    { name: 'max_features', vals: ['0.5', '0.8', '1.0'] },
  ];
  function gridQ({ rng, difficulty }) {
    for (;;) {
      const h = difficulty === 1 ? 2 : 3;
      const chosen = rng.sample(HP, h);
      const lists = chosen.map((p) => rng.sample(p.vals, rng.int(2, Math.min(4, p.vals.length))).sort((a, b) => Number(a) - Number(b)));
      const sizes = lists.map((l) => l.length);
      const cv = rng.pick([3, 4, 5, 10]);
      const plan = gridPlan({ sizes, cv, refit: true });
      const noRefit = plan.searchFits;
      const noFolds = plan.candidates + 1;
      const sumGrid = sumOf(sizes) * cv + 1;
      if (sumGrid === plan.fits || noFolds === plan.fits) continue;
      const gridText = '{' + chosen.map((p, i) => `'${p.name}': [${lists[i].join(', ')}]`).join(', ') + '}';
      return {
        vars: { gridText, cv, candidates: plan.candidates, searchFits: plan.searchFits, fits: plan.fits, sizesText: sizes.join(' × '), noRefit, noFolds, sumGrid },
        misconceptions: [
          { var: 'noRefit', for: ['fits'], feedback: 'You left out the refit. With `refit=True` (the default), GridSearchCV fits the best candidate once more on all the training rows.' },
          { var: 'noFolds', for: ['fits'], feedback: 'Each candidate is fitted once **per fold**, so multiply the candidates by `cv`.' },
          { var: 'sumGrid', for: ['fits'], feedback: 'Candidates are **combinations**: multiply the list lengths, don\'t add them.' },
        ],
      };
    }
  }
  // train_test_split + KFold sizes.
  function splitQ({ rng }) {
    for (;;) {
      const n = rng.int(21, 60);
      const cv = rng.pick([3, 4, 5]);
      const s = splitPlan({ n, testSize: 0.25, cv });
      if (n % 4 === 0 || s.nTrain % cv === 0) continue;
      const floorTest = Math.floor(0.25 * n);
      return {
        vars: { n, cv, nTest: s.nTest, nTrain: s.nTrain, first: s.first, last: s.last, foldText: s.foldText, floorTest, roundTrain: n - floorTest, quarter: 0.25 * n },
        misconceptions: [
          { var: 'floorTest', for: ['nTest'], feedback: 'scikit-learn rounds the test size **up**: $\\lceil 0.25 \\times n \\rceil$.' },
          { var: 'roundTrain', for: ['nTrain'], feedback: 'The training part is what is left after the (rounded-up) test part.' },
          { var: 'last', for: ['first'], feedback: 'The leftover rows go to the **first** folds, one each, so the first fold is the bigger one.' },
          { var: 'first', for: ['last'], feedback: 'Only the first (rows mod folds) folds get an extra row; the last fold has the plain quotient.' },
        ],
      };
    }
  }
  // R² on four trips: 1 − SS_res / SS_tot.
  function r2Q({ rng }) {
    for (;;) {
      const y = Array.from({ length: 4 }, () => rng.int(5, 30));
      if (sumOf(y) % 4 !== 0) continue;
      const yhat = y.map((v) => v + rng.int(-3, 3));
      const r = r2Calc({ y, yhat });
      if (r.ssTot < 20 || r.ssRes === 0 || r.r2 < 0.3) continue;
      const inverted = r.ssRes / r.ssTot;
      if (Math.abs(inverted - r.r2) < 0.02) continue;
      const tableMd = [mdRow(['trip', 'total', 'predicted']), mdRow(['---:', '---:', '---:']), ...y.map((v, i) => mdRow([String(i + 1), String(v), String(yhat[i])]))].join('\n');
      return {
        vars: { tableMd, mean: r.mean, ssTot: r.ssTot, ssRes: r.ssRes, r2: r.r2, inverted, resOverMean: r.ssRes / r.mean },
        misconceptions: [
          { var: 'inverted', for: ['r2'], feedback: 'That is $SS_{res}/SS_{tot}$, the share **not** explained. $R^2$ is 1 minus it.' },
          { var: 'ssRes', for: ['ssTot'], feedback: 'That is the sum of squared **misses** (actual − predicted). $SS_{tot}$ uses actual − mean.' },
          { var: 'ssTot', for: ['ssRes'], feedback: 'That uses the mean. $SS_{res}$ squares actual − **predicted**.' },
        ],
      };
    }
  }
  // Busiest of n_jobs slots: ceil(fits / n_jobs).
  function slotsQ({ rng }) {
    for (;;) {
      const candidates = rng.pick([4, 6, 8, 9, 12]);
      const cv = rng.pick([3, 4, 5]);
      const nJobs = rng.pick([2, 3, 4, 8]);
      const fits = candidates * cv;
      if (fits % nJobs === 0) continue;
      const s = slotPlan({ fits, nJobs });
      return {
        vars: { candidates, cv, nJobs, fits, busiest: s.busiest, floorShare: Math.floor(fits / nJobs), withRefit: ceilDiv(fits + 1, nJobs) },
        misconceptions: [
          { var: 'floorShare', for: ['busiest'], feedback: 'Round **up**: the leftover fits still have to run on some slot.' },
          { var: 'fits', for: ['busiest'], feedback: 'With `n_jobs` slots, fits run side by side; one slot does not run all of them.' },
        ],
      };
    }
  }
  // Level-3 case: one delivery company, scoring, per-city models and tuning.
  function caseQ({ rng }) {
    for (;;) {
      const d = drawBatches(rng, 3);
      const cities = rng.int(3, 6);
      const gl = [rng.int(2, 4), rng.int(2, 3)];
      const cv = rng.pick([3, 5]);
      const g = gridPlan({ sizes: gl, cv, refit: true });
      if (cities === d.P || cities === d.plan.total) continue;
      return {
        vars: { sizesText: listText(d.sizes), P: d.P, B: d.B, N: d.N, total: d.plan.total, pooled: d.pooled, calls: d.P, floorSum: d.floorSum,
          cities, depthCount: gl[0], leafCount: gl[1], cv, candidates: g.candidates, fits: g.fits, noRefit: g.searchFits },
        misconceptions: [
          { var: 'pooled', for: ['total'], feedback: 'Batches never cross partitions: split each partition separately.' },
          { var: 'calls', for: ['total'], feedback: 'That counts calls (partitions), not batches.' },
          { var: 'noRefit', for: ['fits'], feedback: 'Add the final refit of the best candidate.' },
          { var: 'N', for: ['cities'], feedback: 'applyInPandas returns one row per group (city), not per order.' },
        ],
      };
    }
  }

  // ==========================================================================================
  // MOCK EXAM: one data draw per attempt (examData), one generator for the story and every item (examQ).
  // Every answer comes from the fns above (batchPlan, gridPlan, splitPlan, slotPlan) or the linear formula.
  // ==========================================================================================
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); };
  function examData(rng) {
    for (;;) {
      // the trips table for problem 2 (zone ids are text, as read with header=True)
      const zones = rng.sample(ZPOOL, 3).sort((a, b) => Number(a) - Number(b));
      const n = 10;
      const tz = Array.from({ length: n }, () => rng.pick(zones));
      const counts = zones.map((z) => tz.filter((x) => x === z).length);
      if (counts.some((c) => c < 2)) continue;
      const biggest = Math.max(...counts);
      if (counts.filter((c) => c === biggest).length > 1) continue;
      const dist = Array.from({ length: n }, () => rng.int(5, 120) / 10);
      const pc = Array.from({ length: n }, () => rng.int(1, 4));
      const pay = Array.from({ length: n }, () => rng.pick([1, 2]));
      // partitions and batches for problem 1
      const P = rng.int(3, 4);
      const sizes = Array.from({ length: P }, () => rng.int(10, 30));
      const B = rng.int(4, 9);
      const plan = batchPlan({ sizes, batchSize: B });
      const N = plan.rows;
      const pooled = ceilDiv(N, B);
      const floorSum = sumOf(sizes.map((s) => Math.floor(s / B)));
      if (new Set([P, plan.total, pooled, floorSum, N]).size < 5) continue;
      // a fitted model and one trip to score (problem 1)
      const b0 = rng.int(5, 16) / 2;
      const b1 = rng.int(1, 8) * 5 / 100;
      const b2 = rng.int(20, 30) / 10;
      const b3 = -rng.int(1, 6) / 2;
      const t = rng.int(0, n - 1);
      const x = [pc[t], dist[t], pay[t]];
      const y = b0 + b1 * x[0] + b2 * x[1] + b3 * x[2];
      const noIntercept = y - b0;
      const signFlip = y - 2 * b3 * x[2];
      const swapped = b0 + b1 * x[0] + b2 * x[2] + b3 * x[1];
      if ([noIntercept, signFlip, swapped].some((w) => Math.abs(w - y) < 0.05)) continue;
      // grid search for problem 3
      const depths = rng.sample([2, 3, 5, 8, 10, 20], rng.int(2, 4)).sort((a, b) => a - b);
      const trees = rng.sample([20, 50, 100, 200], rng.int(2, 3)).sort((a, b) => a - b);
      const cv = rng.pick([3, 4, 5]);
      const rows = rng.int(30, 80);
      const sp = splitPlan({ n: rows, testSize: 0.25, cv });
      if (rows % 4 === 0 || sp.nTrain % cv === 0) continue;
      const g = gridPlan({ sizes: [depths.length, trees.length], cv, refit: true });
      const nJobs = rng.pick([3, 4, 8]);
      if (g.searchFits % nJobs === 0) continue;
      const sumGrid = (depths.length + trees.length) * cv + 1;
      if (sumGrid === g.fits || g.candidates + 1 === g.fits) continue;
      return { zones, tz, counts, biggest, dist, pc, pay, n, P, sizes, B, plan, N, pooled, floorSum, b0, b1, b2, b3, t, x, y, noIntercept, signFlip, swapped,
        depths, trees, cv, rows, sp, g, nJobs, sumGrid };
    }
  }
  function examQ({ rng }) {
    const d = examData(rng);
    const busiest = slotPlan({ fits: d.g.searchFits, nJobs: d.nJobs }).busiest;
    const tripsMd = [mdRow(['trip', 'PULocationID', 'passenger_count', 'trip_distance', 'payment_type']), mdRow(['---:', '---:', '---:', '---:', '---:']),
      ...d.tz.map((z, i) => mdRow([String(i + 1), `'${z}'`, String(d.pc[i]), String(d.dist[i]), String(d.pay[i])]))].join('\n');
    return {
      vars: {
        storyKey: fnv(JSON.stringify([d.tz, d.dist, d.pc, d.pay, d.sizes, d.B, d.b0, d.b1, d.b2, d.b3, d.t, d.depths, d.trees, d.cv, d.rows, d.nJobs])),
        tripsMd, nTrips: d.n, zonesText: listText(d.zones), countsText: d.zones.map((z, i) => `${z}: ${d.counts[i]}`).join(', '),
        G: d.zones.length, biggest: d.biggest, nTripsAll: d.n,
        P: d.P, sizesText: listText(d.sizes), B: d.B, N: d.N, total: d.plan.total, perText: d.plan.perText, pooled: d.pooled, floorSum: d.floorSum, calls: d.P,
        perList: d.plan.perPartition.map((b, p) => `⌈${d.sizes[p]}/${d.B}⌉ = ${b}`).join(', '),
        b0: d.b0, b1: d.b1, b2: d.b2, b3: d.b3, trip: d.t + 1, xpc: d.x[0], xdist: d.x[1], xpay: d.x[2],
        y: d.y, noIntercept: d.noIntercept, signFlip: d.signFlip, swapped: d.swapped,
        t1: d.b1 * d.x[0], t2: d.b2 * d.x[1], t3: d.b3 * d.x[2],
        depthsText: d.depths.join(', '), treesText: d.trees.join(', '), nDepths: d.depths.length, nTrees: d.trees.length, cv: d.cv, rows: d.rows,
        quarter: 0.25 * d.rows, nTest: d.sp.nTest, nTrain: d.sp.nTrain, first: d.sp.first, foldText: d.sp.foldText, floorTest: Math.floor(0.25 * d.rows),
        candidates: d.g.candidates, searchFits: d.g.searchFits, fits: d.g.fits, sumGrid: d.sumGrid, noFolds: d.g.candidates + 1,
        nJobs: d.nJobs, busiest, floorShare: Math.floor(d.g.searchFits / d.nJobs), lastFold: d.sp.last,
      },
      misconceptions: [
        { var: 'total', for: ['calls'], feedback: 'That counts batches. The function is **called** once per partition.' },
        { var: 'pooled', for: ['total'], feedback: 'Batches never cross partitions: split each partition on its own.' },
        { var: 'calls', for: ['total'], feedback: 'That is the number of calls, one per partition; the loop runs once per batch.' },
        { var: 'floorSum', for: ['total'], feedback: 'Round up: the leftover rows of a partition form one more batch.' },
        { var: 'noIntercept', for: ['y'], feedback: 'Add the intercept $b_0$.' },
        { var: 'signFlip', for: ['y'], feedback: 'The payment coefficient is negative; keep the minus sign.' },
        { var: 'swapped', for: ['y'], feedback: '`coef_` follows the column order: passengers, distance, payment type.' },
        { var: 'nTripsAll', for: ['G'], feedback: 'One row per **group** (zone), not per trip.' },
        { var: 'G', for: ['biggest'], feedback: 'That is the number of groups. The biggest group\'s fit sees all of that zone\'s trips.' },
        { var: 'floorTest', for: ['nTest'], feedback: 'scikit-learn rounds the test part **up**.' },
        { var: 'lastFold', for: ['first'], feedback: 'The leftover rows go one each to the **first** folds.' },
        { var: 'searchFits', for: ['fits'], feedback: 'Add the refit of the best candidate (refit=True by default).' },
        { var: 'sumGrid', for: ['fits'], feedback: 'Multiply the list lengths; candidates are combinations.' },
        { var: 'noFolds', for: ['fits'], feedback: 'Each candidate is fitted once per fold.' },
        { var: 'floorShare', for: ['busiest'], feedback: 'Round up: the leftover fits still run on some slot.' },
      ],
    };
  }

  return {
    fns: {
      realCell, realCells, tripsView, driverFit, predictTrip,
      batchPlan, batchSheet, batchWalk, mapTrace, batchCountTrace, setupPlan, slotSheet, slotTrace,
      zoneSheet, zonePredict, zoneWalk, fitModelsTrace, zoneFitVsReal, r2Calc, r2Sheet, r2Trace,
      gridSheet, gridWalk, gridPlan, gridTrace, splitPlan, slotPlan,
    },
    generators: { predictQ, batchesQ, batchErrorQ, groupsQ, gridQ, splitQ, r2Q, slotsQ, caseQ, examQ },
  };
}
