// Qdigo module: spark-agg-windows (Spark aggregation, windows and joins).
// REAL = real PySpark 4.0.5 outputs (Python 3.12.3, classic local[4] on Linux), copied by a build script
// from the harness JSON. Never typed by hand. Everything else here recomputes the same results from the
// datasets (and from quiz data), and examples.yaml checks the two against each other (fn realCheck).
export default function register(sdk) {
  // @@REAL_START
  // Copied by build_logic.mjs from the harness run (PySpark 4.0.5, Python 3.12.3, local[4], Linux, 2026-12-01).
  const REAL = {
   "e.read": {
    "code": "from pyspark.sql import functions as F, Window\nlogs = spark.read.csv('edgar_logs.csv', header=True,\n                      schema='ip STRING, time STRING, uri_path STRING, size LONG')\nlogs.printSchema()",
    "out": "root\n |-- ip: string (nullable = true)\n |-- time: string (nullable = true)\n |-- uri_path: string (nullable = true)\n |-- size: long (nullable = true)\n\n",
    "err": null
   },
   "e.count": {
    "code": "logs.count()",
    "out": "30\n",
    "err": null
   },
   "e.head": {
    "code": "logs.show(4, truncate=False)",
    "out": "+------------+-------------------------+-----------------------------------------------------------+-----+\n|ip          |time                     |uri_path                                                   |size |\n+------------+-------------------------+-----------------------------------------------------------+-----+\n|198.51.100.7|2025-02-27 09:00:00-05:00|/Archives/edgar/data/1099303/000109930325000002/index.json |2000 |\n|203.0.113.41|2025-02-28 23:30:00-05:00|/Archives/edgar/data/1099202/000109920225000009/form10k.htm|4000 |\n|198.51.100.7|2025-03-02 22:00:00-05:00|/Archives/edgar/data/1099404/000109940425000001/index.json |2000 |\n|203.0.113.9 |2025-03-03 06:12:40-05:00|/Archives/edgar/data/1099101/000109910125000002/form10k.htm|12000|\n+------------+-------------------------+-----------------------------------------------------------+-----+\nonly showing top 4 rows\n",
    "err": null
   },
   "e.infer": {
    "code": "guessed = spark.read.csv('edgar_logs.csv', header=True, inferSchema=True)\nguessed.printSchema()\nguessed.select('time').show(2)",
    "out": "root\n |-- ip: string (nullable = true)\n |-- time: timestamp (nullable = true)\n |-- uri_path: string (nullable = true)\n |-- size: integer (nullable = true)\n\n+-------------------+\n|               time|\n+-------------------+\n|2025-02-27 14:00:00|\n|2025-03-01 04:30:00|\n+-------------------+\nonly showing top 2 rows\n",
    "err": null
   },
   "e.hours": {
    "code": "(logs\n    .select('time',\n            F.substring('time', 12, 2).cast('int').alias('local_hour'),\n            F.hour(F.to_timestamp('time')).alias('utc_hour'))\n    .show(6))",
    "out": "+--------------------+----------+--------+\n|                time|local_hour|utc_hour|\n+--------------------+----------+--------+\n|2025-02-27 09:00:...|         9|      14|\n|2025-02-28 23:30:...|        23|       4|\n|2025-03-02 22:00:...|        22|       3|\n|2025-03-03 06:12:...|         6|      11|\n|2025-03-03 07:45:...|         7|      12|\n|2025-03-04 12:00:...|        12|      17|\n+--------------------+----------+--------+\nonly showing top 6 rows\n",
    "err": null
   },
   "e.filter": {
    "code": "march = logs.filter(F.col('time').isNotNull()\n                    & F.col('time').startswith('2025-03'))\nmarch.count()",
    "out": "27\n",
    "err": null
   },
   "e.daypart": {
    "code": "hour = F.substring('time', 12, 2).cast('int')\nday_part = (F.when((hour >= 6) & (hour < 12), 'morning')\n             .when((hour >= 12) & (hour < 18), 'afternoon')\n             .when((hour >= 18) & (hour < 22), 'evening')\n             .otherwise('night'))\nparts = march.withColumn('day_part', day_part)\nparts.groupBy('day_part').count().orderBy('day_part').show()",
    "out": "+---------+-----+\n| day_part|count|\n+---------+-----+\n|afternoon|    7|\n|  evening|    6|\n|  morning|    8|\n|    night|    6|\n+---------+-----+\n\n",
    "err": null
   },
   "e.daypart_utc": {
    "code": "utc_hour = F.hour(F.to_timestamp('time'))\nutc_part = (F.when((utc_hour >= 6) & (utc_hour < 12), 'morning')\n             .when((utc_hour >= 12) & (utc_hour < 18), 'afternoon')\n             .when((utc_hour >= 18) & (utc_hour < 22), 'evening')\n             .otherwise('night'))\nmarch.withColumn('day_part', utc_part).groupBy('day_part').count().orderBy('day_part').show()",
    "out": "+---------+-----+\n| day_part|count|\n+---------+-----+\n|afternoon|    8|\n|  evening|    5|\n|  morning|    5|\n|    night|    9|\n+---------+-----+\n\n",
    "err": null
   },
   "e.no_otherwise": {
    "code": "no_night = (F.when((hour >= 6) & (hour < 12), 'morning')\n             .when((hour >= 12) & (hour < 18), 'afternoon')\n             .when((hour >= 18) & (hour < 22), 'evening'))\nmarch.withColumn('day_part', no_night).groupBy('day_part').count().orderBy('day_part').show()",
    "out": "+---------+-----+\n| day_part|count|\n+---------+-----+\n|     NULL|    6|\n|afternoon|    7|\n|  evening|    6|\n|  morning|    8|\n+---------+-----+\n\n",
    "err": null
   },
   "e.extract": {
    "code": "ids = parts.select(\n    'day_part', 'size',\n    F.regexp_extract('uri_path', r'^/Archives/edgar/data/(\\d+)/', 1).alias('cik'),\n    F.regexp_extract('uri_path', r'\\.(\\w+)$', 1).alias('extension'))\nids.show(8)",
    "out": "+---------+-----+-------+---------+\n| day_part| size|    cik|extension|\n+---------+-----+-------+---------+\n|    night| 2000|1099404|     json|\n|  morning|12000|1099101|      htm|\n|  morning| 3000|1099202|      txt|\n|afternoon| 6000|1099202|      xml|\n|afternoon| 6000|1099202|      xml|\n|  evening| 8000|       |         |\n|  morning|45000|1099101|      htm|\n|    night| 2000|1099404|     json|\n+---------+-----+-------+---------+\nonly showing top 8 rows\n",
    "err": null
   },
   "e.empty": {
    "code": "ids.select(F.sum((F.col('cik') == '').cast('int')).alias('empty_cik'),\n           F.sum(F.col('cik').isNull().cast('int')).alias('null_cik')).show()",
    "out": "+---------+--------+\n|empty_cik|null_cik|\n+---------+--------+\n|        4|       0|\n+---------+--------+\n\n",
    "err": null
   },
   "e.nullify": {
    "code": "ids = ids.replace('', None, subset=['cik', 'extension'])\nids.select(F.count('*').alias('rows'),\n           F.count('cik').alias('with_cik'),\n           F.count('extension').alias('with_ext')).show()",
    "out": "+----+--------+--------+\n|rows|with_cik|with_ext|\n+----+--------+--------+\n|  27|      23|      22|\n+----+--------+--------+\n\n",
    "err": null
   },
   "e.subidx": {
    "code": "(parts.select(F.substring_index('uri_path', '.', -1).alias('ext'))\n      .distinct().orderBy('ext').show(truncate=False))",
    "out": "+------------------------------------------------+\n|ext                                             |\n+------------------------------------------------+\n|/Archives/edgar/data/1099202/000109920225000014/|\n|/cgi-bin/browse-edgar                           |\n|/cgi-bin/srch-edgar                             |\n|htm                                             |\n|json                                            |\n|txt                                             |\n|xml                                             |\n+------------------------------------------------+\n\n",
    "err": null
   },
   "e.agg": {
    "code": "(ids.groupBy('day_part')\n    .agg(F.count('*').alias('requests'),\n         F.countDistinct('cik').alias('ciks'),\n         F.sum('size').alias('bytes'),\n         F.avg('size').alias('avg_size'))\n    .orderBy('day_part')\n    .show())",
    "out": "+---------+--------+----+-----+--------+\n| day_part|requests|ciks|bytes|avg_size|\n+---------+--------+----+-----+--------+\n|afternoon|       7|   3|42000|  6000.0|\n|  evening|       6|   2|42000|  7000.0|\n|  morning|       8|   3|84000| 10500.0|\n|    night|       6|   3|27000|  4500.0|\n+---------+--------+----+-----+--------+\n\n",
    "err": null
   },
   "e.agg_noalias": {
    "code": "ids.groupBy('day_part').agg(F.countDistinct('cik'), F.avg('size')).orderBy('day_part').show()",
    "out": "+---------+-------------------+---------+\n| day_part|count(DISTINCT cik)|avg(size)|\n+---------+-------------------+---------+\n|afternoon|                  3|   6000.0|\n|  evening|                  2|   7000.0|\n|  morning|                  3|  10500.0|\n|    night|                  3|   4500.0|\n+---------+-------------------+---------+\n\n",
    "err": null
   },
   "e.pairs_all": {
    "code": "counts_all = ids.groupBy('day_part', 'cik').count()\ncounts_all.orderBy('day_part', F.desc('count'), 'cik').show(20)",
    "out": "+---------+-------+-----+\n| day_part|    cik|count|\n+---------+-------+-----+\n|afternoon|1099202|    4|\n|afternoon|1099101|    2|\n|afternoon|1099404|    1|\n|  evening|   NULL|    3|\n|  evening|1099303|    2|\n|  evening|1099404|    1|\n|  morning|1099101|    3|\n|  morning|1099202|    3|\n|  morning|   NULL|    1|\n|  morning|1099303|    1|\n|    night|1099404|    3|\n|    night|1099101|    2|\n|    night|1099202|    1|\n+---------+-------+-----+\n\n",
    "err": null
   },
   "e.rownum_null": {
    "code": "by_count = Window.partitionBy('day_part').orderBy(F.desc('count'), 'cik')\n(counts_all.withColumn('rn', F.row_number().over(by_count))\n           .filter('rn = 1').orderBy('day_part').show())",
    "out": "+---------+-------+-----+---+\n| day_part|    cik|count| rn|\n+---------+-------+-----+---+\n|afternoon|1099202|    4|  1|\n|  evening|   NULL|    3|  1|\n|  morning|1099101|    3|  1|\n|    night|1099404|    3|  1|\n+---------+-------+-----+---+\n\n",
    "err": null
   },
   "e.rownum": {
    "code": "counts = ids.dropna(subset=['cik']).groupBy('day_part', 'cik').count()\n(counts.withColumn('rn', F.row_number().over(by_count))\n       .filter('rn = 1').orderBy('day_part').show())",
    "out": "+---------+-------+-----+---+\n| day_part|    cik|count| rn|\n+---------+-------+-----+---+\n|afternoon|1099202|    4|  1|\n|  evening|1099303|    2|  1|\n|  morning|1099101|    3|  1|\n|    night|1099404|    3|  1|\n+---------+-------+-----+---+\n\n",
    "err": null
   },
   "e.ranks": {
    "code": "count_only = Window.partitionBy('day_part').orderBy(F.desc('count'))\n(counts.withColumn('row_number', F.row_number().over(by_count))\n       .withColumn('rank', F.rank().over(count_only))\n       .withColumn('dense_rank', F.dense_rank().over(count_only))\n       .orderBy('day_part', F.desc('count'), 'cik')\n       .show())",
    "out": "+---------+-------+-----+----------+----+----------+\n| day_part|    cik|count|row_number|rank|dense_rank|\n+---------+-------+-----+----------+----+----------+\n|afternoon|1099202|    4|         1|   1|         1|\n|afternoon|1099101|    2|         2|   2|         2|\n|afternoon|1099404|    1|         3|   3|         3|\n|  evening|1099303|    2|         1|   1|         1|\n|  evening|1099404|    1|         2|   2|         2|\n|  morning|1099101|    3|         1|   1|         1|\n|  morning|1099202|    3|         2|   1|         1|\n|  morning|1099303|    1|         3|   3|         2|\n|    night|1099404|    3|         1|   1|         1|\n|    night|1099101|    2|         2|   2|         2|\n|    night|1099202|    1|         3|   3|         3|\n+---------+-------+-----+----------+----+----------+\n\n",
    "err": null
   },
   "e.rank1": {
    "code": "(counts.withColumn('rank', F.rank().over(count_only))\n       .filter('rank = 1').orderBy('day_part', 'cik').show())",
    "out": "+---------+-------+-----+----+\n| day_part|    cik|count|rank|\n+---------+-------+-----+----+\n|afternoon|1099202|    4|   1|\n|  evening|1099303|    2|   1|\n|  morning|1099101|    3|   1|\n|  morning|1099202|    3|   1|\n|    night|1099404|    3|   1|\n+---------+-------+-----+----+\n\n",
    "err": null
   },
   "e.maxby": {
    "code": "(counts.groupBy('day_part')\n       .agg(F.max_by('cik', 'count').alias('top_cik'),\n            F.max('count').alias('n'))\n       .orderBy('day_part').show())",
    "out": "+---------+-------+---+\n| day_part|top_cik|  n|\n+---------+-------+---+\n|afternoon|1099202|  4|\n|  evening|1099303|  2|\n|  morning|1099202|  3|\n|    night|1099404|  3|\n+---------+-------+---+\n\n",
    "err": null
   },
   "e.mode": {
    "code": "(ids.groupBy('day_part')\n    .agg(F.mode('cik').alias('mode_cik'),\n         F.mode('cik', deterministic=True).alias('mode_lowest'))\n    .orderBy('day_part').show())",
    "out": "+---------+--------+-----------+\n| day_part|mode_cik|mode_lowest|\n+---------+--------+-----------+\n|afternoon| 1099202|    1099202|\n|  evening| 1099303|    1099303|\n|  morning| 1099101|    1099101|\n|    night| 1099404|    1099404|\n+---------+--------+-----------+\n\n",
    "err": null
   },
   "e.summary": {
    "code": "def top_value(df, col):\n    \"\"\"The most frequent non-null value of col in each day_part (ties: smallest value).\"\"\"\n    w = Window.partitionBy('day_part').orderBy(F.desc('count'), col)\n    return (df.dropna(subset=[col])\n              .groupBy('day_part', col).count()\n              .withColumn('rn', F.row_number().over(w))\n              .filter('rn = 1')\n              .select('day_part', col))\n\nsummary = (ids.groupBy('day_part').agg(F.count('*').alias('requests'))\n              .join(top_value(ids, 'cik'), 'day_part')\n              .join(top_value(ids, 'extension'), 'day_part')\n              .orderBy('day_part'))\nsummary.show()",
    "out": "+---------+--------+-------+---------+\n| day_part|requests|    cik|extension|\n+---------+--------+-------+---------+\n|afternoon|       7|1099202|      xml|\n|  evening|       6|1099303|      txt|\n|  morning|       8|1099101|      htm|\n|    night|       6|1099404|     json|\n+---------+--------+-------+---------+\n\n",
    "err": null
   },
   "e.ext_counts": {
    "code": "(ids.dropna(subset=['extension']).groupBy('day_part', 'extension').count()\n    .orderBy('day_part', F.desc('count'), 'extension').show(20))",
    "out": "+---------+---------+-----+\n| day_part|extension|count|\n+---------+---------+-----+\n|afternoon|      xml|    4|\n|afternoon|      htm|    2|\n|afternoon|      txt|    1|\n|  evening|      txt|    2|\n|  evening|      htm|    1|\n|  morning|      htm|    3|\n|  morning|      txt|    2|\n|  morning|     json|    1|\n|    night|     json|    4|\n|    night|      htm|    2|\n+---------+---------+-----+\n\n",
    "err": null
   },
   "g.read": {
    "code": "mentions = spark.read.csv(\n    'mentions.tsv', sep='\\t',\n    schema='GlobalEventID INT, MentionSourceName STRING, '\n           'MentionIdentifier STRING, MentionDocTone FLOAT')\nevents = spark.read.csv(\n    'events.tsv', sep='\\t',\n    schema='GlobalEventID INT, Actor1Code STRING, '\n           'Actor2Code STRING, EventRootCode STRING')\nprint(mentions.count(), events.count())",
    "out": "17 10\n",
    "err": null
   },
   "g.mentions": {
    "code": "mentions.show(truncate=False)",
    "out": "+-------------+---------------------+-----------------------------------+--------------+\n|GlobalEventID|MentionSourceName    |MentionIdentifier                  |MentionDocTone|\n+-------------+---------------------+-----------------------------------+--------------+\n|1001         |balita.example       |https://balita.example/a/101       |-3.25         |\n|1005         |balita.example       |https://balita.example/a/101       |-3.25         |\n|1003         |balita.example       |https://balita.example/a/102       |-6.5          |\n|1009         |balita.example       |https://balita.example/a/103       |1.5           |\n|1004         |balita.example       |https://balita.example/a/104       |0.5           |\n|1002         |islandpost.example   |https://islandpost.example/n/201   |2.25          |\n|1006         |islandpost.example   |https://islandpost.example/n/202   |4.0           |\n|1008         |islandpost.example   |https://islandpost.example/n/203   |-1.75         |\n|1001         |islandpost.example   |https://islandpost.example/n/204   |0.0           |\n|1003         |metrowire.example    |https://metrowire.example/s/301    |-4.5          |\n|1005         |metrowire.example    |https://metrowire.example/s/301    |-4.5          |\n|1008         |metrowire.example    |https://metrowire.example/s/301    |-4.5          |\n|1007         |metrowire.example    |https://metrowire.example/s/302    |1.0           |\n|1010         |metrowire.example    |https://metrowire.example/s/303    |-2.0          |\n|1009         |harborjournal.example|https://harborjournal.example/p/401|3.5           |\n|1099         |harborjournal.example|https://harborjournal.example/p/402|-0.5          |\n|1006         |harborjournal.example|https://harborjournal.example/p/403|5.5           |\n+-------------+---------------------+-----------------------------------+--------------+\n\n",
    "err": null
   },
   "g.events": {
    "code": "events.show()",
    "out": "+-------------+----------+----------+-------------+\n|GlobalEventID|Actor1Code|Actor2Code|EventRootCode|\n+-------------+----------+----------+-------------+\n|         1001|       PHL|       USA|           04|\n|         1002|       PHL|      NULL|           01|\n|         1003|       CHN|       PHL|           13|\n|         1004|       USA|       JPN|           04|\n|         1005|       PHL|       CHN|           11|\n|         1006|       JPN|       PHL|           05|\n|         1007|       IDN|       MYS|           01|\n|         1008|      NULL|       PHL|           14|\n|         1009|       PHL|       JPN|           04|\n|         1010|       VNM|       CHN|           11|\n+-------------+----------+----------+-------------+\n\n",
    "err": null
   },
   "g.phl": {
    "code": "phl = events.filter((F.col('Actor1Code') == 'PHL') | (F.col('Actor2Code') == 'PHL'))\nphl.show()",
    "out": "+-------------+----------+----------+-------------+\n|GlobalEventID|Actor1Code|Actor2Code|EventRootCode|\n+-------------+----------+----------+-------------+\n|         1001|       PHL|       USA|           04|\n|         1002|       PHL|      NULL|           01|\n|         1003|       CHN|       PHL|           13|\n|         1005|       PHL|       CHN|           11|\n|         1006|       JPN|       PHL|           05|\n|         1008|      NULL|       PHL|           14|\n|         1009|       PHL|       JPN|           04|\n+-------------+----------+----------+-------------+\n\n",
    "err": null
   },
   "g.inner": {
    "code": "joined = mentions.join(phl, 'GlobalEventID')\nprint(joined.count())\n(joined.select('MentionSourceName', 'MentionIdentifier', 'GlobalEventID', 'EventRootCode')\n       .orderBy('MentionSourceName', 'MentionIdentifier', 'GlobalEventID')\n       .show(truncate=False))",
    "out": "13\n+---------------------+-----------------------------------+-------------+-------------+\n|MentionSourceName    |MentionIdentifier                  |GlobalEventID|EventRootCode|\n+---------------------+-----------------------------------+-------------+-------------+\n|balita.example       |https://balita.example/a/101       |1001         |04           |\n|balita.example       |https://balita.example/a/101       |1005         |11           |\n|balita.example       |https://balita.example/a/102       |1003         |13           |\n|balita.example       |https://balita.example/a/103       |1009         |04           |\n|harborjournal.example|https://harborjournal.example/p/401|1009         |04           |\n|harborjournal.example|https://harborjournal.example/p/403|1006         |05           |\n|islandpost.example   |https://islandpost.example/n/201   |1002         |01           |\n|islandpost.example   |https://islandpost.example/n/202   |1006         |05           |\n|islandpost.example   |https://islandpost.example/n/203   |1008         |14           |\n|islandpost.example   |https://islandpost.example/n/204   |1001         |04           |\n|metrowire.example    |https://metrowire.example/s/301    |1003         |13           |\n|metrowire.example    |https://metrowire.example/s/301    |1005         |11           |\n|metrowire.example    |https://metrowire.example/s/301    |1008         |14           |\n+---------------------+-----------------------------------+-------------+-------------+\n\n",
    "err": null
   },
   "g.inner_columns": {
    "code": "joined.columns",
    "out": "['GlobalEventID', 'MentionSourceName', 'MentionIdentifier', 'MentionDocTone', 'Actor1Code', 'Actor2Code', 'EventRootCode']\n",
    "err": null
   },
   "g.left": {
    "code": "left = mentions.join(events, 'GlobalEventID', 'left')\nprint(left.count())\nleft.filter(F.col('EventRootCode').isNull()).show(truncate=False)",
    "out": "17\n+-------------+---------------------+-----------------------------------+--------------+----------+----------+-------------+\n|GlobalEventID|MentionSourceName    |MentionIdentifier                  |MentionDocTone|Actor1Code|Actor2Code|EventRootCode|\n+-------------+---------------------+-----------------------------------+--------------+----------+----------+-------------+\n|1099         |harborjournal.example|https://harborjournal.example/p/402|-0.5          |NULL      |NULL      |NULL         |\n+-------------+---------------------+-----------------------------------+--------------+----------+----------+-------------+\n\n",
    "err": null
   },
   "g.left_filter": {
    "code": "print(left.count(), left.filter(F.col('EventRootCode') != '04').count())",
    "out": "17 11\n",
    "err": null
   },
   "g.semi": {
    "code": "semi = mentions.join(phl, 'GlobalEventID', 'left_semi')\nprint(semi.count(), semi.columns)",
    "out": "13 ['GlobalEventID', 'MentionSourceName', 'MentionIdentifier', 'MentionDocTone']\n",
    "err": null
   },
   "g.dup": {
    "code": "phl_dup = phl.union(phl.filter(F.col('GlobalEventID') == 1001))\nprint(mentions.join(phl_dup, 'GlobalEventID').count(),\n      mentions.join(phl_dup, 'GlobalEventID', 'left_semi').count())",
    "out": "15 13\n",
    "err": null
   },
   "g.ambig": {
    "code": "both = mentions.join(events, mentions.GlobalEventID == events.GlobalEventID)\nboth.select('GlobalEventID').show(3)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell g.ambig, line 2\n  ...\npyspark.errors.exceptions.captured.AnalysisException: [AMBIGUOUS_REFERENCE] Reference `GlobalEventID` is ambiguous, could be: [`GlobalEventID`, `GlobalEventID`]. SQLSTATE: 42704"
   },
   "g.ambig_columns": {
    "code": "both.columns",
    "out": "['GlobalEventID', 'MentionSourceName', 'MentionIdentifier', 'MentionDocTone', 'GlobalEventID', 'Actor1Code', 'Actor2Code', 'EventRootCode']\n",
    "err": null
   },
   "g.cameo": {
    "code": "cameo = spark.createDataFrame(\n    [('01', 'Make public statement'), ('04', 'Consult'),\n     ('05', 'Engage in diplomatic cooperation'), ('11', 'Disapprove'),\n     ('13', 'Threaten'), ('14', 'Protest')],\n    'code STRING, name STRING')\n(phl.join(cameo, phl.EventRootCode == cameo.code, 'left')\n    .select('GlobalEventID', 'EventRootCode', 'code', 'name')\n    .orderBy('GlobalEventID').show(truncate=False))",
    "out": "+-------------+-------------+----+--------------------------------+\n|GlobalEventID|EventRootCode|code|name                            |\n+-------------+-------------+----+--------------------------------+\n|1001         |04           |04  |Consult                         |\n|1002         |01           |01  |Make public statement           |\n|1003         |13           |13  |Threaten                        |\n|1005         |11           |11  |Disapprove                      |\n|1006         |05           |05  |Engage in diplomatic cooperation|\n|1008         |14           |14  |Protest                         |\n|1009         |04           |04  |Consult                         |\n+-------------+-------------+----+--------------------------------+\n\n",
    "err": null
   },
   "g.count_vs_distinct": {
    "code": "(joined.groupBy('MentionSourceName')\n       .agg(F.count('*').alias('mentions'),\n            F.countDistinct('MentionIdentifier').alias('articles'))\n       .orderBy(F.desc('articles'), 'MentionSourceName')\n       .show())",
    "out": "+--------------------+--------+--------+\n|   MentionSourceName|mentions|articles|\n+--------------------+--------+--------+\n|  islandpost.example|       4|       4|\n|      balita.example|       4|       3|\n|harborjournal.exa...|       2|       2|\n|   metrowire.example|       3|       1|\n+--------------------+--------+--------+\n\n",
    "err": null
   },
   "g.tone_naive": {
    "code": "(joined.groupBy('MentionSourceName')\n       .agg(F.avg('MentionDocTone').alias('avg_tone'))\n       .orderBy('MentionSourceName').show())",
    "out": "+--------------------+--------+\n|   MentionSourceName|avg_tone|\n+--------------------+--------+\n|      balita.example|  -2.875|\n|harborjournal.exa...|     4.5|\n|  islandpost.example|   1.125|\n|   metrowire.example|    -4.5|\n+--------------------+--------+\n\n",
    "err": null
   },
   "g.tone_articles": {
    "code": "per_article = (joined.groupBy('MentionSourceName', 'MentionIdentifier')\n                     .agg(F.avg('MentionDocTone').alias('tone')))\n(per_article.groupBy('MentionSourceName')\n            .agg(F.count('*').alias('articles'),\n                 F.avg('tone').alias('avg_tone'),\n                 F.avg((F.col('tone') < 0).cast('int')).alias('neg_share'))\n            .orderBy(F.desc('articles'), 'MentionSourceName')\n            .show())",
    "out": "+--------------------+--------+--------+------------------+\n|   MentionSourceName|articles|avg_tone|         neg_share|\n+--------------------+--------+--------+------------------+\n|  islandpost.example|       4|   1.125|              0.25|\n|      balita.example|       3|   -2.75|0.6666666666666666|\n|harborjournal.exa...|       2|     4.5|               0.0|\n|   metrowire.example|       1|    -4.5|               1.0|\n+--------------------+--------+--------+------------------+\n\n",
    "err": null
   },
   "g.plan_smj": {
    "code": "spark.conf.set('spark.sql.autoBroadcastJoinThreshold', -1)\nmentions.join(phl, 'GlobalEventID').explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Project [GlobalEventID#626, MentionSourceName#627, MentionIdentifier#628, MentionDocTone#629, Actor1Code#631, Actor2Code#632, EventRootCode#633]\n   +- SortMergeJoin [GlobalEventID#626], [GlobalEventID#630], Inner\n      :- Sort [GlobalEventID#626 ASC NULLS FIRST], false, 0\n      :  +- Exchange hashpartitioning(GlobalEventID#626, 200), ENSURE_REQUIREMENTS, [plan_id=4716]\n      :     +- Filter isnotnull(GlobalEventID#626)\n      :        +- FileScan csv [GlobalEventID#626,MentionSourceName#627,MentionIdentifier#628,MentionDocTone#629] Batched: false, DataFilters: [isnotnull(GlobalEventID#626)], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/mentions.tsv], PartitionFilters: [], PushedFilters: [IsNotNull(GlobalEventID)], ReadSchema: struct<GlobalEventID:int,MentionSourceName:string,MentionIdentifier:string,MentionDocTone:float>\n      +- Sort [GlobalEventID#630 ASC NULLS FIRST], false, 0\n         +- Exchange hashpartitioning(GlobalEventID#630, 200), ENSURE_REQUIREMENTS, [plan_id=4717]\n            +- Filter (((Actor1Code#631 = PHL) OR (Actor2Code#632 = PHL)) AND isnotnull(GlobalEventID#630))\n               +- FileScan csv [GlobalEventID#630,Actor1Code#631,Actor2Code#632,EventRootCode#633] Batched: false, DataFilters: [((Actor1Code#631 = PHL) OR (Actor2Code#632 = PHL)), isnotnull(GlobalEventID#630)], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/events.tsv], PartitionFilters: [], PushedFilters: [Or(EqualTo(Actor1Code,PHL),EqualTo(Actor2Code,PHL)), IsNotNull(GlobalEventID)], ReadSchema: struct<GlobalEventID:int,Actor1Code:string,Actor2Code:string,EventRootCode:string>\n\n\n",
    "err": null
   },
   "g.plan_bhj": {
    "code": "mentions.join(F.broadcast(phl), 'GlobalEventID').explain()\nspark.conf.unset('spark.sql.autoBroadcastJoinThreshold')",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Project [GlobalEventID#626, MentionSourceName#627, MentionIdentifier#628, MentionDocTone#629, Actor1Code#631, Actor2Code#632, EventRootCode#633]\n   +- BroadcastHashJoin [GlobalEventID#626], [GlobalEventID#630], Inner, BuildRight, false\n      :- Filter isnotnull(GlobalEventID#626)\n      :  +- FileScan csv [GlobalEventID#626,MentionSourceName#627,MentionIdentifier#628,MentionDocTone#629] Batched: false, DataFilters: [isnotnull(GlobalEventID#626)], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/mentions.tsv], PartitionFilters: [], PushedFilters: [IsNotNull(GlobalEventID)], ReadSchema: struct<GlobalEventID:int,MentionSourceName:string,MentionIdentifier:string,MentionDocTone:float>\n      +- BroadcastExchange HashedRelationBroadcastMode(List(cast(input[0, int, false] as bigint)),false), [plan_id=4748]\n         +- Filter (((Actor1Code#631 = PHL) OR (Actor2Code#632 = PHL)) AND isnotnull(GlobalEventID#630))\n            +- FileScan csv [GlobalEventID#630,Actor1Code#631,Actor2Code#632,EventRootCode#633] Batched: false, DataFilters: [((Actor1Code#631 = PHL) OR (Actor2Code#632 = PHL)), isnotnull(GlobalEventID#630)], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/events.tsv], PartitionFilters: [], PushedFilters: [Or(EqualTo(Actor1Code,PHL),EqualTo(Actor2Code,PHL)), IsNotNull(GlobalEventID)], ReadSchema: struct<GlobalEventID:int,Actor1Code:string,Actor2Code:string,EventRootCode:string>\n\n\n",
    "err": null
   },
   "s.views": {
    "code": "mentions.createOrReplaceTempView('mentions')\nevents.createOrReplaceTempView('events')\nspark.sql(\"\"\"\nSELECT * FROM VALUES\n  ('01', 'Make public statement'), ('04', 'Consult'),\n  ('05', 'Engage in diplomatic cooperation'), ('11', 'Disapprove'),\n  ('13', 'Threaten'), ('14', 'Protest')\n  AS t(code, name)\n\"\"\").createOrReplaceTempView('cameo')\nspark.sql('SELECT * FROM cameo').show(truncate=False)",
    "out": "+----+--------------------------------+\n|code|name                            |\n+----+--------------------------------+\n|01  |Make public statement           |\n|04  |Consult                         |\n|05  |Engage in diplomatic cooperation|\n|11  |Disapprove                      |\n|13  |Threaten                        |\n|14  |Protest                         |\n+----+--------------------------------+\n\n",
    "err": null
   },
   "s.cte": {
    "code": "def source_tone(actor):\n    return f\"\"\"\n    WITH actor_events AS (\n        SELECT GlobalEventID FROM events\n        WHERE Actor1Code = '{actor}' OR Actor2Code = '{actor}'\n    ),\n    articles AS (\n        SELECT m.MentionSourceName, m.MentionIdentifier,\n               AVG(m.MentionDocTone) AS tone\n        FROM mentions m\n        JOIN actor_events e ON m.GlobalEventID = e.GlobalEventID\n        GROUP BY m.MentionSourceName, m.MentionIdentifier\n    )\n    SELECT MentionSourceName,\n           COUNT(*) AS Articles,\n           ROUND(AVG(tone), 2) AS `Average Tone`,\n           ROUND(AVG(CASE WHEN tone < 0 THEN 1 ELSE 0 END), 2) AS `Negative Share`\n    FROM articles\n    GROUP BY MentionSourceName\n    ORDER BY Articles DESC, MentionSourceName\n    LIMIT 3\n    \"\"\"\n\nspark.sql(source_tone('PHL')).show()",
    "out": "+--------------------+--------+------------+--------------+\n|   MentionSourceName|Articles|Average Tone|Negative Share|\n+--------------------+--------+------------+--------------+\n|  islandpost.example|       4|        1.13|          0.25|\n|      balita.example|       3|       -2.75|          0.67|\n|harborjournal.exa...|       2|         4.5|           0.0|\n+--------------------+--------+------------+--------------+\n\n",
    "err": null
   },
   "s.cte_type": {
    "code": "type(source_tone('PHL'))",
    "out": "<class 'str'>\n",
    "err": null
   },
   "s.having": {
    "code": "spark.sql(\"\"\"\nSELECT MentionSourceName, COUNT(DISTINCT MentionIdentifier) AS articles\nFROM mentions\nGROUP BY MentionSourceName\nHAVING COUNT(DISTINCT MentionIdentifier) >= 3\nORDER BY articles DESC, MentionSourceName\n\"\"\").show()",
    "out": "+--------------------+--------+\n|   MentionSourceName|articles|\n+--------------------+--------+\n|      balita.example|       4|\n|  islandpost.example|       4|\n|harborjournal.exa...|       3|\n|   metrowire.example|       3|\n+--------------------+--------+\n\n",
    "err": null
   },
   "s.where_agg": {
    "code": "spark.sql(\"\"\"\nSELECT MentionSourceName, COUNT(DISTINCT MentionIdentifier) AS articles\nFROM mentions\nWHERE COUNT(DISTINCT MentionIdentifier) >= 3\nGROUP BY MentionSourceName\n\"\"\").show()",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell s.where_agg, line 1\n  ...\npyspark.errors.exceptions.captured.AnalysisException: [INVALID_WHERE_CONDITION] The WHERE condition \"(count(DISTINCT MentionIdentifier) >= 3)\" contains invalid expressions: count(DISTINCT mentions.MentionIdentifier).\nRewrite the query to avoid window functions, aggregate functions, and generator functions in the WHERE clause. SQLSTATE: 42903; line 2 pos 0;\nAggregate [MentionSourceName#627], [MentionSourceName#627, count(distinct MentionIdentifier#628) AS articles#1122L]\n+- Filter (count(distinct MentionIdentifier#628) >= cast(3 as bigint))\n   +- SubqueryAlias mentions\n      +- View (`mentions`, [GlobalEventID#626, MentionSourceName#627, MentionIdentifier#628, MentionDocTone#629])\n         +- Relation [GlobalEventID#626,MentionSourceName#627,MentionIdentifier#628,MentionDocTone#629] csv"
   },
   "s.quote_bug": {
    "code": "def actor_count(actor):\n    return f\"SELECT COUNT(*) AS n FROM events WHERE Actor1Code = {actor}\"\n\nspark.sql(actor_count('PHL')).show()",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell s.quote_bug, line 4\n  ...\npyspark.errors.exceptions.captured.AnalysisException: [UNRESOLVED_COLUMN.WITH_SUGGESTION] A column, variable, or function parameter with name `PHL` cannot be resolved. Did you mean one of the following? [`Actor1Code`, `Actor2Code`, `EventRootCode`, `GlobalEventID`]. SQLSTATE: 42703; line 1 pos 52;\n'Aggregate [count(1) AS n#1125L]\n+- 'Filter (Actor1Code#631 = 'PHL)\n   +- SubqueryAlias events\n      +- View (`events`, [GlobalEventID#630, Actor1Code#631, Actor2Code#632, EventRootCode#633])\n         +- Relation [GlobalEventID#630,Actor1Code#631,Actor2Code#632,EventRootCode#633] csv"
   },
   "s.counts": {
    "code": "spark.sql(\"\"\"\nSELECT m.MentionSourceName, e.EventRootCode,\n       COUNT(DISTINCT m.MentionIdentifier) AS n\nFROM mentions m\nJOIN events e ON m.GlobalEventID = e.GlobalEventID\nWHERE e.Actor1Code = 'PHL' OR e.Actor2Code = 'PHL'\nGROUP BY m.MentionSourceName, e.EventRootCode\nORDER BY m.MentionSourceName, n DESC, e.EventRootCode\n\"\"\").show()",
    "out": "+--------------------+-------------+---+\n|   MentionSourceName|EventRootCode|  n|\n+--------------------+-------------+---+\n|      balita.example|           04|  2|\n|      balita.example|           11|  1|\n|      balita.example|           13|  1|\n|harborjournal.exa...|           04|  1|\n|harborjournal.exa...|           05|  1|\n|  islandpost.example|           01|  1|\n|  islandpost.example|           04|  1|\n|  islandpost.example|           05|  1|\n|  islandpost.example|           14|  1|\n|   metrowire.example|           11|  1|\n|   metrowire.example|           13|  1|\n|   metrowire.example|           14|  1|\n+--------------------+-------------+---+\n\n",
    "err": null
   },
   "s.rownum": {
    "code": "spark.sql(\"\"\"\nWITH counts AS (\n    SELECT m.MentionSourceName, e.EventRootCode,\n           COUNT(DISTINCT m.MentionIdentifier) AS n\n    FROM mentions m\n    JOIN events e ON m.GlobalEventID = e.GlobalEventID\n    WHERE e.Actor1Code = 'PHL' OR e.Actor2Code = 'PHL'\n    GROUP BY m.MentionSourceName, e.EventRootCode\n),\nranked AS (\n    SELECT *, ROW_NUMBER() OVER (PARTITION BY MentionSourceName\n                                 ORDER BY n DESC, EventRootCode) AS rn\n    FROM counts\n)\nSELECT r.MentionSourceName, r.EventRootCode, c.name, r.n\nFROM ranked r LEFT JOIN cameo c ON r.EventRootCode = c.code\nWHERE r.rn = 1\nORDER BY r.MentionSourceName\n\"\"\").show(truncate=False)",
    "out": "+---------------------+-------------+---------------------+---+\n|MentionSourceName    |EventRootCode|name                 |n  |\n+---------------------+-------------+---------------------+---+\n|balita.example       |04           |Consult              |2  |\n|harborjournal.example|04           |Consult              |1  |\n|islandpost.example   |01           |Make public statement|1  |\n|metrowire.example    |11           |Disapprove           |1  |\n+---------------------+-------------+---------------------+---+\n\n",
    "err": null
   },
   "s.rn_where": {
    "code": "spark.sql(\"\"\"\nSELECT MentionSourceName, MentionIdentifier,\n       ROW_NUMBER() OVER (PARTITION BY MentionSourceName\n                          ORDER BY MentionDocTone) AS rn\nFROM mentions\nWHERE rn = 1\n\"\"\").show()",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell s.rn_where, line 1\n  ...\npyspark.errors.exceptions.captured.AnalysisException: [UNRESOLVED_COLUMN.WITH_SUGGESTION] A column, variable, or function parameter with name `rn` cannot be resolved. Did you mean one of the following? [`GlobalEventID`, `MentionDocTone`, `MentionIdentifier`, `MentionSourceName`]. SQLSTATE: 42703; line 6 pos 6;\n'Project ['MentionSourceName, 'MentionIdentifier, row_number() windowspecdefinition('MentionSourceName, 'MentionDocTone ASC NULLS FIRST, specifiedwindowframe(RowFrame, unboundedpreceding$(), currentrow$())) AS rn#1243]\n+- 'Filter ('rn = 1)\n   +- SubqueryAlias mentions\n      +- View (`mentions`, [GlobalEventID#626, MentionSourceName#627, MentionIdentifier#628, MentionDocTone#629])\n         +- Relation [GlobalEventID#626,MentionSourceName#627,MentionIdentifier#628,MentionDocTone#629] csv"
   },
   "s.ambig_sql": {
    "code": "spark.sql(\"\"\"\nSELECT GlobalEventID, MentionSourceName, EventRootCode\nFROM mentions m JOIN events e ON m.GlobalEventID = e.GlobalEventID\n\"\"\").show(3)",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell s.ambig_sql, line 1\n  ...\npyspark.errors.exceptions.captured.AnalysisException: [AMBIGUOUS_REFERENCE] Reference `GlobalEventID` is ambiguous, could be: [`e`.`GlobalEventID`, `m`.`GlobalEventID`]. SQLSTATE: 42704; line 2 pos 7"
   },
   "s.hint": {
    "code": "spark.sql(\"\"\"\nSELECT /*+ BROADCAST(e) */ COUNT(*) AS n\nFROM mentions m JOIN events e ON m.GlobalEventID = e.GlobalEventID\nWHERE e.Actor1Code = 'PHL' OR e.Actor2Code = 'PHL'\n\"\"\").show()",
    "out": "+---+\n|  n|\n+---+\n| 13|\n+---+\n\n",
    "err": null
   }
  };
  // @@REAL_END

  // ==========================================================================================
  // Small helpers
  // ==========================================================================================
  const PARTS = ['afternoon', 'evening', 'morning', 'night']; // the order orderBy('day_part') gives
  const objs = (t) => t.rows.map((r) => {
    const o = {};
    t.columns.forEach((c, i) => { o[c] = r[i]; });
    return o;
  });
  // Spark's ascending order with NULLs first (the default of orderBy / ORDER BY ... ASC).
  const cmpAsc = (a, b) => (a === b ? 0 : a === null ? -1 : b === null ? 1 : a < b ? -1 : 1);
  const texEsc = (s) => String(s)
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([#$%&_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
  const tx = (s) => (s === null || s === undefined ? '\\text{NULL}' : s === '' ? '\\text{(empty)}' : '\\text{' + texEsc(s) + '}');
  const mdTable = (cols, rows) => ['| ' + cols.join(' | ') + ' |', '|' + cols.map(() => ' --- ').join('|') + '|']
    .concat(rows.map((r) => '| ' + r.map((v) => (v === null ? 'NULL' : v === '' ? '*(empty)*' : String(v))).join(' | ') + ' |')).join('\n');
  const round2 = (x) => (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * 100 + 1e-9) / 100; // SQL ROUND(x, 2): half away from zero
  const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : null);
  const uniq = (a) => [...new Set(a)];
  const pick1 = (rng, arr) => arr[rng.int(0, arr.length - 1)];
  // Drop a misconception whose value equals (within 0.01) the answer it is keyed to, so it never grades a right answer.
  const distinctMis = (vars, list) => list.filter((m) => [].concat(m.for || []).every((f) => vars[f] === undefined || Math.abs(vars[f] - vars[m.var]) >= 0.01));

  // ==========================================================================================
  // 1. Day parts from the local hour
  // ==========================================================================================
  // F.substring('time', 12, 2).cast('int'): characters 12-13 of 'YYYY-MM-DD HH:MM:SS-05:00' (1-based).
  function localHour(time) { return time === null ? null : parseInt(time.slice(11, 13), 10); }
  // F.hour(F.to_timestamp('time')) with the session time zone UTC: the offset is applied first.
  function utcHour(time) {
    if (time === null) return null;
    const h = +time.slice(11, 13), m = +time.slice(14, 16);
    const off = time.slice(19);
    const sign = off[0] === '-' ? -1 : 1;
    const offMin = sign * (+off.slice(1, 3) * 60 + +off.slice(4, 6));
    const utcMin = (((h * 60 + m - offMin) % 1440) + 1440) % 1440;
    return Math.floor(utcMin / 60);
  }
  // The F.when chain. A NULL hour fails every test and falls through to otherwise (or NULL without it).
  function partOf(h, otherwise = true) {
    if (h !== null && h >= 6 && h < 12) return 'morning';
    if (h !== null && h >= 12 && h < 18) return 'afternoon';
    if (h !== null && h >= 18 && h < 22) return 'evening';
    return otherwise ? 'night' : null;
  }
  // regexp_extract(uri_path, '^/Archives/edgar/data/(\d+)/', 1) and regexp_extract(uri_path, '\.(\w+)$', 1):
  // the captured text, or '' (empty string, not NULL) when the pattern does not match.
  function extractCik(path) { const m = /^\/Archives\/edgar\/data\/(\d+)\//.exec(path); return m ? m[1] : ''; }
  function extractExt(path) { const m = /\.(\w+)$/.exec(path); return m ? m[1] : ''; }
  // substring_index(uri_path, '.', -1): everything after the last '.', or the whole text when there is no '.'.
  function substringIndexLast(path) { const i = path.lastIndexOf('.'); return i < 0 ? path : path.slice(i + 1); }

  // Every log row with what the lessons derive from it. keep = time not NULL and in the month.
  function prepLogs({ logs, month = '2025-03', mode = 'local', otherwise = true }) {
    return objs(logs).map((r, i) => {
      const keep = r.time !== null && r.time.startsWith(month);
      const hour = r.time === null ? null : mode === 'utc' ? utcHour(r.time) : localHour(r.time);
      const cikRaw = extractCik(r.uri_path), extRaw = extractExt(r.uri_path);
      return {
        n: i + 1, keep, time: r.time, uri: r.uri_path, size: r.size, ip: r.ip,
        hour, part: keep ? partOf(hour, otherwise) : null,
        cikRaw, extRaw, cik: cikRaw === '' ? null : cikRaw, ext: extRaw === '' ? null : extRaw,
      };
    });
  }
  const kept = (o) => prepLogs(o).filter((r) => r.keep);

  // groupBy('day_part').count().orderBy('day_part')
  function dayPartCounts({ logs, month = '2025-03', mode = 'local', otherwise = true }) {
    const rows = kept({ logs, month, mode, otherwise });
    const by = new Map();
    rows.forEach((r) => by.set(r.part, (by.get(r.part) || 0) + 1));
    const table = [...by.entries()].sort((a, b) => cmpAsc(a[0], b[0]));
    const count = (p) => by.get(p) || 0;
    return {
      rows: table, kept: rows.length,
      morning: count('morning'), afternoon: count('afternoon'), evening: count('evening'), night: count('night'),
      nullCount: count(null),
    };
  }

  // ==========================================================================================
  // 2. Aggregations per day part
  // ==========================================================================================
  // groupBy('day_part').agg(count('*'), countDistinct('cik'), sum('size'), avg('size')), after '' -> NULL.
  function groupAgg({ logs, month = '2025-03' }) {
    const rows = kept({ logs, month });
    const parts = uniq(rows.map((r) => r.part)).sort(cmpAsc);
    const table = parts.map((p) => {
      const g = rows.filter((r) => r.part === p);
      const ciks = uniq(g.map((r) => r.cik).filter((c) => c !== null));
      const bytes = g.reduce((s, r) => s + r.size, 0);
      return { part: p, requests: g.length, ciks: ciks.length, bytes, avg: bytes / g.length,
        withCik: g.filter((r) => r.cik !== null).length, withExt: g.filter((r) => r.ext !== null).length };
    });
    const by = {};
    table.forEach((t) => { by[t.part] = t; });
    return {
      rows: table.map((t) => [t.part, t.requests, t.ciks, t.bytes, t.avg]), by,
      total: rows.length, withCik: rows.filter((r) => r.cik !== null).length,
      withExt: rows.filter((r) => r.ext !== null).length, emptyCik: rows.filter((r) => r.cikRaw === '').length,
    };
  }

  // groupBy('day_part', col).count(), ordered day_part, count desc, value asc (NULLs first).
  function valueCounts({ logs, month = '2025-03', col = 'cik', dropNull = true }) {
    const rows = kept({ logs, month });
    const key = col === 'cik' ? 'cik' : 'ext';
    const by = new Map();
    rows.forEach((r) => {
      const v = r[key];
      if (dropNull && v === null) return;
      const k = r.part + '\u0000' + (v === null ? '\u0001' : v);
      if (!by.has(k)) by.set(k, { part: r.part, value: v, count: 0 });
      by.get(k).count++;
    });
    const list = [...by.values()].sort((a, b) => cmpAsc(a.part, b.part) || b.count - a.count || cmpAsc(a.value, b.value));
    return { list, rows: list.map((x) => [x.part, x.value, x.count]) };
  }

  // Window functions over the counts: row_number ordered by (count desc, value asc), rank and dense_rank by count desc.
  function rankCounts({ counts }) {
    const out = counts.map((c) => ({ ...c }));
    const parts = uniq(out.map((c) => c.part));
    parts.forEach((p) => {
      const g = out.filter((c) => c.part === p);
      const byTie = [...g].sort((a, b) => b.count - a.count || cmpAsc(a.value, b.value));
      byTie.forEach((c, i) => { c.rowNumber = i + 1; });
      const distinctCounts = uniq(g.map((c) => c.count)).sort((a, b) => b - a);
      g.forEach((c) => {
        c.rank = 1 + g.filter((d) => d.count > c.count).length;
        c.denseRank = 1 + distinctCounts.indexOf(c.count);
      });
    });
    return out;
  }
  function rankTable({ logs, month = '2025-03', col = 'cik', dropNull = true }) {
    const list = rankCounts({ counts: valueCounts({ logs, month, col, dropNull }).list });
    return { list, rows: list.map((c) => [c.part, c.value, c.count, c.rowNumber, c.rank, c.denseRank]) };
  }
  // Filter one of the three window columns == 1.
  function topPerGroup({ logs, month = '2025-03', col = 'cik', dropNull = true, method = 'row_number' }) {
    const list = rankTable({ logs, month, col, dropNull }).list;
    const field = method === 'rank' ? 'rank' : method === 'dense_rank' ? 'denseRank' : 'rowNumber';
    const top = list.filter((c) => c[field] === 1).sort((a, b) => cmpAsc(a.part, b.part) || cmpAsc(a.value, b.value));
    const by = {};
    top.forEach((c) => { (by[c.part] = by[c.part] || []).push(c.value); });
    return { rows: top.map((c) => [c.part, c.value, c.count, c[field]]), kept: top.length, by,
      morning: (by.morning || []).join(', '), evening: (by.evening || []).join(', ') };
  }
  // The values tied for the highest count per part: max_by may return any of them; mode(..., deterministic=True) the lowest.
  function tiesAtTop({ logs, month = '2025-03', col = 'cik' }) {
    const list = valueCounts({ logs, month, col, dropNull: true }).list;
    const parts = uniq(list.map((c) => c.part)).sort(cmpAsc);
    const rows = parts.map((p) => {
      const g = list.filter((c) => c.part === p);
      const n = Math.max(...g.map((c) => c.count));
      const tied = g.filter((c) => c.count === n).map((c) => c.value).sort(cmpAsc);
      return { part: p, n, tied, lowest: tied[0] };
    });
    return { rows, tiedParts: rows.filter((r) => r.tied.length > 1).map((r) => r.part) };
  }
  // The day-part summary: requests, top cik and top extension (row_number with the value as tie-break).
  function daySummary({ logs, month = '2025-03' }) {
    const agg = groupAgg({ logs, month });
    const cik = topPerGroup({ logs, month, col: 'cik' }).by;
    const ext = topPerGroup({ logs, month, col: 'ext' }).by;
    const rows = agg.rows.filter((r) => cik[r[0]] && ext[r[0]]).map((r) => [r[0], r[1], cik[r[0]][0], ext[r[0]][0]]);
    return { rows };
  }

  // ==========================================================================================
  // 3. Joins on GDELT-shaped tables
  // ==========================================================================================
  const evObjs = (events) => objs(events);
  const mnObjs = (mentions) => objs(mentions);
  function actorEvents({ events, actor = 'PHL' }) {
    const rows = evObjs(events).filter((e) => e.Actor1Code === actor || e.Actor2Code === actor);
    return { rows: rows.map((e) => [e.GlobalEventID, e.Actor1Code, e.Actor2Code, e.EventRootCode]), ids: rows.map((e) => e.GlobalEventID), count: rows.length };
  }
  // how: inner (with the actor's events), left (with all events), left_semi (actor events, left columns only)
  function joinMentions({ mentions, events, actor = 'PHL', how = 'inner' }) {
    const ev = evObjs(events);
    const right = how === 'left' ? ev : ev.filter((e) => e.Actor1Code === actor || e.Actor2Code === actor);
    const out = [];
    mnObjs(mentions).forEach((m, i) => {
      const hits = right.filter((e) => e.GlobalEventID === m.GlobalEventID);
      if (how === 'left_semi') { if (hits.length) out.push({ i: i + 1, ...m }); return; }
      if (!hits.length) {
        if (how === 'left') out.push({ i: i + 1, ...m, Actor1Code: null, Actor2Code: null, EventRootCode: null });
        return;
      }
      hits.forEach((e) => out.push({ i: i + 1, ...m, Actor1Code: e.Actor1Code, Actor2Code: e.Actor2Code, EventRootCode: e.EventRootCode }));
    });
    return { rows: out, count: out.length };
  }
  // left join, then filter(EventRootCode != code): NULL != '04' is NULL, so unmatched rows are dropped too.
  // keepNull: the fixed filter (F.col(...) != code) | F.col(...).isNull(); kept = rows of the chosen filter.
  function leftFilter({ mentions, events, code = '04', keepNull = false }) {
    const left = joinMentions({ mentions, events, how: 'left' }).rows;
    const kept2 = left.filter((r) => r.EventRootCode !== null && r.EventRootCode !== code);
    const keptIfNullKept = left.filter((r) => r.EventRootCode !== code);
    return { before: left.length, after: kept2.length, nullRows: left.filter((r) => r.EventRootCode === null).length,
      naiveAfter: keptIfNullKept.length, kept: keepNull ? keptIfNullKept.length : kept2.length, text: left.length + ' ' + kept2.length };
  }
  // Per source after the inner join: mention rows, distinct articles, the plain average over rows,
  // the average of per-article tones, and the share of articles with tone < 0.
  function sourceStats({ mentions, events, actor = 'PHL' }) {
    const rows = joinMentions({ mentions, events, actor, how: 'inner' }).rows;
    const sources = uniq(rows.map((r) => r.MentionSourceName));
    const list = sources.map((s) => {
      const g = rows.filter((r) => r.MentionSourceName === s);
      const arts = uniq(g.map((r) => r.MentionIdentifier));
      const tones = arts.map((a) => mean(g.filter((r) => r.MentionIdentifier === a).map((r) => r.MentionDocTone)));
      return { source: s, mentions: g.length, articles: arts.length, naive: mean(g.map((r) => r.MentionDocTone)),
        tone: mean(tones), neg: tones.filter((t) => t < 0).length / tones.length, tones, artIds: arts };
    });
    const byArticles = [...list].sort((a, b) => b.articles - a.articles || cmpAsc(a.source, b.source));
    const by = {};
    list.forEach((x) => { by[x.source] = x; });
    return { list: byArticles, by };
  }
  // (source, EventRootCode) -> COUNT(DISTINCT article), and the top code per source by ROW_NUMBER.
  function rootCounts({ mentions, events, actor = 'PHL', cameo = null }) {
    const rows = joinMentions({ mentions, events, actor, how: 'inner' }).rows;
    const by = new Map();
    rows.forEach((r) => {
      const k = r.MentionSourceName + '\u0000' + r.EventRootCode;
      if (!by.has(k)) by.set(k, { source: r.MentionSourceName, code: r.EventRootCode, arts: new Set() });
      by.get(k).arts.add(r.MentionIdentifier);
    });
    const list = [...by.values()].map((x) => ({ source: x.source, code: x.code, n: x.arts.size }))
      .sort((a, b) => cmpAsc(a.source, b.source) || b.n - a.n || cmpAsc(a.code, b.code));
    const names = {};
    if (cameo) objs(cameo).forEach((c) => { names[c.code] = c.name; });
    const top = uniq(list.map((x) => x.source)).map((s) => list.find((x) => x.source === s))
      .map((x) => ({ ...x, name: names[x.code] === undefined ? null : names[x.code] }));
    return { list, top, rows: list.map((x) => [x.source, x.code, x.n]), topRows: top.map((x) => [x.source, x.code, x.name, x.n]) };
  }

  // ==========================================================================================
  // 4. Checking the engine above against the real show() tables
  // ==========================================================================================
  // The first table in a cell's printed output, as arrays of cell strings.
  function parseShow(text) {
    const lines = String(text).split('\n');
    const start = lines.findIndex((l) => l.startsWith('+-'));
    if (start < 0) return null;
    const out = [];
    for (let i = start; i < lines.length; i++) {
      const l = lines[i];
      if (l.startsWith('+-')) { if (out.length && i > start + 2 && !lines[i + 1]?.startsWith('|')) break; continue; }
      if (!l.startsWith('|')) break;
      out.push(l.slice(1, -1).split('|').map((c) => c.trim()));
    }
    return { header: out[0], rows: out.slice(1) };
  }
  // show() cuts a value longer than 20 characters to 17 + '...' (truncate=True, the default).
  function cellMatches(cell, v) {
    if (v === null) return cell === 'NULL';
    if (typeof v === 'number') return Math.abs(parseFloat(cell) - v) < 1e-9;
    const s = String(v);
    if (cell === s) return true;
    return s.length > 20 && cell === s.slice(0, 17) + '...';
  }
  function tableMatches(text, expected) {
    const t = parseShow(text);
    if (!t) return { same: false, why: 'no table' };
    if (t.rows.length !== expected.length) return { same: false, why: `rows ${t.rows.length} vs ${expected.length}` };
    for (let i = 0; i < expected.length; i++) {
      if (t.rows[i].length !== expected[i].length) return { same: false, why: 'width at row ' + (i + 1) };
      for (let j = 0; j < expected[i].length; j++) {
        if (!cellMatches(t.rows[i][j], expected[i][j])) return { same: false, why: `row ${i + 1} col ${j + 1}: ${t.rows[i][j]} vs ${expected[i][j]}` };
      }
    }
    return { same: true, why: '' };
  }

  // ==========================================================================================
  // 5. Real cells for display
  // ==========================================================================================
  const realEntry = (k) => { const e = REAL[k]; if (!e) throw new Error('REAL has no entry ' + k); return e; };
  const fence = (s) => '```text\n' + String(s).replace(/\n+$/, '') + '\n```';
  function finalLine(err) {
    const ls = String(err).split('\n');
    const i = ls.findIndex((l, j) => j > 0 && !/^\s/.test(l));
    return i < 0 ? ls[ls.length - 1] : ls[i];
  }
  // Any REAL entry as a notebook cell: the code, the printed output (```text block) and, for an error, its class.
  function realCell({ key }) {
    const e = realEntry(key);
    const text = (e.out || '') + (e.err || '');
    const fl = e.err ? finalLine(e.err) : null;
    const m = fl ? /\[([A-Z_.]+)\]/.exec(fl) : null;
    return { key, code: e.code, out: fence(text), ok: !e.err, printed: e.out.replace(/\n+$/, ''), final: fl, errorClass: m ? m[1] : null };
  }
  function realCells({ keys }) {
    return { md: keys.map((k) => {
      const e = realEntry(k);
      const text = ((e.out || '') + (e.err || '')).replace(/\n+$/, '');
      return '```python\n' + e.code + '\n```' + (text ? '\n' + fence(text) : '');
    }).join('\n\n') };
  }
  // explain() prints a long physical plan; keep the join line and the line that moves data (real lines, excerpted).
  function planExcerpt({ key }) {
    const e = realEntry(key);
    const lines = e.out.split('\n').filter((l) => /Join|Exchange|Physical Plan/.test(l))
      .map((l) => l.replace(/\[plan_id=\d+\]/, '').replace(/\s+$/, ''));
    const joinLine = lines.find((l) => /Join/.test(l)) || '';
    const kind = /BroadcastHashJoin/.test(joinLine) ? 'BroadcastHashJoin' : /SortMergeJoin/.test(joinLine) ? 'SortMergeJoin' : 'other';
    return { code: e.code, out: fence(lines.join('\n') + '\n(excerpt: only the join and data-movement lines of the real plan)'), kind,
      exchanges: lines.filter((l) => /Exchange hashpartitioning/.test(l)).length };
  }

  // ==========================================================================================
  // 6. realCheck: every learner-visible table that the engine can rebuild
  // ==========================================================================================
  // The checks need the datasets; examples pass them in.
  function realCheck({ key, logs, mentions, events, cameo }) {
    const out = realEntry(key).out;
    const L = { logs };
    let exp;
    switch (key) {
      case 'e.count': return { same: out.trim() === String(objs(logs).length) };
      case 'e.filter': return { same: out.trim() === String(kept(L).length) };
      case 'e.daypart': exp = dayPartCounts(L).rows; break;
      case 'e.daypart_utc': exp = dayPartCounts({ logs, mode: 'utc' }).rows; break;
      case 'e.no_otherwise': exp = dayPartCounts({ logs, otherwise: false }).rows; break;
      case 'e.hours': {
        exp = prepLogs(L).slice(0, 6).map((r) => [r.time, localHour(r.time), utcHour(r.time)]);
        break;
      }
      case 'e.extract': exp = kept(L).slice(0, 8).map((r) => [r.part, r.size, r.cikRaw, r.extRaw]); break;
      case 'e.empty': { const g = groupAgg(L); exp = [[g.emptyCik, 0]]; break; }
      case 'e.nullify': { const g = groupAgg(L); exp = [[g.total, g.withCik, g.withExt]]; break; }
      case 'e.subidx': exp = uniq(kept(L).map((r) => substringIndexLast(r.uri))).sort(cmpAsc).map((v) => [v]); break;
      case 'e.agg': exp = groupAgg(L).rows; break;
      case 'e.agg_noalias': exp = groupAgg(L).rows.map((r) => [r[0], r[2], r[4]]); break;
      case 'e.pairs_all': exp = valueCounts({ logs, dropNull: false }).rows; break;
      case 'e.rownum_null': exp = topPerGroup({ logs, dropNull: false }).rows; break;
      case 'e.rownum': exp = topPerGroup(L).rows; break;
      case 'e.ranks': exp = rankTable(L).rows; break;
      case 'e.rank1': exp = topPerGroup({ logs, method: 'rank' }).rows; break;
      case 'e.mode': exp = tiesAtTop(L).rows.map((r) => [r.part, r.lowest, r.lowest]); break;
      case 'e.maxby': {
        const t = parseShow(out); const ties = tiesAtTop(L).rows;
        const ok = t.rows.length === ties.length && t.rows.every((row, i) => row[0] === ties[i].part && ties[i].tied.includes(row[1]) && +row[2] === ties[i].n);
        return { same: ok, why: ok ? '' : 'max_by row outside the tied set' };
      }
      case 'e.summary': exp = daySummary(L).rows; break;
      case 'e.ext_counts': exp = valueCounts({ logs, col: 'ext' }).rows; break;
      case 'g.read': return { same: out.trim() === objs(mentions).length + ' ' + objs(events).length };
      case 'g.phl': exp = actorEvents({ events }).rows; break;
      case 'g.inner': {
        const rows = joinMentions({ mentions, events }).rows
          .sort((a, b) => cmpAsc(a.MentionSourceName, b.MentionSourceName) || cmpAsc(a.MentionIdentifier, b.MentionIdentifier) || a.GlobalEventID - b.GlobalEventID);
        if (out.split('\n')[0].trim() !== String(rows.length)) return { same: false, why: 'count' };
        exp = rows.map((r) => [r.MentionSourceName, r.MentionIdentifier, r.GlobalEventID, r.EventRootCode]);
        break;
      }
      case 'g.left': {
        const rows = joinMentions({ mentions, events, how: 'left' }).rows;
        if (out.split('\n')[0].trim() !== String(rows.length)) return { same: false, why: 'count' };
        exp = rows.filter((r) => r.EventRootCode === null).map((r) => [r.GlobalEventID, r.MentionSourceName, r.MentionIdentifier, r.MentionDocTone, null, null, null]);
        break;
      }
      case 'g.left_filter': return { same: out.trim() === leftFilter({ mentions, events }).text };
      case 'g.semi': return { same: out.trim().startsWith(joinMentions({ mentions, events, how: 'left_semi' }).count + ' [') };
      case 'g.dup': {
        const semi = joinMentions({ mentions, events, how: 'left_semi' }).count;
        const inner = joinMentions({ mentions, events }).count + joinMentions({ mentions, events }).rows.filter((r) => r.GlobalEventID === 1001).length;
        return { same: out.trim() === inner + ' ' + semi };
      }
      case 'g.cameo': {
        const names = {}; objs(cameo).forEach((c) => { names[c.code] = c.name; });
        exp = actorEvents({ events }).rows.map((r) => [r[0], r[3], names[r[3]] ? r[3] : null, names[r[3]] || null]);
        break;
      }
      case 'g.count_vs_distinct': exp = sourceStats({ mentions, events }).list.map((x) => [x.source, x.mentions, x.articles]); break;
      case 'g.tone_naive': exp = [...sourceStats({ mentions, events }).list].sort((a, b) => cmpAsc(a.source, b.source)).map((x) => [x.source, x.naive]); break;
      case 'g.tone_articles': exp = sourceStats({ mentions, events }).list.map((x) => [x.source, x.articles, x.tone, x.neg]); break;
      case 's.cte': exp = sourceStats({ mentions, events }).list.slice(0, 3).map((x) => [x.source, x.articles, round2(x.tone), round2(x.neg)]); break;
      case 's.having': {
        const all = mnObjs(mentions);
        const srcs = uniq(all.map((m) => m.MentionSourceName));
        exp = srcs.map((s) => [s, uniq(all.filter((m) => m.MentionSourceName === s).map((m) => m.MentionIdentifier)).length])
          .filter((r) => r[1] >= 3).sort((a, b) => b[1] - a[1] || cmpAsc(a[0], b[0]));
        break;
      }
      case 's.counts': exp = rootCounts({ mentions, events }).rows; break;
      case 's.rownum': exp = rootCounts({ mentions, events, cameo }).topRows; break;
      case 's.hint': exp = [[joinMentions({ mentions, events }).count]]; break;
      default: throw new Error('no check for ' + key);
    }
    return tableMatches(out, exp);
  }

  // ==========================================================================================
  // 7. Worksheets (Matrix props) and walks (StepPlayer traces) for the count-along scenes
  // ==========================================================================================
  const shortTime = (t) => (t === null ? null : t.slice(5));
  const shortPath = (p) => p.replace('/Archives/edgar/data/', 'data/').replace(/\/0{3}\d{15}\//, '/…/');

  // Every file row: time, the hour used, and the day part (or "dropped") for rows up to upTo.
  function logSheet({ logs, upTo = 0, mode = 'local' }) {
    const rows = prepLogs({ logs, mode });
    const tally = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    const values = rows.map((r, i) => {
      const done = i < upTo;
      if (done && r.keep) tally[r.part]++;
      return [tx(shortTime(r.time)), done && r.keep ? r.hour : '', done ? (r.keep ? tx(r.part) : '\\text{(dropped)}') : ''];
    });
    return { rows: rows.map((r) => String(r.n)), cols: ['time', mode === 'utc' ? 'utc_hour' : 'local_hour', 'day_part'], values, tally,
      ...tally, filled: Math.min(upTo, rows.length) };
  }
  // roles: sheet (Matrix of logSheet). One step per file row.
  function logWalk({ logs, mode = 'local' }) {
    const rows = prepLogs({ logs, mode });
    const tally = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    const trace = [{ label: 'Each row: read the hour, then pick the first rule that holds.', ops: [{ role: 'sheet', cmd: 'clear' }], patch: { logUpTo: 0 } }];
    rows.forEach((r, i) => {
      let label;
      if (r.time === null) label = `Row ${r.n}: no time → filtered out.`;
      else if (!r.keep) label = `Row ${r.n}: ${r.time.slice(0, 7)}, not March → filtered out.`;
      else {
        tally[r.part]++;
        label = `Row ${r.n}: hour $${r.hour}$ → **${r.part}** (${r.part} so far: ${tally[r.part]}).`;
      }
      trace.push({ label, vars: { row: r.n, hour: r.keep ? r.hour : null, day_part: r.keep ? r.part : null },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + r.n, tone: r.keep ? 'accent' : 'muted' } }], patch: { logUpTo: i + 1 } });
    });
    return { trace, steps: trace.length - 1, ...tally };
  }

  // The kept rows' paths and what the two regular expressions pull out of them.
  function pathSheet({ logs, upTo = 0, nullify = false }) {
    const rows = kept({ logs });
    const show = (raw) => (nullify && raw === '' ? '\\text{NULL}' : tx(raw));
    const values = rows.map((r, i) => [tx(shortPath(r.uri)), i < upTo ? show(r.cikRaw) : '', i < upTo ? show(r.extRaw) : '']);
    const done = rows.slice(0, upTo);
    return { rows: rows.map((r) => String(r.n)), cols: ['uri_path', 'cik', 'extension'], values,
      emptyCik: done.filter((r) => r.cikRaw === '').length, emptyExt: done.filter((r) => r.extRaw === '').length, filled: done.length };
  }
  // roles: sheet (Matrix of pathSheet). One step per kept row.
  function pathWalk({ logs }) {
    const rows = kept({ logs });
    let emptyCik = 0;
    const trace = [{ label: 'Each path: try both patterns. No match gives empty text.', ops: [{ role: 'sheet', cmd: 'clear' }], patch: { pathUpTo: 0 } }];
    rows.forEach((r, i) => {
      if (r.cikRaw === '') emptyCik++;
      const c = r.cikRaw === '' ? 'no company id (empty)' : 'cik ' + r.cikRaw;
      const e = r.extRaw === '' ? 'no extension (empty)' : 'extension ' + r.extRaw;
      trace.push({ label: `Row ${r.n}: ${c}; ${e}.`, vars: { row: r.n, cik: r.cikRaw, extension: r.extRaw, empty_so_far: emptyCik },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + r.n, tone: r.cikRaw === '' ? 'warn' : 'accent' } }], patch: { pathUpTo: i + 1 } });
    });
    return { trace, steps: trace.length - 1, emptyCik };
  }

  // Running totals per day part over the kept rows; the first avgUpTo averages (in PARTS order) are shown
  // once every row is in, one per walk step.
  function aggSheet({ logs, upTo = 0, avgUpTo = 0 }) {
    const rows = kept({ logs });
    const done = rows.slice(0, upTo);
    const all = upTo >= rows.length;
    const values = PARTS.map((p, j) => {
      const g = done.filter((r) => r.part === p);
      const ciks = uniq(g.map((r) => r.cik).filter((c) => c !== null));
      const bytes = g.reduce((s, r) => s + r.size, 0);
      return [g.length, bytes, ciks.length ? tx(ciks.join(', ')) : '', all && j < avgUpTo && g.length ? bytes / g.length : ''];
    });
    return { rows: PARTS, cols: ['requests', 'bytes', 'distinct ciks', 'avg_size'], values, filled: done.length, all };
  }
  // roles: sheet (Matrix of aggSheet). One step per kept row, then one per average.
  function aggWalk({ logs }) {
    const rows = kept({ logs });
    const acc = {};
    PARTS.forEach((p) => { acc[p] = { n: 0, bytes: 0, ciks: new Set() }; });
    const trace = [{ label: 'Drop each row into its day part and update that part only.', ops: [{ role: 'sheet', cmd: 'clear' }], patch: { aggUpTo: 0, aggAvg: 0 } }];
    rows.forEach((r, i) => {
      const a = acc[r.part];
      a.n++; a.bytes += r.size;
      const isNew = r.cik !== null && !a.ciks.has(r.cik);
      if (r.cik !== null) a.ciks.add(r.cik);
      const c = r.cik === null ? 'cik NULL, not counted' : isNew ? `new cik ${r.cik}` : `cik ${r.cik} again`;
      trace.push({ label: `Row ${r.n} → ${r.part}: count $${a.n}$, bytes $${a.bytes}$; ${c}.`,
        vars: { row: r.n, day_part: r.part, size: r.size, requests: a.n, bytes: a.bytes, ciks: a.ciks.size },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + r.part } }], patch: { aggUpTo: i + 1, aggAvg: 0 } });
    });
    PARTS.forEach((p, j) => {
      const a = acc[p];
      if (!a.n) return;
      trace.push({ label: `${p}: avg_size $= ${a.bytes} / ${a.n} = ${a.bytes / a.n}$.`, vars: { day_part: p, avg_size: a.bytes / a.n },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'cell:' + p + ',avg_size', tone: 'good' } }], patch: { aggUpTo: rows.length, aggAvg: j + 1 } });
    });
    return { trace, steps: trace.length - 1, morningAvg: acc.morning.bytes / acc.morning.n };
  }

  // The (day_part, cik) counts with the window columns filled for rows up to upTo.
  function rankSheet({ logs, upTo = 0, dropNull = true, cols = ['row_number', 'rank', 'dense_rank'] }) {
    const list = rankCounts({ counts: valueCounts({ logs, dropNull }).list });
    const field = { row_number: 'rowNumber', rank: 'rank', dense_rank: 'denseRank' };
    const values = list.map((c, i) => [tx(c.part), tx(c.value), c.count, ...cols.map((k) => (i < upTo ? c[field[k]] : ''))]);
    return { rows: list.map((c, i) => String(i + 1)), cols: ['day_part', 'cik', 'count', ...cols], values, n: list.length };
  }
  // roles: sheet (Matrix of rankSheet). One step per counts row.
  function rankWalk({ logs, dropNull = true }) {
    const list = rankCounts({ counts: valueCounts({ logs, dropNull }).list });
    const trace = [{ label: 'Each day part is its own window. Number its rows from the top.', ops: [{ role: 'sheet', cmd: 'clear' }], patch: { rankUpTo: 0 } }];
    list.forEach((c, i) => {
      const prev = list[i - 1];
      const tie = prev && prev.part === c.part && prev.count === c.count;
      const note = i === 0 || prev.part !== c.part ? 'new window, start at 1' : tie ? 'tie: rank repeats, row_number moves on' : 'lower count';
      trace.push({ label: `${c.part}, ${c.value === null ? 'NULL' : c.value} ($${c.count}$): ${note}. rn $${c.rowNumber}$, rank $${c.rank}$, dense $${c.denseRank}$.`,
        vars: { day_part: c.part, cik: c.value, count: c.count, row_number: c.rowNumber, rank: c.rank, dense_rank: c.denseRank },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: c.rowNumber === 1 ? 'good' : 'accent' } }], patch: { rankUpTo: i + 1 } });
    });
    return { trace, steps: trace.length - 1 };
  }

  // Mentions, each checked against the actor's events (inner) or all events (left).
  function joinSheet({ mentions, events, actor = 'PHL', upTo = 0, how = 'inner' }) {
    const ev = evObjs(events);
    const right = how === 'left' ? ev : ev.filter((e) => e.Actor1Code === actor || e.Actor2Code === actor);
    const ms = mnObjs(mentions);
    const tally = {};
    const values = ms.map((m, i) => {
      const hit = right.find((e) => e.GlobalEventID === m.GlobalEventID);
      const done = i < upTo;
      if (done && hit) tally[m.MentionSourceName] = (tally[m.MentionSourceName] || 0) + 1;
      const art = m.MentionIdentifier.replace('https://', '');
      return [tx(m.MentionSourceName.replace('.example', '')), tx(art.slice(art.indexOf('/'))), m.GlobalEventID,
        done ? (hit ? tx(hit.EventRootCode) : how === 'left' ? '\\text{NULL}' : '\\text{(no match)}') : ''];
    });
    const done = ms.slice(0, upTo);
    const matched = done.filter((m) => right.some((e) => e.GlobalEventID === m.GlobalEventID)).length;
    return { rows: ms.map((m, i) => String(i + 1)), cols: ['source', 'article', 'event', 'EventRootCode'], values, matched, filled: done.length, tally };
  }
  // roles: sheet (Matrix of joinSheet). One step per mention row.
  function joinWalk({ mentions, events, actor = 'PHL' }) {
    const right = evObjs(events).filter((e) => e.Actor1Code === actor || e.Actor2Code === actor);
    const ids = right.map((e) => e.GlobalEventID);
    let matched = 0;
    const trace = [{ label: `Keep a mention only if its event is one of the ${ids.length} ${actor} events.`, ops: [{ role: 'sheet', cmd: 'clear' }], patch: { joinUpTo: 0 } }];
    mnObjs(mentions).forEach((m, i) => {
      const hit = ids.includes(m.GlobalEventID);
      if (hit) matched++;
      trace.push({ label: `Mention ${i + 1}: event ${m.GlobalEventID} ${hit ? 'is a match → kept' : 'has no match → gone'} (kept so far: ${matched}).`,
        vars: { mention: i + 1, event: m.GlobalEventID, kept: matched },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: hit ? 'good' : 'bad' } }], patch: { joinUpTo: i + 1 } });
    });
    return { trace, steps: trace.length - 1, matched };
  }
  // The scene views of the lesson tables.
  function tableView({ table, cols = null, rowLabels = null }) {
    const o = objs(table);
    const use = cols || table.columns;
    return { rows: rowLabels || o.map((r, i) => String(i + 1)), cols: use, values: o.map((r) => use.map((c) => (typeof r[c] === 'number' ? r[c] : tx(r[c])))) };
  }

  // ==========================================================================================
  // 8. Math & Code traces (roles: table = the section's live Matrix, code, formula)
  // ==========================================================================================
  function dayPartTrace({ logs }) {
    const rows = prepLogs({ logs });
    const trace = [{ label: 'Keep rows with a time in March 2025.', code: 'filter', math: 'filter', ops: [{ role: 'table', cmd: 'clear' }] }];
    const tally = { morning: 0, afternoon: 0, evening: 0, night: 0 };
    rows.forEach((r) => {
      if (!r.keep) {
        trace.push({ label: `Row ${r.n}: ${r.time === null ? 'no time' : r.time.slice(0, 7) + ', not March'} → dropped by the filter.`, code: 'filter', math: 'filter', vars: { row: r.n },
          ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + r.n, tone: 'muted' } }, { role: 'table', cmd: 'fill', args: { cell: r.n + ',day_part', value: '\\text{(dropped)}' } }] });
        return;
      }
      trace.push({ label: `Row ${r.n}: characters 12–13 of the time give hour $${r.hour}$.`, code: 'hour', math: 'hour', vars: { row: r.n, hour: r.hour },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + r.n } }, { role: 'table', cmd: 'fill', args: { cell: r.n + ',local_hour', value: r.hour } }] });
      tally[r.part]++;
      trace.push({ label: `Hour $${r.hour}$: the first rule that holds says **${r.part}**.`, code: 'when', math: 'when', vars: { row: r.n, hour: r.hour, day_part: r.part },
        ops: [{ role: 'table', cmd: 'fill', args: { cell: r.n + ',day_part', value: tx(r.part) } }] });
    });
    trace.push({ label: `Group and count: afternoon ${tally.afternoon}, evening ${tally.evening}, morning ${tally.morning}, night ${tally.night}.`,
      code: 'group', math: 'group', vars: { ...tally } });
    return { trace, ...tally };
  }
  function extractTrace({ logs }) {
    const rows = kept({ logs });
    const trace = [{ label: 'Two patterns run on every path.', code: 'cik', math: 'cik', ops: [{ role: 'table', cmd: 'clear' }] }];
    rows.forEach((r) => {
      trace.push({ label: `Row ${r.n}: the digits after data/ → ${r.cikRaw === '' ? 'no match, empty text' : r.cikRaw}.`, code: 'cik', math: 'cik', vars: { row: r.n, cik: r.cikRaw },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + r.n } }, { role: 'table', cmd: 'fill', args: { cell: r.n + ',cik', value: tx(r.cikRaw) } }] });
      trace.push({ label: `Letters after the last dot → ${r.extRaw === '' ? 'no match, empty text' : r.extRaw}.`, code: 'ext', math: 'ext', vars: { row: r.n, extension: r.extRaw },
        ops: [{ role: 'table', cmd: 'fill', args: { cell: r.n + ',extension', value: tx(r.extRaw) } }] });
    });
    const g = groupAgg({ logs });
    trace.push({ label: `replace('', None): ${g.total - g.withCik} empty ciks and ${g.total - g.withExt} empty extensions become NULL.`, code: 'nullify', math: 'nullify',
      vars: { with_cik: g.withCik, with_ext: g.withExt } });
    return { trace };
  }
  function aggTrace({ logs }) {
    const t = aggWalk({ logs }).trace.slice(1);
    const trace = [{ label: 'One pass over the rows; each part keeps its own totals.', code: 'group', math: 'group', ops: [{ role: 'table', cmd: 'clear' }] }];
    t.forEach((s) => {
      const isAvg = /avg_size/.test(s.label);
      const op = s.ops[0];
      trace.push({ label: s.label, code: isAvg ? 'avg' : 'sums', math: isAvg ? 'avg' : 'sums', vars: s.vars,
        ops: [{ role: 'table', cmd: 'highlight', args: op.args }].concat(isAvg ? [{ role: 'table', cmd: 'fill', args: { cell: s.vars.day_part + ',avg_size', value: s.vars.avg_size } }] : []) });
    });
    return { trace };
  }
  function windowTrace({ logs }) {
    const list = rankCounts({ counts: valueCounts({ logs }).list });
    const trace = [{ label: 'Count each (day_part, cik) pair first.', code: 'counts', math: 'counts', ops: [{ role: 'table', cmd: 'clear' }] }];
    list.forEach((c, i) => {
      trace.push({ label: `${c.part}, ${c.value}: count ${c.count} → row_number $${c.rowNumber}$${c.rowNumber === 1 ? ', kept' : ''}.`,
        code: c.rowNumber === 1 ? 'keep' : 'rn', math: c.rowNumber === 1 ? 'keep' : 'rn', vars: { day_part: c.part, cik: c.value, count: c.count, rn: c.rowNumber },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: c.rowNumber === 1 ? 'good' : 'accent' } },
          { role: 'table', cmd: 'fill', args: { cell: (i + 1) + ',row_number', value: c.rowNumber } }] });
    });
    return { trace };
  }
  function rankTrace({ logs }) {
    const list = rankCounts({ counts: valueCounts({ logs }).list });
    const trace = [{ label: 'Three numbering rules over the same windows.', code: 'rank', math: 'rank', ops: [{ role: 'table', cmd: 'clear' }] }];
    list.forEach((c, i) => {
      trace.push({ label: `${c.part}, ${c.value}: rank $${c.rank}$ (rows above with more: $${c.rank - 1}$).`, code: 'rank', math: 'rank', vars: { cik: c.value, count: c.count, rank: c.rank },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + (i + 1) } }, { role: 'table', cmd: 'fill', args: { cell: (i + 1) + ',rank', value: c.rank } }] });
      trace.push({ label: `dense_rank $${c.denseRank}$: counts above it, without gaps.`, code: 'dense', math: 'dense', vars: { cik: c.value, count: c.count, dense_rank: c.denseRank },
        ops: [{ role: 'table', cmd: 'fill', args: { cell: (i + 1) + ',dense_rank', value: c.denseRank } }] });
    });
    return { trace };
  }
  function joinTrace({ mentions, events }) {
    const w = joinWalk({ mentions, events }).trace.slice(1);
    const trace = [{ label: 'Filter the events to PHL, then match each mention on GlobalEventID.', code: 'phl', math: 'phl', ops: [{ role: 'table', cmd: 'clear' }] }];
    const ms = mnObjs(mentions);
    w.forEach((s, i) => {
      const hit = /match → kept/.test(s.label);
      const ev = evObjs(events).find((e) => e.GlobalEventID === ms[i].GlobalEventID);
      trace.push({ label: s.label, code: 'join', math: 'join', vars: s.vars,
        ops: [{ ...s.ops[0], role: 'table' }, { role: 'table', cmd: 'fill', args: { cell: (i + 1) + ',EventRootCode', value: hit ? tx(ev.EventRootCode) : '\\text{(no match)}' } }] });
    });
    sourceStats({ mentions, events }).list.forEach((x) => {
      trace.push({ label: `${x.source}: ${x.mentions} rows, ${x.articles} different articles.`, code: 'distinct', math: 'distinct', vars: { source: x.source, mentions: x.mentions, articles: x.articles } });
    });
    return { trace };
  }
  function keysTrace({ events, cameo }) {
    const names = {}; objs(cameo).forEach((c) => { names[c.code] = c.name; });
    const ph = actorEvents({ events }).rows;
    const trace = [{ label: 'Left side: the PHL events. Right side: cameo, keyed by code.', code: 'cond', math: 'cond', ops: [{ role: 'table', cmd: 'clear' }] }];
    ph.forEach((r, i) => {
      trace.push({ label: `Event ${r[0]}: EventRootCode ${r[3]} equals code ${r[3]} → ${names[r[3]]}.`, code: 'cond', math: 'cond', vars: { event: r[0], EventRootCode: r[3], code: r[3] },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + (i + 1) } }, { role: 'table', cmd: 'fill', args: { cell: (i + 1) + ',name', value: tx(names[r[3]]) } }] });
    });
    trace.push({ label: 'Both key columns stay in the result: EventRootCode and code.', code: 'both', math: 'both', vars: { columns: 4 } });
    return { trace };
  }
  function sqlTrace({ mentions, events }) {
    const ids = actorEvents({ events }).ids;
    const st = sourceStats({ mentions, events });
    const trace = [{ label: `actor_events: ${ids.length} event ids.`, code: 'cte1', math: 'cte1', vars: { ids: ids.join(', ') }, ops: [{ role: 'table', cmd: 'clear' }] }];
    st.list.forEach((x) => {
      x.artIds.forEach((a, j) => {
        trace.push({ label: `articles: ${a.replace('https://', '')} → tone $${x.tones[j]}$.`, code: 'cte2', math: 'cte2', vars: { source: x.source, tone: x.tones[j] } });
      });
    });
    st.list.forEach((x, i) => {
      trace.push({ label: `${x.source}: ${x.articles} articles, average tone $${round2(x.tone)}$ (rounded).`, code: 'final', math: 'final',
        vars: { source: x.source, Articles: x.articles, avg: round2(x.tone) },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: i < 3 ? 'good' : 'muted' } }] });
    });
    trace.push({ label: 'ORDER BY Articles DESC, then LIMIT 3 keeps the first three sources.', code: 'limit', math: 'limit', vars: { kept: Math.min(3, st.list.length) } });
    return { trace };
  }
  // The kept requests after extraction: day part, cik (NULL after replace) and size.
  function idsView({ logs }) {
    const rows = kept({ logs });
    return { rows: rows.map((r) => String(r.n)), cols: ['day_part', 'cik', 'size'], values: rows.map((r) => [tx(r.part), tx(r.cik), r.size]) };
  }
  // One source's rows after the inner join with the PHL events: article, event and tone.
  function sourceRows({ mentions, events, source }) {
    const rows = joinMentions({ mentions, events }).rows.filter((r) => r.MentionSourceName === source);
    return { rows: rows.map((r) => String(r.i)), cols: ['article', 'event', 'MentionDocTone'],
      values: rows.map((r) => [tx(r.MentionIdentifier.replace('https://', '')), r.GlobalEventID, r.MentionDocTone]), n: rows.length };
  }
  // The PHL events with an empty name column, filled by keysTrace (live widget for the join-keys section).
  function keysSheet({ events }) {
    const ph = actorEvents({ events }).rows;
    return { rows: ph.map((r, i) => String(i + 1)), cols: ['GlobalEventID', 'EventRootCode', 'name'], values: ph.map((r) => [r[0], tx(r[3]), '']) };
  }
  // Per-source table (live widget for the SQL section).
  function sourceTable({ mentions, events }) {
    const st = sourceStats({ mentions, events }).list;
    return { rows: st.map((x, i) => String(i + 1)), cols: ['source', 'Articles', 'avg tone', 'neg share'],
      values: st.map((x) => [tx(x.source), x.articles, round2(x.tone), round2(x.neg)]) };
  }

  // ==========================================================================================
  // 9. GENERATORS (quiz). Every answer is computed by the fns above.
  // ==========================================================================================
  const CIKS = ['1099101', '1099202', '1099303', '1099404'];
  const EXTS = ['htm', 'txt', 'xml', 'json'];
  const pad2 = (n) => String(n).padStart(2, '0');
  const logTable = (rows) => ({ columns: ['ip', 'time', 'uri_path', 'size'], rows });
  function drawTime(rng, hour) {
    // US Eastern time: -05:00 until 02:00 on 9 March 2025, -04:00 after; 02:xx on the 9th never happened.
    let day = rng.int(1, 28);
    if (day === 9 && hour === 2) day = 10;
    const off = day > 9 || (day === 9 && hour >= 3) ? '-04:00' : '-05:00';
    return `2025-03-${pad2(day)} ${pad2(hour)}:${pad2(rng.int(0, 59))}:${pad2(rng.int(0, 59))}${off}`;
  }
  function drawPath(rng, kind) {
    const cik = pick1(rng, CIKS);
    if (kind === 'cgi') return '/cgi-bin/browse-edgar';
    if (kind === 'dir') return `/Archives/edgar/data/${cik}/000${cik}25000014/`;
    return `/Archives/edgar/data/${cik}/000${cik}25000002/doc.${pick1(rng, EXTS)}`;
  }

  // Day part counts from local times (with the UTC hour as the classic mistake).
  function timesQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? 6 : 8;
      const hours = Array.from({ length: n }, () => rng.int(0, 23));
      const rows = hours.map((h) => ['198.51.100.7', drawTime(rng, h), drawPath(rng, 'file'), 1000]);
      const logs = logTable(rows);
      const target = pick1(rng, ['morning', 'afternoon', 'evening', 'night']);
      const local = dayPartCounts({ logs })[target];
      const utc = dayPartCounts({ logs, mode: 'utc' })[target];
      // boundary slip: treating the end hour as inside (hour <= 12, <= 18, <= 22)
      const slip = rows.filter((r) => {
        const h = localHour(r[1]);
        const p = h >= 6 && h <= 12 ? 'morning' : h >= 12 && h <= 18 ? 'afternoon' : h >= 18 && h <= 22 ? 'evening' : 'night';
        return p === target;
      }).length;
      if (local === 0 || local === utc || local === slip || local === n) continue;
      const k = rng.int(0, n - 1);
      const t = rows[k][1];
      const uh = utcHour(t), lh = localHour(t);
      const kOff = t.endsWith('-05:00') ? 5 : 4; // hours behind UTC
      const wrongSign = (((lh - kOff) % 24) + 24) % 24;
      if (uh === lh || wrongSign === uh) continue;
      const kPart = partOf(lh);
      const kCount = dayPartCounts({ logs })[kPart];
      return {
        vars: { table: mdTable(['row', 'time'], rows.map((r, i) => [i + 1, r[1]])), target, count: local, utcCount: utc, slipCount: slip, n,
          k: k + 1, kTime: t, kLocal: lh, kUtc: uh, kWrongSign: wrongSign, kOff, kPart, kCount, kPartIdx: ['morning', 'afternoon', 'evening', 'night'].indexOf(kPart) },
        misconceptions: [
          { var: 'utcCount', feedback: 'That uses the UTC hour. The day part follows the **local** hour, the one written in the text before the offset.', for: 'count' },
          { var: 'slipCount', feedback: 'Check the boundaries: each part includes its start hour and **excludes** its end hour (12:00 is already afternoon).', for: 'count' },
          { var: 'kLocal', feedback: `That is the local hour as written. A \`-0${kOff}:00\` time is ${kOff} hours **behind** UTC, so add ${kOff}.`, for: 'kUtc' },
          { var: 'kWrongSign', feedback: `The sign is reversed. \`-0${kOff}:00\` means local time is ${kOff} hours behind UTC, so UTC = local **+ ${kOff}**.`, for: 'kUtc' },
        ],
      };
    }
  }

  // regexp_extract on a list of paths: how many non-NULL ciks/extensions after replace('', None)?
  function pathsQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? 6 : 8;
      const kinds = Array.from({ length: n }, () => pick1(rng, ['file', 'file', 'file', 'dir', 'cgi']));
      const rows = kinds.map((kd) => ['198.51.100.7', drawTime(rng, 10), drawPath(rng, kd), 1000]);
      const g = groupAgg({ logs: logTable(rows) });
      const emptyCik = n - g.withCik, emptyExt = n - g.withExt;
      if (emptyCik === 0 || emptyExt === emptyCik || g.withCik === emptyCik || g.withExt === emptyExt || g.withExt === g.withCik) continue;
      const dirPath = `/Archives/edgar/data/${pick1(rng, CIKS)}/000109910125000004/`;
      return {
        vars: { table: mdTable(['row', 'uri_path'], rows.map((r, i) => [i + 1, '`' + r[2] + '`'])), n, withCik: g.withCik, withExt: g.withExt, emptyCik, emptyExt, dirPath },
        misconceptions: [
          { var: 'n', feedback: '`count(\'*\')` counts every row; `count(\'cik\')` skips the NULLs.', for: ['withCik', 'withExt'] },
          { var: 'emptyCik', feedback: 'That counts the paths **without** a company id. The question asks for the non-NULL ones.', for: 'withCik' },
          { var: 'emptyExt', feedback: 'That counts the paths **without** an extension. The question asks for the non-NULL ones.', for: 'withExt' },
          { var: 'withCik', feedback: 'A folder path ending in `/` has a company id but no extension.', for: 'withExt' },
        ],
      };
    }
  }

  // groupBy + agg on a small table: avg size and countDistinct ciks of one day part.
  function aggQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? 6 : 8;
      const rows = Array.from({ length: n }, () => [pick1(rng, ['morning', 'evening']), rng.bool(0.15) ? null : pick1(rng, CIKS.slice(0, 3)), 1000 * rng.int(1, 9)]);
      const target = pick1(rng, ['morning', 'evening']);
      const g = rows.filter((r) => r[0] === target);
      if (g.length < 3) continue;
      const avg = mean(g.map((r) => r[2]));
      if (Math.abs(avg * 2 - Math.round(avg * 2)) > 1e-9) continue; // keep averages on .0 or .5
      const all = mean(rows.map((r) => r[2]));
      const sum = g.reduce((s, r) => s + r[2], 0);
      const ciks = uniq(g.map((r) => r[1]).filter((c) => c !== null)).length;
      const withNull = uniq(g.map((r) => r[1])).length;
      if (all === avg || sum === avg || ciks === g.length || ciks === 0) continue;
      if (difficulty > 1 && withNull === ciks) continue; // the countDistinct question needs a NULL cik in the part
      return {
        vars: { table: mdTable(['day_part', 'cik', 'size'], rows), target, avg, all, sum, ciks, rowsInPart: g.length, withNull },
        misconceptions: [
          { var: 'all', feedback: 'That averages **every** row. `groupBy` gives each day part its own average.', for: 'avg' },
          { var: 'sum', feedback: 'That is the `sum`. `avg` divides it by the number of rows in the part.', for: 'avg' },
          { var: 'rowsInPart', feedback: 'That is `count`. `countDistinct` counts each different cik once.', for: 'ciks' },
          ...(withNull !== ciks ? [{ var: 'withNull', feedback: '`countDistinct` ignores NULL: a missing cik is not a company.', for: 'ciks' }] : []),
        ],
      };
    }
  }

  // Most frequent cik per day part with row_number (tie-break: smallest cik), from raw rows.
  function topQ({ rng, difficulty }) {
    for (;;) {
      const n = difficulty === 1 ? 7 : 10;
      const rows = Array.from({ length: n }, () => ['198.51.100.7', drawTime(rng, pick1(rng, [7, 9, 13, 15])), drawPath(rng, rng.bool(0.15) ? 'cgi' : 'file'), 1000]);
      const logs = logTable(rows);
      const target = pick1(rng, ['morning', 'afternoon']);
      const ties = tiesAtTop({ logs }).rows.find((r) => r.part === target);
      if (!ties) continue;
      const wantTie = difficulty >= 2;
      if (wantTie !== ties.tied.length > 1) continue;
      const all = valueCounts({ logs, dropNull: false }).list.filter((c) => c.part === target);
      if (all[0].value === null) continue; // keep the NULL trap for the conceptual questions
      const pr = prepLogs({ logs });
      const overall = new Map();
      pr.forEach((r) => { if (r.cik) overall.set(r.cik, (overall.get(r.cik) || 0) + 1); });
      const overallTop = [...overall.entries()].sort((a, b) => b[1] - a[1] || cmpAsc(a[0], b[0]))[0][0];
      const top = ties.lowest;
      const highestTied = ties.tied[ties.tied.length - 1];
      if (overallTop === top) continue;
      const tab = pr.map((r) => [r.n, r.time.slice(11, 16), '`' + r.uri + '`']);
      const requests = dayPartCounts({ logs })[target];
      const withCik = pr.filter((r) => r.part === target && r.cik !== null).length;
      if (requests === withCik && difficulty === 3) continue; // the case needs a NULL cik in the target part
      const vars = { table: mdTable(['row', 'local time', 'uri_path'], tab), target, top: +top, topCount: ties.n, tied: ties.tied.join(', '),
        highestTied: +highestTied, overallTop: +overallTop, nTied: ties.tied.length, requests, withCik, n };
      return {
        vars,
        misconceptions: distinctMis(vars, [
          { var: 'highestTied', feedback: 'The tie-break sorts the cik **ascending** (`orderBy(F.desc("count"), "cik")`), so the smallest tied cik gets row number 1.', for: 'top' },
          { var: 'overallTop', feedback: 'That is the most frequent cik over **all** rows. The window counts inside each day part.', for: 'top' },
          { var: 'n', feedback: 'That counts every row. Count only the rows whose local hour falls in this day part.', for: 'requests' },
          { var: 'withCik', feedback: '`count(\'*\')` counts every request, including the ones without a company id.', for: 'requests' },
        ]),
      };
    }
  }

  // rank / dense_rank / row_number on one window of counts with a tie.
  function rankQ({ rng, difficulty }) {
    for (;;) {
      const k = 5;
      const counts = Array.from({ length: k }, () => rng.int(1, 6)).sort((a, b) => b - a);
      const tie = counts.some((c, i) => i > 0 && c === counts[i - 1]);
      if (!tie || counts[0] === counts[k - 1]) continue;
      const list = rankCounts({ counts: counts.map((c, i) => ({ part: 'night', value: CIKS[0].slice(0, 5) + String(10 + i), count: c })) });
      const last = list[k - 1];
      if (last.rank === last.denseRank || last.rank === last.rowNumber || last.denseRank === last.rowNumber) continue;
      const keptRank = list.filter((c) => c.rank <= 2).length;
      const keptDense = list.filter((c) => c.denseRank <= 2).length;
      const keptRn = 2;
      if (difficulty === 3 && (keptRank === keptDense || keptRank === keptRn)) continue; // the "rows kept" question
      const vars = { table: mdTable(['cik', 'count'], list.map((c) => [c.value, c.count])), lastCik: last.value, lastRank: last.rank, lastDense: last.denseRank,
        lastRn: last.rowNumber, keptRank, keptDense, keptRn, k };
      return {
        vars,
        misconceptions: distinctMis(vars, [
          { var: 'lastDense', feedback: 'That is `dense_rank`. `rank` skips numbers after a tie: two rows tied at 1 make the next row 3.', for: 'lastRank' },
          { var: 'lastRn', feedback: 'That is `row_number`, which never repeats a number.', for: ['lastRank', 'lastDense'] },
          { var: 'lastRank', feedback: 'That is `rank`, which leaves gaps after ties. `dense_rank` does not skip.', for: 'lastDense' },
          { var: 'keptDense', feedback: '`dense_rank` has no gaps, so `<= 2` can keep more rows than `rank`.', for: 'keptRank' },
          { var: 'keptRn', feedback: '`row_number <= 2` keeps exactly 2 rows; `rank` keeps every row tied within the top 2.', for: 'keptRank' },
        ]),
      };
    }
  }

  // Joins on small mentions/events tables.
  const SOURCES = ['balita.example', 'islandpost.example', 'metrowire.example'];
  const ACTORS = ['PHL', 'JPN', 'USA', 'CHN', 'IDN'];
  const ROOTS = ['01', '04', '05', '11', '13', '14'];
  function joinData(rng, difficulty) {
    const nEv = difficulty === 1 ? 5 : 6;
    const events = Array.from({ length: nEv }, (_, i) => {
      const a1 = rng.bool(0.45) ? 'PHL' : pick1(rng, ACTORS.slice(1));
      const a2 = a1 === 'PHL' ? pick1(rng, ACTORS.slice(1)) : rng.bool(0.4) ? 'PHL' : pick1(rng, ACTORS.slice(1));
      return [2001 + i, a1, a2, pick1(rng, ROOTS)];
    });
    const mentions = [];
    let art = 1;
    const nArt = difficulty === 1 ? 6 : 7;
    for (let a = 0; a < nArt; a++) {
      const src = pick1(rng, SOURCES);
      const tone = pick1(rng, [-6.5, -4.5, -3.25, -2, -1.75, -0.5, 0.5, 1.5, 2.25, 4, 5.5]);
      const nm = rng.bool(0.3) ? 2 : 1;
      const evs = rng.sample(events.map((e) => e[0]).concat([2099]), nm);
      evs.forEach((ev) => mentions.push([ev, src, `https://${src}/a/${art}`, tone]));
      art++;
    }
    return { events: { columns: ['GlobalEventID', 'Actor1Code', 'Actor2Code', 'EventRootCode'], rows: events },
      mentions: { columns: ['GlobalEventID', 'MentionSourceName', 'MentionIdentifier', 'MentionDocTone'], rows: mentions } };
  }
  function joinQ({ rng, difficulty }) {
    for (;;) {
      const { events, mentions } = joinData(rng, difficulty);
      const inner = joinMentions({ mentions, events }).count;
      const st = sourceStats({ mentions, events });
      const cand = st.list.filter((x) => x.mentions > x.articles && x.articles >= 2 && Math.abs(x.naive - x.tone) > 0.05);
      if (!cand.length || inner < 3) continue;
      const s = cand[0];
      const ph = actorEvents({ events });
      const total = objs(mentions).length;
      if (inner === total || inner === ph.count) continue;
      const toneSum = s.tones.reduce((a, b) => a + b, 0);
      const filterCode = pick1(rng, ROOTS);
      const lf2 = leftFilter({ mentions, events, code: filterCode });
      if (lf2.nullRows === 0 || lf2.after === lf2.naiveAfter || lf2.after === lf2.before) continue;
      // the same source before the join: every article and every row, PHL or not
      const own = mnObjs(mentions).filter((m) => m.MentionSourceName === s.source);
      const allArticles = uniq(own.map((m) => m.MentionIdentifier)).length;
      const allTone = mean(uniq(own.map((m) => m.MentionIdentifier)).map((a) => own.find((m) => m.MentionIdentifier === a).MentionDocTone));
      if (allArticles === s.articles || Math.abs(allTone - s.tone) < 0.05 || Math.abs(allTone - s.naive) < 0.05) continue;
      return {
        vars: {
          allArticles, allTone,
          events: mdTable(['GlobalEventID', 'Actor1Code', 'Actor2Code', 'EventRootCode'], events.rows),
          mentions: mdTable(['GlobalEventID', 'MentionSourceName', 'MentionIdentifier', 'MentionDocTone'], mentions.rows),
          inner, total, phlCount: ph.count, source: s.source, sMentions: s.mentions, sArticles: s.articles,
          naive: s.naive, tone: s.tone, toneSum, sTones: s.tones.join(', '),
          filterCode, leftBefore: lf2.before, leftAfter: lf2.after, leftNaive: lf2.naiveAfter, nullRows: lf2.nullRows,
        },
        misconceptions: [
          { var: 'total', feedback: 'That is every mention. An inner join keeps only mentions whose event is a PHL event.', for: 'inner' },
          { var: 'phlCount', feedback: 'That counts PHL events. The join has one row per **matching mention**.', for: 'inner' },
          { var: 'sMentions', feedback: 'That counts rows. One article that mentions two events has two rows: count **distinct** addresses.', for: 'sArticles' },
          { var: 'naive', feedback: 'That averages the joined rows, so an article with two rows counts twice. Average per article first.', for: 'tone' },
          { var: 'allArticles', feedback: 'That counts the source\'s articles before the join. Only articles that mention a PHL event count.', for: 'sArticles' },
          { var: 'allTone', feedback: 'That averages all of the source\'s articles. Join with the PHL events first, then average.', for: 'tone' },
          { var: 'leftNaive', feedback: 'A row with NULL `EventRootCode` does not pass `!= ...`: NULL compared with anything is NULL, so it is dropped.', for: 'leftAfter' },
          { var: 'leftBefore', feedback: 'The filter does remove rows: every row whose code equals the one excluded, and the unmatched rows.', for: 'leftAfter' },
        ],
      };
    }
  }
  // Find the error: a worked per-source average that averages the joined rows (an article counted twice).
  function toneErrorQ({ rng, difficulty }) {
    for (;;) {
      const { events, mentions } = joinData(rng, Math.max(2, difficulty));
      const st = sourceStats({ mentions, events });
      const s = st.list.find((x) => x.mentions > x.articles && x.articles >= 2 && Math.abs(x.naive - x.tone) > 0.05);
      if (!s) continue;
      const rows = joinMentions({ mentions, events }).rows.filter((r) => r.MentionSourceName === s.source);
      const tones = rows.map((r) => r.MentionDocTone);
      const sumRows = tones.reduce((a, b) => a + b, 0);
      const steps = [
        `Inner join the mentions with the PHL events: ${s.source} keeps ${rows.length} rows.`,
        `Its rows' tones: ${tones.join(', ')}.`,
        `Average tone $= ${sumRows} / ${rows.length} = ${Math.round(s.naive * 1000) / 1000}$.`,
        `So ${s.source}'s average tone over its articles is ${Math.round(s.naive * 1000) / 1000}.`,
      ];
      return {
        vars: { steps, wrong: 2, source: s.source, tone: s.tone, naive: s.naive, articles: s.articles, sTones: s.tones.join(', '),
          mentions: mdTable(['GlobalEventID', 'MentionSourceName', 'MentionIdentifier', 'MentionDocTone'], mentions.rows),
          events: mdTable(['GlobalEventID', 'Actor1Code', 'Actor2Code', 'EventRootCode'], events.rows) },
        misconceptions: [{ var: 'naive', feedback: 'That is the row average again: one article with two rows still counts twice.', for: 'tone' }],
      };
    }
  }

  // ==========================================================================================
  // 10. MOCK EXAM: one draw of logs + mentions/events per attempt; every exam template uses examQ.
  // ==========================================================================================
  function fnv(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16);
  }
  // The two parts are drawn one after the other, each redrawn on its own until it has the features the items need.
  function examData(rng) {
    const L = examLogs(rng);
    const N = examNews(rng);
    return { ...L, ...N };
  }
  function examLogs(rng) {
    for (let tries = 0; tries < 5000; tries++) {
      // 12 March requests (local time + offset), some /cgi-bin/ pages and a folder path
      const rows = Array.from({ length: 12 }, () => {
        const kind = rng.bool(0.2) ? 'cgi' : rng.bool(0.1) ? 'dir' : 'file';
        return ['198.51.100.7', drawTime(rng, rng.int(0, 23)), drawPath(rng, kind), 1000 * rng.int(1, 9)];
      });
      const logs = logTable(rows);
      const local = dayPartCounts({ logs });
      const utc = dayPartCounts({ logs, mode: 'utc' });
      const ties = tiesAtTop({ logs }).rows.filter((r) => r.tied.length >= 2 && r.n >= 2);
      if (!ties.length) continue;
      const t = ties[0];
      const target = t.part;
      if (local[target] === utc[target]) continue;
      const g = groupAgg({ logs }).by[target];
      if (!g || g.ciks < 2 || g.ciks === g.requests || g.withCik === g.requests) continue;
      const highestTied = t.tied[t.tied.length - 1];
      return { rows, logs, local, utc, target, t, g, highestTied };
    }
    throw new Error('examLogs: no draw');
  }
  function examNews(rng) {
    for (let tries = 0; tries < 5000; tries++) {
      // mentions/events (same shape as the lesson's tables)
      const { events, mentions } = joinData(rng, 2);
      const inner = joinMentions({ mentions, events }).count;
      const total = objs(mentions).length;
      const ph = actorEvents({ events });
      if (inner === total || inner === ph.count || inner < 3) continue;
      if (ph.count === objs(events).length) continue; // keep a non-PHL event, so the filter matters
      const st = sourceStats({ mentions, events });
      const s = st.list.find((x) => x.mentions > x.articles && x.articles >= 2 && Math.abs(x.naive - x.tone) > 0.05);
      if (!s) continue;
      const filterCode = pick1(rng, ROOTS);
      const lf = leftFilter({ mentions, events, code: filterCode });
      if (lf.nullRows === 0 || lf.after === lf.naiveAfter || lf.after === lf.before) continue;
      const minArt = 2;
      const allSources = uniq(objs(mentions).map((m) => m.MentionSourceName));
      const havingKept = allSources.filter((src) => uniq(objs(mentions).filter((m) => m.MentionSourceName === src).map((m) => m.MentionIdentifier)).length >= minArt).length;
      return { events, mentions, inner, total, ph, s, filterCode, lf, minArt, havingKept };
    }
    throw new Error('examNews: no draw');
  }
  function examQ({ rng }) {
    const d = examData(rng);
    const logMd = mdTable(['row', 'time', 'uri_path', 'size'], d.rows.map((r, i) => [i + 1, r[1], '`' + r[2] + '`', r[3]]));
    const evMd = mdTable(['GlobalEventID', 'Actor1Code', 'Actor2Code', 'EventRootCode'], d.events.rows);
    const mnMd = mdTable(['GlobalEventID', 'MentionSourceName', 'MentionIdentifier', 'MentionDocTone'], d.mentions.rows);
    const partCounts = valueCounts({ logs: d.logs, dropNull: false }).list.filter((c) => c.part === d.target);
    const vars = {
      storyKey: fnv(JSON.stringify(d.rows) + JSON.stringify(d.mentions.rows) + JSON.stringify(d.events.rows)),
      logMd, evMd, mnMd, target: d.target, nLogs: d.rows.length,
      localCount: d.local[d.target], utcCount: d.utc[d.target], ciks: d.g.ciks, rowsInPart: d.g.requests, withCik: d.g.withCik,
      countsMd: mdTable(['day_part', 'cik', 'count'], partCounts.map((c) => [c.part, c.value, c.count])),
      top: +d.t.lowest, highestTied: +d.highestTied, topCount: d.t.n, tied: d.t.tied.join(', '), nTied: d.t.tied.length,
      inner: d.inner, total: d.total, phlCount: d.ph.count, phlIds: d.ph.ids.join(', '),
      source: d.s.source, sMentions: d.s.mentions, sArticles: d.s.articles, tone: d.s.tone, naive: d.s.naive, sTones: d.s.tones.join(', '),
      filterCode: d.filterCode, leftBefore: d.lf.before, leftAfter: d.lf.after, leftNaive: d.lf.naiveAfter, nullRows: d.lf.nullRows,
      minArt: d.minArt, havingKept: d.havingKept,
    };
    return {
      vars,
      misconceptions: distinctMis(vars, [
        { var: 'utcCount', for: 'localCount', feedback: 'That uses the UTC hour. Day parts follow the **local** hour written in the text.' },
        { var: 'nLogs', for: 'localCount', feedback: 'That counts every request. Only the ones whose local hour falls in this day part.' },
        { var: 'localCount', for: 'utcCount', feedback: 'That is the local-hour count. `hour(to_timestamp(time))` first adds the offset (4 or 5 hours).' },
        { var: 'rowsInPart', for: 'ciks', feedback: 'That counts requests. countDistinct counts each different non-NULL cik once.' },
        { var: 'withCik', for: 'ciks', feedback: 'That is `count(\'cik\')`: repeats are counted. countDistinct counts each cik once.' },
        { var: 'highestTied', for: 'top', feedback: 'The tie-break sorts cik **ascending**, so the smallest tied cik gets row number 1.' },
        { var: 'topCount', for: 'nTied', feedback: 'That is the top count. The question asks how many rows share rank 1.' },
        { var: 'total', for: 'inner', feedback: 'That is every mention. An inner join keeps only mentions of PHL events.' },
        { var: 'phlCount', for: 'inner', feedback: 'That counts PHL events. The join has one row per matching mention.' },
        { var: 'sMentions', for: 'sArticles', feedback: 'That counts rows. An article that mentions two PHL events has two rows.' },
        { var: 'naive', for: 'tone', feedback: 'That averages joined rows, so an article on two rows counts twice. Average per article first.' },
        { var: 'leftNaive', for: 'leftAfter', feedback: 'The unmatched row has EventRootCode NULL; `NULL != code` is not true, so it is dropped too.' },
        { var: 'leftBefore', for: 'leftAfter', feedback: 'The filter removes the rows with that code, and the NULL rows.' },
      ]),
    };
  }

  return {
    fns: {
      localHour: ({ time }) => ({ hour: localHour(time) }), utcHour: ({ time }) => ({ hour: utcHour(time) }),
      partOf: ({ hour, otherwise = true }) => ({ part: partOf(hour, otherwise) }),
      extract: ({ path }) => ({ cik: extractCik(path), extension: extractExt(path), last: substringIndexLast(path) }),
      dayPartCounts, groupAgg, valueCounts, rankTable, topPerGroup, tiesAtTop, daySummary,
      actorEvents, joinMentions, leftFilter, sourceStats, rootCounts,
      realCheck, realCell, realCells, planExcerpt,
      logSheet, logWalk, pathSheet, pathWalk, aggSheet, aggWalk, rankSheet, rankWalk, joinSheet, joinWalk, tableView, sourceTable, keysSheet, idsView, sourceRows,
      dayPartTrace, extractTrace, aggTrace, windowTrace, rankTrace, joinTrace, keysTrace, sqlTrace,
    },
    generators: { timesQ, pathsQ, aggQ, topQ, rankQ, joinQ, toneErrorQ, examQ },
  };
}
