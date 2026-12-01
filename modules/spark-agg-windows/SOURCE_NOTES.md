# Source notes — Spark Aggregations, Windows and Joins

## Source
- File: `Assignment 2.ipynb` (course folder `bdcc-bsdsba2028/assignment2/`, graded assignment, 16 cells) | Date: 2026-12-01 (file date)
- Problem 1: EDGAR log files → per part of the day, the number of requests, the most frequent `cik` and the most frequent file extension.
- Problem 2: GDELT 2.0 `mentions` and `export` (events) tables in Spark SQL → the top 10 `MentionSourceName` for one actor code, with counts, average tone and tone-band shares, returned as a SQL string by a function.
- Problem 3: for one source, the most common `EventRootCode` values among the actor's events, with their CAMEO names.
- General instructions in the notebook: work on smaller subsets first; do not print large results; keep outputs; the notebook must run top to bottom.

## What this module uses from the source, and what it does not
- **Techniques only.** Day-part buckets with `F.when` on the hour taken from the text; `regexp_extract` for the company id and the extension; `groupBy().agg()` with count / countDistinct / sum / avg and aliases; the most frequent value per group (count per pair → window → `row_number`), `rank`/`dense_rank`, `max_by`, `mode`; inner / left / left semi joins, keys with different names, duplicate key columns, filtering after a left join, the broadcast hint; the same in Spark SQL with temp views, `WITH` CTEs, `HAVING`, `ROW_NUMBER() OVER`, `ORDER BY ... LIMIT`, `VALUES` lookup tables, and a Python function that returns SQL text.
- **Not used:** the course server paths, the real EDGAR month and its files, the real GDELT year, the expected-output images, any answer, number, source name, article address or quoted text from the notebook. The graded problems are not solved anywhere in the module. The day-part boundaries (6/12/18/22) are the usual ones and are taught as a rule, not as the problem's answer.
- **Data:** all invented (see Data). The lesson's actor code is PHL because Philippine context is welcome; quiz generators also use JPN, USA, CHN, IDN, MYS, VNM.

## Recording runtime
- Every learner-visible output is a real run: **PySpark 4.0.5, Python 3.12.3, classic `local[4]` on Linux** (WSL Ubuntu 24.04, OpenJDK 17), session time zone UTC, log level OFF, Spark UI off. Never Spark Connect. Date 2026-12-01.
- Harness: the shared recorder (`harness.py`): cells split by `# %% key`, one namespace, stdout + echo of a last bare expression + trimmed traceback (frames outside the cell become `  ...`, local paths become `<work>`).
- Build (scratch folder outside the repo): `data.mjs` holds the invented data; `make_cells.mjs` writes the four dataset YAMLs and a hidden first cell that writes `edgar_logs.csv`, `events.tsv` and `mentions.tsv` from the same data; `cells_body.py` holds the lesson cells; the run gives `run1.json`; `build_logic.mjs` copies it into `REAL` in `logic.js` (never typed by hand) and checks the runtime versions.
- `realCheck` (examples.yaml) rebuilds 37 of the printed tables from the datasets with the module's own functions and compares them cell by cell with the real `show()` text (numbers within 1e-9, `show()` truncation applied). `max_by` is checked against the set of tied values, since its choice among ties is not fixed.
- `planExcerpt` shows only the join and exchange lines of the real `explain()` plans (labelled as an excerpt; `[plan_id=…]` removed).

## Data
- `edgarlogs` (30 rows; `ip, time, uri_path, size`): invented requests in the shape of EDGAR log files. `time` is local time with its UTC offset (`-05:00` before 9 March 2025, `-04:00` after, as US daylight saving changes). Rows 1–2 are February; row 11 has no time. 27 March rows: morning 8, afternoon 7, evening 6, night 6. Four `/cgi-bin/` pages (no company id), one folder path ending in `/` (company id, no extension). Designed features: a morning tie (1099101 and 1099202, 3 each); an evening where the NULL-cik group (3) beats the top company (1099303, 2); sizes chosen so the averages are round (10,500 / 6,000 / 7,000 / 4,500). IPs are from the documentation ranges 198.51.100.0/24 and 203.0.113.0/24; CIK numbers are made up.
- `gdeltevents` (10 rows; `GlobalEventID, Actor1Code, Actor2Code, EventRootCode`): 7 events have PHL on one side; two have a missing actor code.
- `gdeltmentions` (17 rows; `GlobalEventID, MentionSourceName, MentionIdentifier, MentionDocTone`): sites on the reserved `.example` domain. balita's article 101 mentions two PHL events; metrowire's article 301 mentions three; harborjournal's article 402 points at event 1099, which is not in the events table. Tones are quarter-steps so float32 holds them exactly (the schema reads `MentionDocTone FLOAT`, as GDELT's codebook types it).
- `cameoroots` (6 rows; `code, name`): CAMEO root codes and names from the public CAMEO codebook. Its key is named `code` on purpose (keys with different names).

## Concept inventory (module order) and real cells
1. Local hour vs UTC hour — `e.hours` (substring vs `hour(to_timestamp)`), `e.infer` (`inferSchema=True` turns `time` into a UTC timestamp).
2. Day parts with `F.when ... otherwise` — `e.filter` (27), `e.daypart` (afternoon 7, evening 6, morning 8, night 6), `e.daypart_utc` (8, 5, 5, 9), `e.no_otherwise` (NULL 6).
3. `regexp_extract` and empty strings — `e.extract`, `e.empty` (4 empty, 0 NULL), `e.nullify` (27 / 23 / 22), `e.subidx` (substring_index keeps dot-less paths whole).
4. groupBy + agg — `e.agg` (requests, ciks, bytes, avg_size), `e.agg_noalias` (`count(DISTINCT cik)`, `avg(size)`).
5. Top value per group — `e.pairs_all` (with NULL groups), `e.rownum_null` (evening → NULL), `e.rownum` (afternoon 1099202, evening 1099303, morning 1099101, night 1099404).
6. Ties — `e.ranks` (row_number, rank, dense_rank), `e.rank1` (5 rows), `e.maxby` (morning 1099202 in this run), `e.mode` (NULLs ignored; deterministic = lowest), `e.summary`, `e.ext_counts`.
7. Joins — `g.read`, `g.mentions`, `g.events`, `g.phl` (7), `g.inner` (13), `g.inner_columns`, `g.left` (17, one NULL row), `g.left_filter` (17 → 11), `g.semi` (13, 4 columns), `g.dup` (15 vs 13), `g.ambig` (AMBIGUOUS_REFERENCE), `g.ambig_columns`, `g.cameo`, `g.count_vs_distinct`, `g.tone_naive` (balita −2.875), `g.tone_articles` (balita −2.75), `g.plan_smj` (SortMergeJoin with the threshold at −1), `g.plan_bhj` (BroadcastHashJoin with `F.broadcast`).
8. Spark SQL — `s.views` (VALUES lookup), `s.cte` (function returning SQL; islandpost 1.125 → ROUND 1.13), `s.cte_type` (`<class 'str'>`), `s.having`, `s.where_agg` (INVALID_WHERE_CONDITION), `s.quote_bug` (UNRESOLVED_COLUMN `PHL`), `s.counts`, `s.rownum`, `s.rn_where` (UNRESOLVED_COLUMN `rn`), `s.ambig_sql` (AMBIGUOUS_REFERENCE in SQL; recorded, not shown), `s.hint` (13 with the BROADCAST hint).

## Formulas
- Day part: morning $6 \le h < 12$, afternoon $12 \le h < 18$, evening $18 \le h < 22$, night otherwise; $h$ = characters 12–13 of `time`.
- UTC hour: $h_{UTC} = (h_{local} - \text{offset}) \bmod 24$ (offset −5 → add 5).
- $\bar s_g = \frac{1}{n_g}\sum_{i \in g} s_i$; countDistinct skips NULL.
- row_number by (count desc, value asc); rank $= 1 + |\{j : n_j > n_i\}|$; dense_rank $= 1 + |\{\text{distinct } n_j > n_i\}|$.
- Articles per source $= |\{\text{MentionIdentifier}\}|$ after the join; tone per source = mean over articles of the article's mean tone.
- Share of negative articles = AVG(CASE WHEN tone < 0 THEN 1 ELSE 0 END); ROUND half away from zero.

## Conventions & ambiguities
- **Local hour.** The rule is about local clock time; the text before the offset holds it, so the module reads characters 12–13. `hour(to_timestamp(...))` and `date_format(...)` use the session time zone (UTC in the runs) and are shown as the trap.
- **Empty string vs NULL.** `regexp_extract` returns `''` on no match (real `e.empty`); the module always applies `replace('', None, subset=[...])`, then `dropna` before ranking.
- **Tie-break.** The module's convention for "most frequent" is count descending, then value ascending. Where `max_by` or `mode` differ on a tie, the module says which value the real run returned and that `max_by` does not guarantee it.
- **Group order.** Every shown result has an explicit `orderBy`, so the printed order is defined.
- **Truncation.** Default `show()` cuts strings longer than 20 characters (`harborjournal.exa...`); kept as printed.
- **Errors** show Spark 4.0.5's error classes and messages, trimmed as above; some messages print the analysed plan after the message, kept as printed.

## Errata
- None in the techniques used. (The notebook's answers are not used, so they are not checked here.)

## Beyond the source
- The UTC trap (`e.hours`, `e.daypart_utc`, `e.infer`), the missing `otherwise`, `substring_index`, `count(col)` vs `count(*)`, the NULL group winning a ranking, rank/dense_rank, `mode`, `left_semi` with a duplicated key, AMBIGUOUS_REFERENCE, the filter after a left join, WHERE vs HAVING, `rn` in WHERE and the unquoted f-string were added to show real failure modes; each is a real run.

## Quiz generators
- `timesQ`, `pathsQ`, `aggQ`, `topQ`, `rankQ`, `joinQ`, `toneErrorQ` build fresh small tables and compute every answer with the same functions `realCheck` validates. A sweep of 300 seeds × 3 difficulties per generator (scratch `check.mjs`) found no misconception equal to its answer (the generators also drop any that would be).

## Mock exam (`exam.yaml`)
- The BDCC final mixes notebook-style coding problems with multiple choice and short answer, and the browser cannot run PySpark. So the mock exam is "predict what Spark returns", worked by hand, plus MCQ and identification items. It has no `coding` section.
- One generator, `examQ`, makes one draw per attempt: 12 EDGAR-style requests (`examLogs`) and a small mentions/events pair (`examNews`); `storyKey` hashes them. Every answer comes from the engine functions that `realCheck` validates against the real runs (dayPartCounts, groupAgg, tiesAtTop, joinMentions, sourceStats, leftFilter). The draw guarantees:
  - a tie at the top in the asked day part;
  - local and UTC counts that differ;
  - a NULL cik in that part;
  - a non-PHL event;
  - an article on two rows;
  - an unmatched mention for the left-join filter.
- The MCQ/identification items (HAVING vs WHERE, AMBIGUOUS_REFERENCE, rank/dense_rank/left_semi/max_by) rely only on the recorded real runs (`s.where_agg`, `s.having`, `g.ambig`, `e.ranks`, `g.semi`, `e.maxby`).
- Checked: 2,000 seeds, worst draw 12.7 ms; one full attempt on the built app scored 40/40 with answers worked by hand.

## Skill map
- day-part-buckets: concepts 1–2; scene day-parts; section day-part-column.
- extract-fields: 3; scene ids-from-paths; section extract-ids.
- group-agg: 4; scene summaries; section agg-per-part.
- top-per-group: 5; scene top-per-group; section top-cik-window.
- rank-ties: 6; scene ties; section rank-family.
- join-types: 7 (inner, left, semi, counting articles); scene joins; section join-count-articles.
- join-pitfalls: 7 (ambiguous columns, different key names, left-join filter, broadcast); scene join-traps; section join-safely.
- sql-queries: 8; scene in-sql; section sql-cte.
