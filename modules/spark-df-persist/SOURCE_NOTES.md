# Source notes — Spark DataFrames IV: Caching, Persistence and Checkpoints

## Source
- File: `Spark DataFrame API.ipynb` (course lab notebook, 171 cells, folder `spark-dataframe-exercises/`) | Sections: **Persistence** (cells 98–116) and **Checkpointing** (cells 117–126) | Date: 2026-10-05 (session date of the sibling modules)
- Also used: the `checkpoint/` folder next to the notebook (left by earlier runs of cells 122–123), summarised by the build script into `datasets/coursecheckpoint.yaml`.
- **Not taught here:** cells 127–134 (Problems 2, 3 and 4: `pudo`, `ave_amount`, `pickup`) sit under the Checkpointing heading but use no checkpointing; they belong to `spark-df-formats` (its Errata already note "Problems 2–4 sit under the Checkpointing heading"). Cells 135+ (JSON, text files) also belong there.
- The notebook ran on the course server (`/mnt/data/public/nyctaxi/green_2017`, Parquet, 2.7 M trips, PULocationID as `double`). Its saved outputs are copied into `logic.js` as `NB` (cells 100–126) by the build script and shown labelled "saved output, full data".

## Real runs (how every learner-visible Spark output was made)
- Runtime: shared WSL harness (`/opt/spark-rt/run.sh`), **PySpark 4.0.5**, **Python 3.12.3**, OpenJDK 17, **classic `local[4]` on Linux** (not Spark Connect), session time zone UTC, Spark UI off, log level OFF, date 2026-12-01. No checkpoint directory preset: cells call `setCheckpointDir` themselves.
- Data: `taxi12` (the 12 lesson trips of spark-df-basics/-formats, 10 columns), written to `taxi12.csv` by a hidden first cell and read with `header=True, inferSchema=True` (PULocationID is `int` here, `double` in the notebook).
- Column pruning: `prune.py` → `prune.json` (`prune.*`, fresh uncached table): `tagged.count()` +0 UDF calls, `tagged.groupBy("VendorID").count().count()` +0, `tagged.filter("long").count()` +12 [column-pruning]. This is why every counted action in the lessons, quiz prompts and the Application reports reads the UDF column.
- Files (in the worker's scratch folder, outside the repo): `final.py` → `final.json` (notebook replay, fresh-object demos, storage levels, stale objects, shuffle counter, checkpoints, loops, timing), `fix.py` → `fix.json` (the clean counter story `acc.*` and the uncached/checkpointed `toDebugString` `dbg.*`). Exploratory runs `cells1–3.py` were used only to design probes; none of their outputs ship (see "Discarded probes").
- `build.mjs` copies the JSON into `REAL` in `logic.js` (never typed by hand), drops Java `\tat …` frames from error text, copies the notebook's saved outputs into `NB`, and writes `datasets/coursecheckpoint.yaml` from a listing of the course `checkpoint/` folder. `final.json`'s own `acc.*` keys are not used (its second action was `filter(...).collect()`, which runs the UDF 16 times on 12 rows: once in the filter and again for the 4 kept rows — real, but it muddles the counting story).
- **Timings are machine-dependent.** The timing cells (3,000,000 rows from `spark.range`, a deliberately slow Python UDF, mean per zone) were run once on a laptop; lessons label them "local run" and teach ratios. Medians of 3: uncached 2.27 s, first action after `cache()` 3.05 s, later cached 0.38 s, after `unpersist()` 2.32 s.

## Concept inventory (notebook order)
1. `explain()` shows the DAG (plan) of a DataFrame — cell 99–101 (`trips2` and its child query) → `nb.c100`, `nb.c101`.
2. The child DAG repeats the parent DAG, so the parent is recomputed — cell 105.
3. `cache()` / `persist()` to avoid recomputing — cell 106; persistence is not eager, filled by the next action — cell 107–108.
4. Child `explain()` after caching shows `InMemoryTableScan` / `InMemoryRelation … StorageLevel(disk, memory, deserialized, 1 replicas)` — cell 109.
5. `unpersist()` — cells 112–113.
6. `persist(StorageLevel.MEMORY_ONLY)`; default `MEMORY_AND_DISK_DESER`; `cache()` uses that default — cells 114–116.
7. Checkpointing: the ancestor DAG stays after persisting; deep DAGs in iterative (ML) algorithms; checkpoint saves state to the checkpoint directory — cell 118.
8. `setCheckpointDir("checkpoint")` first — cells 121–122; `trips4 = trips3.checkpoint()` — cell 123.
9. Checkpoints are eager by default; `eager` parameter; work with the returned DataFrame — cell 124; `trips3` keeps its plan (cell 125), `trips4`'s child plan ends in `Scan ExistingRDD` (cell 126).

## Formulas (rules shown by the real runs; checked in examples.yaml)
- UDF calls over actions on new queries from one table of n rows: `calls = n·a_before + n·[an action after cache()]` (counterCheck: 12, 12, 12 | cache | 12, 0, 0).
- Space for a persisted table: `size × replication` (StorageLevel field 5).
- Payoff over k actions: `k·t` vs `t₁ + (k−1)·t₂`; break-even = first k where the cached total is smaller (k = 2 for the local run).
- Plan length in the lesson loop: `L(i) = 4 + 2(i − c)`, `L(c) = 2` at a checkpoint round c (verified for i = 1–10 with no checkpoint, every 3, every 4). This is specific to that loop (one groupBy/agg/withColumn per round); quiz prompts state the 4 + 2i pattern before asking.
- Checkpoint UDF calls on n rows: eager n at the call; lazy 0 at the call and 2n at its first action; local n; then 0.
- Checkpoint files: `2 × partitions × checkpoints` (part files + `.crc`), one `rdd-N` folder per checkpoint, one id folder per `setCheckpointDir` call.

## Worked examples (real outputs; example ids in brackets)
- Counter story [counter-story, calls-*, counter-walk]: `fix.json acc.*`: 12, 24, 36, cache 36, 48, 48, 48, after unpersist 60.
- Fresh vs stale objects [stale-object]: cache before any action → `collect`, `collect`, `count`, `toPandas` add 12, 0, 0, 0 (`fr.*`). Object that ran `collect()` before `cache()` (`sa.*`): fill by `filter().count()` +12; then `collect()` +12, `count()` +0 (UDF column pruned, so not evidence), `first()` +0, `select(...).show(3)` +0, `toPandas()` +12, `select("*").collect()` +0. Across a shuffle (`sh.*`): `show()` twice without cache +12, +12; after cache and one action, two shows +0.
- Twin query (`tw.twin`): `first.is_cached True`, `second.is_cached False`, `second.storageLevel` = `Disk Memory Deserialized 1x Replicated`, `second.explain()` shows `InMemoryRelation`.
- Plans [cached-plan-before-action, cached-plan-after-action, checkpoint-plan]: `st.explain_before_action` (InMemoryRelation, inner `isFinalPlan=false`), `st.explain_after_action` (inner `isFinalPlan=true`), `nb.c126` (`Scan ExistingRDD`).
- Storage levels [default-level, memory-only-level, two-copies]: `sl.levels` reprs and printouts for 9 levels; `sl.explain` InMemoryRelation lines for 5 levels; `st.change_level` (persist MEMORY_ONLY then DISK_ONLY → `Memory Serialized 1x Replicated`); `st.change_level_fix`.
- Timing [timing-medians, payoff-three, payoff-once]: `time.*`.
- Loops [plan-lines-*, lineage-walk]: `loop.no_ckpt` 6…24, `loop.every3` 6 8 2 6 8 2 6 8 2 6, `loop.every4` 6 8 10 2 6 8 10 2 6 8; `loop.plan3`.
- Checkpoints [checkpoint-calls, lazy-twice]: `ck.acc_eager` 12; `ck.acc_eager_after` 4, 4, 12; `ck.acc_lazy` 0, 4, 24, 4, 24; `ck.acc_local` 12, 4, 12. Error without a directory: `ck.no_dir` (`Checkpoint directory has not been set in the SparkContext`).
- Files [local-files, files-four, course-folder]: `nb.listing` (one id folder, `rdd-91` with part-00000…00003 + 4 `.crc`; 4 partitions per `nb.partitions`); `ck.repartition` (`repartition(4).checkpoint()` → another 8-file folder); `ck.lazy` / `ck.lazy_action` (the lazy checkpoint's `rdd-314` appears only after the action); `ck.local` (no new folder); `ck.second_dir_call` (a second `setCheckpointDir` call made a second id folder). Course folder: two id folders, each `rdd-296` with 174 part files + 174 `.crc` (31,119 bytes of part data each).
- Lineage strings: `dbg.before` (12 lines, FileScanRDD at the bottom), `dbg.after` (6 lines, `ReliableCheckpointRDD`), `ck.debug_local` (`LocalCheckpointRDD`, `CachedPartitions: 4; MemorySize: 576.0 B` — local run).

## Conventions & ambiguities
- **Replay vs notebook.** Cells 100–126 were replayed verbatim and in order on taxi12, without unpersisting between cell 115 (`MEMORY_ONLY`) and cell 119. As in the notebook, the new `trips3` then reads `trips2`'s `MEMORY_ONLY` cache (`StorageLevel(memory, 1 replicas)`), because Spark matches caches by plan. Consequence: `trips3`'s query in cell 125 reads that cache too, and its checkpoint had 4 partitions (an earlier, unpersisted run gave 1). The scene `cutting-the-recipe` says so.
- **Fixed plans (stale objects).** A DataFrame object keeps the plan it built the first time `explain()` or an action ran on it. So demos that compare levels or before/after use a **new** DataFrame each time. Exploratory runs that reused one object printed misleading plans (see Discarded probes). Lessons state the stale-object rule only for the actions actually run (`collect`, `toPandas` reran; `first`, `show`, new queries read the cache); `count()` on the whole table is excluded because Spark skips the unused UDF column.
- **`is_cached`** is a flag on the Python object set by `cache()`/`persist()` (True before any action); `storageLevel` asks Spark. Lessons teach `isFinalPlan=true` inside `InMemoryRelation` as the sign of a filled cache.
- **Counting work** uses a Python UDF plus an accumulator (not in the notebook; marked `beyond` in scene 1). Accumulator updates from a UDF can in principle be applied more than once if a task is retried; the local runs had no retries.
- **Times** are from one local run (labelled everywhere); quiz items use made-up times in seconds and ask for totals, ratios and break-even only.
- **Serverless.** Researched 2026-12-01 (official sources): Databricks "Serverless compute limitations" (docs.databricks.com/aws/en/compute/serverless/limitations) says `df.cache()`, `df.persist()`, `df.unpersist()` are supported on serverless environment version 5 and above, lists `df.checkpoint()` among unsupported APIs, and says only Spark Connect APIs are supported (no RDD APIs); "DataFrame caching on serverless" (…/serverless/dataframe-cache) says the storage level is accepted and ignored; the Spark Connect overview (spark.apache.org/docs/latest/spark-connect-overview.html) says the client has no access to the SparkContext. Not confirmed: Free Edition specifics, a named error class, `localCheckpoint` on serverless. The module says only that these lessons use classic Spark plus the confirmed points, without an error class.
- **Checkpoint directory on clusters**: the module says "a folder every machine can reach, such as HDFS" without quoting a specific EMR rule (none confirmed).
- **Checkpoint cleanup**: lessons say Spark does not delete checkpoint folders for you (default `spark.cleaner.referenceTracking.cleanCheckpoints=false`; the course folder still holds two old runs).

## Errata
- Cell 118: "no longing evaluating" → "no longer evaluating" (typo).
- Cell 114: says the default is `MEMORY_AND_DISK_DESER`; correct for DataFrames in PySpark 4 (real run). The PySpark `StorageLevel.MEMORY_AND_DISK` constant itself is serialized (`StorageLevel(True, True, False, False, 1)`), so the two names are not interchangeable.
- Cells 119–120: `trips3`'s plan shows `InMemoryRelation` although `trips3` was never cached — not an error: it matches `trips2`'s cache (see Conventions). The notebook does not explain this; scene `reading-the-plan` (twin query) and `cutting-the-recipe` do.
- Cells 125–134: Problems 2–4 under the Checkpointing heading belong to spark-df-formats (not repeated here).

## Discarded probes (not shipped)
- `cells1.py` `p.explain_before_action`, `sl.plan_lines`, `p.unpersist_all`: reused objects whose plans were already fixed, so they showed no cache after `cache()`, the same level for every `persist`, and a cache after `unpersist()`. Replaced by fresh-object runs in `final.py`.
- `cells2.py` `stale.*`: the new object's plan matched a still-cached one, so the counter stayed at 0. Replaced by `final.py` `sa.*` (separate UDF, cache cleared first).
- `cells2.py`/`cells3.py` timing: the cheap query showed no gain (overhead-bound), and a `filter(...).count()` query skipped the UDF column. Replaced by `final.py` `time.*` (two queries that both need the UDF).

## Beyond the notebook
- The UDF + accumulator counter, fresh/stale/twin cache experiments, storage-level printouts, timing, the 10-round loop with plan lengths, eager/lazy/local call counts, `toDebugString`, folder listings and the course-folder analysis. All are real runs.
- `localCheckpoint()` and `checkpoint(eager=False)` (the notebook mentions the `eager` parameter only).
- The serverless note (sourced above).

## Skill map
- recompute: concepts 1–2 (+ counter story); scene every-action-reruns; section count-reruns.
- cache-basics: concept 3; scene cache-fills-later; section count-reruns.
- storage-levels: concept 6; scene where-to-keep-it; section storage-levels.
- cache-inspect: concepts 4–5 (+ twin, stale objects); scene reading-the-plan; section storage-levels.
- cache-payoff: (beyond) timing; scene does-it-pay; section cache-payoff.
- long-lineage: concept 7; scene recipes-that-grow; section lineage-length.
- checkpoint-basics: concepts 8–9; scene cutting-the-recipe; section lineage-length.
- checkpoint-variants: concept 9 (eager) + beyond; scene three-checkpoints; section checkpoint-modes.
- checkpoint-files: course folder + listings; scene three-checkpoints; section checkpoint-files.
