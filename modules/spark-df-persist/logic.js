export default function register(sdk) {
  // ==========================================================================================
  // MODULE spark-df-persist: recomputation, cache/persist, storage levels, checkpointing.
  // Every Spark output a learner sees is copied from REAL (real runs: PySpark 4.0.5, classic
  // local[4] on Linux, Python 3.12.3, UTC) or from NB (the course notebook's own saved outputs).
  // The model fns below (callsModel, payoff, linesModel, ckptCalls, ckptFiles) state the rules the
  // real runs show; examples.yaml checks each rule against the numbers parsed from REAL.
  // ==========================================================================================

  // ---- REAL outputs, copied by script (build.mjs) from the harness JSON (final.json, fix.json).
  // Each entry: { code, out, err, ms } = what the learner types, what the cell prints, the trimmed
  // error (Java "at ..." frames removed) or null, and the run time in ms (local run).
  const REAL = {
   "setup.read": {
    "code": "from pyspark.sql.functions import desc\ntrips = spark.read.csv(\"taxi12.csv\", header=True, inferSchema=True)\ntrips.count()",
    "out": "12\n",
    "err": null,
    "ms": 6200
   },
   "ck.no_dir": {
    "code": "spark.range(5).checkpoint()",
    "out": "",
    "err": "Traceback (most recent call last):\n  ...\n  Cell ck.no_dir, line 1\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o49.checkpoint.\n: org.apache.spark.SparkException: Checkpoint directory has not been set in the SparkContext",
    "ms": 184
   },
   "nb.c100": {
    "code": "trips2 = trips.groupby(trips[\"PULocationID\"]).count().orderBy(desc(\"count\"))\ntrips2.explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#42L DESC NULLS LAST], true, 0\n   +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=72]\n      +- HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n         +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=69]\n            +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n               +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 133
   },
   "nb.c101": {
    "code": "(trips2.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#42L DESC NULLS LAST], true, 0\n   +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=103]\n      +- HashAggregate(keys=[count#42L], functions=[count(1)])\n         +- Exchange hashpartitioning(count#42L, 200), ENSURE_REQUIREMENTS, [plan_id=100]\n            +- HashAggregate(keys=[count#42L], functions=[partial_count(1)])\n               +- HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                  +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=96]\n                     +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                        +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 92
   },
   "nb.c103": {
    "code": "trips2.show()",
    "out": "+------------+-----+\n|PULocationID|count|\n+------------+-----+\n|           7|    4|\n|          41|    2|\n|          33|    2|\n|          74|    2|\n|          97|    1|\n|          75|    1|\n+------------+-----+\n\n",
    "err": null,
    "ms": 913
   },
   "nb.c104": {
    "code": "(trips2.groupby(\"count\").count().orderBy(desc(\"count\")).show())",
    "out": "+-----+-----+\n|count|count|\n+-----+-----+\n|    4|    1|\n|    2|    3|\n|    1|    2|\n+-----+-----+\n\n",
    "err": null,
    "ms": 578
   },
   "nb.c106": {
    "code": "trips2.cache()",
    "out": "DataFrame[PULocationID: int, count: bigint]\n",
    "err": null,
    "ms": 71
   },
   "nb.c108": {
    "code": "trips2.show()",
    "out": "+------------+-----+\n|PULocationID|count|\n+------------+-----+\n|           7|    4|\n|          41|    2|\n|          33|    2|\n|          74|    2|\n|          97|    1|\n|          75|    1|\n+------------+-----+\n\n",
    "err": null,
    "ms": 712
   },
   "nb.c109": {
    "code": "(trips2.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#42L DESC NULLS LAST], true, 0\n   +- HashAggregate(keys=[count#42L], functions=[count(1)])\n      +- HashAggregate(keys=[count#42L], functions=[partial_count(1)])\n         +- InMemoryTableScan [count#42L]\n               +- InMemoryRelation [PULocationID#20, count#42L], StorageLevel(disk, memory, deserialized, 1 replicas)\n                     +- AdaptiveSparkPlan isFinalPlan=true\n                        +- == Final Plan ==\n                           ResultQueryStage 2\n                           +- *(3) Sort [count#42L DESC NULLS LAST], true, 0\n                              +- ShuffleQueryStage 1\n                                 +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=347]\n                                    +- *(2) HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                                       +- AQEShuffleRead coalesced\n                                          +- ShuffleQueryStage 0\n                                             +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=320]\n                                                +- *(1) HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                                   +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n                        +- == Initial Plan ==\n                           Sort [count#42L DESC NULLS LAST], true, 0\n                           +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=294]\n                              +- HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                                 +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=291]\n                                    +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                       +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 73
   },
   "nb.c110": {
    "code": "trips2.show()",
    "out": "+------------+-----+\n|PULocationID|count|\n+------------+-----+\n|           7|    4|\n|          41|    2|\n|          33|    2|\n|          74|    2|\n|          97|    1|\n|          75|    1|\n+------------+-----+\n\n",
    "err": null,
    "ms": 183
   },
   "nb.c111": {
    "code": "(trips2.groupby(\"count\").count().orderBy(desc(\"count\")).show())",
    "out": "+-----+-----+\n|count|count|\n+-----+-----+\n|    4|    1|\n|    2|    3|\n|    1|    2|\n+-----+-----+\n\n",
    "err": null,
    "ms": 548
   },
   "nb.c113": {
    "code": "trips2.unpersist()",
    "out": "DataFrame[PULocationID: int, count: bigint]\n",
    "err": null,
    "ms": 20
   },
   "nb.c115": {
    "code": "from pyspark import StorageLevel\n\ntrips2.persist(StorageLevel.MEMORY_ONLY)\ntrips2.show()",
    "out": "+------------+-----+\n|PULocationID|count|\n+------------+-----+\n|           7|    4|\n|          41|    2|\n|          33|    2|\n|          74|    2|\n|          97|    1|\n|          75|    1|\n+------------+-----+\n\n",
    "err": null,
    "ms": 649
   },
   "nb.c119": {
    "code": "trips3 = trips.groupby(trips[\"PULocationID\"]).count().orderBy(desc(\"count\"))\ntrips3.explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- InMemoryTableScan [PULocationID#20, count#337L]\n      +- InMemoryRelation [PULocationID#20, count#337L], StorageLevel(memory, 1 replicas)\n            +- AdaptiveSparkPlan isFinalPlan=true\n               +- == Final Plan ==\n                  ResultQueryStage 2\n                  +- *(3) Sort [count#42L DESC NULLS LAST], true, 0\n                     +- ShuffleQueryStage 1\n                        +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=510]\n                           +- *(2) HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                              +- AQEShuffleRead coalesced\n                                 +- ShuffleQueryStage 0\n                                    +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=483]\n                                       +- *(1) HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                          +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n               +- == Initial Plan ==\n                  Sort [count#42L DESC NULLS LAST], true, 0\n                  +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=457]\n                     +- HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                        +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=454]\n                           +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                              +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 58
   },
   "nb.c120": {
    "code": "(trips3.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#337L DESC NULLS LAST], true, 0\n   +- HashAggregate(keys=[count#337L], functions=[count(1)])\n      +- HashAggregate(keys=[count#337L], functions=[partial_count(1)])\n         +- InMemoryTableScan [count#337L]\n               +- InMemoryRelation [PULocationID#20, count#337L], StorageLevel(memory, 1 replicas)\n                     +- AdaptiveSparkPlan isFinalPlan=true\n                        +- == Final Plan ==\n                           ResultQueryStage 2\n                           +- *(3) Sort [count#42L DESC NULLS LAST], true, 0\n                              +- ShuffleQueryStage 1\n                                 +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=510]\n                                    +- *(2) HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                                       +- AQEShuffleRead coalesced\n                                          +- ShuffleQueryStage 0\n                                             +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=483]\n                                                +- *(1) HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                                   +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n                        +- == Initial Plan ==\n                           Sort [count#42L DESC NULLS LAST], true, 0\n                           +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=457]\n                              +- HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                                 +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=454]\n                                    +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                       +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 64
   },
   "nb.c122": {
    "code": "spark.sparkContext.setCheckpointDir(\"checkpoint\")",
    "out": "",
    "err": null,
    "ms": 31
   },
   "nb.c123": {
    "code": "trips4 = trips3.checkpoint()",
    "out": "",
    "err": null,
    "ms": 215
   },
   "nb.c125": {
    "code": "(trips3.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#337L DESC NULLS LAST], true, 0\n   +- HashAggregate(keys=[count#337L], functions=[count(1)])\n      +- HashAggregate(keys=[count#337L], functions=[partial_count(1)])\n         +- InMemoryTableScan [count#337L]\n               +- InMemoryRelation [PULocationID#20, count#337L], StorageLevel(memory, 1 replicas)\n                     +- AdaptiveSparkPlan isFinalPlan=true\n                        +- == Final Plan ==\n                           ResultQueryStage 2\n                           +- *(3) Sort [count#42L DESC NULLS LAST], true, 0\n                              +- ShuffleQueryStage 1\n                                 +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=510]\n                                    +- *(2) HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                                       +- AQEShuffleRead coalesced\n                                          +- ShuffleQueryStage 0\n                                             +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=483]\n                                                +- *(1) HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                                   +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n                        +- == Initial Plan ==\n                           Sort [count#42L DESC NULLS LAST], true, 0\n                           +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=457]\n                              +- HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                                 +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=454]\n                                    +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                       +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 58
   },
   "nb.c126": {
    "code": "(trips4.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#337L DESC NULLS LAST], true, 0\n   +- Exchange rangepartitioning(count#337L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=592]\n      +- HashAggregate(keys=[count#337L], functions=[count(1)])\n         +- Exchange hashpartitioning(count#337L, 200), ENSURE_REQUIREMENTS, [plan_id=589]\n            +- HashAggregate(keys=[count#337L], functions=[partial_count(1)])\n               +- Project [count#337L]\n                  +- Scan ExistingRDD[PULocationID#20,count#337L]\n\n\n",
    "err": null,
    "ms": 51
   },
   "nb.listing": {
    "code": "import os\n\nfor folder, subfolders, files in sorted(os.walk(\"checkpoint\")):\n    print(folder, sorted(files))",
    "out": "checkpoint []\ncheckpoint/fe75e846-1c99-4a80-a1cb-e6fce13b6dd2 []\ncheckpoint/fe75e846-1c99-4a80-a1cb-e6fce13b6dd2/rdd-91 ['.part-00000.crc', '.part-00001.crc', '.part-00002.crc', '.part-00003.crc', 'part-00000', 'part-00001', 'part-00002', 'part-00003']\n",
    "err": null,
    "ms": 0
   },
   "nb.partitions": {
    "code": "print(trips3.rdd.getNumPartitions(), trips4.rdd.getNumPartitions())",
    "out": "4 4\n",
    "err": null,
    "ms": 38
   },
   "nb.trips3_flags": {
    "code": "print(trips2.is_cached, trips3.is_cached)\nprint(trips3.storageLevel)",
    "out": "True False\nMemory Serialized 1x Replicated\n",
    "err": null,
    "ms": 3
   },
   "nb.clear": {
    "code": "spark.catalog.clearCache()",
    "out": "",
    "err": null,
    "ms": 9
   },
   "st.before": {
    "code": "zones = trips.groupBy(\"PULocationID\").count()\nprint(zones.is_cached)\nprint(zones.storageLevel)",
    "out": "False\nSerialized 1x Replicated\n",
    "err": null,
    "ms": 24
   },
   "st.cache": {
    "code": "zones.cache()",
    "out": "DataFrame[PULocationID: int, count: bigint]\n",
    "err": null,
    "ms": 26
   },
   "st.after_cache": {
    "code": "print(zones.is_cached)\nprint(zones.storageLevel)",
    "out": "True\nDisk Memory Deserialized 1x Replicated\n",
    "err": null,
    "ms": 1
   },
   "st.same_object": {
    "code": "zones.cache() is zones",
    "out": "True\n",
    "err": null,
    "ms": 1
   },
   "st.explain_before_action": {
    "code": "zones.explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- InMemoryTableScan [PULocationID#20, count#467L]\n      +- InMemoryRelation [PULocationID#20, count#467L], StorageLevel(disk, memory, deserialized, 1 replicas)\n            +- AdaptiveSparkPlan isFinalPlan=false\n               +- HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                  +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=609]\n                     +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                        +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 11
   },
   "st.action": {
    "code": "zones.count()",
    "out": "6\n",
    "err": null,
    "ms": 1867
   },
   "st.explain_after_action": {
    "code": "zones.explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- InMemoryTableScan [PULocationID#20, count#467L]\n      +- InMemoryRelation [PULocationID#20, count#467L], StorageLevel(disk, memory, deserialized, 1 replicas)\n            +- AdaptiveSparkPlan isFinalPlan=true\n               +- == Final Plan ==\n                  ResultQueryStage 1\n                  +- *(2) HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                     +- ShuffleQueryStage 0\n                        +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=644]\n                           +- *(1) HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                              +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n               +- == Initial Plan ==\n                  HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                  +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=609]\n                     +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                        +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 4
   },
   "st.child_explain": {
    "code": "zones.filter(\"count > 1\").explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Filter (count#467L > 1)\n   +- InMemoryTableScan [PULocationID#20, count#467L], [(count#467L > 1)]\n         +- InMemoryRelation [PULocationID#20, count#467L], StorageLevel(disk, memory, deserialized, 1 replicas)\n               +- AdaptiveSparkPlan isFinalPlan=true\n                  +- == Final Plan ==\n                     ResultQueryStage 1\n                     +- *(2) HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                        +- ShuffleQueryStage 0\n                           +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=644]\n                              +- *(1) HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                                 +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n                  +- == Initial Plan ==\n                     HashAggregate(keys=[PULocationID#20], functions=[count(1)])\n                     +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=609]\n                        +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)])\n                           +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 95
   },
   "st.unpersist": {
    "code": "zones.unpersist()\nprint(zones.is_cached)\nprint(zones.storageLevel)",
    "out": "False\nSerialized 1x Replicated\n",
    "err": null,
    "ms": 7
   },
   "st.change_level": {
    "code": "vendors = trips.groupBy(\"VendorID\").count()\nvendors.persist(StorageLevel.MEMORY_ONLY)\nvendors.persist(StorageLevel.DISK_ONLY)\nprint(vendors.storageLevel)",
    "out": "Memory Serialized 1x Replicated\n",
    "err": null,
    "ms": 52
   },
   "st.change_level_fix": {
    "code": "vendors.unpersist()\nvendors.persist(StorageLevel.DISK_ONLY)\nprint(vendors.storageLevel)\nvendors.unpersist()",
    "out": "Disk Serialized 1x Replicated\nDataFrame[VendorID: int, count: bigint]\n",
    "err": null,
    "ms": 27
   },
   "sl.levels": {
    "code": "for name in [\"MEMORY_ONLY\", \"MEMORY_AND_DISK\", \"MEMORY_AND_DISK_DESER\", \"DISK_ONLY\",\n             \"MEMORY_ONLY_2\", \"MEMORY_AND_DISK_2\", \"DISK_ONLY_2\", \"OFF_HEAP\", \"NONE\"]:\n    level = getattr(StorageLevel, name)\n    print(f\"{name:22} {level!r:40} {level}\")",
    "out": "MEMORY_ONLY            StorageLevel(False, True, False, False, 1) Memory Serialized 1x Replicated\nMEMORY_AND_DISK        StorageLevel(True, True, False, False, 1) Disk Memory Serialized 1x Replicated\nMEMORY_AND_DISK_DESER  StorageLevel(True, True, False, True, 1) Disk Memory Deserialized 1x Replicated\nDISK_ONLY              StorageLevel(True, False, False, False, 1) Disk Serialized 1x Replicated\nMEMORY_ONLY_2          StorageLevel(False, True, False, False, 2) Memory Serialized 2x Replicated\nMEMORY_AND_DISK_2      StorageLevel(True, True, False, False, 2) Disk Memory Serialized 2x Replicated\nDISK_ONLY_2            StorageLevel(True, False, False, False, 2) Disk Serialized 2x Replicated\nOFF_HEAP               StorageLevel(True, True, True, False, 1) Disk Memory OffHeap Serialized 1x Replicated\nNONE                   StorageLevel(False, False, False, False, 1) Serialized 1x Replicated\n",
    "err": null,
    "ms": 0
   },
   "sl.fields": {
    "code": "level = StorageLevel.MEMORY_AND_DISK_DESER\nprint(level.useDisk, level.useMemory, level.useOffHeap, level.deserialized, level.replication)",
    "out": "True True False True 1\n",
    "err": null,
    "ms": 0
   },
   "sl.explain": {
    "code": "import io, contextlib\n\ndef relation_line(df):\n    buf = io.StringIO()\n    with contextlib.redirect_stdout(buf):\n        df.explain()\n    return [l.strip(\" +-\") for l in buf.getvalue().splitlines() if \"InMemoryRelation\" in l][0]\n\nfor name in [\"MEMORY_ONLY\", \"MEMORY_AND_DISK\", \"MEMORY_AND_DISK_DESER\", \"DISK_ONLY\", \"MEMORY_AND_DISK_2\"]:\n    fresh = trips.groupBy(\"PULocationID\").count()      # a new DataFrame each time\n    fresh.persist(getattr(StorageLevel, name))\n    print(f\"{name:22} {relation_line(fresh)}\")\n    fresh.unpersist()",
    "out": "MEMORY_ONLY            InMemoryRelation [PULocationID#20, count#642L], StorageLevel(memory, 1 replicas)\nMEMORY_AND_DISK        InMemoryRelation [PULocationID#20, count#696L], StorageLevel(disk, memory, 1 replicas)\nMEMORY_AND_DISK_DESER  InMemoryRelation [PULocationID#20, count#750L], StorageLevel(disk, memory, deserialized, 1 replicas)\nDISK_ONLY              InMemoryRelation [PULocationID#20, count#804L], StorageLevel(disk, 1 replicas)\nMEMORY_AND_DISK_2      InMemoryRelation [PULocationID#20, count#858L], StorageLevel(disk, memory, 2 replicas)\n",
    "err": null,
    "ms": 276
   },
   "tw.twin": {
    "code": "first = trips.groupBy(\"VendorID\").count()\nfirst.cache()\nsecond = trips.groupBy(\"VendorID\").count()\nprint(first.is_cached, second.is_cached)\nprint(second.storageLevel)\nsecond.explain()",
    "out": "True False\nDisk Memory Deserialized 1x Replicated\n== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- InMemoryTableScan [VendorID#17, count#936L]\n      +- InMemoryRelation [VendorID#17, count#936L], StorageLevel(disk, memory, deserialized, 1 replicas)\n            +- AdaptiveSparkPlan isFinalPlan=false\n               +- HashAggregate(keys=[VendorID#17], functions=[count(1)])\n                  +- Exchange hashpartitioning(VendorID#17, 200), ENSURE_REQUIREMENTS, [plan_id=812]\n                     +- HashAggregate(keys=[VendorID#17], functions=[partial_count(1)])\n                        +- FileScan csv [VendorID#17] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<VendorID:int>\n\n\n",
    "err": null,
    "ms": 65
   },
   "tw.clear": {
    "code": "spark.catalog.clearCache()",
    "out": "",
    "err": null,
    "ms": 0
   },
   "fr.setup": {
    "code": "spark.catalog.clearCache()\ncalls_a = sc.accumulator(0)\n\n@udf(\"boolean\")\ndef is_cheap(fare):\n    calls_a.add(1)\n    return fare < 10\n\npriced = trips.withColumn(\"cheap\", is_cheap(\"fare_amount\")).cache()\nprint(calls_a.value)",
    "out": "0\n",
    "err": null,
    "ms": 42
   },
   "fr.collect1": {
    "code": "print(len(priced.collect()))\nprint(calls_a.value)",
    "out": "12\n12\n",
    "err": null,
    "ms": 181
   },
   "fr.collect2": {
    "code": "print(len(priced.collect()))\nprint(calls_a.value)",
    "out": "12\n12\n",
    "err": null,
    "ms": 34
   },
   "fr.count": {
    "code": "print(priced.count())\nprint(calls_a.value)",
    "out": "12\n12\n",
    "err": null,
    "ms": 93
   },
   "fr.topandas": {
    "code": "print(len(priced.toPandas()))\nprint(calls_a.value)",
    "out": "12\n12\n",
    "err": null,
    "ms": 378
   },
   "sa.setup": {
    "code": "spark.catalog.clearCache()\ncalls_b = sc.accumulator(0)\n\n@udf(\"boolean\")\ndef is_short(distance):\n    calls_b.add(1)\n    return distance < 2\n\nmarked = trips.withColumn(\"short\", is_short(\"trip_distance\"))\nprint(len(marked.collect()))\nprint(calls_b.value)",
    "out": "12\n12\n",
    "err": null,
    "ms": 216
   },
   "sa.cache": {
    "code": "marked.cache()\nprint(calls_b.value)",
    "out": "12\n",
    "err": null,
    "ms": 20
   },
   "sa.filter_count": {
    "code": "print(marked.filter(\"short\").count())\nprint(calls_b.value)",
    "out": "7\n24\n",
    "err": null,
    "ms": 265
   },
   "sa.collect": {
    "code": "print(len(marked.collect()))\nprint(calls_b.value)",
    "out": "12\n36\n",
    "err": null,
    "ms": 124
   },
   "sa.count": {
    "code": "print(marked.count())\nprint(calls_b.value)",
    "out": "12\n36\n",
    "err": null,
    "ms": 84
   },
   "sa.first": {
    "code": "print(marked.first()[\"short\"])\nprint(calls_b.value)",
    "out": "True\n36\n",
    "err": null,
    "ms": 39
   },
   "sa.show": {
    "code": "marked.select(\"PULocationID\", \"trip_distance\", \"short\").show(3)\nprint(calls_b.value)",
    "out": "+------------+-------------+-----+\n|PULocationID|trip_distance|short|\n+------------+-------------+-----+\n|          41|         1.94| true|\n|          97|         5.08|false|\n|           7|          9.8|false|\n+------------+-------------+-----+\nonly showing top 3 rows\n36\n",
    "err": null,
    "ms": 94
   },
   "sa.topandas": {
    "code": "print(len(marked.toPandas()))\nprint(calls_b.value)",
    "out": "12\n48\n",
    "err": null,
    "ms": 146
   },
   "sa.select_star": {
    "code": "print(len(marked.select(\"*\").collect()))\nprint(calls_b.value)",
    "out": "12\n48\n",
    "err": null,
    "ms": 51
   },
   "sa.fix": {
    "code": "marked = trips.withColumn(\"short\", is_short(\"trip_distance\"))\nprint(len(marked.collect()))\nprint(calls_b.value)",
    "out": "12\n48\n",
    "err": null,
    "ms": 57
   },
   "sh.setup": {
    "code": "spark.catalog.clearCache()\ncalls_c = sc.accumulator(0)\n\n@udf(\"int\")\ndef zone_band(zone):\n    calls_c.add(1)\n    return zone // 50\n\nbands = trips.groupBy(zone_band(\"PULocationID\").alias(\"band\")).count().orderBy(\"band\")\nbands.show()\nprint(calls_c.value)",
    "out": "+----+-----+\n|band|count|\n+----+-----+\n|   0|    8|\n|   1|    4|\n+----+-----+\n\n12\n",
    "err": null,
    "ms": 444
   },
   "sh.show2": {
    "code": "bands.show()\nprint(calls_c.value)",
    "out": "+----+-----+\n|band|count|\n+----+-----+\n|   0|    8|\n|   1|    4|\n+----+-----+\n\n24\n",
    "err": null,
    "ms": 245
   },
   "sh.cache": {
    "code": "bands.cache()\nbands.count()\nprint(calls_c.value)",
    "out": "36\n",
    "err": null,
    "ms": 352
   },
   "sh.cached_show": {
    "code": "bands.orderBy(\"band\").show()\nbands.filter(\"count > 1\").show()\nprint(calls_c.value)",
    "out": "+----+-----+\n|band|count|\n+----+-----+\n|   0|    8|\n|   1|    4|\n+----+-----+\n\n+----+-----+\n|band|count|\n+----+-----+\n|   0|    8|\n|   1|    4|\n+----+-----+\n\n36\n",
    "err": null,
    "ms": 197
   },
   "ck.listing_before": {
    "code": "spark.catalog.clearCache()\nfor folder, subfolders, files in sorted(os.walk(\"checkpoint\")):\n    print(folder, len(files), \"files\")",
    "out": "checkpoint 0 files\ncheckpoint/fe75e846-1c99-4a80-a1cb-e6fce13b6dd2 0 files\ncheckpoint/fe75e846-1c99-4a80-a1cb-e6fce13b6dd2/rdd-91 8 files\n",
    "err": null,
    "ms": 1
   },
   "ck.repartition": {
    "code": "spread = trips.repartition(4).checkpoint()\nprint(spread.rdd.getNumPartitions())\nfor folder, subfolders, files in sorted(os.walk(\"checkpoint\")):\n    print(folder, len(files), \"files\")",
    "out": "4\ncheckpoint 0 files\ncheckpoint/fe75e846-1c99-4a80-a1cb-e6fce13b6dd2 0 files\ncheckpoint/fe75e846-1c99-4a80-a1cb-e6fce13b6dd2/rdd-308 8 files\ncheckpoint/fe75e846-1c99-4a80-a1cb-e6fce13b6dd2/rdd-91 8 files\n",
    "err": null,
    "ms": 137
   },
   "ck.repartition_names": {
    "code": "app = os.listdir(\"checkpoint\")[0]\nnewest = sorted(os.listdir(f\"checkpoint/{app}\"), key=lambda n: int(n.split(\"-\")[1]))[-1]\nprint(newest, sorted(os.listdir(f\"checkpoint/{app}/{newest}\")))",
    "out": "rdd-308 ['.part-00000.crc', '.part-00001.crc', '.part-00002.crc', '.part-00003.crc', 'part-00000', 'part-00001', 'part-00002', 'part-00003']\n",
    "err": null,
    "ms": 0
   },
   "ck.trips4_explain": {
    "code": "trips4.explain()",
    "out": "== Physical Plan ==\n*(1) Scan ExistingRDD[PULocationID#20,count#337L]\n\n\n",
    "err": null,
    "ms": 2
   },
   "ck.lazy": {
    "code": "trips5 = trips3.checkpoint(eager=False)\nprint(sorted(os.listdir(f\"checkpoint/{app}\")))",
    "out": "['rdd-308', 'rdd-91']\n",
    "err": null,
    "ms": 11
   },
   "ck.lazy_action": {
    "code": "trips5.count()\nprint(sorted(os.listdir(f\"checkpoint/{app}\")))",
    "out": "['rdd-308', 'rdd-314', 'rdd-91']\n",
    "err": null,
    "ms": 144
   },
   "ck.local": {
    "code": "trips6 = trips3.localCheckpoint()\ntrips6.explain()\nprint(sorted(os.listdir(f\"checkpoint/{app}\")))",
    "out": "== Physical Plan ==\n*(1) Scan ExistingRDD[PULocationID#20,count#337L]\n\n\n['rdd-308', 'rdd-314', 'rdd-91']\n",
    "err": null,
    "ms": 37
   },
   "ck.debug_before": {
    "code": "print(trips3.rdd.toDebugString().decode())",
    "out": "(4) MapPartitionsRDD[95] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[94] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  SQLExecutionRDD[93] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[90] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n |  MapPartitionsRDD[89] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n |  MapPartitionsRDD[88] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n |  AdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#42L DESC NULLS LAST], true, 0\n   +- Exchange rangepartitioning(count#42L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=457]\n      +- HashAggregate(keys=[PULocationID#20], functions=[count(1)], output=[PULocationID#20, count#42L])\n         +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=454]\n            +- HashAggregate(keys=[PULocationID#20], functions=[partial_count(1)], output=[PULocationID#20, count#56L])\n               +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n MapPartitionsRDD[82] at showString at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[81] at showString at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[80] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n |  ShuffledRowRDD[79] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n +-(1) MapPartitionsRDD[78] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n    |  MapPartitionsRDD[74] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n    |  ShuffledRowRDD[73] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n    +-(1) MapPartitionsRDD[72] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n       |  MapPartitionsRDD[71] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n       |  MapPartitionsRDD[70] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n       |  FileScanRDD[69] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n",
    "err": null,
    "ms": 6
   },
   "ck.debug_after": {
    "code": "print(trips4.rdd.toDebugString().decode())",
    "out": "(4) MapPartitionsRDD[99] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[98] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  SQLExecutionRDD[97] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[96] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[91] at checkpoint at NativeMethodAccessorImpl.java:0 []\n |  ReliableCheckpointRDD[92] at checkpoint at NativeMethodAccessorImpl.java:0 []\n",
    "err": null,
    "ms": 0
   },
   "ck.debug_local": {
    "code": "print(trips6.rdd.toDebugString().decode())",
    "out": "(4) MapPartitionsRDD[326] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[325] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  SQLExecutionRDD[324] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[323] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[321] at localCheckpoint at NativeMethodAccessorImpl.java:0 []\n |      CachedPartitions: 4; MemorySize: 576.0 B; DiskSize: 0.0 B\n |  LocalCheckpointRDD[322] at localCheckpoint at NativeMethodAccessorImpl.java:0 []\n",
    "err": null,
    "ms": 9
   },
   "ck.second_dir_call": {
    "code": "spark.sparkContext.setCheckpointDir(\"checkpoint\")\nagain = trips.groupBy(\"VendorID\").count().checkpoint()\nprint(sorted(os.listdir(\"checkpoint\")))",
    "out": "['79a38693-736a-4bca-9b57-8025b9f0f32c', 'fe75e846-1c99-4a80-a1cb-e6fce13b6dd2']\n",
    "err": null,
    "ms": 153
   },
   "ck.acc_eager": {
    "code": "calls_d = sc.accumulator(0)\n\n@udf(\"boolean\")\ndef is_far(distance):\n    calls_d.add(1)\n    return distance > 5\n\nfar = trips.withColumn(\"far\", is_far(\"trip_distance\"))\nsaved = far.checkpoint()\nprint(calls_d.value)",
    "out": "12\n",
    "err": null,
    "ms": 181
   },
   "ck.acc_eager_after": {
    "code": "print(saved.filter(\"far\").count())\nprint(saved.filter(\"far\").count())\nprint(calls_d.value)",
    "out": "4\n4\n12\n",
    "err": null,
    "ms": 176
   },
   "ck.acc_lazy": {
    "code": "calls_d.add(-calls_d.value)\nlater = far.checkpoint(eager=False)\nprint(calls_d.value)\nprint(later.filter(\"far\").count())\nprint(calls_d.value)\nprint(later.filter(\"far\").count())\nprint(calls_d.value)",
    "out": "0\n4\n24\n4\n24\n",
    "err": null,
    "ms": 388
   },
   "ck.acc_local": {
    "code": "calls_d.add(-calls_d.value)\nquick = far.localCheckpoint()\nprint(calls_d.value)\nprint(quick.filter(\"far\").count())\nprint(calls_d.value)",
    "out": "12\n4\n12\n",
    "err": null,
    "ms": 180
   },
   "loop.no_ckpt": {
    "code": "from pyspark.sql import functions as F\n\ndef plan_lines(df):\n    buf = io.StringIO()\n    with contextlib.redirect_stdout(buf):\n        df.explain()\n    return len(buf.getvalue().strip().splitlines())\n\nstate = trips.select(\"PULocationID\", F.lit(0).alias(\"step\"))\nfor i in range(1, 11):\n    state = (state.groupBy(\"PULocationID\")\n                  .agg(F.max(\"step\").alias(\"step\"))\n                  .withColumn(\"step\", F.col(\"step\") + 1))\n    print(i, plan_lines(state))",
    "out": "1 6\n2 8\n3 10\n4 12\n5 14\n6 16\n7 18\n8 20\n9 22\n10 24\n",
    "err": null,
    "ms": 536
   },
   "loop.every3": {
    "code": "state = trips.select(\"PULocationID\", F.lit(0).alias(\"step\"))\nfor i in range(1, 11):\n    state = (state.groupBy(\"PULocationID\")\n                  .agg(F.max(\"step\").alias(\"step\"))\n                  .withColumn(\"step\", F.col(\"step\") + 1))\n    if i % 3 == 0:\n        state = state.checkpoint()\n    print(i, plan_lines(state))",
    "out": "1 6\n2 8\n3 2\n4 6\n5 8\n6 2\n7 6\n8 8\n9 2\n10 6\n",
    "err": null,
    "ms": 1001
   },
   "loop.every4": {
    "code": "state = trips.select(\"PULocationID\", F.lit(0).alias(\"step\"))\nfor i in range(1, 11):\n    state = (state.groupBy(\"PULocationID\")\n                  .agg(F.max(\"step\").alias(\"step\"))\n                  .withColumn(\"step\", F.col(\"step\") + 1))\n    if i % 4 == 0:\n        state = state.checkpoint()\n    print(i, plan_lines(state))",
    "out": "1 6\n2 8\n3 10\n4 2\n5 6\n6 8\n7 10\n8 2\n9 6\n10 8\n",
    "err": null,
    "ms": 821
   },
   "loop.plan3": {
    "code": "state = trips.select(\"PULocationID\", F.lit(0).alias(\"step\"))\nfor i in range(1, 4):\n    state = (state.groupBy(\"PULocationID\")\n                  .agg(F.max(\"step\").alias(\"step\"))\n                  .withColumn(\"step\", F.col(\"step\") + 1))\nstate.explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- HashAggregate(keys=[PULocationID#20], functions=[max(step#4612)])\n   +- HashAggregate(keys=[PULocationID#20], functions=[partial_max(step#4612)])\n      +- HashAggregate(keys=[PULocationID#20], functions=[max(step#4607)])\n         +- HashAggregate(keys=[PULocationID#20], functions=[partial_max(step#4607)])\n            +- HashAggregate(keys=[PULocationID#20], functions=[max(0)])\n               +- Exchange hashpartitioning(PULocationID#20, 200), ENSURE_REQUIREMENTS, [plan_id=3292]\n                  +- HashAggregate(keys=[PULocationID#20], functions=[partial_max(0)])\n                     +- FileScan csv [PULocationID#20] Batched: false, DataFilters: [], Format: CSV, Location: InMemoryFileIndex(1 paths)[file:<work>/taxi12.csv], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:int>\n\n\n",
    "err": null,
    "ms": 97
   },
   "loop.result": {
    "code": "state.orderBy(\"PULocationID\").show()",
    "out": "+------------+----+\n|PULocationID|step|\n+------------+----+\n|           7|   3|\n|          33|   3|\n|          41|   3|\n|          74|   3|\n|          75|   3|\n|          97|   3|\n+------------+----+\n\n",
    "err": null,
    "ms": 141
   },
   "time.setup": {
    "code": "import time\n\n@udf(\"double\")\ndef fare_score(i):\n    x = float(i % 997)\n    for _ in range(20):\n        x = (x * 1.0001 + 3.0) % 1000.0\n    return x\n\nbig = spark.range(0, 3_000_000).withColumn(\"zone\", F.col(\"id\") % 265)\nper_zone = (big.withColumn(\"score\", fare_score(\"id\"))\n               .groupBy(\"zone\")\n               .agg(F.avg(\"score\").alias(\"mean_score\")))\n\ndef timed(action):\n    t0 = time.perf_counter()\n    action()\n    return round(time.perf_counter() - t0, 2)",
    "out": "",
    "err": null,
    "ms": 61
   },
   "time.no_cache": {
    "code": "for run in range(1, 4):\n    top = timed(lambda: per_zone.orderBy(desc(\"mean_score\")).first())\n    low = timed(lambda: per_zone.orderBy(\"mean_score\").first())\n    print(f\"run {run}: highest {top} s, lowest {low} s\")",
    "out": "run 1: highest 2.54 s, lowest 2.38 s\nrun 2: highest 1.97 s, lowest 2.14 s\nrun 3: highest 2.27 s, lowest 2.14 s\n",
    "err": null,
    "ms": 13441
   },
   "time.cache": {
    "code": "per_zone.cache()\nprint(\"first action after cache():\", timed(lambda: per_zone.orderBy(desc(\"mean_score\")).first()), \"s\")\nfor run in range(1, 4):\n    top = timed(lambda: per_zone.orderBy(desc(\"mean_score\")).first())\n    low = timed(lambda: per_zone.orderBy(\"mean_score\").first())\n    print(f\"run {run}: highest {top} s, lowest {low} s\")",
    "out": "first action after cache(): 3.05 s\nrun 1: highest 0.43 s, lowest 0.45 s\nrun 2: highest 0.35 s, lowest 0.34 s\nrun 3: highest 0.38 s, lowest 0.39 s\n",
    "err": null,
    "ms": 5415
   },
   "time.answers": {
    "code": "print(per_zone.orderBy(desc(\"mean_score\")).first())\nprint(per_zone.orderBy(\"mean_score\").first())",
    "out": "Row(zone=69, mean_score=500.9646685311862)\nRow(zone=189, mean_score=500.664819748524)\n",
    "err": null,
    "ms": 562
   },
   "time.unpersist": {
    "code": "per_zone.unpersist()\nprint(\"after unpersist():\", timed(lambda: per_zone.orderBy(desc(\"mean_score\")).first()), \"s\")",
    "out": "after unpersist(): 2.32 s\n",
    "err": null,
    "ms": 2321
   },
   "acc.setup": {
    "code": "calls = sc.accumulator(0)\n\n@udf(\"boolean\")\ndef is_long(distance):\n    calls.add(1)\n    return distance > 5\n\ntagged = trips.withColumn(\"long\", is_long(\"trip_distance\"))\nprint(calls.value)",
    "out": "0\n",
    "err": null,
    "ms": 180
   },
   "acc.a1": {
    "code": "print(tagged.filter(\"long\").count())\nprint(calls.value)",
    "out": "4\n12\n",
    "err": null,
    "ms": 2284
   },
   "acc.a2": {
    "code": "tagged.groupBy(\"long\").count().show()\nprint(calls.value)",
    "out": "+-----+-----+\n| long|count|\n+-----+-----+\n| true|    4|\n|false|    8|\n+-----+-----+\n\n24\n",
    "err": null,
    "ms": 813
   },
   "acc.a3": {
    "code": "print(tagged.filter(\"long\").count())\nprint(calls.value)",
    "out": "4\n36\n",
    "err": null,
    "ms": 282
   },
   "acc.cache": {
    "code": "tagged.cache()\nprint(calls.value)",
    "out": "36\n",
    "err": null,
    "ms": 59
   },
   "acc.c1": {
    "code": "print(tagged.filter(\"long\").count())\nprint(calls.value)",
    "out": "4\n48\n",
    "err": null,
    "ms": 726
   },
   "acc.c2": {
    "code": "tagged.groupBy(\"long\").count().show()\nprint(calls.value)",
    "out": "+-----+-----+\n| long|count|\n+-----+-----+\n| true|    4|\n|false|    8|\n+-----+-----+\n\n48\n",
    "err": null,
    "ms": 320
   },
   "acc.c3": {
    "code": "print(tagged.filter(\"long\").count())\nprint(calls.value)",
    "out": "4\n48\n",
    "err": null,
    "ms": 196
   },
   "acc.unpersist": {
    "code": "tagged.unpersist()\nprint(tagged.filter(\"long\").count())\nprint(calls.value)",
    "out": "4\n60\n",
    "err": null,
    "ms": 282
   },
   "acc.filter_collect": {
    "code": "calls.add(-calls.value)\nprint(len(tagged.filter(\"long\").collect()))\nprint(calls.value)",
    "out": "4\n16\n",
    "err": null,
    "ms": 380
   },
   "dbg.before": {
    "code": "spark.sparkContext.setCheckpointDir(\"checkpoint\")\ntrips3 = trips.groupby(trips[\"PULocationID\"]).count().orderBy(desc(\"count\"))\nprint(trips3.rdd.toDebugString().decode())",
    "out": "(1) MapPartitionsRDD[100] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[99] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  SQLExecutionRDD[98] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[97] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n |  ShuffledRowRDD[96] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n +-(1) MapPartitionsRDD[95] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n    |  MapPartitionsRDD[91] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n    |  ShuffledRowRDD[90] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n    +-(1) MapPartitionsRDD[89] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n       |  MapPartitionsRDD[88] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n       |  MapPartitionsRDD[87] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n       |  FileScanRDD[86] at $anonfun$withThreadLocalCaptured$2 at CompletableFuture.java:1768 []\n",
    "err": null,
    "ms": 501
   },
   "dbg.after": {
    "code": "trips4 = trips3.checkpoint()\nprint(trips4.rdd.toDebugString().decode())",
    "out": "(1) MapPartitionsRDD[106] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[105] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  SQLExecutionRDD[104] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[103] at javaToPython at NativeMethodAccessorImpl.java:0 []\n |  MapPartitionsRDD[101] at checkpoint at NativeMethodAccessorImpl.java:0 []\n |  ReliableCheckpointRDD[102] at checkpoint at NativeMethodAccessorImpl.java:0 []\n",
    "err": null,
    "ms": 218
   },
   "prune.count": {
    "code": "calls = sc.accumulator(0)\n\n@udf(\"boolean\")\ndef is_long(distance):\n    calls.add(1)\n    return distance > 5\n\ntagged = trips.withColumn(\"long\", is_long(\"trip_distance\"))\nprint(tagged.count())\nprint(calls.value)",
    "out": "12\n0\n",
    "err": null,
    "ms": 906
   },
   "prune.other_column": {
    "code": "print(tagged.groupBy(\"VendorID\").count().count())\nprint(calls.value)",
    "out": "2\n0\n",
    "err": null,
    "ms": 804
   },
   "prune.uses_column": {
    "code": "print(tagged.filter(\"long\").count())\nprint(calls.value)",
    "out": "4\n12\n",
    "err": null,
    "ms": 1648
   }
  };
  // ---- NB: the course notebook's saved outputs (full green-taxi data on the course server), cells 100-126.
  const NB = {
   "c100": {
    "code": "trips2 = trips.groupby(trips[\"PULocationID\"]).count().orderBy(desc(\"count\"))\ntrips2.explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#7204L DESC NULLS LAST], true, 0\n   +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1301]\n      +- HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n         +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1298]\n            +- HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n               +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n\n\n"
   },
   "c101": {
    "code": "(trips2.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#7204L DESC NULLS LAST], true, 0\n   +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1332]\n      +- HashAggregate(keys=[count#7204L], functions=[count(1)])\n         +- Exchange hashpartitioning(count#7204L, 200), ENSURE_REQUIREMENTS, [plan_id=1329]\n            +- HashAggregate(keys=[count#7204L], functions=[partial_count(1)])\n               +- HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                  +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1325]\n                     +- HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                        +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n\n\n"
   },
   "c103": {
    "code": "trips2.show()",
    "out": "+------------+------+\n|PULocationID| count|\n+------------+------+\n|        74.0|167207|\n|        41.0|150186|\n|        75.0|149227|\n|         7.0|137966|\n|        82.0|127071|\n|       166.0|114460|\n|       255.0| 92982|\n|        42.0| 88615|\n|       181.0| 87262|\n|        97.0| 84196|\n|       129.0| 76111|\n|        33.0| 73776|\n|        95.0| 71792|\n|        25.0| 69632|\n|        65.0| 65991|\n|       244.0| 64260|\n|       260.0| 59804|\n|        66.0| 54805|\n|       223.0| 54271|\n|       116.0| 39841|\n+------------+------+\nonly showing top 20 rows\n"
   },
   "c104": {
    "code": "(trips2.groupby(\"count\").count().orderBy(desc(\"count\")).show())",
    "out": "+------+-----+\n| count|count|\n+------+-----+\n|167207|    1|\n|150186|    1|\n|149227|    1|\n|137966|    1|\n|127071|    1|\n|114460|    1|\n| 92982|    1|\n| 88615|    1|\n| 87262|    1|\n| 84196|    1|\n| 76111|    1|\n| 73776|    1|\n| 71792|    1|\n| 69632|    1|\n| 65991|    1|\n| 64260|    1|\n| 59804|    1|\n| 54805|    1|\n| 54271|    1|\n| 39841|    1|\n+------+-----+\nonly showing top 20 rows\n"
   },
   "c106": {
    "code": "trips2.cache()",
    "out": "DataFrame[PULocationID: double, count: bigint]\n"
   },
   "c108": {
    "code": "trips2.show()",
    "out": "+------------+------+\n|PULocationID| count|\n+------------+------+\n|        74.0|167207|\n|        41.0|150186|\n|        75.0|149227|\n|         7.0|137966|\n|        82.0|127071|\n|       166.0|114460|\n|       255.0| 92982|\n|        42.0| 88615|\n|       181.0| 87262|\n|        97.0| 84196|\n|       129.0| 76111|\n|        33.0| 73776|\n|        95.0| 71792|\n|        25.0| 69632|\n|        65.0| 65991|\n|       244.0| 64260|\n|       260.0| 59804|\n|        66.0| 54805|\n|       223.0| 54271|\n|       116.0| 39841|\n+------------+------+\nonly showing top 20 rows\n"
   },
   "c109": {
    "code": "(trips2.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#7204L DESC NULLS LAST], true, 0\n   +- HashAggregate(keys=[count#7204L], functions=[count(1)])\n      +- HashAggregate(keys=[count#7204L], functions=[partial_count(1)])\n         +- InMemoryTableScan [count#7204L]\n               +- InMemoryRelation [PULocationID#5360, count#7204L], StorageLevel(disk, memory, deserialized, 1 replicas)\n                     +- AdaptiveSparkPlan isFinalPlan=true\n                        +- == Final Plan ==\n                           ResultQueryStage 2\n                           +- *(3) Sort [count#7204L DESC NULLS LAST], true, 0\n                              +- ShuffleQueryStage 1\n                                 +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1570]\n                                    +- *(2) HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                                       +- AQEShuffleRead coalesced\n                                          +- ShuffleQueryStage 0\n                                             +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1542]\n                                                +- *(1) HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                                                   +- *(1) ColumnarToRow\n                                                      +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n                        +- == Initial Plan ==\n                           Sort [count#7204L DESC NULLS LAST], true, 0\n                           +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1512]\n                              +- HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                                 +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1509]\n                                    +- HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                                       +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n\n\n"
   },
   "c113": {
    "code": "trips2.unpersist()",
    "out": "DataFrame[PULocationID: double, count: bigint]\n"
   },
   "c115": {
    "code": "from pyspark import StorageLevel\n\ntrips2.persist(StorageLevel.MEMORY_ONLY)\ntrips2.show()",
    "out": "+------------+------+\n|PULocationID| count|\n+------------+------+\n|        74.0|167207|\n|        41.0|150186|\n|        75.0|149227|\n|         7.0|137966|\n|        82.0|127071|\n|       166.0|114460|\n|       255.0| 92982|\n|        42.0| 88615|\n|       181.0| 87262|\n|        97.0| 84196|\n|       129.0| 76111|\n|        33.0| 73776|\n|        95.0| 71792|\n|        25.0| 69632|\n|        65.0| 65991|\n|       244.0| 64260|\n|       260.0| 59804|\n|        66.0| 54805|\n|       223.0| 54271|\n|       116.0| 39841|\n+------------+------+\nonly showing top 20 rows\n"
   },
   "c119": {
    "code": "trips3 = trips.groupby(trips[\"PULocationID\"]).count().orderBy(desc(\"count\"))\ntrips3.explain()",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- InMemoryTableScan [PULocationID#5360, count#7503L]\n      +- InMemoryRelation [PULocationID#5360, count#7503L], StorageLevel(memory, 1 replicas)\n            +- AdaptiveSparkPlan isFinalPlan=true\n               +- == Final Plan ==\n                  ResultQueryStage 2\n                  +- *(3) Sort [count#7204L DESC NULLS LAST], true, 0\n                     +- ShuffleQueryStage 1\n                        +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1739]\n                           +- *(2) HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                              +- AQEShuffleRead coalesced\n                                 +- ShuffleQueryStage 0\n                                    +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1711]\n                                       +- *(1) HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                                          +- *(1) ColumnarToRow\n                                             +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n               +- == Initial Plan ==\n                  Sort [count#7204L DESC NULLS LAST], true, 0\n                  +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1681]\n                     +- HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                        +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1678]\n                           +- HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                              +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n\n\n"
   },
   "c120": {
    "code": "(trips3.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#7503L DESC NULLS LAST], true, 0\n   +- HashAggregate(keys=[count#7503L], functions=[count(1)])\n      +- HashAggregate(keys=[count#7503L], functions=[partial_count(1)])\n         +- InMemoryTableScan [count#7503L]\n               +- InMemoryRelation [PULocationID#5360, count#7503L], StorageLevel(memory, 1 replicas)\n                     +- AdaptiveSparkPlan isFinalPlan=true\n                        +- == Final Plan ==\n                           ResultQueryStage 2\n                           +- *(3) Sort [count#7204L DESC NULLS LAST], true, 0\n                              +- ShuffleQueryStage 1\n                                 +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1739]\n                                    +- *(2) HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                                       +- AQEShuffleRead coalesced\n                                          +- ShuffleQueryStage 0\n                                             +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1711]\n                                                +- *(1) HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                                                   +- *(1) ColumnarToRow\n                                                      +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n                        +- == Initial Plan ==\n                           Sort [count#7204L DESC NULLS LAST], true, 0\n                           +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1681]\n                              +- HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                                 +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1678]\n                                    +- HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                                       +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n\n\n"
   },
   "c122": {
    "code": "spark.sparkContext.setCheckpointDir(\"checkpoint\")",
    "out": ""
   },
   "c123": {
    "code": "trips4 = trips3.checkpoint()",
    "out": ""
   },
   "c125": {
    "code": "(trips3.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#7503L DESC NULLS LAST], true, 0\n   +- HashAggregate(keys=[count#7503L], functions=[count(1)])\n      +- HashAggregate(keys=[count#7503L], functions=[partial_count(1)])\n         +- InMemoryTableScan [count#7503L]\n               +- InMemoryRelation [PULocationID#5360, count#7503L], StorageLevel(memory, 1 replicas)\n                     +- AdaptiveSparkPlan isFinalPlan=true\n                        +- == Final Plan ==\n                           ResultQueryStage 2\n                           +- *(3) Sort [count#7204L DESC NULLS LAST], true, 0\n                              +- ShuffleQueryStage 1\n                                 +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1739]\n                                    +- *(2) HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                                       +- AQEShuffleRead coalesced\n                                          +- ShuffleQueryStage 0\n                                             +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1711]\n                                                +- *(1) HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                                                   +- *(1) ColumnarToRow\n                                                      +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n                        +- == Initial Plan ==\n                           Sort [count#7204L DESC NULLS LAST], true, 0\n                           +- Exchange rangepartitioning(count#7204L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1681]\n                              +- HashAggregate(keys=[PULocationID#5360], functions=[count(1)])\n                                 +- Exchange hashpartitioning(PULocationID#5360, 200), ENSURE_REQUIREMENTS, [plan_id=1678]\n                                    +- HashAggregate(keys=[knownfloatingpointnormalized(normalizenanandzero(PULocationID#5360)) AS PULocationID#5360], functions=[partial_count(1)])\n                                       +- FileScan parquet [PULocationID#5360] Batched: true, DataFilters: [], Format: Parquet, Location: InMemoryFileIndex(1 paths)[file:/mnt/data/public/nyctaxi/green_2017], PartitionFilters: [], PushedFilters: [], ReadSchema: struct<PULocationID:double>\n\n\n"
   },
   "c126": {
    "code": "(trips4.groupby(\"count\").count().orderBy(desc(\"count\")).explain())",
    "out": "== Physical Plan ==\nAdaptiveSparkPlan isFinalPlan=false\n+- Sort [count#7503L DESC NULLS LAST], true, 0\n   +- Exchange rangepartitioning(count#7503L DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [plan_id=1824]\n      +- HashAggregate(keys=[count#7503L], functions=[count(1)])\n         +- Exchange hashpartitioning(count#7503L, 200), ENSURE_REQUIREMENTS, [plan_id=1821]\n            +- HashAggregate(keys=[count#7503L], functions=[partial_count(1)])\n               +- Project [count#7503L]\n                  +- Scan ExistingRDD[PULocationID#5360,count#7503L]\n\n\n"
   }
  };
  const META = {"final":{"python":"3.12.3","pyspark":"4.0.5","master":"local[4]","date":"2026-12-01"},"fix":{"python":"3.12.3","pyspark":"4.0.5","master":"local[4]","date":"2026-12-01"},"prune":{"python":"3.12.3","pyspark":"4.0.5","master":"local[4]","date":"2026-12-01"}};

  // ---- small helpers -------------------------------------------------------------------------
  const realEntry = (k) => {
    const e = REAL[k];
    if (!e) throw new Error('REAL has no entry ' + k);
    return e;
  };
  const realText = (k) => {
    const e = realEntry(k);
    return e.err ? (e.out ? e.out : '') + e.err : e.out;
  };
  const outLines = (k) => realEntry(k).out.replace(/\n+$/, '').split('\n');
  const lastNum = (k) => {
    const ls = outLines(k);
    return Number(ls[ls.length - 1]);
  };
  const fence = (s) => '```text\n' + String(s).replace(/\n+$/, '') + '\n```';
  const median = (a) => {
    const s = [...a].sort((x, y) => x - y);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const texText = (s) => '\\text{' + String(s).replace(/([\\{}_^%#&$~])/g, '\\$1') + '}';

  // ---- generic real cells --------------------------------------------------------------------
  // One REAL entry as a notebook cell: its code, and its output as a ```text block.
  function realCell({ key }) {
    const e = realEntry(key);
    const errLines = e.err ? e.err.split('\n') : [];
    return {
      key, code: e.code, out: fence(realText(key) || '(no output)'), ok: !e.err,
      printed: e.out.replace(/\n+$/, ''), final: errLines.length ? errLines[errLines.length - 1] : null,
    };
  }
  // Several REAL cells as one Markdown block: each cell's code in a python fence, then its output.
  function realCells({ keys }) {
    const parts = keys.map((k) => {
      const out = realText(k).replace(/\n+$/, '');
      return '```python\n' + realEntry(k).code + '\n```' + (out ? '\n' + fence(out) : '');
    });
    return { md: parts.join('\n\n') };
  }
  // A cell of the course notebook with its saved output (course server, full data).
  function nbCell({ cell }) {
    const c = NB['c' + cell];
    if (!c) throw new Error('NB has no cell ' + cell);
    return { code: c.code, out: c.out ? fence(c.out) : '', lines: c.out.replace(/\n+$/, '').split('\n').length };
  }
  // Number of lines a physical plan prints (REAL explain output), and whether it reads a cache.
  function planInfo({ key }) {
    const t = realEntry(key).out.replace(/\n+$/, '');
    const ls = t.split('\n').filter((l) => l.trim() !== '');
    return {
      lines: ls.length,
      readsCache: /InMemoryTableScan/.test(t),
      filled: /InMemoryRelation[\s\S]*isFinalPlan=true/.test(t),
      existingRdd: /Scan ExistingRDD/.test(t),
      fileScan: /FileScan/.test(t),
    };
  }

  // ---- the lesson table ------------------------------------------------------------------------
  function tripsView({ table, cols = ['PULocationID', 'trip_distance', 'fare_amount'] }) {
    const idx = cols.map((c) => table.columns.indexOf(c));
    const values = table.rows.map((r) => idx.map((i) => r[i]));
    const long = table.rows.map((r) => r[table.columns.indexOf('trip_distance')] > 5);
    return { rows: table.rows.map((r, i) => String(i + 1)), cols, values, longCount: long.filter(Boolean).length };
  }

  // ==========================================================================================
  // 1. Every action re-runs the lineage; cache() is filled by the first action (REAL acc.*)
  // ==========================================================================================
  const ACTIONS = [
    { key: 'acc.a1', label: 'count long trips', cached: false },
    { key: 'acc.a2', label: 'count by long', cached: false },
    { key: 'acc.a3', label: 'count long trips', cached: false },
    { key: 'acc.cache', label: 'cache()', cached: true, isCache: true },
    { key: 'acc.c1', label: 'count long trips', cached: true },
    { key: 'acc.c2', label: 'count by long', cached: true },
    { key: 'acc.c3', label: 'count long trips', cached: true },
    { key: 'acc.unpersist', label: 'unpersist(), then count', cached: false },
  ];
  function counterSeq() {
    let prev = lastNum('acc.setup');
    return ACTIONS.map((a) => {
      const c = lastNum(a.key);
      const d = c - prev;
      prev = c;
      return { ...a, counter: c, calls: d };
    });
  }
  // Worksheet: the first `through` steps of the counter story, filled up to `upTo`.
  function counterSheet({ upTo = 0, through = 8 }) {
    const seq = counterSeq().slice(0, through);
    const k = Math.max(0, Math.min(seq.length, upTo));
    const values = seq.map((s, i) => [texText(s.label), i < k ? s.calls : null, i < k ? s.counter : null]);
    return {
      rows: seq.map((s, i) => String(i + 1)), cols: ['step', 'calls', 'total'], values,
      filled: k, counter: k ? seq[k - 1].counter : 0, total: seq[seq.length - 1].counter,
    };
  }
  // roles: sheet (Matrix of counterSheet). One trace step per notebook step; patches counterUpTo.
  function counterWalk({ from = 0, to = 8 }) {
    const seq = counterSeq();
    const trace = [{ label: 'Calls so far: {=c}.', vars: { c: from ? seq[from - 1].counter : 0 },
      ops: [{ role: 'sheet', cmd: 'clear' }], patch: { counterUpTo: from } }];
    for (let i = from; i < to; i++) {
      const s = seq[i];
      const prev = i ? seq[i - 1].counter : 0;
      const why = s.isCache ? '`cache()` only marks the table. Nothing runs.'
        : s.calls === 0 ? 'Read from the cache: the UDF does not run.'
        : s.cached ? 'First action after `cache()`: compute once and store.'
        : 'No cache: the whole recipe runs again.';
      trace.push({
        label: `${s.label}: ${why} $${prev} + ${s.calls} = ${s.counter}$`,
        vars: { step: i + 1, calls: s.calls, counter: s.counter },
        ops: [{ role: 'sheet', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: s.calls ? 'accent' : 'good' } }],
        patch: { counterUpTo: i + 1 },
      });
    }
    return { trace, steps: trace.length - 1, final: seq[to - 1].counter };
  }
  // The rule the counters follow, for a table of n rows and `actions` actions.
  // cacheAfter = how many actions ran before cache() (null = never cached).
  // Each action before cache() runs the UDF on all n rows; the first action after cache() runs it once more
  // (filling the cache); later actions read the cache. Only for new queries built from the cached table:
  // see staleCalls for collect()/toPandas() on an object that already ran before cache().
  function callsModel({ n, actions, cacheAfter = null }) {
    if (cacheAfter !== null && cacheAfter < 0) cacheAfter = null; // -1 = never cached (Choice value)
    const per = [];
    for (let a = 1; a <= actions; a++) {
      if (cacheAfter === null || a <= cacheAfter) per.push(n);
      else per.push(a === cacheAfter + 1 ? n : 0);
    }
    return { per, total: sdk.sum(per), before: cacheAfter === null ? n * actions : n * Math.min(cacheAfter, actions) };
  }
  // The counter story checked against the model (n = 12, three actions, cache, three actions).
  function counterCheck() {
    const seq = counterSeq();
    const real = seq.filter((s) => !s.isCache && s.key !== 'acc.unpersist').map((s) => s.calls);
    const model = callsModel({ n: 12, actions: 6, cacheAfter: 3 }).per;
    return { real, model, same: real.join() === model.join(), total: seq[6].counter, afterUnpersist: seq[7].calls };
  }
  // Fresh vs stale objects (REAL fr.*, sa.*): which actions on `marked` re-ran the UDF after cache().
  function staleTable() {
    const fr = ['fr.collect1', 'fr.collect2', 'fr.count', 'fr.topandas'].map(lastNum);
    const saKeys = ['sa.setup', 'sa.cache', 'sa.filter_count', 'sa.collect', 'sa.count', 'sa.first', 'sa.show', 'sa.topandas', 'sa.select_star'];
    const sa = saKeys.map(lastNum);
    const d = (a, i) => a[i] - a[i - 1];
    return {
      fresh: { collect1: fr[0], collect2: fr[1] - fr[0], count: fr[2] - fr[1], toPandas: fr[3] - fr[2] },
      stale: {
        filterCount: d(sa, 2), collect: d(sa, 3), count: d(sa, 4), first: d(sa, 5), show: d(sa, 6), toPandas: d(sa, 7), selectStar: d(sa, 8),
      },
      shuffle: { show1: lastNum('sh.setup'), show2: lastNum('sh.show2') - lastNum('sh.setup'),
        fill: lastNum('sh.cache') - lastNum('sh.show2'), cachedShows: lastNum('sh.cached_show') - lastNum('sh.cache') },
    };
  }
  // Column pruning (REAL prune.*, fresh uncached table): queries that never read the UDF column skip it.
  function pruneCheck() {
    const c = ['prune.count', 'prune.other_column', 'prune.uses_column'].map(lastNum);
    return { wholeCount: c[0], otherColumn: c[1] - c[0], usesColumn: c[2] - c[1] };
  }
  // roles: code (Code pane), formula, table (live Matrix of counterSheet). One step per executed line.
  function recomputeCode() {
    const seq = counterSeq();
    const trace = [
      { label: 'Define the UDF. Each call adds 1 to `calls`.', code: 'udf', math: 'n', vars: { calls: 0 },
        ops: [{ role: 'table', cmd: 'clear' }] },
      { label: '`withColumn` only writes a step into the recipe. Nothing runs.', code: 'lineage', math: 'n', vars: { calls: 0 } },
    ];
    seq.slice(0, 7).forEach((s, i) => {
      const anchor = s.isCache ? 'cache' : s.cached ? 'cached' : 'action';
      const math = s.isCache ? 'cache' : s.cached ? (s.calls ? 'fill' : 'zero') : 'per';
      trace.push({
        label: s.isCache ? '`cache()` marks the table; calls stay at {=calls}.'
          : `${s.label}: ${s.calls} UDF calls, {=calls} so far.`,
        code: anchor, math, vars: { calls: s.counter, step: i + 1 },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + (i + 1) } },
          { role: 'table', cmd: 'fill', args: { cell: (i + 1) + ',total', value: s.counter } }],
      });
    });
    return { trace, total: seq[6].counter };
  }

  // ==========================================================================================
  // 2. Storage levels (REAL sl.levels, sl.explain, st.change_level)
  // ==========================================================================================
  function levelTable() {
    const out = {};
    for (const l of outLines('sl.levels')) {
      const m = l.match(/^(\S+)\s+(StorageLevel\(([^)]*)\))\s+(.*)$/);
      if (!m) continue;
      const f = m[3].split(',').map((s) => s.trim());
      out[m[1]] = {
        name: m[1], repr: m[2], text: m[4].trim(), useDisk: f[0] === 'True', useMemory: f[1] === 'True',
        useOffHeap: f[2] === 'True', deserialized: f[3] === 'True', replication: Number(f[4]),
      };
    }
    for (const l of outLines('sl.explain')) {
      const m = l.match(/^(\S+)\s+InMemoryRelation .*?(StorageLevel\(.*\))$/);
      if (m && out[m[1]]) out[m[1]].explain = m[2];
    }
    return out;
  }
  const LEVEL_NAMES = ['MEMORY_ONLY', 'MEMORY_AND_DISK', 'MEMORY_AND_DISK_DESER', 'DISK_ONLY', 'MEMORY_ONLY_2', 'MEMORY_AND_DISK_2', 'DISK_ONLY_2', 'OFF_HEAP', 'NONE'];
  function levelInfo({ level = 'MEMORY_AND_DISK_DESER' }) {
    const t = levelTable()[level];
    if (!t) throw new Error('unknown level ' + level);
    const yes = (b) => (b ? 'yes' : 'no');
    const md = [
      '| field | value |', '|---|---|',
      `| \`repr\` | \`${t.repr}\` |`, `| printed | ${t.text} |`,
      `| memory | ${yes(t.useMemory)} |`, `| disk | ${yes(t.useDisk)} |`,
      `| deserialized | ${yes(t.deserialized)} |`, `| copies | ${t.replication} |`,
      `| \`explain()\` shows | ${t.explain ? '`' + t.explain + '`' : '(not recorded for this level)'} |`,
    ].join('\n');
    return { ...t, md, copies: t.replication, isDefault: level === 'MEMORY_AND_DISK_DESER', twoCopiesNoDisk: t.replication === 2 && !t.useDisk };
  }
  // Space a persisted table takes across the cluster, in the same unit as `size`.
  function storageNeed({ size, level }) {
    const t = levelTable()[level];
    return { copies: t.replication, total: size * t.replication, memoryOnly: t.useMemory && !t.useDisk, diskOnly: t.useDisk && !t.useMemory };
  }
  // roles: code, formula, table (live Matrix of levelsSheet). One step per level and line.
  function levelsSheet({ upTo = 5 }) {
    const names = ['MEMORY_ONLY', 'MEMORY_AND_DISK', 'MEMORY_AND_DISK_DESER', 'DISK_ONLY', 'MEMORY_AND_DISK_2'];
    const t = levelTable();
    return {
      rows: names, cols: ['memory', 'disk', 'deserialized', 'copies'],
      values: names.map((n, i) => (i < upTo ? [t[n].useMemory ? 1 : 0, t[n].useDisk ? 1 : 0, t[n].deserialized ? 1 : 0, t[n].replication] : [null, null, null, null])),
    };
  }
  function levelsCode() {
    const names = ['MEMORY_ONLY', 'MEMORY_AND_DISK', 'MEMORY_AND_DISK_DESER', 'DISK_ONLY', 'MEMORY_AND_DISK_2'];
    const t = levelTable();
    const trace = [{ label: 'Loop over five storage levels, a new DataFrame each time.', code: 'loop', math: 'level',
      ops: [{ role: 'table', cmd: 'clear' }] }];
    names.forEach((n) => {
      trace.push({ label: `\`persist(StorageLevel.${n})\`: marked, not filled yet.`, code: 'persist', math: 'level', vars: { level: n },
        ops: [{ role: 'table', cmd: 'highlight', args: { sel: 'row:' + n } }] });
      trace.push({ label: `\`explain()\` prints \`${t[n].explain.replace('StorageLevel', 'SL')}\``, code: 'explain', math: 'copies',
        vars: { level: n, copies: t[n].replication },
        ops: [{ role: 'table', cmd: 'annotate', args: { sel: 'row:' + n, text: t[n].replication + 'x' } }] });
      trace.push({ label: '`unpersist()` drops the mark before the next level.', code: 'unpersist', math: 'level', vars: { level: n } });
    });
    return { trace, levels: names.length };
  }

  // ==========================================================================================
  // 3. Does caching pay? (REAL time.*; local run, machine-dependent)
  // ==========================================================================================
  function timingData() {
    const runs = (k) => outLines(k).filter((l) => /^run \d/.test(l)).map((l) => {
      const m = l.match(/highest ([\d.]+) s, lowest ([\d.]+) s/);
      return { high: Number(m[1]), low: Number(m[2]) };
    });
    const no = runs('time.no_cache');
    const ca = runs('time.cache');
    const first = Number(outLines('time.cache')[0].match(/([\d.]+) s/)[1]);
    const after = Number(outLines('time.unpersist')[0].match(/([\d.]+) s/)[1]);
    const t = median(no.map((r) => r.high));
    const t2 = median(ca.map((r) => r.high));
    return {
      noCache: no.map((r) => r.high), cached: ca.map((r) => r.high), first, afterUnpersist: after,
      t, t1: first, t2, ratio: t / t2,
      series: [
        { name: 'no cache', x: [1, 2, 3], y: no.map((r) => r.high) },
        { name: 'after cache()', x: [1, 2, 3, 4], y: [first, ...ca.map((r) => r.high)] },
      ],
    };
  }
  // k actions: without a cache each costs t; with one, the first costs t1 (compute + store), later ones t2.
  function payoff({ t, t1, t2, k }) {
    const noCache = k * t;
    const withCache = t1 + (k - 1) * t2;
    let breakEven = null;
    for (let j = 1; j <= 1000; j++) if (t1 + (j - 1) * t2 < j * t) { breakEven = j; break; }
    return { noCache, withCache, saved: noCache - withCache, ratio: t / t2, breakEven, pays: withCache < noCache };
  }
  // roles: code, formula, table (live Matrix of payoffSheet). One step per action.
  function payoffSheet({ t, t1, t2, k, upTo = 99 }) {
    const rows = [];
    const values = [];
    let a = 0;
    let b = 0;
    for (let j = 1; j <= k; j++) {
      a += t;
      b += j === 1 ? t1 : t2;
      rows.push(String(j));
      values.push(j <= upTo ? [sdk.round(a, 2), sdk.round(b, 2)] : [null, null]);
    }
    return { rows, cols: ['no_cache', 'with_cache'], values };
  }
  function payoffCode({ t, t1, t2, k }) {
    const trace = [{ label: 'Times from the local run, per action.', code: 'times', math: 'times', vars: { t, t1, t2 },
      ops: [{ role: 'table', cmd: 'clear' }] }];
    let a = 0;
    let b = 0;
    for (let j = 1; j <= k; j++) {
      a += t;
      trace.push({ label: `Action ${j} without a cache: $${sdk.round(a - t, 2)} + ${t} = ${sdk.round(a, 2)}$ s`, code: 'nocache', math: 'nocache',
        vars: { j, noCache: sdk.round(a, 2) }, ops: [{ role: 'table', cmd: 'fill', args: { cell: j + ',no_cache', value: sdk.round(a, 2) } }] });
      const c = j === 1 ? t1 : t2;
      b += c;
      trace.push({ label: `Action ${j} with the cache: ${j === 1 ? 'compute and store' : 'read the cache'}, $+${c}$ = ${sdk.round(b, 2)} s`,
        code: j === 1 ? 'first' : 'later', math: j === 1 ? 'first' : 'later',
        vars: { j, withCache: sdk.round(b, 2) }, ops: [{ role: 'table', cmd: 'fill', args: { cell: j + ',with_cache', value: sdk.round(b, 2) } }] });
    }
    const p = payoff({ t, t1, t2, k });
    trace.push({ label: p.pays ? `Cache wins from action ${p.breakEven}: {=saved|2} s saved over ${k} actions.`
      : `With only ${k} action(s) the cache costs ${sdk.round(-p.saved, 2)} s more; it would win from action ${p.breakEven}.`,
    code: 'compare', math: 'compare',
      vars: { saved: p.saved, breakEven: p.breakEven } });
    return { trace, ...p };
  }

  // ==========================================================================================
  // 4. Long lineages in a loop (REAL loop.*)
  // ==========================================================================================
  function planLines() {
    const parse = (k) => outLines(k).map((l) => Number(l.split(' ')[1]));
    return { none: parse('loop.no_ckpt'), every3: parse('loop.every3'), every4: parse('loop.every4'), its: sdk.range(10).map((i) => i + 1) };
  }
  // Lines printed by explain() after iteration i, checkpointing every `every` iterations (0 = never).
  function linesModel({ i, every = 0 }) {
    if (every && i % every === 0) return { lines: 2, since: 0, last: i };
    const last = every ? Math.floor(i / every) * every : 0;
    return { lines: 4 + 2 * (i - last), since: i - last, last };
  }
  function linesCheck({ every = 0 }) {
    const p = planLines();
    const real = every === 3 ? p.every3 : every === 4 ? p.every4 : p.none;
    const model = p.its.map((i) => linesModel({ i, every }).lines);
    return { real, model, same: real.join() === model.join(), at10: real[9] };
  }
  function lineageChart({ every = 3, upTo = 10 }) {
    const p = planLines();
    const k = Math.max(1, Math.min(10, upTo));
    const withC = every === 4 ? p.every4 : p.every3;
    return {
      series: [
        { name: 'no checkpoint', x: p.its.slice(0, k), y: p.none.slice(0, k) },
        { name: `checkpoint every ${every}`, x: p.its.slice(0, k), y: withC.slice(0, k) },
      ],
      now: p.none[k - 1], nowC: withC[k - 1], i: k,
    };
  }
  // roles: code, formula, chart. One step per loop iteration (and per checkpoint).
  function lineageCode({ every = 3, iterations = 10 }) {
    const trace = [{ label: 'Start: one select on the trips.', code: 'start', math: 'base', vars: { i: 0 } }];
    for (let i = 1; i <= iterations; i++) {
      const before = linesModel({ i, every: 0 }).lines;
      const m = linesModel({ i, every });
      trace.push({ label: `Iteration ${i}: one more groupBy, +2 plan lines.`, code: 'step', math: 'grow',
        vars: { i, lines: every && i % every === 0 ? 4 + 2 * (i - Math.floor((i - 1) / every) * every) : m.lines },
        ops: [{ role: 'chart', cmd: 'highlight', args: { sel: `point:no checkpoint,${i - 1}` } }] });
      if (every && i % every === 0) {
        trace.push({ label: `Checkpoint at iteration ${i}: the plan shrinks to 2 lines (no checkpoint: ${before}).`, code: 'ckpt', math: 'reset',
          vars: { i, lines: 2 },
          ops: [{ role: 'chart', cmd: 'highlight', args: { sel: `point:checkpoint every ${every},${i - 1}`, tone: 'good' } }] });
      }
    }
    return { trace, final: linesModel({ i: iterations, every }).lines };
  }

  // ==========================================================================================
  // 5. Checkpoints: eager, lazy, local (REAL ck.*)
  // ==========================================================================================
  function ckptCounts() {
    const ls = (k) => outLines(k).map(Number);
    const lazy = ls('ck.acc_lazy');
    const loc = ls('ck.acc_local');
    const eagerAfter = ls('ck.acc_eager_after');
    return {
      eager: { atCall: lastNum('ck.acc_eager'), afterTwo: eagerAfter[2] },
      lazy: { atCall: lazy[0], afterFirst: lazy[2], afterSecond: lazy[4] },
      local: { atCall: loc[0], afterOne: loc[2] },
      n: 12,
    };
  }
  // UDF calls of a checkpointed table of n rows, by mode, after `actions` actions on the result.
  function ckptCalls({ n, mode, actions = 1 }) {
    const atCall = mode === 'lazy' ? 0 : n;
    const total = mode === 'lazy' ? (actions >= 1 ? 2 * n : 0) : n;
    return { atCall, total, writesFiles: mode !== 'local', eager: mode !== 'lazy' };
  }
  function ckptCheck() {
    const c = ckptCounts();
    const n = c.n;
    return {
      ...c,
      eagerOk: c.eager.atCall === ckptCalls({ n, mode: 'eager', actions: 0 }).total && c.eager.afterTwo === ckptCalls({ n, mode: 'eager', actions: 2 }).total,
      lazyOk: c.lazy.atCall === 0 && c.lazy.afterFirst === ckptCalls({ n, mode: 'lazy', actions: 1 }).total && c.lazy.afterSecond === ckptCalls({ n, mode: 'lazy', actions: 2 }).total,
      localOk: c.local.atCall === ckptCalls({ n, mode: 'local', actions: 0 }).total && c.local.afterOne === ckptCalls({ n, mode: 'local', actions: 1 }).total,
    };
  }
  // roles: code, formula, table (live Matrix of modesSheet). One step per line.
  function modesSheet({ upTo = 3 }) {
    const c = ckptCounts();
    const rows = ['eager', 'lazy', 'local'];
    const vals = [[c.eager.atCall, c.eager.afterTwo, 1], [c.lazy.atCall, c.lazy.afterSecond, 1], [c.local.atCall, c.local.afterOne, 0]];
    return { rows, cols: ['at_call', 'after', 'files'], values: vals.map((v, i) => (i < upTo ? v : [null, null, null])) };
  }
  function modesCode() {
    const c = ckptCounts();
    const fill = (r, col, v) => ({ role: 'table', cmd: 'fill', args: { cell: r + ',' + col, value: v } });
    const trace = [
      { label: 'Point Spark at a folder for checkpoint files.', code: 'dir', math: 'n', ops: [{ role: 'table', cmd: 'clear' }] },
      { label: `Eager checkpoint: runs now, {=calls} UDF calls, files written.`, code: 'eager', math: 'eager', vars: { calls: c.eager.atCall },
        ops: [fill('eager', 'at_call', c.eager.atCall), fill('eager', 'files', 1)] },
      { label: `Two counts on the saved copy: still {=calls}.`, code: 'eager-use', math: 'eager', vars: { calls: c.eager.afterTwo },
        ops: [fill('eager', 'after', c.eager.afterTwo)] },
      { label: `Lazy checkpoint: nothing runs yet, {=calls} calls.`, code: 'lazy', math: 'lazy', vars: { calls: c.lazy.atCall },
        ops: [fill('lazy', 'at_call', c.lazy.atCall)] },
      { label: `First action: one pass to answer, one pass to write. $12 + 12 = {=calls}$`, code: 'lazy-use', math: 'lazy', vars: { calls: c.lazy.afterFirst },
        ops: [fill('lazy', 'files', 1)] },
      { label: `Second action reads the files: still {=calls}.`, code: 'lazy-use', math: 'lazy', vars: { calls: c.lazy.afterSecond },
        ops: [fill('lazy', 'after', c.lazy.afterSecond)] },
      { label: `Local checkpoint: runs now, {=calls} calls, kept on the executors, no files.`, code: 'local', math: 'local', vars: { calls: c.local.atCall },
        ops: [fill('local', 'at_call', c.local.atCall), fill('local', 'files', 0)] },
      { label: `An action on it: still {=calls}.`, code: 'local-use', math: 'local', vars: { calls: c.local.afterOne },
        ops: [fill('local', 'after', c.local.afterOne)] },
    ];
    return { trace };
  }

  // ==========================================================================================
  // 6. What a checkpoint leaves on disk (REAL nb.listing, ck.*; dataset coursecheckpoint)
  // ==========================================================================================
  function ckptFiles({ partitions, checkpoints = 1, dirCalls = 1 }) {
    const parts = partitions * checkpoints;
    return { parts, crc: parts, files: 2 * parts, rddFolders: checkpoints, appFolders: dirCalls };
  }
  function localListing() {
    const first = outLines('nb.listing');
    const app = first[1].split(' ')[0].split('/')[1];
    const rdd1 = first[2].split(' ')[0].split('/')[2];
    const files1 = (first[2].match(/\[(.*)\]/)[1].match(/'([^']+)'/g) || []).map((s) => s.slice(1, -1));
    const after = outLines('ck.lazy_action')[0].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
    const apps2 = outLines('ck.second_dir_call')[0].match(/'([^']+)'/g).map((s) => s.slice(1, -1));
    const parts = outLines('nb.partitions')[0].split(' ').map(Number);
    return { app, rdd1, files1, rdds: after, apps: apps2, partitions: parts[0], partsInFolder: files1.filter((f) => /^part-/.test(f)).length };
  }
  function localTree() {
    const l = localListing();
    const files = l.files1.map((f) => ({ id: 'f-' + f.replace(/[^a-z0-9]/gi, ''), label: '`' + f + '`' }));
    return {
      root: {
        id: 'ckdir', label: '`checkpoint/`', note: 'the folder given to setCheckpointDir',
        children: [{
          id: 'app', label: '`' + l.app + '/`', note: 'one per setCheckpointDir call',
          children: [l.rdd1].map((r) => ({
            id: 'r-' + r, label: '`' + r + '/`', note: r === l.rdd1 ? 'trips4 = trips3.checkpoint()' : undefined,
            children: r === l.rdd1 ? files : undefined,
          })).map((n) => JSON.parse(JSON.stringify(n))),
        }],
      },
      ...l,
    };
  }
  function courseTree({ course }) {
    const apps = course.apps;
    const root = {
      id: 'ckdir', label: '`checkpoint/`', note: 'next to the course notebook',
      children: apps.map((a, i) => ({
        id: 'app' + i, label: '`' + a.name + '/`',
        children: a.rdds.map((r) => ({
          id: 'app' + i + '-' + r.name, label: '`' + r.name + '/`', note: `${r.parts} part files + ${r.crc} .crc`,
          children: [{ id: 'app' + i + '-' + r.name + '-first', label: '`' + r.first + '`' }, { id: 'app' + i + '-' + r.name + '-dots', label: '…' },
            { id: 'app' + i + '-' + r.name + '-last', label: '`' + r.last + '`' }],
        })),
      })),
    };
    const totalParts = sdk.sum(apps.flatMap((a) => a.rdds.map((r) => r.parts)));
    return { root, apps: apps.length, totalParts, totalFiles: 2 * totalParts, partsPerRdd: apps[0].rdds[0].parts, rddName: apps[0].rdds[0].name };
  }
  // roles: code, formula, tree. One step per folder level.
  function filesCode() {
    const l = localListing();
    const trace = [
      { label: '`os.walk` visits `checkpoint/` first: no files at the top.', code: 'walk', math: 'dir', vars: { folder: 'checkpoint' },
        ops: [{ role: 'tree', cmd: 'highlight', args: { sel: 'node:ckdir' } }] },
      { label: 'Inside: one folder named by a random id, made by `setCheckpointDir`.', code: 'walk', math: 'app', vars: { folder: l.app.slice(0, 8) + '…' },
        ops: [{ role: 'tree', cmd: 'highlight', args: { sel: 'node:app' } }] },
      { label: `\`${l.rdd1}/\`: one checkpointed table, ${l.partitions} partitions.`, code: 'walk', math: 'rdd', vars: { partitions: l.partitions },
        ops: [{ role: 'tree', cmd: 'highlight', args: { sel: 'node:r-' + l.rdd1 } }] },
      { label: `One \`part-\` file per partition plus its \`.crc\`: $${l.partitions} \\times 2 = ${l.files1.length}$ files.`, code: 'print', math: 'files',
        vars: { partitions: l.partitions, files: l.files1.length }, ops: [{ role: 'tree', cmd: 'pulse', args: { sel: 'node:r-' + l.rdd1 } }] },
    ];
    return { trace, files: l.files1.length };
  }

  // ---- Application: the right value and computed mistakes, for decision options ---------------
  const s2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
  function payoffChoices({ t, t1, t2, k }) {
    const p = payoff({ t, t1, t2, k });
    return {
      right: s2(p.saved),
      noFirst: s2(p.noCache - k * t2),          // forgot that the filling action costs t1
      tAsFirst: s2(p.noCache - (t + (k - 1) * t2)), // used t for the filling action
      oneLess: s2((k - 1) * t - p.withCache),   // counted one action fewer without the cache
      noCache: s2(p.noCache), withCache: s2(p.withCache),
    };
  }
  function filesChoices({ partitions, rounds, every }) {
    const checkpoints = Math.floor(rounds / every);
    const f = ckptFiles({ partitions, checkpoints });
    return { checkpoints, files: f.files, noCrc: f.parts, oneCkpt: 2 * partitions, perRound: 2 * partitions * rounds };
  }
  function loopChoices({ rounds, every }) {
    return {
      withCk: linesModel({ i: rounds, every }).lines,
      none: linesModel({ i: rounds, every: 0 }).lines,
      oneBefore: linesModel({ i: rounds - 1, every }).lines,
    };
  }

  // ==========================================================================================
  // Quiz generators
  // ==========================================================================================
  const pick = (rng, a) => a[rng.int(0, a.length - 1)];
  // Recomputation count. cacheAfter null = never cached.
  // Keep only misconceptions whose value differs clearly from the answer they are keyed to; null when fewer
  // than `min` remain for the main answer (the generator then redraws).
  function finish(vars, ms, main, min = 2) {
    const far = (m) => {
      const v = vars[m.var];
      const a = vars[m.for];
      return typeof v === 'number' && v >= 0 && Math.abs(v - a) > Math.max(0.05, 0.03 * Math.abs(a));
    };
    const kept = ms.filter(far);
    if (kept.filter((m) => m.for === main).length < min) return null;
    return { vars, misconceptions: kept };
  }
  function callsDraw(rng, difficulty, mode) {
    const n = pick(rng, [8, 10, 12, 15, 20, 24, 30, 40]);
    const k = rng.int(mode === 'mid' ? 3 : 2, difficulty === 1 ? 3 : difficulty === 2 ? 4 : 6);
    // mid: cache() after action 1..k-2, so at least one action reads the filled cache
    const cacheAfter = mode === 'none' ? null : mode === 'first' ? 0 : rng.int(1, k - 2);
    const r = callsModel({ n, actions: k, cacheAfter });
    const story = cacheAfter === null ? 'never calls `cache()`'
      : cacheAfter === 0 ? 'calls `cache()` before the first action'
      : `calls \`cache()\` after action ${cacheAfter}`;
    const vars = { n, k, cacheAfter: cacheAfter === null ? -1 : cacheAfter, story, total: r.total, before: r.before,
      fill: cacheAfter === null ? 0 : (k > cacheAfter ? n : 0), later: 0, perList: r.per.join(' + '),
      wrongAll: n * k, wrongOnce: n, wrongNoFill: cacheAfter === null ? -1 : n * cacheAfter,
      wrongOneLess: n * (k - 1), wrongCacheRuns: cacheAfter === null ? -1 : r.total + n };
    return finish(vars, [
      { var: 'wrongAll', feedback: 'That is every action running the UDF. After `cache()` is filled, later actions read the stored rows.', for: 'total' },
      { var: 'wrongOnce', feedback: 'Without a filled cache Spark keeps nothing: each action before `cache()` runs the whole recipe.', for: 'total' },
      { var: 'wrongNoFill', feedback: '`cache()` is lazy: the first action after it still runs the UDF once, to fill the cache.', for: 'total' },
      { var: 'wrongOneLess', feedback: 'Count every action that runs without a filled cache; the first one is not free.', for: 'total' },
      { var: 'wrongCacheRuns', feedback: '`cache()` itself runs nothing; only the next action computes and stores.', for: 'total' },
    ], 'total');
  }
  function callsQ({ rng, difficulty }) {
    for (;;) {
      const mode = difficulty === 1 ? pick(rng, ['none', 'first']) : pick(rng, ['none', 'first', 'mid', 'mid']);
      const q = callsDraw(rng, difficulty, mode);
      if (q) return q;
    }
  }
  // The same count, always with cache() between two actions (for the step-by-step version).
  function callsMidQ({ rng }) {
    for (;;) {
      const q = callsDraw(rng, 3, 'mid');
      if (q) return q;
    }
  }
  // Does caching pay?
  function payoffQ({ rng, difficulty }) {
    for (;;) {
      const t = pick(rng, [2, 2.5, 3, 4, 5, 6]);
      const t1 = sdk.round(t + pick(rng, [0.5, 1, 1.5, 2]), 2);
      const t2 = pick(rng, [0.2, 0.25, 0.4, 0.5]);
      const k = rng.int(difficulty === 1 ? 2 : 3, difficulty === 3 ? 10 : 6);
      const p = payoff({ t, t1, t2, k });
      const wrongNoFirst = k * t2;
      const wrongNoCacheOnce = t;
      if (Math.abs(wrongNoFirst - p.withCache) < 0.3 || Math.abs(wrongNoCacheOnce - p.noCache) < 0.3) continue;
      return {
        vars: { t, t1, t2, k, noCache: p.noCache, withCache: p.withCache, saved: p.saved, ratio: p.ratio, breakEven: p.breakEven,
          km1: k - 1, laterSum: (k - 1) * t2, wrongNoFirst, wrongSavedFlip: p.withCache - p.noCache, wrongRatio: t1 / t2,
          wrongNoCacheOnce, wrongBEOne: p.breakEven === 1 ? -1 : 1, wrongBEPlus: p.breakEven + 1, firstPlusOne: t1 + t2, twoNoCache: 2 * t,
          wrongEveryFirst: k * t1, wrongRatioInv: t2 / t },
        misconceptions: [
          { var: 'wrongBEOne', feedback: 'The first action after `cache()` costs more than an uncached one (t₁ > t), so one action never pays.', for: 'breakEven' },
          { var: 'wrongBEPlus', feedback: 'Check the smaller count: compare t₁ + (k − 1)·t₂ with k·t for each k in turn and stop at the first win.', for: 'breakEven' },
          { var: 'wrongNoFirst', feedback: 'The first action after `cache()` still computes everything and stores it: it costs t₁, not t₂.', for: 'withCache' },
          { var: 'wrongEveryFirst', feedback: 'Only the first action after `cache()` pays t₁; later ones read the stored rows for t₂.', for: 'withCache' },
          { var: 'wrongRatioInv', feedback: 'Upside down: divide the slow time by the fast time, t ÷ t₂.', for: 'ratio' },
          { var: 'wrongNoCacheOnce', feedback: 'Without a cache, every one of the k actions runs the whole recipe: k × t.', for: 'noCache' },
          { var: 'wrongSavedFlip', feedback: 'Saved time is (no cache) − (with cache), so it is positive when the cache helps.', for: 'saved' },
          { var: 'wrongRatio', feedback: 'The speed-up of a later action compares t with t₂; t₁ is the one-off filling cost.', for: 'ratio' },
        ],
      };
    }
  }
  // Storage across the cluster.
  function storageQ({ rng }) {
    for (;;) {
      const size = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12]);
      const level = pick(rng, ['MEMORY_ONLY', 'MEMORY_ONLY_2', 'MEMORY_AND_DISK_2', 'DISK_ONLY', 'DISK_ONLY_2', 'MEMORY_AND_DISK']);
      const s = storageNeed({ size, level });
      const wrong1 = s.copies === 1 ? size * 2 : size;
      return {
        vars: { size, level, copies: s.copies, total: s.total, wrongCopies: wrong1, wrongHalf: size / 2 },
        misconceptions: [
          { var: 'wrongCopies', feedback: s.copies === 1 ? 'Only levels ending in `_2` keep a second copy.' : 'The `_2` means each partition is stored on two executors: twice the space.', for: 'total' },
          { var: 'wrongHalf', feedback: 'Spark does not split one copy between memory and disk to save space; count whole copies.', for: 'total' },
        ],
      };
    }
  }
  // Plan length in a loop.
  function linesQ({ rng, difficulty }) {
    for (;;) {
      const i = rng.int(3, difficulty === 1 ? 6 : 12);
      const every = difficulty === 1 ? 0 : pick(rng, [2, 3, 4, 5]);
      const m = linesModel({ i, every });
      const noCk = linesModel({ i, every: 0 }).lines;
      if (every && (m.lines === noCk)) continue;
      const vars = { i, every, lines: m.lines, last: m.last, since: m.since, noCk, wrongNoCk: noCk,
        wrongFromOne: m.lines === 2 ? -1 : m.lines - 2, wrongTwo: 2, wrongNoBase: m.lines === 2 ? 4 : 2 * m.since,
        wrongCkGrows: m.lines === 2 ? 4 + 2 * every : -1,
        everyText: every ? `a checkpoint every ${every} iterations (after iterations ${every}, ${2 * every}, …)` : 'no checkpoint' };
      const q = finish(vars, [
        { var: 'wrongNoCk', feedback: 'A checkpoint cuts the plan back: count only the iterations since the last checkpoint.', for: 'lines' },
        { var: 'wrongFromOne', feedback: 'The first iteration already prints 6 lines: 4 + 2 × 1. You started at 2 + 2 × 1.', for: 'lines' },
        { var: 'wrongTwo', feedback: 'Only the iteration that checkpoints prints 2 lines; later iterations grow again.', for: 'lines' },
        { var: 'wrongNoBase', feedback: 'Keep the 4 lines of the starting plan: 4 + 2 × (rounds since the checkpoint).', for: 'lines' },
        { var: 'wrongCkGrows', feedback: 'This round checkpoints, so its plan is just the 2-line scan of the saved rows.', for: 'lines' },
      ], 'lines');
      if (q) return q;
    }
  }
  // Checkpoint calls.
  function ckptQ({ rng, difficulty }) {
    for (;;) {
      const n = pick(rng, [10, 12, 15, 20, 25, 40]);
      const mode = difficulty === 1 ? pick(rng, ['eager', 'local']) : pick(rng, ['eager', 'lazy', 'lazy', 'local']);
      const actions = rng.int(1, 4);
      const r = ckptCalls({ n, mode, actions });
      const lazy = mode === 'lazy';
      const call = mode === 'eager' ? 'saved = tagged.checkpoint()' : lazy ? 'saved = tagged.checkpoint(eager=False)' : 'saved = tagged.localCheckpoint()';
      const vars = { n, mode, actions, call, total: r.total, atCall: r.atCall,
        wrongEach: lazy ? 2 * n + n * (actions - 1) : n * (actions + 1), wrongOnce: lazy ? n : -1, wrongDouble: lazy ? -1 : 2 * n,
        wrongZero: 0, wrongLazyAtCall: lazy && actions !== 2 ? 3 * n : -1 }; // at 2 actions 3n is wrongEach
      const q = finish(vars, [
        { var: 'wrongEach', feedback: 'Actions on the checkpointed result read the saved copy; they do not rerun the UDF.', for: 'total' },
        { var: 'wrongOnce', feedback: 'A lazy checkpoint computes twice at its first action: once to answer, once to write the files.', for: 'total' },
        { var: 'wrongDouble', feedback: 'Only the lazy checkpoint computes twice. An eager one (and a local one) computes once.', for: 'total' },
        { var: 'wrongZero', feedback: lazy ? 'Lazy only means "later": the first action on the result does the work.' : 'This checkpoint is eager: it computes right away, at the call.', for: 'total' },
        { var: 'wrongLazyAtCall', feedback: 'A lazy checkpoint computes nothing at the call; it computes twice at its first action.', for: 'total' },
      ], 'total');
      if (q) return q;
    }
  }
  // Files in the checkpoint folder.
  function filesQ({ rng, difficulty }) {
    for (;;) {
      const partitions = pick(rng, [2, 3, 4, 6, 8, 12, 16]);
      const checkpoints = difficulty === 1 ? 1 : rng.int(1, 3);
      const dirCalls = difficulty === 3 ? rng.int(1, 2) : 1;
      const f = ckptFiles({ partitions, checkpoints, dirCalls });
      const vars = { partitions, checkpoints, dirCalls, files: f.files, parts: f.parts, crc: f.crc, rddFolders: f.rddFolders, appFolders: f.appFolders,
        wrongNoCrc: f.parts, wrongOne: 2 * partitions, wrongApps: dirCalls > 1 ? f.files * dirCalls : -1,
        wrongFolders: f.files + checkpoints + dirCalls, wrongPartsOnly: partitions };
      const q = finish(vars, [
        { var: 'wrongNoCrc', feedback: 'Every `part-` file has a hidden `.crc` partner (a checksum), so double the count.', for: 'files' },
        { var: 'wrongOne', feedback: 'Each `checkpoint()` call writes its own `rdd-N` folder with a full set of files.', for: 'files' },
        { var: 'wrongApps', feedback: 'The id folder only groups the `rdd-N` folders; it adds no files of its own.', for: 'files' },
        { var: 'wrongFolders', feedback: 'Count files only, not the folders that hold them.', for: 'files' },
        { var: 'wrongPartsOnly', feedback: "That is one checkpoint's part files without their `.crc` partners.", for: 'files' },
      ], 'files');
      if (q) return q;
    }
  }
  // Find the error in a payoff computation.
  function payoffErrQ({ rng }) {
    for (;;) {
      const t = pick(rng, [2, 3, 4, 5]);
      const t1 = t + pick(rng, [1, 1.5, 2]);
      const t2 = pick(rng, [0.25, 0.5]);
      const k = rng.int(4, 8);
      const p = payoff({ t, t1, t2, k });
      const wrong = rng.int(1, 2);
      const withWrong = k * t2;
      const withShown = wrong === 1 ? withWrong : p.withCache;
      const noShown = wrong === 2 ? (k - 1) * t : p.noCache;
      const steps = [
        `Without a cache, each of the ${k} actions runs the whole recipe: ${sdk.round(t, 2)} s each.`,
        wrong === 1 ? `With the cache: every action reads stored rows, $${k} \\times ${t2} = ${sdk.round(withWrong, 2)}$ s.`
          : `With the cache: $${t1} + ${k - 1} \\times ${t2} = ${sdk.round(p.withCache, 2)}$ s.`,
        wrong === 2 ? `Without the cache: $${k - 1} \\times ${t} = ${sdk.round(noShown, 2)}$ s (the first action is free).`
          : `Without the cache: $${k} \\times ${t} = ${sdk.round(p.noCache, 2)}$ s.`,
        `Saved: $${sdk.round(noShown, 2)} - ${sdk.round(withShown, 2)} = ${sdk.round(noShown - withShown, 2)}$ s.`,
      ];
      if (Math.abs((noShown - withShown) - p.saved) < 0.3) continue;
      return { vars: { steps, wrong, t, t1, t2, k, fixValue: wrong === 1 ? p.withCache : p.noCache, saved: p.saved, withCache: p.withCache, noCache: p.noCache } };
    }
  }
  // A level-3 case: one pipeline, three questions sharing one draw.
  function caseQ({ rng }) {
    for (;;) {
      const n = pick(rng, [12, 15, 20, 24]);
      const k = rng.int(3, 5);
      const cacheAfter = rng.int(1, k - 1);
      const r = callsModel({ n, actions: k, cacheAfter });
      const t = pick(rng, [3, 4, 5]);
      const t1 = t + 1;
      const t2 = pick(rng, [0.25, 0.5]);
      const p = payoff({ t, t1, t2, k: 6 });
      const partitions = pick(rng, [4, 6, 8]);
      const f = ckptFiles({ partitions, checkpoints: 2 });
      if (r.total === n * k) continue;
      return { vars: { n, k, cacheAfter, total: r.total, t, t1, t2, six: 6, noCache6: p.noCache, withCache6: p.withCache, saved6: p.saved,
        partitions, files: f.files, wrongAll: n * k, wrongNoCrc: f.parts },
      misconceptions: [
        { var: 'wrongAll', feedback: 'Actions after the cache is filled read stored rows.', for: 'total' },
        { var: 'wrongNoCrc', feedback: 'Count the `.crc` partner of every `part-` file.', for: 'files' },
      ] };
    }
  }

  // ==========================================================================================
  // Mock exam: one draw per attempt (examData), one generator for every exam item (examQ).
  // Every answer comes from the rules above, which examples.yaml checks against the real runs.
  // ==========================================================================================
  const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16); };
  function examData(rng) {
    for (;;) {
      const n = pick(rng, [12, 15, 20, 24, 30]);
      const k = rng.int(4, 6);
      const c = rng.int(1, k - 2);
      const t = pick(rng, [2, 2.5, 3, 4]);
      const t1 = t + pick(rng, [0.5, 1, 1.5, 2.5, 3]);
      const t2 = pick(rng, [0.25, 0.4, 0.5]);
      const kT = rng.int(3, 8);
      const size = pick(rng, [6, 8, 10, 12]);
      const mem = size - pick(rng, [2, 4]);
      const R = rng.int(7, 12);
      const E = pick(rng, [3, 4, 5]);
      const p = pick(rng, [4, 6, 8]);
      if (R % E === 0) continue; // the last round is not a checkpoint round, so the plan has regrown
      return { n, k, c, t, t1, t2, kT, size, mem, R, E, p };
    }
  }
  function examQ({ rng }) {
    const d = examData(rng);
    const calls = callsModel({ n: d.n, actions: d.k, cacheAfter: d.c });
    const pay = payoff({ t: d.t, t1: d.t1, t2: d.t2, k: d.kT });
    const lnNo = linesModel({ i: d.R, every: 0 });
    const lnCk = linesModel({ i: d.R, every: d.E });
    const ckpts = Math.floor(d.R / d.E);
    const files = ckptFiles({ partitions: d.p, checkpoints: ckpts });
    const lazy = ckptCalls({ n: d.n, mode: 'lazy', actions: 2 });
    const vars = {
      storyKey: fnv(JSON.stringify(d)),
      ...d,
      callsBefore: calls.before, callsFill: d.n, callsTotal: calls.total, perList: calls.per.join(' + '),
      wrongAll: d.n * d.k, wrongNoFill: calls.before, wrongBeforePlus: d.n * (d.c + 1),
      noCache: pay.noCache, withCache: pay.withCache, saved: pay.saved, breakEven: pay.breakEven, kTm1: d.kT - 1,
      wrongNoFirst: d.kT * d.t2, wrongAllFirst: d.kT * d.t1, wrongNoCacheOnce: d.t,
      wrongBEOne: 1, wrongBEPlus: pay.breakEven + 1,
      space2: d.size * 2, wrongSpaceOne: d.size, wrongSpaceHalf: d.size / 2,
      linesNo: lnNo.lines, linesCk: lnCk.lines, lastCk: lnCk.last, sinceCk: lnCk.since, ckpts,
      wrongLinesBase: 2 + 2 * d.R, wrongLinesNoBase: 2 * d.R, wrongLinesCkNo: lnNo.lines, wrongLinesTwo: 2,
      files: files.files, parts: files.parts, wrongFilesNoCrc: files.parts, wrongFilesOne: 2 * d.p,
      lazyCalls: lazy.total, wrongLazyOnce: d.n, wrongLazyEach: 3 * d.n,
    };
    const ms = [
      { var: 'wrongAll', for: 'callsTotal', feedback: 'After the cache is filled, later actions read it and add 0.' },
      { var: 'wrongNoFill', for: 'callsTotal', feedback: '`cache()` is lazy: the first action after it still runs the UDF once to fill it.' },
      { var: 'wrongBeforePlus', for: 'callsBefore', feedback: 'The filling action comes after `cache()`; count only the actions before it.' },
      { var: 'wrongNoFirst', for: 'withCache', feedback: 'The first action after `cache()` costs t₁: it computes and stores.' },
      { var: 'wrongAllFirst', for: 'withCache', feedback: 'Only the first cached action pays t₁; later ones pay t₂.' },
      { var: 'wrongNoCacheOnce', for: 'noCache', feedback: 'Without a cache every action pays t.' },
      { var: 'wrongBEOne', for: 'breakEven', feedback: 'One action never pays: t₁ > t.' },
      { var: 'wrongBEPlus', for: 'breakEven', feedback: 'Check each k in turn and stop at the first win.' },
      { var: 'wrongSpaceOne', for: 'space2', feedback: '`_2` keeps two copies: twice the space.' },
      { var: 'wrongSpaceHalf', for: 'space2', feedback: 'Copies are whole; nothing is split to save space.' },
      { var: 'wrongLinesBase', for: 'linesNo', feedback: 'Round 1 prints 6 lines: 4 + 2 × 1.' },
      { var: 'wrongLinesNoBase', for: 'linesNo', feedback: 'Keep the 4 lines of the starting plan.' },
      { var: 'wrongLinesCkNo', for: 'linesCk', feedback: 'A checkpoint cuts the plan; count only the rounds since the last one.' },
      { var: 'wrongLinesTwo', for: 'linesCk', feedback: 'Only a checkpoint round prints 2 lines; later rounds grow again.' },
      { var: 'wrongFilesNoCrc', for: 'files', feedback: 'Each part file has a hidden `.crc` partner.' },
      { var: 'wrongFilesOne', for: 'files', feedback: 'Each checkpoint writes its own `rdd-N` folder.' },
      { var: 'wrongLazyOnce', for: 'lazyCalls', feedback: 'A lazy checkpoint computes twice at its first action: answer, then write.' },
      { var: 'wrongLazyEach', for: 'lazyCalls', feedback: 'Actions after the first read the saved files.' },
    ];
    const far = (m) => Math.abs(vars[m.var] - vars[m.for]) > Math.max(0.05, 0.03 * Math.abs(vars[m.for]));
    return { vars, misconceptions: ms.filter(far) };
  }

  // Math & Code traces: the derivation and the code share anchor names, so each step lights both.
  const paired = (fn) => (args) => {
    const r = fn(args || {});
    r.trace.forEach((s) => { if (s.code) s.math = s.code; else delete s.math; });
    return r;
  };

  return {
    fns: {
      realCell, realCells, nbCell, planInfo, tripsView,
      counterSheet, counterWalk, callsModel, counterCheck, staleTable, pruneCheck, recomputeCode: paired(recomputeCode),
      levelInfo, storageNeed, levelsSheet, levelsCode: paired(levelsCode),
      timingData, payoff, payoffSheet, payoffCode: paired(payoffCode),
      planLines, linesModel, linesCheck, lineageChart, lineageCode: paired(lineageCode),
      ckptCounts, ckptCalls, ckptCheck, modesSheet, modesCode: paired(modesCode),
      ckptFiles, localListing, localTree, courseTree, filesCode: paired(filesCode),
      payoffChoices, filesChoices, loopChoices,
    },
    generators: { examQ, callsQ, callsMidQ, payoffQ, storageQ, linesQ, ckptQ, filesQ, payoffErrQ, caseQ },
  };
}
