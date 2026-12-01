# Source notes — S3, IAM and Spark: reading cloud storage

## Source
- File: `S3 on Linux and Spark.pptx` (26 slides, course deck, BDCC) | Pages: 26 | Date: undated (used for the Final Exam, 2026-12-04).
- Sections: Create S3 bucket (slides 2–5); Set up AWS CLI and boto, non-EMR (6–17; slide 7 is a SmartArt flow "Add S3 permission → Retrieve credentials → Configure AWS CLI"); S3 on Spark, non-EMR (18–19); HDFS on EMR (20–25); End (26).
- The deck has no speaker notes. Every slide except 19 is a console screenshot with a one-line caption.
- Technique only (never the answer): `Assignment 3.ipynb`, Problem 1b — read a public dataset from S3 and turn a millisecond epoch timestamp into the hour of day, grouped and sorted by hour. The module uses its own made-up rows (`fetches12`), its own field name (`fetch_ms`) and an invented path. The assignment's dataset path, key name, expected rows and plot are not used anywhere.

## Identifiers removed (AWS safety rules)
- Screenshots on slides 5 (bucket name), 9 (IAM group names), 12 (IAM user names), 16 (an access key ID), 17 (a terminal hostname and key fragments), 22 (cluster IDs and names), 23 (account ID, log bucket, cluster ID, public DNS) and 25 (a private IP in the prompt) carry identifiers. None is copied. Their screens are rebuilt as labelled illustrations with placeholders (`<bucket-name>`, `<account-id>`, `AKIA****************`).
- No slide image is shipped in `assets/` (decision: prefer diagrams and rebuilt screens; see the PR body).
- The lesson bucket is `amzn-s3-demo-bucket`, the name AWS documentation reserves for examples. Access key IDs in `awsfiles` are placeholders (`AKIAEXAMPLEDEFAULT01`), secrets are `<secret-access-key-…>`.

## Concept inventory (lecture order)
1. S3 console: Storage → S3 (slide 3); Buckets list, "Buckets are containers for data stored in S3", Create bucket (4).
2. Create bucket form (5): AWS Region (us-east-1 shown), bucket type General purpose vs Directory, bucket namespace Global vs Account Regional, bucket name rules printed under the field ("3 to 63 characters and unique within the global namespace … begin and end with a letter or number … a-z, 0-9, periods (.), and hyphens (-)"), "Format: s3://bucket/prefix".
3. AWS CLI and boto setup, three phases (7): add S3 permission, retrieve credentials, configure AWS CLI.
4. IAM console (8); IAM user groups — "A user group is a collection of IAM users. Use groups to specify permissions for a collection of users." (9); group → Users tab, Permissions tab, Add permissions → Attach policies / Create inline policy (10).
5. Attach `AmazonS3FullAccess`, type "AWS managed"; "You can attach up to 10 managed policies to this user group. All of the users in this group inherit the attached permissions." (11).
6. IAM users — "An IAM user is an identity with long-term credentials that is used to interact with AWS in an account." (12); user → Security credentials → Create access key; the page says a user can have at most two access keys (13).
7. Use case "Command Line Interface (CLI)" plus a confirmation checkbox about the recommendation to avoid long-term keys (14); optional description tag; Create access key (15).
8. Retrieve access keys (16): access key + secret access key (hidden, Show), "If you lose or forget your secret access key, you cannot retrieve it"; best practices: never store in plain text/code repo, disable when not needed, least privilege, rotate; Download .csv.
9. `aws configure` in a JupyterLab terminal on Jojie (17): prompts AWS Access Key ID, AWS Secret Access Key, Default region name, Default output format.
10. Spark builder (19, verbatim code): `os.environ['AWS_PROFILE'] = 'default'`; `spark.jars.packages = org.apache.hadoop:hadoop-aws:3.4.2  # should match hadoop version`; `spark.executor.extraJavaOptions` and `spark.driver.extraJavaOptions` = `-Dcom.amazonaws.services.s3.enableV4=true` ("Enable S3 v4 support"); `spark.hadoop.fs.s3a.aws.credentials.provider` = `com.amazonaws.auth.profile.ProfileCredentialsProvider,org.apache.hadoop.fs.s3a.AnonymousAWSCredentialsProvider` ("Specify credentials providers"); "Hadoop version can be deduced from $SPARK_HOME/jars/hadoop-client-runtime-*.jar"; reference to the Hadoop 3.4.2 hadoop-aws docs.
11. HDFS on EMR: EMR console (Analytics → EMR, "Managed Hadoop Framework") (21); clusters list with status Waiting "Ready to run steps" (22); cluster page: installed applications include JupyterEnterpriseGateway, Livy, Spark; links "Connect to the Primary node using SSH" and "…using SSM" (23); Connect (24); Amazon Linux 2023 shell, `sudo usermod -a -G hdfsadmingroup livy` (25).

## Formulas (the module's computations)
- S3 URI: `s3a://⟨bucket⟩/⟨key⟩`; the "folders" of a key $k = s_1/s_2/…/s_n$ are the prefixes $p_i = s_1/…/s_i/$ for $i = 1 … n-1$.
- Listing with delimiter `/` at prefix $p$: a key $k = p\,r$ shows as the folder $p\,r_1/$ if $r$ contains `/` (where $r_1$ is the part before the first `/`), else as an object.
- Policy decision: explicit Deny ≻ Allow ≻ implicit deny (default).
- Hadoop setting: `spark.hadoop.⟨k⟩ = v` → Hadoop `⟨k⟩ = v`.
- Package: `org.apache.hadoop:hadoop-aws:⟨v⟩` with $v$ from `hadoop-client-runtime-⟨v⟩.jar`.
- Hour of day: $h = \lfloor \lfloor ms/1000 \rfloor / 3600 \rfloor \bmod 24$ (UTC); in a zone UTC+$o$: $(\lfloor s/3600\rfloor + o) \bmod 24$.
- HDFS write check: superuser group → allowed; else owner bits if user = owner, group bits if a user group = the folder's group, else other bits; needs `w`.

## Worked examples (→ example ids)
- Slide 19's provider list reaches Hadoop unchanged once `spark.hadoop.` is cut (real runs conf.provider_spark, conf.provider_hadoop; `hconf.get("spark.hadoop.…")` → None, conf.provider_prefixed) → `builder-hadoop-keys`.
- Version from the jar name: hadoop-client-runtime-3.4.1.jar → `org.apache.hadoop:hadoop-aws:3.4.1` (real hadoop.jar_name, hadoop.version = 3.4.1) → `jar-coordinate`, `slide-version-mismatch`.
- fetches12 hours and counts in UTC (real ts.hour, ts.counts) and in Asia/Manila (real ts.manila) → `hour-show-real`, `hour-counts-real`, `hour-manila-real`, `hour-walk`.
- Single timestamps: 1741924799001 → 03:59:59, hour 3 (truncation, not rounding) → `edge-hour`; ms used as seconds gives year +57168 (real ts.no_divide) → `no-divide-hour`.
- Lesson bucket keys and URIs → `uri-parts`, `uri-folders`, `list-top`, `list-crawl`.
- Policies (AmazonS3FullAccess, least privilege, deny delete) → `full-delete`, `least-list`, `least-delete`, `deny-delete`, `least-table`.
- Profiles → `profile-default`, `profile-lab`, `profile-missing`. Chains → `chain-lecture-file`, `chain-lecture-nofile`, `chain-boto3-env`.
- HDFS → `livy-before`, `livy-after`, `usermod-append`, `usermod-replace`.

## Real runs (how every Spark output was made)
- Runtime: the shared WSL runtime (Ubuntu 24.04, OpenJDK 17.0.21, Python 3.12.3, PySpark 4.0.5, which bundles Hadoop 3.4.1), `local[*]`, 2026-12-01. Run 1 used `--no-spark` so the shown builder made the session; run 2 used the harness's session (UTC, log level OFF).
- **No network, no AWS.** Every read of `s3a://` / `s3://` fails before any request (the connector class is missing). `spark.jars.packages` was never given to a new session (it would download from Maven). Its only use is `late.builder`, on an already running session, where PySpark only applies modifiable SQL settings (pyspark/sql/session.py, `applyModifiableSettings`), so nothing is downloaded — and the run shows the setting did not take (`late.jars_still_unset` → 'not set').
- The shown builder (`setup.builder`) is slide 19 without its `spark.jars.packages` line: that is exactly the "what breaks without it" case. Lessons say so wherever it appears.
- Trimming (build script `build_logic.mjs`, kept in the build scratchpad): harness frames outside the cell are `  ...`; the harness cell label becomes `Cell In[ ], line N`; Java stack traces keep their first two `at` frames, then `\t...`, then drop indented detail (Suppressed blocks, "... N more") and keep `Caused by:` lines. The `oNN.json` object number is as printed.
- Outputs copied into `REAL` in logic.js by the script, never typed. `realMatch` rebuilds three show() tables from `fetches12` and checks them byte for byte (examples).
- Dropped: `conf.driver_opts` (Spark adds about twenty JVM flags of its own before the user's; long and version-specific); a count-sorted table (ties among hours with 2 fetches have no guaranteed order).

## Conventions & ambiguities
- **Real error text differs from the brief's guess.** Without hadoop-aws, `s3a://` gives `ClassNotFoundException: Class org.apache.hadoop.fs.s3a.S3AFileSystem not found`, because Hadoop's own default configuration already maps the scheme (`fs.s3a.impl` = `org.apache.hadoop.fs.s3a.S3AFileSystem`, real run map.s3a_impl). `s3://` gives `UnsupportedFileSystemException: No FileSystem for scheme "s3"` (`fs.s3.impl` is None, map.s3_impl). The module teaches both, as printed.
- **Version.** The slide pins hadoop-aws 3.4.2 for its Spark; the recording runtime has Hadoop 3.4.1, so the module's builder says 3.4.1. The rule taught is the slide's: match `hadoop-client-runtime-*.jar`.
- **AWS_PROFILE timing.** Real runs show the JVM keeps the value it was started with (conf.jvm_profile_late: Python set 'lab', JVM still 'default'). So the slide sets it before `getOrCreate()`.
- **Time zone.** `from_unixtime` and `hour` use the session time zone (`spark.sql.session.timeZone`). The epoch counts from UTC midnight. Lessons ask for UTC hours unless they say otherwise. `timestamp_millis` (real ts.millis) gives the same hours.
- **Credential chain lists** are simplified for teaching: boto3's 12 official steps (boto3 guide, 2026-12-01) are shown as 6 (parameters, environment, shared credentials file, config file, container, instance metadata); assume-role, IAM Identity Center, console-login and boto2 steps are left out and named in a Callout.
- `hdfsadmingroup` is taken from slide 25. That EMR names its HDFS superuser group this way is **not** confirmed in AWS docs (researcher, 2026-12-01). The module says "the lecture's cluster uses the group `hdfsadmingroup` as its HDFS admin group" and teaches the general Hadoop mechanism (`dfs.permissions.superusergroup`, default `supergroup`).

## Errata
- None in the slides' own content. Two notes, shown after the related gates, as "beyond the slides":
  - `-Dcom.amazonaws.services.s3.enableV4=true` is a switch of the AWS SDK for Java **v1**. Hadoop 3.4 uses SDK **v2** (Hadoop docs). No official statement says whether v2 reads it; the module says it is "kept from older setups" and does no harm (the real run shows only that the property is set: conf.v4_property = 'true').
  - `com.amazonaws.auth.profile.ProfileCredentialsProvider` is a v1 class name; Hadoop 3.4 remaps it automatically to `software.amazon.awssdk.auth.credentials.ProfileCredentialsProvider` (aws_sdk_upgrade.html).

## Beyond the slides (all checked 2026-12-01; marked `beyond`)
- S3: bucket naming rules and global namespace (S3 User Guide, bucketnamingrules.html); account regional namespace introduced March 2026 (gpbucketnamespaces.html; What's New 2026-03-12); flat data model, folders = key prefixes with `/`, keys up to 1,024 bytes (object-keys.html); max object size 48.8 TiB since Dec 2025 (qfacts.html) — verified, not used in the lessons (not in the slides, and the 5 TB figure many sources still give is out of date).
- IAM: groups contain only users, cannot nest, cannot be a Principal; up to 10 managed policies per group (id_groups.html, reference_iam-quotas.html); managed (AWS / customer) vs inline (access_policies_managed-vs-inline.html); roles give temporary credentials, EC2 via instance profile (id_roles.html); evaluation: implicit deny by default, explicit deny overrides allow (reference_policies_evaluation-logic.html); AmazonS3FullAccess = Allow `s3:*`, `s3-object-lambda:*` on `*` (aws-managed-policy reference); max two access keys, secret retrievable only at creation, AKIA long-term / ASIA temporary (id_credentials_access-keys.html).
- CLI: credentials file and config file layout, `[profile name]` in config, `AWS_PROFILE`, output formats json/yaml/yaml-stream/text/table/off (cli-configure-files.html, cli-usage-output-format.html). boto3 provider order (docs.aws.amazon.com/boto3/latest/guide/credentials.html): stops at the first provider that finds credentials.
- Hadoop S3A 3.4.2: SDK v2 bundle; hadoop-common and hadoop-aws versions must be identical; default provider list (also a real run, hadoop.default_chain); anonymous provider must come last (hadoop-aws index.html). Spark: `spark.hadoop.abc.def=xyz` adds Hadoop property `abc.def=xyz` (Spark configuration docs); `spark.jars.packages` = Maven coordinates for driver and executor classpaths.
- EMR: primary node runs NameNode and ResourceManager, core nodes DataNode + NodeManager, task nodes store no HDFS; HDFS is ephemeral (emr-master-core-task-nodes.html, emr-plan-file-systems.html). Since EMR 7.10.0 the `s3://` scheme is served by S3A; earlier releases used EMRFS for `s3://` (emr-plan-file-systems.html). Livy: jobs submitted through Sparkmagic → Livy run as user `livy` by default (emr-jupyterhub-user-impersonation.html); EMR Studio needs Spark, Livy and Jupyter Enterprise Gateway (emr-studio-cluster-requirements.html).
- Session Manager: no inbound ports, IAM-controlled, can log sessions (session-manager.html). `usermod -a -G` appends; `-G` alone replaces the supplementary groups (man7 usermod(8)). Hadoop group cache `hadoop.security.groups.cache.secs` = 300 (core-default.xml). HDFS super-user = NameNode's user; `dfs.permissions.superusergroup` default `supergroup`; `create` needs WRITE on the last existing ancestor (HdfsPermissionsGuide r3.4.2).

## Mock exam (exam.yaml)
- Format follows the BDCC final (2026-12-04), which is mixed: scenario problems worked from one generated set-up, plus multiple choice and identification. 5 problems, 7 scored items, 57 points, 40 minutes.
- One generator, `examQ`, serves every exam template. It calls `examData(rng)`, which draws, in a fixed order, a bucket and its keys, a policy with three requests, a laptop's credential sources, a Spark jar folder, a read scenario, a day of fetches with a session time zone, and an HDFS folder. It returns a `storyKey` hash of the draw. Each part redraws on its own, so 500 seeds all draw (mean 0.4 ms).
- Answers come from the same fns the lessons use: listPrefix, parseS3Uri, evaluatePolicy, resolveChain, hourCounts, hdfsCanWrite.
- The read-scenario outcomes "ClassNotFoundException" and "No FileSystem for scheme s3" are the real errors (read.s3a_nojar, read.s3_nojar). "403" and "works" follow from the provider chain; they were not run, because the runs had no AWS access.
- No Assignment 3 data: the fetches are drawn per attempt, as in the lessons.

## Skill map
- s3-storage: concepts 1–2; scene bucket-and-keys; sections s3-uri, list-prefix.
- iam-identities: 4–6; scene who-gets-in; section policy-eval (shared: policies attached through a group).
- policy-eval: 5; scene policy-verdict; section policy-eval.
- access-keys: 6–9; scene keys-and-configure; section profile-files.
- credential-chain: 9–10; scene who-signs; section cred-chain.
- s3a-setup: 10; scene spark-needs-a-jar; sections hadoop-aws-version, spark-hadoop-prefix.
- s3a-read: 10 + assignment technique; scene spark-needs-a-jar; section hadoop-aws-version (shared, with its real read errors).
- Generator rule (code review): boto3 chain questions never draw an AWS_PROFILE naming a missing profile, because boto3 and the CLI then stop with ProfileNotFound instead of moving down the chain.
- epoch-hour: assignment technique; scene reading-ms-time; section epoch-hour.
- hdfs-emr: 11; scene hdfs-on-emr; section hdfs-permission.
