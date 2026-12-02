// Qdigo module: aws-s3-spark (S3, IAM and Spark: reading cloud storage)
// Every Spark output a learner sees is copied from REAL (real PySpark 4.0.5 runs on Linux, local[*], Hadoop 3.4.1,
// Python 3.12.3; copied by the build script, never typed) or computed by the fns below and checked against a REAL
// text byte for byte (fn realMatch, examples.yaml). AWS console and CLI screens are illustrations, never real runs.
export default function register(sdk) {
  // ---------------------------------------------------------------------------------------------- real outputs
  const REAL = {
    "setup.env": {
      "code": "import os\nos.environ['AWS_PROFILE'] = 'default'",
      "out": "",
      "err": null
    },
    "setup.builder": {
      "code": "from pyspark.sql import SparkSession\nspark = (\n    SparkSession.builder.master(\"local[*]\")\n    .config(\n        \"spark.executor.extraJavaOptions\",\n        \"-Dcom.amazonaws.services.s3.enableV4=true\",\n    )\n    .config(\n        \"spark.driver.extraJavaOptions\",\n        \"-Dcom.amazonaws.services.s3.enableV4=true\",\n    )\n    .config(\n        \"spark.hadoop.fs.s3a.aws.credentials.provider\",\n        'com.amazonaws.auth.profile.ProfileCredentialsProvider,'\n        \"org.apache.hadoop.fs.s3a.AnonymousAWSCredentialsProvider\"\n    )\n    .getOrCreate()\n)",
      "out": "",
      "err": null
    },
    "conf.provider_spark": {
      "code": "spark.conf.get(\"spark.hadoop.fs.s3a.aws.credentials.provider\")",
      "out": "'com.amazonaws.auth.profile.ProfileCredentialsProvider,org.apache.hadoop.fs.s3a.AnonymousAWSCredentialsProvider'\n",
      "err": null
    },
    "conf.provider_hadoop": {
      "code": "hconf = spark.sparkContext._jsc.hadoopConfiguration()\nhconf.get(\"fs.s3a.aws.credentials.provider\")",
      "out": "'com.amazonaws.auth.profile.ProfileCredentialsProvider,org.apache.hadoop.fs.s3a.AnonymousAWSCredentialsProvider'\n",
      "err": null
    },
    "conf.provider_prefixed": {
      "code": "print(hconf.get(\"spark.hadoop.fs.s3a.aws.credentials.provider\"))",
      "out": "None\n",
      "err": null
    },
    "conf.v4_property": {
      "code": "jvm = spark.sparkContext._jvm\njvm.java.lang.System.getProperty(\"com.amazonaws.services.s3.enableV4\")",
      "out": "'true'\n",
      "err": null
    },
    "conf.jvm_profile": {
      "code": "jvm.java.lang.System.getenv(\"AWS_PROFILE\")",
      "out": "'default'\n",
      "err": null
    },
    "conf.jvm_profile_late": {
      "code": "os.environ['AWS_PROFILE'] = 'lab'\njvm.java.lang.System.getenv(\"AWS_PROFILE\")",
      "out": "'default'\n",
      "err": null
    },
    "hadoop.version": {
      "code": "jvm.org.apache.hadoop.util.VersionInfo.getVersion()",
      "out": "'3.4.1'\n",
      "err": null
    },
    "hadoop.jar_name": {
      "code": "import glob, pyspark\nspark_home = os.environ.get(\"SPARK_HOME\") or os.path.dirname(pyspark.__file__)\n[os.path.basename(p) for p in glob.glob(os.path.join(spark_home, \"jars\", \"hadoop-client-runtime-*.jar\"))]",
      "out": "['hadoop-client-runtime-3.4.1.jar']\n",
      "err": null
    },
    "hadoop.aws_jar": {
      "code": "[os.path.basename(p) for p in glob.glob(os.path.join(spark_home, \"jars\", \"hadoop-aws-*.jar\"))]",
      "out": "[]\n",
      "err": null
    },
    "hadoop.default_chain": {
      "code": "fresh = jvm.org.apache.hadoop.conf.Configuration()\nprint(fresh.get(\"fs.s3a.aws.credentials.provider\"))",
      "out": "\n    org.apache.hadoop.fs.s3a.TemporaryAWSCredentialsProvider,\n    org.apache.hadoop.fs.s3a.SimpleAWSCredentialsProvider,\n    software.amazon.awssdk.auth.credentials.EnvironmentVariableCredentialsProvider,\n    org.apache.hadoop.fs.s3a.auth.IAMInstanceCredentialsProvider\n  \n",
      "err": null
    },
    "read.s3a_nojar": {
      "code": "df = spark.read.json(\"s3a://amzn-s3-demo-bucket/logs/\")",
      "out": "",
      "err": "Traceback (most recent call last):\n  ...\n  Cell In[ ], line 1\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o79.json.\n: java.lang.RuntimeException: java.lang.ClassNotFoundException: Class org.apache.hadoop.fs.s3a.S3AFileSystem not found\n\tat org.apache.hadoop.conf.Configuration.getClass(Configuration.java:2737)\n\tat org.apache.hadoop.fs.FileSystem.getFileSystemClass(FileSystem.java:3569)\n\t...\nCaused by: java.lang.ClassNotFoundException: Class org.apache.hadoop.fs.s3a.S3AFileSystem not found\n"
    },
    "read.s3_nojar": {
      "code": "df = spark.read.json(\"s3://amzn-s3-demo-bucket/logs/\")",
      "out": "",
      "err": "Traceback (most recent call last):\n  ...\n  Cell In[ ], line 1\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o84.json.\n: org.apache.hadoop.fs.UnsupportedFileSystemException: No FileSystem for scheme \"s3\"\n\tat org.apache.hadoop.fs.FileSystem.getFileSystemClass(FileSystem.java:3581)\n\tat org.apache.hadoop.fs.FileSystem.createFileSystem(FileSystem.java:3612)\n\t...\n"
    },
    "conf.jars_unset": {
      "code": "spark.sparkContext.getConf().get(\"spark.jars.packages\", \"not set\")",
      "out": "'not set'\n",
      "err": null
    },
    "late.builder": {
      "code": "spark2 = (\n    SparkSession.builder\n    .config(\"spark.jars.packages\", \"org.apache.hadoop:hadoop-aws:3.4.1\")\n    .getOrCreate()\n)\nspark2 is spark",
      "out": "True\n",
      "err": null
    },
    "late.jars_still_unset": {
      "code": "spark.sparkContext.getConf().get(\"spark.jars.packages\", \"not set\")",
      "out": "'not set'\n",
      "err": null
    },
    "late.read_still_fails": {
      "code": "df = spark.read.json(\"s3a://amzn-s3-demo-bucket/logs/\")",
      "out": "",
      "err": "Traceback (most recent call last):\n  ...\n  Cell In[ ], line 1\n  ...\npy4j.protocol.Py4JJavaError: An error occurred while calling o178.json.\n: java.lang.RuntimeException: java.lang.ClassNotFoundException: Class org.apache.hadoop.fs.s3a.S3AFileSystem not found\n\tat org.apache.hadoop.conf.Configuration.getClass(Configuration.java:2737)\n\tat org.apache.hadoop.fs.FileSystem.getFileSystemClass(FileSystem.java:3569)\n\t...\nCaused by: java.lang.ClassNotFoundException: Class org.apache.hadoop.fs.s3a.S3AFileSystem not found\n"
    },
    "map.s3a_impl": {
      "code": "hconf = spark.sparkContext._jsc.hadoopConfiguration()\nhconf.get(\"fs.s3a.impl\")",
      "out": "'org.apache.hadoop.fs.s3a.S3AFileSystem'\n",
      "err": null
    },
    "map.s3_impl": {
      "code": "print(hconf.get(\"fs.s3.impl\"))",
      "out": "None\n",
      "err": null
    },
    "ts.df": {
      "code": "from pyspark.sql import functions as F\nrows = [\n    (\"https://example.ph/news/1\", 1741910712345),\n    (\"https://example.ph/news/2\", 1741912863007),\n    (\"https://example.org/blog\", 1741914900500),\n    (\"https://example.ph/shop/cart\", 1741921379999),\n    (\"https://example.com/docs/a\", 1741923030030),\n    (\"https://example.com/docs/b\", 1741924799001),\n    (\"https://example.org/about\", 1741935600000),\n    (\"https://example.ph/news/3\", 1741938310250),\n    (\"https://example.com/docs/c\", 1741954800000),\n    (\"https://example.org/contact\", 1741964888008),\n    (\"https://example.ph/shop/item\", 1741967500400),\n    (\"https://example.com/\", 1741993805600),\n]\nfetches = spark.createDataFrame(rows, \"url string, fetch_ms long\")\nfetches.printSchema()",
      "out": "root\n |-- url: string (nullable = true)\n |-- fetch_ms: long (nullable = true)\n\n",
      "err": null
    },
    "ts.seconds": {
      "code": "fetches.select(\n    \"fetch_ms\",\n    F.from_unixtime(F.col(\"fetch_ms\") / 1000).alias(\"fetched\"),\n).show(4)",
      "out": "+-------------+-------------------+\n|     fetch_ms|            fetched|\n+-------------+-------------------+\n|1741910712345|2025-03-14 00:05:12|\n|1741912863007|2025-03-14 00:41:03|\n|1741914900500|2025-03-14 01:15:00|\n|1741921379999|2025-03-14 03:02:59|\n+-------------+-------------------+\nonly showing top 4 rows\n",
      "err": null
    },
    "ts.no_divide": {
      "code": "fetches.select(\n    \"fetch_ms\",\n    F.from_unixtime(F.col(\"fetch_ms\")).alias(\"fetched\"),\n).show(2, truncate=False)",
      "out": "+-------------+---------------------+\n|fetch_ms     |fetched              |\n+-------------+---------------------+\n|1741910712345|+57168-12-14 14:45:45|\n|1741912863007|+57169-01-08 12:10:07|\n+-------------+---------------------+\nonly showing top 2 rows\n",
      "err": null
    },
    "ts.hour": {
      "code": "with_hour = fetches.withColumn(\n    \"hour\", F.hour(F.from_unixtime(F.col(\"fetch_ms\") / 1000))\n)\nwith_hour.select(\"url\", \"hour\").show(truncate=False)",
      "out": "+----------------------------+----+\n|url                         |hour|\n+----------------------------+----+\n|https://example.ph/news/1   |0   |\n|https://example.ph/news/2   |0   |\n|https://example.org/blog    |1   |\n|https://example.ph/shop/cart|3   |\n|https://example.com/docs/a  |3   |\n|https://example.com/docs/b  |3   |\n|https://example.org/about   |7   |\n|https://example.ph/news/3   |7   |\n|https://example.com/docs/c  |12  |\n|https://example.org/contact |15  |\n|https://example.ph/shop/item|15  |\n|https://example.com/        |23  |\n+----------------------------+----+\n\n",
      "err": null
    },
    "ts.counts": {
      "code": "with_hour.groupBy(\"hour\").count().orderBy(\"hour\").show()",
      "out": "+----+-----+\n|hour|count|\n+----+-----+\n|   0|    2|\n|   1|    1|\n|   3|    3|\n|   7|    2|\n|  12|    1|\n|  15|    2|\n|  23|    1|\n+----+-----+\n\n",
      "err": null
    },
    "ts.tz_get": {
      "code": "spark.conf.get(\"spark.sql.session.timeZone\")",
      "out": "'UTC'\n",
      "err": null
    },
    "ts.manila": {
      "code": "spark.conf.set(\"spark.sql.session.timeZone\", \"Asia/Manila\")\n(fetches\n .withColumn(\"hour\", F.hour(F.from_unixtime(F.col(\"fetch_ms\") / 1000)))\n .groupBy(\"hour\").count().orderBy(\"hour\")\n .show())",
      "out": "+----+-----+\n|hour|count|\n+----+-----+\n|   7|    1|\n|   8|    2|\n|   9|    1|\n|  11|    3|\n|  15|    2|\n|  20|    1|\n|  23|    2|\n+----+-----+\n\n",
      "err": null
    },
    "ts.millis": {
      "code": "spark.conf.set(\"spark.sql.session.timeZone\", \"UTC\")\nfetches.select(\n    \"fetch_ms\",\n    F.timestamp_millis(\"fetch_ms\").alias(\"ts\"),\n    F.hour(F.timestamp_millis(\"fetch_ms\")).alias(\"hour\"),\n).show(4, truncate=False)",
      "out": "+-------------+-----------------------+----+\n|fetch_ms     |ts                     |hour|\n+-------------+-----------------------+----+\n|1741910712345|2025-03-14 00:05:12.345|0   |\n|1741912863007|2025-03-14 00:41:03.007|0   |\n|1741914900500|2025-03-14 01:15:00.5  |1   |\n|1741921379999|2025-03-14 03:02:59.999|3   |\n+-------------+-----------------------+----+\nonly showing top 4 rows\n",
      "err": null
    },
    "ts.millis_type": {
      "code": "fetches.select(F.timestamp_millis(\"fetch_ms\").alias(\"ts\")).dtypes",
      "out": "[('ts', 'timestamp')]\n",
      "err": null
    }
  };
  const META = {"python":"3.12.3","pyspark":"4.0.5","hadoop":"3.4.1","date":"2026-12-01"};

  // ---------------------------------------------------------------------------------------------- helpers
  const TEXT_ESC = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', _: '\\_', '%': '\\%', '#': '\\#', '&': '\\&', $: '\\$', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
  const esc = (s) => String(s).replace(/[\\{}_%#&$~^]/g, (c) => TEXT_ESC[c]);
  const tt = (s) => (s === '' ? '\\text{(empty)}' : '\\texttt{' + esc(s) + '}');
  const tx = (s) => '\\text{' + esc(s) + '}';
  const fence = (s, lang = 'text') => '```' + lang + '\n' + String(s).replace(/\n+$/, '') + '\n```';
  const S3_SCHEMES = ['s3', 's3a', 's3n'];

  // ---------------------------------------------------------------------------------------------- real cells
  function realEntry(key) {
    const e = REAL[key];
    if (!e) throw new Error('REAL has no entry ' + key);
    return e;
  }
  // The Java cause of a Py4JJavaError: the line that starts with ": ", reduced to its last exception.
  function javaCause(err) {
    const line = String(err).split('\n').find((l) => l.startsWith(': '));
    if (!line) return null;
    const parts = line.slice(2).split(/: (?=[a-z]+(?:\.[a-zA-Z$]+)+(?:Exception|Error)\b)/);
    const last = parts[parts.length - 1];
    const m = /^([\w.$]+(?:Exception|Error))(?::\s*(.*))?$/.exec(last);
    return m ? { cls: m[1].split('.').pop(), full: m[1], message: m[2] || '' } : null;
  }
  // One real cell: its code, its output (stdout + echoed value, or the trimmed traceback), and the Java cause.
  function realCell({ key }) {
    const e = realEntry(key);
    const out = (e.out || '') + (e.err || '');
    const cause = e.err ? javaCause(e.err) : null;
    return {
      key, code: e.code, ok: !e.err, out: out.replace(/\n+$/, ''),
      md: fence(e.code, 'python') + (out.trim() ? '\n' + fence(out) : ''),
      cause: cause ? cause.cls : null, causeMessage: cause ? cause.message : null,
    };
  }
  function realCells({ keys }) {
    return { md: keys.map((k) => realCell({ key: k }).md).join('\n\n') };
  }

  // ---------------------------------------------------------------------------------------------- 1. S3 URIs
  // roles: parts (Matrix with rows scheme, bucket, key, folder-1 …)
  function parseS3Uri({ uri }) {
    const i = uri.indexOf('://');
    const scheme = i < 0 ? '' : uri.slice(0, i);
    const rest = i < 0 ? uri : uri.slice(i + 3);
    const j = rest.indexOf('/');
    const bucket = j < 0 ? rest : rest.slice(0, j);
    const key = j < 0 ? '' : rest.slice(j + 1);
    const parts = key.split('/');
    const folders = [];
    for (let k = 1; k < parts.length; k++) folders.push(parts.slice(0, k).join('/') + '/');
    const name = parts[parts.length - 1];
    const rows = ['scheme', 'bucket', 'key'].concat(folders.map((_, k) => 'folder-' + (k + 1)));
    const values = [[tt(scheme)], [tt(bucket)], [tt(key)]].concat(folders.map((f) => [tt(f)]));
    const trace = [
      { label: 'Split at `://`: the scheme is `{=scheme}`.', code: 'scheme', math: 'scheme', vars: { scheme },
        ops: [{ role: 'parts', cmd: 'clear' }, { role: 'parts', cmd: 'highlight', args: { sel: 'row:scheme' } }] },
      { label: 'Up to the first `/` is the bucket: `{=bucket}`.', code: 'bucket', math: 'bucket', vars: { bucket },
        ops: [{ role: 'parts', cmd: 'highlight', args: { sel: 'row:bucket' } }] },
      { label: 'Everything after it is one key, cut at each `/` into {=n} parts.', code: 'key', math: 'key', vars: { key, n: parts.length },
        ops: [{ role: 'parts', cmd: 'highlight', args: { sel: 'row:key' } }] },
    ];
    for (let k = 1; k < parts.length; k++) {
      trace.push({ label: 'Loop: i = {=i} of {=last}.', code: 'loop', math: 'loop', vars: { i: k, last: parts.length - 1 },
        ops: [{ role: 'parts', cmd: 'highlight', args: { sel: 'row:key', tone: 'muted' } }] });
      trace.push({ label: 'The first {=i} part(s) plus `/` give the "folder" `{=folder}`.', code: 'prefix', math: 'prefix',
        vars: { i: k, folder: folders[k - 1] },
        ops: [{ role: 'parts', cmd: 'highlight', args: { sel: 'row:folder-' + k, tone: 'good' } }] });
    }
    return {
      uri, scheme, bucket, key, folders, nFolders: folders.length, name, isS3: S3_SCHEMES.includes(scheme),
      parts: { rows, cols: ['value'], values }, trace,
    };
  }

  // ---------------------------------------------------------------------------------------------- 2. listing a prefix
  // roles: keys (Matrix: one row per key, cols key and shows-as)
  function listPrefix({ keys, prefix = '' }) {
    const objects = [];
    const folders = [];
    const shows = keys.map(() => '');
    const trace = [{ label: 'Listing `{=p}`: start with no objects and no folders.', code: 'loop', math: 'loop', vars: { p: prefix || '(top level)' },
      ops: [{ role: 'keys', cmd: 'clear' }] }];
    keys.forEach((key, idx) => {
      const row = 'row:' + (idx + 1);
      trace.push({ label: 'Key {=n}: `{=key}`.', code: 'loop', math: 'loop', vars: { n: idx + 1, key },
        ops: [{ role: 'keys', cmd: 'highlight', args: { sel: row } }] });
      if (!key.startsWith(prefix)) {
        shows[idx] = 'not listed';
        trace.push({ label: 'It does not start with `{=p}`: skip it.', code: 'test', math: 'test', vars: { p: prefix },
          ops: [{ role: 'keys', cmd: 'annotate', args: { sel: row, text: 'skip' } }] });
        return;
      }
      const rest = key.slice(prefix.length);
      trace.push({ label: 'Cut off the prefix: the rest is `{=rest}`.', code: 'rest', math: 'rest', vars: { rest },
        ops: [{ role: 'keys', cmd: 'highlight', args: { sel: row } }] });
      const cut = rest.indexOf('/');
      if (cut >= 0) {
        const folder = prefix + rest.slice(0, cut) + '/';
        const isNew = !folders.includes(folder);
        if (isNew) folders.push(folder);
        shows[idx] = 'folder ' + folder;
        trace.push({ label: isNew ? 'The rest has a `/`: it shows as the folder `{=folder}` (new).' : 'The rest has a `/`: folder `{=folder}`, already listed.',
          code: 'folder', math: 'folder', vars: { folder, folders: folders.length },
          ops: [{ role: 'keys', cmd: 'annotate', args: { sel: row, text: 'folder' } }] });
      } else {
        objects.push(key);
        shows[idx] = 'object';
        trace.push({ label: 'No `/` left: `{=key}` is an object at this level.', code: 'object', math: 'object', vars: { key, objects: objects.length },
          ops: [{ role: 'keys', cmd: 'annotate', args: { sel: row, text: 'object' } }] });
      }
    });
    const under = keys.filter((k) => k.startsWith(prefix)).length;
    return {
      prefix, objects, folders, nObjects: objects.length, nFolders: folders.length, nUnder: under,
      view: { rows: keys.map((_, i) => String(i + 1)), cols: ['key', 'shows-as'], values: keys.map((k, i) => [tt(k), tx(shows[i])]) },
      plain: { rows: keys.map((_, i) => String(i + 1)), cols: ['key'], values: keys.map((k) => [tt(k)]) },
      trace,
    };
  }

  // ---------------------------------------------------------------------------------------------- 3. policies
  function globToRegex(pat, ci) {
    const re = '^' + String(pat).split('').map((c) => (c === '*' ? '.*' : c === '?' ? '.' : c.replace(/[.+^${}()|[\]\\/-]/g, '\\$&'))).join('') + '$';
    return new RegExp(re, ci ? 'i' : '');
  }
  const matchAny = (value, pats, ci) => pats.some((p) => globToRegex(p, ci).test(value));
  // roles: stmts (Matrix: one row per statement s1, s2 …)
  function evaluatePolicy({ statements, action, resource }) {
    let allowed = false;
    let decided = null;
    const trace = [{ label: 'Request: `{=action}` on `{=resource}`. Nothing allows it yet.', code: 'start', math: 'start', vars: { action, resource, allowed: false },
      ops: [{ role: 'stmts', cmd: 'clear' }] }];
    const rows = statements.map((s, i) => 's' + (i + 1));
    const verdicts = statements.map(() => '');
    for (let i = 0; i < statements.length && !decided; i++) {
      const st = statements[i];
      const row = 'row:' + rows[i];
      const actOk = matchAny(action, st.action, true);
      trace.push({ label: actOk ? 'Statement {=n}: an Action pattern matches `{=action}`.' : 'Statement {=n}: no Action pattern matches; skip.',
        code: 'act', math: 'act', vars: { n: i + 1, action },
        ops: [{ role: 'stmts', cmd: 'highlight', args: { sel: row, tone: actOk ? 'accent' : 'muted' } }] });
      if (!actOk) { verdicts[i] = 'no match'; continue; }
      const resOk = matchAny(resource, st.resource, false);
      trace.push({ label: resOk ? 'Statement {=n}: a Resource pattern matches too.' : 'Statement {=n}: Resource does not match `{=resource}`; skip.',
        code: 'res', math: 'res', vars: { n: i + 1, resource },
        ops: [{ role: 'stmts', cmd: 'highlight', args: { sel: row, tone: resOk ? 'accent' : 'muted' } }] });
      if (!resOk) { verdicts[i] = 'no match'; continue; }
      if (st.effect === 'Deny') {
        decided = 'explicit deny';
        verdicts[i] = 'Deny wins';
        trace.push({ label: 'It is a **Deny**: stop. An explicit deny beats every allow.', code: 'deny', math: 'deny', vars: { n: i + 1 },
          ops: [{ role: 'stmts', cmd: 'annotate', args: { sel: row, text: 'explicit deny' } }, { role: 'stmts', cmd: 'highlight', args: { sel: row, tone: 'bad' } }] });
      } else {
        allowed = true;
        verdicts[i] = 'allows';
        trace.push({ label: 'It is an **Allow**: remember it and keep checking for a Deny.', code: 'allow', math: 'allow', vars: { n: i + 1, allowed: true },
          ops: [{ role: 'stmts', cmd: 'annotate', args: { sel: row, text: 'allow' } }, { role: 'stmts', cmd: 'highlight', args: { sel: row, tone: 'good' } }] });
      }
    }
    const verdict = decided || (allowed ? 'allow' : 'implicit deny');
    if (!decided) {
      trace.push({ label: allowed ? 'No Deny matched and an Allow did: **allowed**.' : 'Nothing matched: **implicit deny** (denied by default).',
        code: 'default', math: 'default', vars: { verdict } , ops: [] });
    }
    return {
      verdict, allowed: verdict === 'allow', verdictIdx: ['allow', 'explicit deny', 'implicit deny'].indexOf(verdict),
      view: {
        rows, cols: ['Effect', 'Action', 'Resource', 'result'],
        values: statements.map((s, i) => [tx(s.effect), tt(s.action.join(', ')), tt(s.resource.join(', ')), tx(verdicts[i] || 'not reached')]),
      },
      trace,
    };
  }
  // Several requests against one policy: how many are allowed.
  function policyTable({ statements, requests }) {
    const results = requests.map((r) => evaluatePolicy({ statements, action: r.action, resource: r.resource }).verdict);
    return {
      results, allowed: results.filter((v) => v === 'allow').length,
      view: { rows: requests.map((_, i) => 'r' + (i + 1)), cols: ['Action', 'Resource', 'verdict'],
        values: requests.map((r, i) => [tt(r.action), tt(r.resource), tx(results[i])]) },
    };
  }
  function policyJson({ statements }) {
    const doc = { Version: '2012-10-17', Statement: statements.map((s) => ({ Effect: s.effect, Action: s.action.length === 1 ? s.action[0] : s.action, Resource: s.resource.length === 1 ? s.resource[0] : s.resource })) };
    const text = JSON.stringify(doc, null, 2);
    return { text, md: fence(text, 'json') };
  }

  // One policy of the `policies` dataset by name, with its JSON and a view that shows no verdicts.
  function namedPolicy({ policies, name }) {
    const statements = policies[name];
    if (!statements) throw new Error('no policy ' + name);
    return {
      name, statements, md: policyJson({ statements }).md,
      view: { rows: statements.map((_, i) => 's' + (i + 1)), cols: ['Effect', 'Action', 'Resource'],
        values: statements.map((s) => [tx(s.effect), tt(s.action.join(', ')), tt(s.resource.join(', '))]) },
    };
  }

  // ---------------------------------------------------------------------------------------------- 4. config files
  const mask = (k) => (k ? k.slice(0, 4) + '*'.repeat(Math.max(0, k.length - 8)) + k.slice(-4) : null);
  // roles: files (Matrix: rows cred, conf, key, region)
  function profileLookup({ files, profile }) {
    const p = profile || 'default';
    const credSection = p;
    const confSection = p === 'default' ? 'default' : 'profile ' + p;
    const cred = files.credentials[credSection] || null;
    const conf = files.config[confSection] || null;
    const keyId = cred ? cred.aws_access_key_id : null;
    const region = conf && conf.region ? conf.region : null;
    const output = conf && conf.output ? conf.output : null;
    const show = (v) => (v === null ? tx('(missing)') : tt(v));
    return {
      profile: p, credSection, confSection, found: !!cred, keyId, masked: mask(keyId), region, output,
      view: { rows: ['cred', 'conf', 'key', 'region'], cols: ['value'],
        values: [[tt('[' + credSection + ']')], [tt('[' + confSection + ']')], [show(mask(keyId))], [show(region)]] },
      trace: [
        { label: 'The profile name is `{=p}`.', code: 'pick', math: 'pick', vars: { p }, ops: [{ role: 'files', cmd: 'clear' }] },
        { label: 'In `credentials` the section is just `[{=s}]`.', code: 'cred', math: 'cred', vars: { s: credSection }, ops: [{ role: 'files', cmd: 'highlight', args: { sel: 'row:cred' } }] },
        { label: 'In `config` it is `[{=s}]`.', code: 'conf', math: 'conf', vars: { s: confSection }, ops: [{ role: 'files', cmd: 'highlight', args: { sel: 'row:conf' } }] },
        { label: cred ? 'The key ID comes from `credentials`: {=k}.' : 'No such section in `credentials`: the lookup fails.', code: 'key', math: 'key', vars: { k: mask(keyId) || 'missing' },
          ops: [{ role: 'files', cmd: 'highlight', args: { sel: 'row:key', tone: cred ? 'good' : 'bad' } }] },
        { label: 'The region comes from `config`: {=r}.', code: 'region', math: 'region', vars: { r: region || 'missing' },
          ops: [{ role: 'files', cmd: 'highlight', args: { sel: 'row:region', tone: region ? 'good' : 'warn' } }] },
      ],
    };
  }
  function filesText({ files }) {
    const ini = (obj) => Object.entries(obj).map(([sec, kv]) => '[' + sec + ']\n' + Object.entries(kv).map(([k, v]) => k + ' = ' + (k === 'aws_secret_access_key' ? '****************************************' : k === 'aws_access_key_id' ? mask(v) : v)).join('\n')).join('\n\n');
    return { credentials: ini(files.credentials), config: ini(files.config),
      md: '`~/.aws/credentials`\n' + fence(ini(files.credentials), 'ini') + '\n`~/.aws/config`\n' + fence(ini(files.config), 'ini') };
  }

  // ---------------------------------------------------------------------------------------------- 5. credential chains
  const PROVIDERS = {
    params: { label: 'Keys passed in the code', short: 'parameters' },
    env: { label: 'Environment variables AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY', short: 'environment' },
    sharedFile: { label: 'Shared credentials file ~/.aws/credentials (profile from AWS_PROFILE)', short: 'credentials file' },
    configFile: { label: 'AWS config file ~/.aws/config', short: 'config file' },
    container: { label: 'Container credentials', short: 'container' },
    instanceRole: { label: 'Instance role (EC2 instance metadata)', short: 'instance role' },
    profileProvider: { label: 'ProfileCredentialsProvider (~/.aws/credentials, profile from AWS_PROFILE)', short: 'Profile' },
    anonymous: { label: 'AnonymousAWSCredentialsProvider (no keys at all)', short: 'Anonymous' },
    s3aTemp: { label: 'TemporaryAWSCredentialsProvider (fs.s3a session keys)', short: 'Temporary' },
    s3aSimple: { label: 'SimpleAWSCredentialsProvider (fs.s3a.access.key / secret.key)', short: 'Simple' },
    envProvider: { label: 'EnvironmentVariableCredentialsProvider', short: 'Environment' },
    iamInstance: { label: 'IAMInstanceCredentialsProvider (instance role)', short: 'Instance role' },
  };
  const CHAINS = {
    boto3: ['params', 'env', 'sharedFile', 'configFile', 'container', 'instanceRole'],
    lecture: ['profileProvider', 'anonymous'],
    s3aDefault: ['s3aTemp', 's3aSimple', 'envProvider', 'iamInstance'],
  };
  function hasCreds(p, ctx) {
    const prof = ctx.awsProfile || 'default';
    switch (p) {
      case 'params': return !!ctx.params;
      case 'env': case 'envProvider': return !!ctx.envKeys;
      case 'sharedFile': case 'profileProvider': return (ctx.credProfiles || []).includes(prof);
      case 'configFile': return (ctx.configKeyProfiles || []).includes(prof);
      case 'container': return !!ctx.container;
      case 'instanceRole': case 'iamInstance': return !!ctx.instanceRole;
      case 's3aTemp': return !!ctx.s3aSession;
      case 's3aSimple': return !!ctx.s3aKeys;
      case 'anonymous': return true;
      default: throw new Error('unknown provider ' + p);
    }
  }
  // roles: chain (Matrix: one row per provider p1, p2 …)
  function resolveChain({ chain, ctx }) {
    const list = typeof chain === 'string' ? CHAINS[chain] : chain;
    const tried = [];
    let winner = null;
    const trace = [{ label: 'Try the providers in the listed order.', code: 'loop', math: 'loop', vars: { n: list.length }, ops: [{ role: 'chain', cmd: 'clear' }] }];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const ok = hasCreds(p, ctx);
      tried.push({ provider: p, ok });
      trace.push({ label: 'Provider {=i}: {=name}. ' + (ok ? 'It has credentials.' : 'Nothing there; next.'), code: 'try', math: 'try',
        vars: { i: i + 1, name: PROVIDERS[p].short },
        ops: [{ role: 'chain', cmd: 'highlight', args: { sel: 'row:p' + (i + 1), tone: ok ? 'good' : 'muted' } }, { role: 'chain', cmd: 'annotate', args: { sel: 'row:p' + (i + 1), text: ok ? 'wins' : 'empty' } }] });
      if (ok) {
        winner = i + 1;
        trace.push({ label: 'Stop at the first provider that answers: number {=i}.', code: 'win', math: 'win', vars: { i: i + 1 }, ops: [] });
        break;
      }
    }
    if (!winner) trace.push({ label: 'No provider answered: the request fails before it reaches S3.', code: 'none', math: 'none', vars: {}, ops: [] });
    const wp = winner ? list[winner - 1] : null;
    const anonymous = wp === 'anonymous';
    const outcome = !wp ? 'no credentials' : anonymous ? (ctx.bucketPublic ? 'read works (public data)' : '403 Access Denied') : 'signed request';
    return {
      chain: list, winner, provider: wp, providerLabel: wp ? PROVIDERS[wp].short : 'none', anonymous, outcome, tried,
      availableCount: tried.length ? list.filter((p) => hasCreds(p, ctx)).length : 0,
      view: { rows: list.map((_, i) => 'p' + (i + 1)), cols: ['provider'], values: list.map((p) => [tx(PROVIDERS[p].label)]) },
      trace,
    };
  }

  // Flat inputs for lessons (state keys are plain values): builds the ctx and resolves the chain.
  function chainCase({ chain = 'lecture', hasDefault = false, hasLab = false, awsProfile = 'default', envKeys = false, instanceRole = false, bucketPublic = true }) {
    const credProfiles = [].concat(hasDefault ? ['default'] : [], hasLab ? ['lab'] : []);
    return resolveChain({ chain, ctx: { credProfiles, awsProfile, envKeys, instanceRole, bucketPublic } });
  }

  // ---------------------------------------------------------------------------------------------- 6. hadoop-aws version
  // roles: jars (Matrix: one row per jar)
  function hadoopAwsCoordinate({ jars, chosen = null }) {
    let version = null;
    const trace = [{ label: 'Look through `$SPARK_HOME/jars` for the Hadoop client jar.', code: 'loop', math: 'loop', vars: {}, ops: [{ role: 'jars', cmd: 'clear' }] }];
    for (let i = 0; i < jars.length; i++) {
      const m = /^hadoop-client-runtime-(.+)\.jar$/.exec(jars[i]);
      trace.push({ label: m ? '`{=jar}` matches the pattern.' : '`{=jar}` is not it.', code: 'match', math: 'match', vars: { jar: jars[i] },
        ops: [{ role: 'jars', cmd: 'highlight', args: { sel: 'row:' + (i + 1), tone: m ? 'good' : 'muted' } }] });
      if (m) {
        version = m[1];
        trace.push({ label: 'The Hadoop version is {=v}.', code: 'version', math: 'version', vars: { v: version }, ops: [{ role: 'jars', cmd: 'annotate', args: { sel: 'row:' + (i + 1), text: 'Hadoop ' + version } }] });
        break;
      }
    }
    const coordinate = version ? 'org.apache.hadoop:hadoop-aws:' + version : null;
    trace.push({ label: version ? 'So the package is `{=c}`.' : 'No Hadoop client jar found.', code: 'coord', math: 'coord', vars: { c: coordinate || 'none' }, ops: [] });
    const chosenVersion = chosen ? String(chosen).split(':').pop() : null;
    return {
      version, coordinate, chosen, chosenVersion, matches: chosen ? chosenVersion === version : null,
      view: { rows: jars.map((_, i) => String(i + 1)), cols: ['jar'], values: jars.map((j) => [tt(j)]) },
      trace,
    };
  }

  // ---------------------------------------------------------------------------------------------- 7. spark.hadoop.* settings
  const HP = 'spark.hadoop.';
  // roles: conf (Matrix: one row per setting c1, c2 …)
  function sparkToHadoop({ conf }) {
    const hadoop = [];
    const sparkOnly = [];
    const trace = [{ label: 'Start with an empty Hadoop configuration.', code: 'loop', math: 'loop', vars: { n: conf.length }, ops: [{ role: 'conf', cmd: 'clear' }] }];
    conf.forEach(([k, v], i) => {
      const row = 'row:c' + (i + 1);
      const ok = k.startsWith(HP);
      trace.push({ label: ok ? '`{=k}` starts with `spark.hadoop.`' : '`{=k}` is a Spark setting; it stays with Spark.', code: 'test', math: 'test', vars: { k },
        ops: [{ role: 'conf', cmd: 'highlight', args: { sel: row, tone: ok ? 'accent' : 'muted' } }] });
      if (ok) {
        hadoop.push([k.slice(HP.length), v]);
        trace.push({ label: 'Cut the prefix: Hadoop gets `{=h}`.', code: 'strip', math: 'strip', vars: { h: k.slice(HP.length) },
          ops: [{ role: 'conf', cmd: 'annotate', args: { sel: row, text: k.slice(HP.length) } }] });
      } else sparkOnly.push(k);
    });
    return {
      hadoop, hadoopKeys: hadoop.map((h) => h[0]), count: hadoop.length, sparkOnly, total: conf.length,
      view: { rows: conf.map((_, i) => 'c' + (i + 1)), cols: ['setting'], values: conf.map(([k]) => [tt(k)]) },
      trace,
    };
  }

  // ---------------------------------------------------------------------------------------------- 8. ms epoch → hour
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  function epochHour({ ms, offsetHours = 0 }) {
    const seconds = Math.floor(ms / 1000);
    const hourUtc = Math.floor(seconds / 3600) % 24;
    const hour = (((Math.floor(seconds / 3600) + offsetHours) % 24) + 24) % 24;
    const minute = Math.floor(seconds / 60) % 60;
    const second = seconds % 60;
    const days = Math.floor(seconds / 86400);
    return {
      ms, seconds, hours: Math.floor(seconds / 3600), days, hourUtc, hour, minute, second,
      clockUtc: pad(hourUtc) + ':' + pad(minute) + ':' + pad(second),
      wrongNoDivide: Math.floor(ms / 3600) % 24,
    };
  }
  // roles: rows (Matrix: one row per fetch), counts (Matrix: one row per hour h0 … h23 that appears)
  function hourCounts({ rows, offsetHours = 0, upTo = null }) {
    const lim = upTo === null ? rows.length : Math.min(upTo, rows.length);
    const counts = {};
    const hours = [];
    const trace = [{ label: 'Start with no counts.', code: 'loop', math: 'loop', vars: {}, ops: [{ role: 'rows', cmd: 'clear' }] }];
    rows.forEach(([url, ms], i) => {
      const e = epochHour({ ms, offsetHours });
      hours.push(e.hour);
      if (i < lim) counts[e.hour] = (counts[e.hour] || 0) + 1;
      const row = 'row:' + (i + 1);
      trace.push({ label: 'Row {=n}: `fetch_ms` = {=ms}.', code: 'loop', math: 'loop', vars: { n: i + 1, ms },
        ops: [{ role: 'rows', cmd: 'highlight', args: { sel: row } }] });
      trace.push({ label: '$\\lfloor {=ms} / 1000 \\rfloor = {=s}$ seconds.', code: 'sec', math: 'sec', vars: { ms, s: e.seconds },
        ops: [{ role: 'rows', cmd: 'highlight', args: { sel: 'cell:' + (i + 1) + ',fetch_ms' } }] });
      trace.push({ label: offsetHours ? '$\\lfloor {=s}/3600 \\rfloor$ + {=off}, mod 24 → hour {=h}.' : '$\\lfloor {=s}/3600 \\rfloor \\bmod 24$ → hour {=h}.',
        code: 'hour', math: 'hour', vars: { s: e.seconds, off: offsetHours, h: e.hour },
        ops: [{ role: 'rows', cmd: 'annotate', args: { sel: row, text: 'hour ' + e.hour } }] });
      const so = {};
      for (let k = 0; k <= i; k++) { const hk = epochHour({ ms: rows[k][1], offsetHours }).hour; so[hk] = (so[hk] || 0) + 1; }
      trace.push({ label: 'Hour {=h} now has {=c} fetch(es).', code: 'count', math: 'count', vars: { h: e.hour, c: so[e.hour] },
        ops: [{ role: 'rows', cmd: 'highlight', args: { sel: row, tone: 'good' } }] });
    });
    const list = Object.keys(counts).map(Number).sort((a, b) => a - b).map((h) => ({ hour: h, count: counts[h] }));
    trace.push({ label: 'Sort by hour: {=k} hours have fetches.', code: 'sort', math: 'sort', vars: { k: list.length }, ops: [] });
    const allH = Array.from(new Set(hours)).sort((a, b) => a - b);
    const showText = ['+----+-----+', '|hour|count|', '+----+-----+'].concat(list.map((r) => '|' + String(r.hour).padStart(4) + '|' + String(r.count).padStart(5) + '|'), ['+----+-----+']).join('\n');
    return {
      hours, counts: list, countMap: counts, nHours: list.length, maxCount: Math.max(0, ...list.map((r) => r.count)), showText,
      view: { rows: rows.map((_, i) => String(i + 1)), cols: ['fetch_ms', 'hour'], values: rows.map((r, i) => [r[1], i < lim ? hours[i] : null]) },
      countView: { rows: allH.map((h) => 'h' + h), cols: ['count'], values: allH.map((h) => [counts[h] || (lim >= rows.length ? 0 : null)]) },
      trace,
    };
  }
  // Walk for the Intuition count-along: one step per row, each patching hourUpTo so the worksheet fills in.
  // roles: rows (Matrix of fetches), counts (Matrix of per-hour counts)
  function hourWalk({ rows, from = 0 }) {
    const trace = [];
    for (let i = from; i < rows.length; i++) {
      const e = epochHour({ ms: rows[i][1] });
      trace.push({
        label: 'Row {=n}: $\\lfloor {=s}/3600 \\rfloor = {=hh}$, and ${=hh} \\bmod 24 = {=h}$.',
        vars: { n: i + 1, s: e.seconds, hh: e.hours, h: e.hourUtc },
        patch: { hourUpTo: i + 1 },
        ops: [{ role: 'rows', cmd: 'highlight', args: { sel: 'row:' + (i + 1) } }, { role: 'counts', cmd: 'highlight', args: { sel: 'row:h' + e.hourUtc, tone: 'good' } }],
      });
    }
    return { steps: trace.length, trace };
  }
  // A rebuilt show() of url + hour (truncate=False), compared with REAL ts.hour.
  function hourShow({ rows, offsetHours = 0 }) {
    const hc = hourCounts({ rows, offsetHours });
    const w = Math.max(3, ...rows.map((r) => r[0].length));
    const line = '+' + '-'.repeat(w) + '+----+';
    const body = rows.map((r, i) => '|' + r[0].padEnd(w) + '|' + String(hc.hours[i]).padEnd(4) + '|');
    return { text: [line, '|' + 'url'.padEnd(w) + '|hour|', line].concat(body, [line]).join('\n') };
  }
  const ENGINE_OF = {
    'ts.counts': (d) => hourCounts({ rows: d, offsetHours: 0 }).showText,
    'ts.manila': (d) => hourCounts({ rows: d, offsetHours: 8 }).showText,
    'ts.hour': (d) => hourShow({ rows: d }).text,
  };
  function realMatch({ key, rows }) {
    const f = ENGINE_OF[key];
    if (!f) throw new Error('no engine twin for ' + key);
    const real = realEntry(key).out.replace(/\n+$/, '');
    const engine = f(rows).replace(/\n+$/, '');
    return { same: real === engine, real, engine };
  }

  // ---------------------------------------------------------------------------------------------- 9. HDFS permissions
  // roles: check (Matrix: rows super, owner, group, other)
  function hdfsCanWrite({ user, groups, inode, superGroup = 'hdfsadmingroup' }) {
    const trace = [];
    const isSuper = groups.includes(superGroup);
    let via;
    let bits = null;
    trace.push({ label: isSuper ? '`{=u}` is in `{=g}`: a superuser, no bits checked.' : '`{=u}` is not in `{=g}`.', code: 'super', math: 'super', vars: { u: user, g: superGroup },
      ops: [{ role: 'check', cmd: 'clear' }, { role: 'check', cmd: 'highlight', args: { sel: 'row:super', tone: isSuper ? 'good' : 'muted' } }] });
    if (isSuper) via = 'superuser group';
    else if (user === inode.owner) { via = 'owner'; bits = inode.mode.slice(0, 3); }
    else if (groups.includes(inode.group)) { via = 'group'; bits = inode.mode.slice(3, 6); }
    else { via = 'other'; bits = inode.mode.slice(6, 9); }
    if (!isSuper) {
      trace.push({ label: user === inode.owner ? '`{=u}` owns the folder: use the owner bits.' : '`{=u}` is not the owner (`{=o}`).', code: 'owner', math: 'owner', vars: { u: user, o: inode.owner },
        ops: [{ role: 'check', cmd: 'highlight', args: { sel: 'row:owner', tone: via === 'owner' ? 'accent' : 'muted' } }] });
      if (via !== 'owner') {
        trace.push({ label: via === 'group' ? 'Its groups include `{=g}`: use the group bits.' : 'Not in group `{=g}` either: use the other bits.', code: 'group', math: 'group', vars: { g: inode.group },
          ops: [{ role: 'check', cmd: 'highlight', args: { sel: 'row:' + via, tone: 'accent' } }] });
      }
      trace.push({ label: 'The {=via} bits are `{=b}`: ' + (bits.includes('w') ? 'write allowed.' : 'no `w`, write refused.'), code: 'w', math: 'w', vars: { via, b: bits },
        ops: [{ role: 'check', cmd: 'annotate', args: { sel: 'row:' + via, text: bits } }] });
    }
    const allowed = isSuper || bits.includes('w');
    return {
      allowed, via, bits,
      answerIdx: isSuper ? 0 : !allowed ? 4 : via === 'owner' ? 1 : via === 'group' ? 2 : 3,
      view: { rows: ['super', 'owner', 'group', 'other'], cols: ['who', 'bits'],
        values: [[tt(superGroup + ' member'), tx('all')], [tt(inode.owner), tt(inode.mode.slice(0, 3))], [tt(inode.group), tt(inode.mode.slice(3, 6))], [tx('everyone else'), tt(inode.mode.slice(6, 9))]] },
      trace,
    };
  }
  // Flat inputs for lessons: livy writing into a folder, with or without the admin group.
  function livyCase({ inAdmin = false, inHadoop = false, owner = 'hdfs', group = 'hadoop', mode = 'rwxr-xr-x', path = '/user/output' }) {
    const groups = ['livy'].concat(inHadoop ? ['hadoop'] : [], inAdmin ? ['hdfsadmingroup'] : []);
    return Object.assign(hdfsCanWrite({ user: 'livy', groups, inode: { path, owner, group, mode } }), { groups });
  }
  // usermod -G list [-a]: the supplementary groups afterwards.
  function usermod({ groups, newGroups, append }) {
    const after = append ? groups.concat(newGroups.filter((g) => !groups.includes(g))) : newGroups.slice();
    return { after, lost: groups.filter((g) => !after.includes(g)), count: after.length };
  }

  // ==============================================================================================
  // GENERATORS (quiz). Answers come from the fns above.
  // ==============================================================================================
  const mdList = (arr) => arr.map((x) => '- `' + x + '`').join('\n');
  const BUCKET = 'amzn-s3-demo-bucket';

  // --- S3 listing
  function listQ({ rng, difficulty }) {
    const tops = ['crawl', 'logs', 'results', 'notebooks'];
    const subs = ['2025', '2026', 'raw', 'clean'];
    const files = ['part-00000.json', 'part-00001.json', 'README.txt', 'summary.csv', 'data.json'];
    for (;;) {
      const keys = new Set();
      const n = difficulty === 1 ? 6 : 8;
      while (keys.size < n) {
        const depth = rng.int(0, difficulty === 1 ? 2 : 3);
        const segs = [];
        if (depth >= 1) segs.push(rng.pick(tops));
        if (depth >= 2) segs.push(rng.pick(subs));
        if (depth >= 3) segs.push(rng.pick(subs));
        segs.push(rng.pick(files));
        keys.add(segs.join('/'));
      }
      const list = Array.from(keys).sort();
      const prefix = difficulty === 1 ? '' : rng.pick(tops) + '/';
      const r = listPrefix({ keys: list, prefix });
      const allFolders = new Set();
      list.filter((k) => k.startsWith(prefix)).forEach((k) => { const p = k.slice(prefix.length).split('/'); for (let i = 1; i < p.length; i++) allFolders.add(p.slice(0, i).join('/')); });
      const wrongAllLevels = allFolders.size;
      const vals = [r.nFolders, r.nObjects, r.nUnder, wrongAllLevels];
      if (r.nFolders < 1 || r.nObjects < 1 || new Set(vals).size < 4) continue;
      return {
        vars: { keys: list, keysMd: mdList(list), prefix, where: prefix ? '`' + prefix + '`' : 'the top level of the bucket',
          nFolders: r.nFolders, nObjects: r.nObjects, nUnder: r.nUnder, wrongAllLevels,
          foldersMd: r.folders.length ? r.folders.map((f) => '`' + f + '`').join(', ') : 'none', objectsMd: r.objects.map((o) => '`' + o + '`').join(', ') },
        misconceptions: [
          { var: 'nUnder', for: ['nFolders', 'nObjects'], feedback: 'You counted every key under the prefix. The console shows one row per **folder** (the next part before a `/`) and one per object that sits directly at this level.' },
          { var: 'wrongAllLevels', for: 'nFolders', feedback: 'You counted folders at every depth. A listing only shows the **next** level: `a/b/` appears inside `a/`, not beside it.' },
          { var: 'nFolders', for: 'nObjects', feedback: 'That is the number of folders. Objects are the keys with **no** `/` left after the prefix.' },
        ],
      };
    }
  }

  // --- policies
  function policySet(rng, bucket) {
    const b = 'arn:aws:s3:::' + bucket;
    const kinds = ['least', 'deny', 'buggy'];
    const kind = rng.pick(kinds);
    const st = [
      { effect: 'Allow', action: ['s3:ListBucket'], resource: kind === 'buggy' ? [b + '/*'] : [b] },
      { effect: 'Allow', action: ['s3:GetObject', 's3:PutObject'], resource: [b + '/*'] },
    ];
    if (kind === 'deny') st.push({ effect: 'Deny', action: ['s3:Delete*'], resource: [b + '/*'] });
    if (kind === 'least' && rng.bool(0.5)) st.push({ effect: 'Deny', action: ['s3:PutObject'], resource: [b + '/raw/*'] });
    return { kind, statements: st };
  }
  function randomRequest(rng, bucket) {
    const action = rng.pick(['s3:GetObject', 's3:PutObject', 's3:DeleteObject', 's3:ListBucket', 's3:DeleteBucket']);
    const onBucket = action === 's3:ListBucket' || action === 's3:DeleteBucket';
    const resource = onBucket ? 'arn:aws:s3:::' + bucket : 'arn:aws:s3:::' + bucket + '/' + rng.pick(['raw/day1.json', 'clean/day1.parquet', 'notes.txt']);
    return { action, resource };
  }
  const VERDICT_OPTIONS = ['Allowed', 'Denied by an explicit Deny', 'Denied by default (implicit deny)'];
  function policyQ({ rng, difficulty }) {
    const bucket = rng.pick(['team-crawl-data', 'lab-logs-2026', 'bdcc-shared-results']);
    const want = rng.int(0, 2);
    for (;;) {
      const ps = policySet(rng, bucket);
      const req = randomRequest(rng, bucket);
      const r = evaluatePolicy({ statements: ps.statements, action: req.action, resource: req.resource });
      if (r.verdictIdx !== want && rng.bool(0.8)) continue;
      return {
        vars: { bucket, policyMd: policyJson({ statements: ps.statements }).md, action: req.action, resource: req.resource, verdict: r.verdict },
        options: VERDICT_OPTIONS, answer: r.verdictIdx,
      };
    }
  }
  function policyCountQ({ rng, difficulty }) {
    const bucket = rng.pick(['team-crawl-data', 'lab-logs-2026', 'bdcc-shared-results']);
    for (;;) {
      const ps = policySet(rng, bucket);
      const n = difficulty === 1 ? 4 : 5;
      const reqs = [];
      const seen = new Set();
      while (reqs.length < n) { const q = randomRequest(rng, bucket); const k = q.action + q.resource; if (!seen.has(k)) { seen.add(k); reqs.push(q); } }
      const t = policyTable({ statements: ps.statements, requests: reqs });
      const allowOnly = policyTable({ statements: ps.statements.filter((s) => s.effect === 'Allow'), requests: reqs }).allowed;
      const actionOnly = reqs.filter((q) => {
        const dec = ps.statements.filter((s) => matchAny(q.action, s.action, true));
        return dec.some((s) => s.effect === 'Allow') && !dec.some((s) => s.effect === 'Deny');
      }).length;
      const vals = [t.allowed, allowOnly, actionOnly];
      if (new Set(vals).size < 3 || t.allowed === 0 || t.allowed === n) continue;
      const reqMd = '| # | Action | Resource |\n|---|---|---|\n' + reqs.map((q, i) => '| ' + (i + 1) + ' | `' + q.action + '` | `' + q.resource + '` |').join('\n');
      const verdictMd = reqs.map((q, i) => (i + 1) + ': ' + t.results[i]).join('; ');
      return {
        vars: { bucket, policyMd: policyJson({ statements: ps.statements }).md, reqMd, allowed: t.allowed, allowOnly, actionOnly, verdictMd },
        misconceptions: [
          { var: 'allowOnly', for: 'allowed', feedback: 'You ignored the **Deny** statement. An explicit deny overrides any allow.' },
          { var: 'actionOnly', for: 'allowed', feedback: 'You matched the Action but not the **Resource**. `ListBucket` needs the bucket ARN; object actions need `bucket/*`.' },
        ],
      };
    }
  }
  function policyHandQ({ rng }) {
    const bucket = rng.pick(['team-crawl-data', 'lab-logs-2026']);
    for (;;) {
      const ps = policySet(rng, bucket);
      const q = randomRequest(rng, bucket);
      const act = ps.statements.filter((s) => matchAny(q.action, s.action, true));
      const both = act.filter((s) => matchAny(q.resource, s.resource, false));
      const denies = both.filter((s) => s.effect === 'Deny').length;
      if (act.length === 0 || act.length === both.length && rng.bool(0.6)) continue;
      const r = evaluatePolicy({ statements: ps.statements, action: q.action, resource: q.resource });
      return {
        vars: { bucket, policyMd: policyJson({ statements: ps.statements }).md, action: q.action, resource: q.resource,
          nAct: act.length, nBoth: both.length, nDeny: denies, verdict: r.verdict, nStatements: ps.statements.length },
        misconceptions: [
          { var: 'nStatements', for: 'nAct', feedback: 'Count only statements whose **Action** list matches the request; wildcards like `s3:Delete*` count.' },
        ],
      };
    }
  }

  // --- credential chains
  function randomCtx(rng) {
    const s3aKeys = rng.bool(0.3);
    return {
      params: rng.bool(0.15), envKeys: rng.bool(0.35), awsProfile: rng.pick(['default', 'default', 'lab']),
      credProfiles: rng.pick([[], ['default'], ['default', 'lab'], ['lab']]), configKeyProfiles: [],
      container: false, instanceRole: rng.bool(0.4), s3aKeys, s3aSession: s3aKeys && rng.bool(0.4), bucketPublic: rng.bool(0.5),
    };
  }
  function ctxMd(ctx) {
    const yes = (b) => (b ? 'yes' : 'no');
    return [
      '- Keys passed in the code: ' + yes(ctx.params),
      '- `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` set: ' + yes(ctx.envKeys),
      '- `AWS_PROFILE`: ' + (ctx.awsProfile === 'default' ? 'not set (so the profile is `default`)' : '`' + ctx.awsProfile + '`'),
      '- Sections in `~/.aws/credentials`: ' + (ctx.credProfiles.length ? ctx.credProfiles.map((p) => '`[' + p + ']`').join(', ') : 'no file'),
      '- Running on an instance with an IAM role: ' + yes(ctx.instanceRole),
      '- `fs.s3a.access.key` / `fs.s3a.secret.key` set: ' + yes(ctx.s3aKeys),
      '- `fs.s3a.session.token` (with keys) set: ' + yes(ctx.s3aSession),
    ].join('\n');
  }
  function chainQ({ rng, difficulty }) {
    for (;;) {
      const chainName = difficulty === 1 ? 'boto3' : rng.pick(['boto3', 's3aDefault']);
      const ctx = randomCtx(rng);
      // boto3 and the CLI stop with ProfileNotFound when AWS_PROFILE names a profile that does not exist; never draw it.
      if (chainName === 'boto3' && ctx.awsProfile !== 'default' && !ctx.credProfiles.includes(ctx.awsProfile)) continue;
      const r = resolveChain({ chain: chainName, ctx });
      const avail = r.tried.length ? CHAINS[chainName].map((p, i) => (hasCreds(p, ctx) ? i + 1 : 0)).filter(Boolean) : [];
      if (!r.winner || r.winner < 2 || avail.length < 2) continue;
      const wrongLast = avail[avail.length - 1];
      return {
        vars: { chainMd: CHAINS[chainName].map((p, i) => (i + 1) + '. ' + PROVIDERS[p].label).join('\n'), ctxMd: ctxMd(ctx), winner: r.winner,
          winnerLabel: PROVIDERS[r.provider].short, wrongLast, wrongFirst: 1, tool: chainName === 'boto3' ? 'boto3 (and the AWS CLI)' : "Hadoop's S3A connector (default list)" },
        options: CHAINS[chainName].map((p) => PROVIDERS[p].label), answer: r.winner - 1,
        misconceptions: [
          { var: 'wrongLast', for: 'winner', feedback: 'You took the **last** provider that has credentials. The search stops at the **first** one that answers.' },
          { var: 'wrongFirst', for: 'winner', feedback: 'The first provider in the list only wins when it actually has credentials; here it has none.' },
        ],
      };
    }
  }

  // --- spark.hadoop.* settings
  const CONF_POOL = [
    ['spark.hadoop.fs.s3a.aws.credentials.provider', 'org.apache.hadoop.fs.s3a.AnonymousAWSCredentialsProvider'],
    ['spark.hadoop.fs.s3a.endpoint.region', 'us-east-1'],
    ['spark.hadoop.fs.s3a.connection.maximum', '200'],
    ['spark.hadoop.fs.s3a.path.style.access', 'false'],
    ['spark.jars.packages', 'org.apache.hadoop:hadoop-aws:3.4.1'],
    ['spark.driver.extraJavaOptions', '-Dcom.amazonaws.services.s3.enableV4=true'],
    ['spark.executor.extraJavaOptions', '-Dcom.amazonaws.services.s3.enableV4=true'],
    ['spark.sql.session.timeZone', 'UTC'],
    ['spark.executor.memory', '4g'],
  ];
  function hadoopConfQ({ rng, difficulty }) {
    for (;;) {
      const conf = rng.sample(CONF_POOL, difficulty === 1 ? 5 : 7);
      const r = sparkToHadoop({ conf });
      const sparkLeft = r.total - r.count;
      const mentionsS3 = conf.filter(([k, v]) => /s3|aws/.test(k + v)).length;
      const vals = [r.count, r.total, sparkLeft, mentionsS3];
      if (r.count < 1 || new Set(vals).size < 4) continue;
      return {
        vars: { confMd: '```python\n' + conf.map(([k, v]) => '.config("' + k + '", "' + v + '")').join('\n') + '\n```', count: r.count, total: r.total, sparkLeft, mentionsS3,
          hadoopMd: r.hadoopKeys.map((k) => '`' + k + '`').join(', ') },
        misconceptions: [
          { var: 'total', for: 'count', feedback: 'Not every setting reaches Hadoop. Only keys that start with `spark.hadoop.` are copied, with the prefix cut off.' },
          { var: 'sparkLeft', for: 'count', feedback: 'You counted the settings that stay with **Spark**. Count the ones that start with `spark.hadoop.`.' },
          { var: 'mentionsS3', for: 'count', feedback: 'Mentioning S3 is not enough: `spark.jars.packages` and the Java options are Spark settings, even when their values talk about S3.' },
        ],
      };
    }
  }

  // --- ms epoch → hour
  const DAY0 = 1735689600000; // 2025-01-01T00:00:00Z
  function hourQ({ rng, difficulty }) {
    for (;;) {
      const ms = DAY0 + rng.int(0, 364) * 86400000 + rng.int(0, 23) * 3600000 + rng.int(0, 59) * 60000 + rng.int(0, 59) * 1000 + rng.int(0, 999);
      const e = epochHour({ ms });
      const m = epochHour({ ms, offsetHours: 8 });
      const wrongLocal = m.hour;
      const wrongBack = (e.hourUtc + 16) % 24;
      const vals = [e.hourUtc, wrongLocal, e.wrongNoDivide, wrongBack];
      if (new Set(vals).size < 4) continue;
      return {
        vars: { ms, seconds: e.seconds, hours: e.hours, days: e.days, hourUtc: e.hourUtc, hourManila: m.hour, wrongLocal, wrongNoDivide: e.wrongNoDivide, wrongBack, clockUtc: e.clockUtc,
          hourBefore: e.days * 24 },
        misconceptions: [
          { var: 'wrongLocal', for: 'hourUtc', feedback: 'That is Manila time (UTC+8). The milliseconds count from midnight **UTC**, and the question asks for the UTC hour.' },
          { var: 'wrongNoDivide', for: ['hourUtc', 'hourManila'], feedback: 'You treated milliseconds as seconds. Divide by **1000** first, then by 3600.' },
          { var: 'hourUtc', for: 'hourManila', feedback: 'That is the UTC hour. Manila is 8 hours **ahead** of UTC: add 8, then wrap past 24.' },
          { var: 'wrongBack', for: 'hourManila', feedback: 'You subtracted 8. Manila is **ahead** of UTC, so its clock shows a later hour.' },
        ],
      };
    }
  }
  function hourCountQ({ rng, difficulty }) {
    for (;;) {
      const day = DAY0 + rng.int(0, 300) * 86400000;
      const n = difficulty === 1 ? 6 : 8;
      const hs = Array.from({ length: n }, () => rng.pick([0, 1, 3, 7, 12, 15, 16, 23]));
      const rows = hs.map((h, i) => ['https://example.ph/p' + (i + 1), day + h * 3600000 + rng.int(0, 3599999)]).sort((a, b) => a[1] - b[1]).map((r, i) => ['https://example.ph/p' + (i + 1), r[1]]);
      const hc = hourCounts({ rows });
      const hm = hourCounts({ rows, offsetHours: 8 });
      const top = hc.counts.filter((c) => c.count >= 2);
      if (!top.length) continue;
      const target = rng.pick(top);
      const k = rng.int(1, n);
      const rowHour = hc.hours[k - 1];
      const countTarget = target.count;
      const wrongManila = hm.countMap[target.hour] || 0;
      const wrongRowLocal = hm.hours[k - 1];
      if (wrongManila === countTarget || wrongRowLocal === rowHour) continue;
      const rowsMd = '| row | url | fetch_ms |\n|---|---|---|\n' + rows.map((r, i) => '| ' + (i + 1) + ' | ' + r[0] + ' | ' + r[1] + ' |').join('\n');
      const e = epochHour({ ms: rows[k - 1][1] });
      return {
        vars: { rowsMd, k, rowMs: rows[k - 1][1], rowSec: e.seconds, rowHours: e.hours, rowHour, target: target.hour, countTarget, wrongManila, wrongRowLocal,
          hoursList: hc.hours.join(', '), n },
        misconceptions: [
          { var: 'wrongRowLocal', for: 'rowHour', feedback: 'That is the Manila hour. The question uses the session time zone **UTC**.' },
          { var: 'wrongManila', for: 'countTarget', feedback: 'You counted in Manila time. In UTC every fetch moves 8 hours earlier.' },
        ],
      };
    }
  }

  // --- HDFS
  function hdfsQ({ rng }) {
    for (;;) {
      const groups = rng.pick([['livy'], ['livy', 'hadoop'], ['livy', 'hdfsadmingroup'], ['livy', 'analysts']]);
      const inode = { path: rng.pick(['/user/hadoop/out', '/data/crawl', '/tmp/results']), owner: rng.pick(['hdfs', 'hadoop', 'livy']), group: rng.pick(['hadoop', 'hdfsadmingroup', 'analysts']), mode: rng.pick(['rwxr-xr-x', 'rwxrwxr-x', 'rwxrwxrwx', 'rwxr-x---', 'r-xrwxr-x']) };
      const r = hdfsCanWrite({ user: 'livy', groups, inode });
      return {
        vars: { groupsMd: groups.map((g) => '`' + g + '`').join(', '), path: inode.path, owner: inode.owner, group: inode.group, mode: inode.mode, via: r.via,
          whyMd: r.via === 'superuser group'
            ? 'livy is in `hdfsadmingroup`, so no bits are checked and livy can write.'
            : 'The ' + r.via + ' triple applies (`' + r.bits + '`), so livy ' + (r.allowed ? 'can' : 'cannot') + ' write.' },
        options: ['Yes: `livy` is in the HDFS admin group, so no bits are checked', 'Yes, through the **owner** bits', 'Yes, through the **group** bits', 'Yes, through the **other** bits', 'No: the bits that apply to `livy` have no `w`'],
        answer: r.answerIdx,
      };
    }
  }

  // --- case: the whole pipeline on fresh data
  function caseQ({ rng }) {
    for (;;) {
      const g = hourCountQ({ rng, difficulty: 2 });
      const hasFile = rng.bool(0.5);
      const r = resolveChain({ chain: 'lecture', ctx: { credProfiles: hasFile ? ['default'] : [], awsProfile: 'default', bucketPublic: true } });
      return {
        vars: Object.assign({}, g.vars, { fileMd: hasFile ? 'has a `[default]` section with keys' : 'does not exist on this machine', chainPos: r.winner, wrongChain: 3 - r.winner }),
        misconceptions: g.misconceptions.concat([{ var: 'wrongChain', for: 'chainPos', feedback: 'The providers are tried in the listed order and the first that has credentials wins. The anonymous one always answers, so it must come last.' }]),
      };
    }
  }

  // ==============================================================================================
  // MOCK EXAM (exam.yaml). One seed → one data set: every exam template uses examQ, which calls examData(rng) first.
  // ==============================================================================================
  function fnv(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return 'x' + h.toString(16);
  }
  const ERROR_OPTIONS = [
    'It fails before any request: `ClassNotFoundException: Class org.apache.hadoop.fs.s3a.S3AFileSystem not found`',
    'It fails before any request: `UnsupportedFileSystemException: No FileSystem for scheme "s3"`',
    'The request reaches S3, which refuses it with 403 Access Denied',
    'The read works',
  ];
  // Each part redraws on its own (same rng, fixed order), so one seed always gives the same story.
  function retry(label, fn) {
    for (let t = 0; t < 2000; t++) { const r = fn(); if (r) return r; }
    throw new Error('examData: no draw for ' + label);
  }
  function examData(rng) {
    const bucket = rng.pick(['team-crawl-data', 'lab-logs-2026', 'newsroom-archive']);
    // --- keys and a listing (at least one folder that groups two keys)
    const s3 = retry('keys', () => {
      const tops = ['crawl', 'logs', 'results'];
      const subs = ['2025', '2026', 'raw'];
      const files = ['part-00000.json', 'part-00001.json', 'README.txt', 'summary.csv'];
      const set = new Set();
      while (set.size < 7) {
        const depth = rng.int(1, 3);
        const segs = [rng.pick(tops)];
        if (depth >= 2) segs.push(rng.pick(subs));
        if (depth >= 3) segs.push(rng.pick(subs));
        segs.push(rng.pick(files));
        set.add(segs.join('/'));
      }
      const keys = Array.from(set).sort();
      const prefix = rng.pick(tops) + '/';
      const lp = listPrefix({ keys, prefix });
      if (lp.nFolders < 1 || lp.nObjects < 1 || lp.nFolders === lp.nObjects || lp.nUnder === lp.nFolders + lp.nObjects) return null;
      return { keys, prefix, lp };
    });
    const deepKey = s3.keys.slice().sort((a, b) => b.split('/').length - a.split('/').length || (a < b ? -1 : 1))[0];
    const uri = 's3a://' + bucket + '/' + deepKey;
    const pu = parseS3Uri({ uri });
    // --- policy and three requests with at least two different verdicts
    const pol = retry('policy', () => {
      const ps = policySet(rng, bucket);
      const reqs = [];
      const seen = new Set();
      while (reqs.length < 3) { const q = randomRequest(rng, bucket); const k = q.action + q.resource; if (!seen.has(k)) { seen.add(k); reqs.push(q); } }
      const verdicts = reqs.map((q) => evaluatePolicy({ statements: ps.statements, action: q.action, resource: q.resource }).verdictIdx);
      return new Set(verdicts).size < 2 ? null : { ps, reqs, verdicts };
    });
    // --- credentials: a boto3 machine (never a missing named profile) and the lecture's S3A list
    const cr = retry('chain', () => {
      const ctx = randomCtx(rng);
      if (ctx.awsProfile !== 'default' && !ctx.credProfiles.includes(ctx.awsProfile)) return null;
      const rb = resolveChain({ chain: 'boto3', ctx });
      const avail = CHAINS.boto3.map((p, i) => (hasCreds(p, ctx) ? i + 1 : 0)).filter(Boolean);
      if (!rb.winner || rb.winner < 2 || avail.length < 2) return null;
      const rl = resolveChain({ chain: 'lecture', ctx: { credProfiles: ctx.credProfiles, awsProfile: ctx.awsProfile, bucketPublic: false } });
      return { ctx, rb, rl };
    });
    // --- jars and the matching package
    const version = rng.pick(['3.3.4', '3.3.6', '3.4.0', '3.4.1', '3.4.2']);
    const parquetV = rng.pick(['1.13.1', '1.14.4', '1.15.2']);
    const jars = ['dropwizard-metrics-hadoop-metrics2-reporter-0.1.2.jar', 'hadoop-client-api-' + version + '.jar', 'hadoop-client-runtime-' + version + '.jar', 'parquet-hadoop-' + parquetV + '.jar'];
    const otherHadoop = rng.pick(['3.3.4', '3.3.6', '3.4.0', '3.4.1', '3.4.2'].filter((v) => v !== version));
    const coordVersions = rng.shuffle([version, parquetV, '0.1.2', otherHadoop]);
    const jarIdx = coordVersions.indexOf(version);
    // --- a read scenario
    const scen = rng.int(0, 3);
    // --- fetches on one day, a session time zone, one clear busiest hour
    const offset = rng.pick([0, 8]);
    const hr = retry('hours', () => {
      const day = DAY0 + rng.int(0, 300) * 86400000;
      const hs = Array.from({ length: 7 }, () => rng.pick([0, 1, 3, 7, 15, 16, 23]));
      const rows = hs.map((h) => day + h * 3600000 + rng.int(0, 3599999)).sort((a, b) => a - b).map((ms, i) => ['https://example.ph/p' + (i + 1), ms]);
      const hc = hourCounts({ rows, offsetHours: offset });
      const top = hc.counts.slice().sort((a, b) => b.count - a.count);
      if (top.length < 2 || top[0].count === top[1].count || top[0].count < 2) return null;
      return { rows, hc, top, hu: hourCounts({ rows, offsetHours: 0 }) };
    });
    const k = rng.int(1, hr.rows.length);
    // --- HDFS
    const groups = rng.pick([['livy'], ['livy', 'hadoop'], ['livy', 'hdfsadmingroup'], ['livy', 'analysts']]);
    const inode = { path: rng.pick(['/user/output', '/data/crawl', '/tmp/results']), owner: rng.pick(['hdfs', 'hadoop', 'livy']), group: rng.pick(['hadoop', 'analysts']), mode: rng.pick(['rwxr-xr-x', 'rwxrwxr-x', 'rwxr-x---', 'r-xrwxr-x']) };
    const hw = hdfsCanWrite({ user: 'livy', groups, inode });
    return { bucket, keys: s3.keys, prefix: s3.prefix, lp: s3.lp, uri, pu, ps: pol.ps, reqs: pol.reqs, verdicts: pol.verdicts,
      ctx: cr.ctx, rb: cr.rb, rl: cr.rl, version, jars, coordVersions, jarIdx, scen, offset, rows: hr.rows, hc: hr.hc, hu: hr.hu, k, top: hr.top, groups, inode, hw };
  }
  const SCENARIOS = [
    { md: 'reads `s3a://{b}/crawl/` in a session built **without** `spark.jars.packages`.', idx: 0 },
    { md: 'reads `s3://{b}/crawl/` in a session built **with** the matching hadoop-aws package.', idx: 1 },
    { md: 'reads `s3a://{b}/crawl/` (a **private** bucket) with the matching package and the lecture\'s provider list, on a machine with **no** `~/.aws/credentials` file.', idx: 2 },
    { md: 'reads `s3a://{b}/crawl/` with the matching package and the lecture\'s provider list; `~/.aws/credentials` has a `[default]` profile whose user may read the bucket.', idx: 3 },
  ];
  function examQ({ rng }) {
    const d = examData(rng);
    const tzName = d.offset === 8 ? 'Asia/Manila' : 'UTC';
    const reqMd = '| # | Action | Resource |\n|---|---|---|\n' + d.reqs.map((q, i) => '| ' + (i + 1) + ' | `' + q.action + '` | `' + q.resource + '` |').join('\n');
    const rowsMd = '| row | url | fetch_ms |\n|---|---|---|\n' + d.rows.map((r, i) => '| ' + (i + 1) + ' | ' + r[0] + ' | ' + r[1] + ' |').join('\n');
    const e = epochHour({ ms: d.rows[d.k - 1][1], offsetHours: d.offset });
    const scen = SCENARIOS[d.scen];
    const vnames = ['allowed', 'explicit deny', 'implicit deny'];
    return {
      vars: {
        storyKey: fnv(JSON.stringify([d.bucket, d.keys, d.prefix, d.ps.statements, d.reqs, d.ctx, d.version, d.coordVersions, d.scen, d.offset, d.rows, d.k, d.groups, d.inode])),
        bucket: d.bucket, tzName, offset: d.offset,
        // problem 1
        uri: d.uri, uriFolders: d.pu.nFolders, uriKey: d.pu.key, uriFoldersMd: d.pu.folders.map((f) => '`' + f + '`').join(', '),
        keysMd: mdList(d.keys), prefix: d.prefix, lsFolders: d.lp.nFolders, lsObjects: d.lp.nObjects, lsUnder: d.lp.nUnder,
        lsFoldersMd: d.lp.folders.map((f) => '`' + f + '`').join(', '), lsObjectsMd: d.lp.objects.map((o) => '`' + o + '`').join(', '),
        // problem 2
        policyMd: policyJson({ statements: d.ps.statements }).md, reqMd,
        v1: d.verdicts[0], v2: d.verdicts[1], v3: d.verdicts[2],
        a1: d.verdicts[0] === 0 ? 0 : 1, a2: d.verdicts[1] === 0 ? 0 : 1, a3: d.verdicts[2] === 0 ? 0 : 1, verdictsMd: d.verdicts.map((v, i) => (i + 1) + ': ' + vnames[v]).join('; '),
        nAllowed: d.verdicts.filter((v) => v === 0).length,
        // problem 3
        chainMd: CHAINS.boto3.map((p, i) => (i + 1) + '. ' + PROVIDERS[p].label).join('\n'), ctxMd: ctxMd(d.ctx), botoWinner: d.rb.winner, botoLabel: PROVIDERS[d.rb.provider].short,
        lastAvail: CHAINS.boto3.map((p, i) => (hasCreds(p, d.ctx) ? i + 1 : 0)).filter(Boolean).pop(),
        lectureWinner: d.rl.winner, lectureLabel: d.rl.providerLabel, wrongLecture: 3 - d.rl.winner,
        jarsMd: mdList(d.jars), version: d.version, jarOptions: d.coordVersions.map((v) => '`org.apache.hadoop:hadoop-aws:' + v + '`'), jarIdx: d.jarIdx,
        scenMd: scen.md.replace('{b}', d.bucket), errIdx: scen.idx, errOptions: ERROR_OPTIONS,
        // problem 4
        rowsMd, k: d.k, rowHour: d.hc.hours[d.k - 1], rowHourUtc: d.hu.hours[d.k - 1], rowSec: e.seconds, rowHours: e.hours,
        busiest: d.top[0].hour, busiestCount: d.top[0].count, hoursList: d.hc.hours.join(', '),
        wrongZoneBusiest: (d.top[0].hour + (d.offset === 8 ? 16 : 8)) % 24,
        // problem 5
        hdfsGroupsMd: d.groups.map((g) => '`' + g + '`').join(', '), hdfsPath: d.inode.path, hdfsOwner: d.inode.owner, hdfsGroup: d.inode.group, hdfsMode: d.inode.mode,
        hdfsIdx: d.hw.answerIdx, hdfsAllowedIdx: d.hw.allowed ? 0 : 1,
        hdfsViaIdx: ['superuser group', 'owner', 'group', 'other'].indexOf(d.hw.via),
        hdfsWhy: d.hw.via === 'superuser group' ? 'livy is in `hdfsadmingroup`, so no bits are checked.' : 'The ' + d.hw.via + ' triple `' + d.hw.bits + '` applies, so livy ' + (d.hw.allowed ? 'can' : 'cannot') + ' write.',
      },
      misconceptions: [
        { var: 'lsUnder', for: ['lsFolders', 'lsObjects'], feedback: 'You counted every key under the prefix. Keys with another `/` after the prefix collapse into one folder each.' },
        { var: 'lastAvail', for: 'botoWinner', feedback: 'The search stops at the **first** provider with credentials, not the last.' },
        { var: 'wrongLecture', for: 'lectureWinner', feedback: 'The profile provider answers only if the file has the section `AWS_PROFILE` names; otherwise anonymous (number 2) answers.' },
        { var: 'rowHourUtc', for: 'rowHour', feedback: 'That is the UTC hour. The session time zone here is Asia/Manila, 8 hours ahead.' },
        { var: 'wrongZoneBusiest', for: 'busiest', feedback: 'Check the time zone: the session reads hours in {=tzName}.' },
      ],
    };
  }

  return {
    fns: {
      realCell, realCells, realMatch, parseS3Uri, listPrefix, evaluatePolicy, policyTable, policyJson, namedPolicy,
      profileLookup, filesText, resolveChain, chainCase, livyCase, hadoopAwsCoordinate, sparkToHadoop, epochHour, hourCounts, hourWalk, hourShow,
      hdfsCanWrite, usermod,
    },
    generators: { listQ, policyQ, policyCountQ, policyHandQ, chainQ, hadoopConfQ, hourQ, hourCountQ, hdfsQ, caseQ, examQ },
  };
}
