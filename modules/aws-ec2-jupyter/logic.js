// aws-ec2-jupyter: models of the pieces in "Jupyter on AWS".
// Nothing here talks to AWS. Every function is a small, deterministic model of one rule:
// what an hour costs, which file modes ssh accepts, which install step breaks what,
// which inbound rule lets a connection in, where a browser request stops, and how an
// instance moves between states. IP addresses are RFC 5737 documentation addresses
// (192.0.2.x, 198.51.100.x, 203.0.113.x) and private-range placeholders (172.31.x.x, 10.20.x.x), never real ones.
export default function register(sdk) {
  const { round } = sdk;

  // ------------------------------------------------------------------ shared helpers
  function tex(s) {
    let out = '';
    for (const ch of String(s)) {
      if (ch === '\\') out += '\\textbackslash{}';
      else if (ch === '~') out += '\\textasciitilde{}';
      else if (ch === '^') out += '\\textasciicircum{}';
      else if ('_%#&{}$'.indexOf(ch) >= 0) out += '\\' + ch;
      else out += ch;
    }
    return out;
  }
  const tt = (s) => '\\texttt{' + tex(s) + '}';
  const tx = (s) => '\\text{' + tex(s) + '}';
  const OK = '\\color{green}{\\checkmark}';
  const NO = '\\color{red}{\\times}';
  const DOT = '\\cdot';
  const hl = (role, sel, tone) => ({ role, cmd: 'highlight', args: tone ? { sel, tone } : { sel } });
  const clear = (role) => ({ role, cmd: 'clear' });
  const ann = (role, sel, text) => ({ role, cmd: 'annotate', args: { sel, text } });
  const money = (x) => (Math.round(x * 100) / 100).toFixed(2);

  // Placeholder addresses used across the module (documentation ranges, not from the slides).
  const ADDR = {
    you: '203.0.113.25',
    stranger: '198.51.100.77',
    publicIp1: '192.0.2.10',
    publicIp2: '192.0.2.57',
    publicIp3: '192.0.2.84',
    privateIp: '172.31.20.5',
  };
  const dnsFor = (ip) => 'ec2-' + ip.split('.').join('-') + '.compute-1.amazonaws.com';

  // ------------------------------------------------------------------ cost
  // Monthly bill model. The instance is billed per running hour; the EBS volume per GB-month
  // whether the instance runs or not; a public IPv4 address per hour while it is attached
  // (an auto-assigned one only while running, an Elastic IP all month).
  // roles: bill (Readout: item:0 compute, item:1 storage, item:2 ipv4, item:3 total)
  function ec2Cost({ rate, runHours, storageGiB, storageRate, ipv4Rate = 0.005, hoursPerMonth = 730, elasticIp = false }) {
    const run = Math.max(0, Math.min(runHours, hoursPerMonth));
    const stoppedHours = hoursPerMonth - run;
    const compute = rate * run;
    const storage = storageGiB * storageRate;
    const ipHours = elasticIp ? hoursPerMonth : run;
    const ipv4 = ipv4Rate * ipHours;
    const total = compute + storage + ipv4;
    const stoppedPart = storage + (elasticIp ? ipv4Rate * stoppedHours : 0);
    const alwaysOn = rate * hoursPerMonth + storage + ipv4Rate * hoursPerMonth;
    const savings = alwaysOn - total;
    const trace = [
      { label: 'Compute: $' + rate + ' \\times ' + run + ' = ' + money(compute) + '$ dollars, only for running hours.',
        code: 'compute', math: 'compute', vars: { rate, run_hours: run, compute: round(compute, 4) },
        ops: [clear('bill'), hl('bill', 'item:0', 'accent')] },
      { label: 'Storage: $' + storageGiB + ' \\times ' + storageRate + ' = ' + money(storage) + '$ dollars for the month, running or stopped.',
        code: 'storage', math: 'storage', vars: { gib: storageGiB, storage: round(storage, 4) },
        ops: [hl('bill', 'item:1', 'accent')] },
      { label: 'Public IPv4: $' + ipv4Rate + ' \\times ' + ipHours + ' = ' + money(ipv4) + '$ dollars' + (elasticIp ? ', all month (Elastic IP).' : ', running hours only.'),
        code: 'ipv4', math: 'ipv4', vars: { ip_hours: ipHours, ipv4: round(ipv4, 4) },
        ops: [hl('bill', 'item:2', 'accent')] },
      { label: 'Total: $' + money(compute) + ' + ' + money(storage) + ' + ' + money(ipv4) + ' = ' + money(total) + '$ dollars.',
        code: 'total', math: 'total', vars: { total: round(total, 4) },
        ops: [hl('bill', 'item:3', 'good')] },
    ];
    return { run, stoppedHours, compute, storage, ipHours, ipv4, total, stoppedPart, alwaysOn, savings, trace };
  }

  // Hours a budget buys, after the month's storage is paid (auto-assigned public IP).
  function budgetHours({ budget, rate, storageGiB, storageRate, ipv4Rate = 0.005 }) {
    const storage = storageGiB * storageRate;
    const left = budget - storage;
    const perHour = rate + ipv4Rate;
    const hours = left > 0 ? left / perHour : 0;
    return { storage, left, perHour, hours, wrongNoStorage: budget / perHour, wrongNoIp: left / rate };
  }

  // ------------------------------------------------------------------ file permissions
  const WHO = ['owner', 'group', 'others'];
  function digitBits(d) { return { r: (d & 4) !== 0, w: (d & 2) !== 0, x: (d & 1) !== 0 }; }
  function bitsStr(b) { return (b.r ? 'r' : '-') + (b.w ? 'w' : '-') + (b.x ? 'x' : '-'); }

  // chmod octal → rwx, and whether OpenSSH will use the file as a private key:
  // no bit for group or others (mask 077), and the owner must be able to read it.
  // roles: perms (Matrix with rows owner, group, others)
  function chmod({ mode }) {
    const m = String(mode).replace(/^0+(?=\d{3})/, '');
    if (!/^[0-7]{3}$/.test(m)) return { valid: false, mode: m, sshAccepts: false, reason: 'not a 3-digit octal mode', trace: [] };
    const digits = m.split('').map(Number);
    const perms = digits.map((d, i) => ({ who: WHO[i], digit: d, ...digitBits(d), str: bitsStr(digitBits(d)) }));
    const rwx = perms.map((p) => p.str).join('');
    const looseBits = [1, 2].reduce((n, i) => n + (perms[i].r ? 1 : 0) + (perms[i].w ? 1 : 0) + (perms[i].x ? 1 : 0), 0);
    const ownerRead = perms[0].r;
    const sshAccepts = looseBits === 0 && ownerRead;
    const reason = looseBits > 0
      ? 'too open: group or others have ' + looseBits + ' permission bit' + (looseBits === 1 ? '' : 's') + ', so ssh ignores the key'
      : (!ownerRead ? 'the owner cannot read the file, so ssh cannot load the key' : 'only the owner can use the file, so ssh accepts it');
    const matrix = {
      rows: WHO, cols: ['r (4)', 'w (2)', 'x (1)', 'digit'],
      values: perms.map((p) => [p.r ? '\\checkmark' : DOT, p.w ? '\\checkmark' : DOT, p.x ? '\\checkmark' : DOT, String(p.digit)]),
    };
    const parts = (p) => {
      const t = [p.r ? 4 : 0, p.w ? 2 : 0, p.x ? 1 : 0].filter((v) => v > 0);
      return t.length ? t.join('+') + ' = ' + p.digit : '0';
    };
    const anchors = ['owner', 'group', 'others'];
    const trace = perms.map((p, i) => ({
      label: 'The ' + p.who + ' digit: $' + parts(p) + '$, so `' + p.str + '`.',
      code: anchors[i], math: anchors[i], vars: { who: p.who, digit: p.digit, bits: p.str },
      ops: (i === 0 ? [clear('perms')] : []).concat([hl('perms', 'row:' + p.who, i === 0 ? 'accent' : (p.digit === 0 ? 'good' : 'bad'))]),
    }));
    trace.push({
      label: sshAccepts ? 'Group and others have nothing: ssh accepts `' + m + '`.' : 'ssh refuses `' + m + '`: ' + reason + '.',
      code: 'ssh', math: 'ssh', vars: { mode: m, rwx, ssh_accepts: sshAccepts },
      ops: [hl('perms', looseBits > 0 ? ['row:group', 'row:others'] : 'row:owner', sshAccepts ? 'good' : 'bad')],
    });
    return { valid: true, mode: m, modeNum: Number(m), digits, perms, rwx, looseBits, ownerRead, sshAccepts, reason, verdict: sshAccepts ? 'ssh accepts the key' : 'ssh refuses the key', matrix, steps: trace.length, trace };
  }

  // rwx string (9 characters) → octal mode
  function rwxToOctal({ rwx }) {
    const s = String(rwx);
    const digits = [0, 1, 2].map((i) => {
      const t = s.slice(i * 3, i * 3 + 3);
      return (t[0] === 'r' ? 4 : 0) + (t[1] === 'w' ? 2 : 0) + (t[2] === 'x' ? 1 : 0);
    });
    const mode = digits.join('');
    // misconception: r=1, w=2, x=4 (bits read left to right as 1, 2, 4)
    const wrongBits = [0, 1, 2].map((i) => {
      const t = s.slice(i * 3, i * 3 + 3);
      return (t[0] === 'r' ? 1 : 0) + (t[1] === 'w' ? 2 : 0) + (t[2] === 'x' ? 4 : 0);
    }).join('');
    return { mode, modeNum: Number(mode), digits, wrongBits: Number(wrongBits), wrongReversed: Number(digits.slice().reverse().join('')) };
  }

  // ------------------------------------------------------------------ install chain
  const INSTALL = [
    { id: 'repo', cmd: 'curl … | gpg --dearmor; echo "deb …" | sudo tee …; sudo apt update', what: 'trust Anaconda\'s repository and add it to apt' },
    { id: 'conda', cmd: 'sudo apt install conda; source /opt/conda/etc/profile.d/conda.sh', what: 'install conda and load the conda command' },
    { id: 'env', cmd: 'conda init; conda create -n bdcc jupyterlab python ipykernel …', what: 'make the bdcc environment with JupyterLab' },
    { id: 'java', cmd: 'sudo apt-get install openjdk-17-jre-headless', what: 'install a Java runtime (the JVM) for Spark' },
    { id: 'spark', cmd: 'wget <link>; tar xzvf <file>', what: 'download and unpack Apache Spark' },
    { id: 'bashrc', cmd: 'export SPARK_HOME=…; export PATH=$SPARK_HOME/bin:$PATH  (in .bashrc)', what: 'tell new shells where Spark lives' },
    { id: 'source', cmd: 'source .bashrc', what: 'load .bashrc into this shell now' },
    { id: 'pyspark', cmd: 'conda install -n bdcc -c conda-forge pyspark', what: 'put the pyspark library in bdcc' },
    { id: 'collab', cmd: 'conda install -c conda-forge -n bdcc jupyter-collaboration', what: 'add real-time shared editing to JupyterLab' },
  ];
  // What the first visible failure is when one step is skipped (symptoms are illustrations, not recorded runs).
  const SKIP_EFFECT = {
    none: { at: null, symptom: 'Everything installs, and a notebook in bdcc can start a SparkSession.' },
    repo: { at: 'conda', symptom: 'apt does not know a package called conda ("Unable to locate package conda").' },
    conda: { at: 'env', symptom: 'The shell says conda: command not found.' },
    env: { at: 'pyspark', symptom: 'conda reports that the environment bdcc does not exist.' },
    java: { at: 'run', symptom: 'Installs all succeed; the first SparkSession fails because no Java runtime is found.' },
    spark: { at: 'run', symptom: 'SPARK_HOME points at a folder that does not exist, so starting Spark fails.' },
    // conda-forge's pyspark brings its own copy of Spark, so a notebook still starts a SparkSession without SPARK_HOME;
    // only the terminal (spark-submit, pyspark shell) notices.
    bashrc: { at: 'terminal', symptom: 'SPARK_HOME is never set, so spark-submit is "command not found" in the terminal. Notebooks still work: conda\'s pyspark has its own Spark.' },
    source: { at: 'terminal', symptom: 'This shell still has no SPARK_HOME, so spark-submit is not found until you log in again. Notebooks still work.' },
    pyspark: { at: 'run', symptom: 'import pyspark in the notebook fails: ModuleNotFoundError: No module named \'pyspark\'.' },
    collab: { at: null, symptom: 'Nothing fails; JupyterLab just has no real-time collaboration.' },
  };
  // Which earlier steps each step needs. A step whose need is missing cannot work either.
  const NEEDS = { repo: [], conda: ['repo'], env: ['conda'], java: [], spark: [], bashrc: [], source: [], pyspark: ['env'], collab: ['env'] };
  // roles: steps (Matrix rows = step ids, plus run)
  function installCheck({ skip = 'none' }) {
    const eff = SKIP_EFFECT[skip] || SKIP_EFFECT.none;
    const present = {};
    let firstSeen = false;
    const status = INSTALL.map((s) => {
      if (s.id === skip) { present[s.id] = false; return 'skipped'; }
      const ok = NEEDS[s.id].every((d) => present[d]);
      present[s.id] = ok;
      if (ok) return 'ok';
      if (!firstSeen) { firstSeen = true; return 'fails'; }
      return 'blocked';
    });
    // The notebook needs bdcc with pyspark, and Java; a SPARK_HOME that points at a missing Spark folder also breaks it.
    const runOk = present.env && present.pyspark && present.java && !(present.bashrc && !present.spark);
    const runStatus = runOk ? 'ok' : (eff.at === 'run' ? 'fails' : 'blocked');
    const mark = (st) => (st === 'ok' ? OK : st === 'skipped' ? tx('skipped') : st === 'fails' ? NO : tx('blocked'));
    const matrix = {
      rows: INSTALL.map((s) => s.id).concat(['run']),
      cols: ['does', 'status'],
      values: INSTALL.map((s, i) => [tx(s.what), mark(status[i])]).concat([[tx('start a SparkSession in a notebook'), mark(runStatus)]]),
    };
    const trace = INSTALL.map((s, i) => ({
      label: ({ skipped: 'Skipped: ', fails: 'Fails here: ', blocked: 'Cannot run either: ' }[status[i]] || 'Step: ') + s.what + '.',
      code: s.id, math: s.id, vars: { step: s.id, status: status[i] },
      ops: (i === 0 ? [clear('steps')] : []).concat([hl('steps', 'row:' + s.id, status[i] === 'ok' ? 'good' : status[i] === 'skipped' ? 'warn' : 'bad')]),
    }));
    const failAt = eff.at;
    return { skip, failAt, firstFailure: failAt || 'none', symptom: eff.symptom, breaks: failAt !== null, status, runStatus, matrix, steps: INSTALL.length, trace };
  }

  // ------------------------------------------------------------------ security groups
  function ipToInt(ip) {
    const p = String(ip).split('.').map(Number);
    if (p.length !== 4 || p.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) return null;
    return ((p[0] * 256 + p[1]) * 256 + p[2]) * 256 + p[3];
  }
  function cidrInfo({ cidr }) {
    const [base, bitsStr] = String(cidr).split('/');
    const prefix = bitsStr === undefined ? 32 : Number(bitsStr);
    const b = ipToInt(base);
    const size = Math.pow(2, 32 - prefix);
    const first = Math.floor(b / size) * size;
    return { prefix, size, first, last: first + size - 1, anywhere: prefix === 0, hostBits: 32 - prefix, wrongPow: Math.pow(2, prefix), wrongSub: 32 - prefix };
  }
  function cidrContains(cidr, ip) {
    const c = cidrInfo({ cidr });
    const v = ipToInt(ip);
    return v !== null && v >= c.first && v <= c.last;
  }
  function portInRange(range, port) {
    const s = String(range);
    if (s === 'all') return true;
    const [lo, hi] = s.split('-').map(Number);
    return port >= lo && port <= (hi === undefined || Number.isNaN(hi) ? lo : hi);
  }
  // rules: a table payload {columns: [type, protocol, port, source], rows} or an array of {type, protocol, port, source}
  function normRules(rules) {
    if (Array.isArray(rules)) return rules.map((r) => ({ type: r.type, protocol: r.protocol, port: String(r.port), source: r.source }));
    const cols = rules.columns;
    return rules.rows.map((row) => {
      const o = {};
      cols.forEach((c, i) => { o[c] = row[i]; });
      return { type: o.type, protocol: o.protocol, port: String(o.port), source: o.source };
    });
  }
  // Inbound check, rule by rule: protocol, then port range, then source CIDR. Allowed if any rule matches.
  // roles: rules (Matrix rows r1…rn)
  function sgMatch({ rules, port, protocol = 'TCP', sourceIp }) {
    const rs = normRules(rules);
    const checks = rs.map((r) => {
      const protoOk = r.protocol === 'all' || r.protocol === protocol;
      const portOk = protoOk && portInRange(r.port, port);
      const srcOk = portOk && cidrContains(r.source, sourceIp);
      return { protoOk, portOk, srcOk, ok: srcOk };
    });
    const matched = checks.map((c, i) => (c.ok ? i + 1 : null)).filter((x) => x !== null);
    const allowed = matched.length > 0;
    const portOnly = checks.some((c) => c.portOk);
    const rowIds = rs.map((_, i) => 'r' + (i + 1));
    const matrix = {
      rows: rowIds,
      cols: ['protocol', 'port', 'source', 'match'],
      values: rs.map((r, i) => [tx(r.protocol), tx(r.port), tt(r.source), checks[i].ok ? OK : DOT]),
    };
    const trace = [];
    rs.forEach((r, i) => {
      const c = checks[i];
      const sel = 'row:' + rowIds[i];
      trace.push({ label: 'Rule ' + (i + 1) + ': protocol ' + r.protocol + (c.protoOk ? ' matches.' : ' does not match.'),
        code: 'proto', math: 'proto', vars: { rule: i + 1, protocol }, ops: (i === 0 ? [clear('rules')] : []).concat([hl('rules', sel, 'accent')]) });
      if (!c.protoOk) return;
      trace.push({ label: 'Port ' + port + (c.portOk ? ' is in ' : ' is not in ') + r.port + '.',
        code: 'port', math: 'port', vars: { rule: i + 1, port }, ops: [hl('rules', 'cell:' + rowIds[i] + ',port', c.portOk ? 'good' : 'bad')] });
      if (!c.portOk) return;
      trace.push({ label: sourceIp + (c.srcOk ? ' is inside ' : ' is outside ') + r.source + '.',
        code: 'src', math: 'src', vars: { rule: i + 1, source_ip: sourceIp }, ops: [hl('rules', 'cell:' + rowIds[i] + ',source', c.srcOk ? 'good' : 'bad')] });
      if (c.srcOk) {
        trace.push({ label: 'Rule ' + (i + 1) + ' matches: the connection is let in.', code: 'allow', math: 'allow',
          vars: { allowed: true }, ops: [hl('rules', sel, 'good')] });
      }
    });
    if (!allowed) {
      trace.push({ label: 'No rule matched: the packet is dropped without a reply.', code: 'deny', math: 'deny',
        vars: { allowed: false }, ops: [hl('rules', rowIds, 'bad')] });
    }
    // Keep only the steps up to the first match, as the code returns at once.
    const firstAllow = trace.findIndex((s) => s.code === 'allow');
    const cut = firstAllow >= 0 ? trace.slice(0, firstAllow + 1) : trace;
    return { allowed, matched, firstMatch: matched.length ? matched[0] : null, portOnly, verdict: allowed ? 'allowed' : 'dropped', checks, matrix, steps: cut.length, trace: cut };
  }

  // ------------------------------------------------------------------ the request path
  function parseUrl(url) {
    const m = /^([a-z]+):\/\/([^/:]+)(?::(\d+))?/.exec(String(url));
    if (!m) return null;
    const scheme = m[1];
    return { scheme, host: m[2], port: m[3] ? Number(m[3]) : (scheme === 'https' ? 443 : 80), explicitPort: !!m[3] };
  }
  const HOPS = [
    { id: 'url', label: 'read the URL' },
    { id: 'dns', label: 'look up the name' },
    { id: 'instance', label: 'instance is running' },
    { id: 'sg', label: 'security group lets it in' },
    { id: 'listener', label: 'a program listens on the port' },
    { id: 'tls', label: 'HTTPS handshake' },
    { id: 'app', label: 'page arrives' },
  ];
  const PROGRAMS = {
    8888: { app: 'JupyterLab', tls: true },
    4040: { app: 'Spark UI', tls: false, needsSession: true },
    22: { app: 'SSH server', tls: false, notWeb: true },
  };
  // Where a browser request stops. faults: 'none' | 'stopped' | 'no-rule' | 'localhost' | 'http' | 'old-dns' | 'no-session'
  // roles: hops (Matrix rows url, dns, instance, sg, listener, tls, app)
  function requestFlow({ url, rules, sourceIp, state = 'running', bindIp = '0.0.0.0', sparkSession = true, currentIp = ADDR.publicIp1 }) {
    const u = parseUrl(url);
    const res = HOPS.map((h) => ({ id: h.id, label: h.label, result: '', status: 'unreached' }));
    const set = (id, status, result) => { const r = res.find((x) => x.id === id); r.status = status; r.result = result; };
    let outcome = 'ok';
    let symptom = '';
    let reached = null;
    const done = (o, s) => { outcome = o; symptom = s; };
    if (!u) {
      set('url', 'fail', 'not a URL'); done('bad-url', 'The browser cannot read the address.');
    } else {
      set('url', 'ok', u.scheme + ', port ' + u.port + (u.explicitPort ? '' : ' (default)'));
      const current = dnsFor(currentIp);
      if (u.host !== current) {
        set('dns', 'fail', 'old name: no longer this instance');
        done('timeout', 'The old public DNS name points nowhere useful: the page never loads (time-out).');
      } else {
        set('dns', 'ok', currentIp);
        if (state !== 'running') {
          set('instance', 'fail', 'instance is ' + state);
          done('timeout', 'Nothing answers: the instance is ' + state + ', so the browser times out.');
        } else {
          set('instance', 'ok', 'running');
          const sg = sgMatch({ rules, port: u.port, sourceIp });
          if (!sg.allowed) {
            set('sg', 'fail', 'no rule for port ' + u.port);
            done('timeout', 'The security group drops the packets silently, so the browser waits and times out.');
          } else {
            set('sg', 'ok', 'rule ' + sg.firstMatch);
            const prog = PROGRAMS[u.port];
            const listening = prog && !(prog.needsSession && !sparkSession) && !(u.port === 8888 && bindIp !== '0.0.0.0');
            if (!listening) {
              const why = !prog ? 'nothing listens on ' + u.port
                : (prog.needsSession && !sparkSession) ? 'no SparkSession is running, so no Spark UI'
                  : 'Jupyter listens on localhost only';
              set('listener', 'fail', why);
              done('refused', 'The instance answers at once with "connection refused": ' + why + '.');
            } else {
              set('listener', 'ok', prog.app);
              if (prog.notWeb) {
                set('tls', 'fail', 'SSH does not speak HTTP');
                done('mismatch', 'Port 22 is the SSH server, not a web page: the browser gets no page.');
              } else if (u.scheme === 'https' && !prog.tls) {
                set('tls', 'fail', prog.app + ' speaks plain HTTP');
                done('mismatch', 'The browser tries HTTPS on a plain-HTTP port and shows a secure-connection error. Use http:// for the Spark UI.');
              } else if (u.scheme === 'http' && prog.tls) {
                set('tls', 'fail', 'Jupyter expects HTTPS');
                done('mismatch', 'Jupyter was started with a certificate, so a plain http:// request gets no usable page. Use https://.');
              } else {
                if (prog.tls) set('tls', 'warn', 'self-signed: browser warns');
                else set('tls', 'skip', 'plain HTTP');
                set('app', 'ok', prog.app === 'JupyterLab' ? 'login page (asks for the password)' : prog.app);
                reached = prog.app;
                done(prog.tls ? 'warn-ok' : 'ok', prog.tls
                  ? 'The browser warns about the self-signed certificate; after you accept it, JupyterLab asks for your password.'
                  : 'The ' + prog.app + ' page loads.');
              }
            }
          }
        }
      }
    }
    const failAt = (res.find((r) => r.status === 'fail') || {}).id || null;
    const mark = (st) => (st === 'ok' ? OK : st === 'fail' ? NO : st === 'warn' ? '\\color{orange}{!}' : st === 'skip' ? '-' : DOT);
    const matrix = {
      rows: HOPS.map((h) => h.id), cols: ['check', 'result', ''],
      values: res.map((r) => [tx(r.label), r.result ? tx(r.result) : DOT, mark(r.status)]),
    };
    const trace = [];
    res.forEach((r, i) => {
      if (r.status === 'unreached') return;
      trace.push({ label: HOPS[i].label.charAt(0).toUpperCase() + HOPS[i].label.slice(1) + ': ' + r.result + '.',
        code: r.id, math: r.id, vars: { hop: r.id, status: r.status },
        ops: (i === 0 ? [clear('hops')] : []).concat([hl('hops', 'row:' + r.id, r.status === 'ok' || r.status === 'skip' ? 'good' : r.status === 'warn' ? 'warn' : 'bad')]) });
    });
    const outcomeIdx = { ok: 0, 'warn-ok': 0, timeout: 1, refused: 2, mismatch: 3, 'bad-url': 3 }[outcome];
    return { url: u, outcome, outcomeIdx, symptom, failAt: failAt || 'none', reached: reached || 'nothing', hops: res, matrix, steps: trace.length, trace };
  }

  // A named broken set-up → the requestFlow inputs (for scenes, cases and quiz items).
  const DECK_RULES = [
    { type: 'SSH', protocol: 'TCP', port: '22', source: '0.0.0.0/0' },
    { type: 'Custom TCP', protocol: 'TCP', port: '8888', source: '0.0.0.0/0' },
    { type: 'Custom TCP', protocol: 'TCP', port: '4040', source: '0.0.0.0/0' },
  ];
  function scenario({ fault = 'none', target = 'jupyter' }) {
    const ip = fault === 'old-dns' ? ADDR.publicIp2 : ADDR.publicIp1;
    const portBy = { jupyter: 8888, spark: 4040, ssh: 22 };
    const port = portBy[target] || 8888;
    const scheme = fault === 'http' ? 'http' : (port === 8888 ? 'https' : 'http');
    const url = scheme + '://' + dnsFor(ADDR.publicIp1) + ':' + port;
    const rules = fault === 'no-rule' ? DECK_RULES.filter((r) => r.port !== String(port)) : DECK_RULES;
    const r = requestFlow({
      url, rules, sourceIp: ADDR.you,
      state: fault === 'stopped' ? 'stopped' : 'running',
      bindIp: fault === 'localhost' ? '127.0.0.1' : '0.0.0.0',
      sparkSession: fault !== 'no-session',
      currentIp: ip,
    });
    return { ...r, shownUrl: url, fault, target };
  }

  // Named rule sets for the firewall scene: what the launch wizard made, the lecture's rules, and a narrowed version.
  function ruleSet({ name = 'deck' }) {
    const mine = ADDR.you + '/32';
    const sets = {
      wizard: DECK_RULES.slice(0, 1),
      deck: DECK_RULES,
      narrow: DECK_RULES.map((r) => ({ ...r, source: mine })),
    };
    const rules = sets[name] || DECK_RULES;
    return { name, rules, count: rules.length };
  }

  // ------------------------------------------------------------------ serving Jupyter
  // The lines of the "Set-up Jupyter security" and "Run Jupyter" slides, and who can connect.
  // roles: cmds (Matrix rows screen, activate, cert, password, serve, detach)
  function jupyterServe({ bindIp = '0.0.0.0', tls = true }) {
    const lines = [
      { id: 'screen', cmd: 'screen', does: 'open a session that survives logout' },
      { id: 'activate', cmd: 'conda activate bdcc', does: 'use the bdcc environment' },
      { id: 'cert', cmd: 'openssl req -x509 -nodes -days 365 -newkey rsa:2048 -keyout jupyter.key -out jupyter.pem', does: 'make a self-signed certificate and its key' },
      { id: 'password', cmd: 'jupyter lab password', does: 'store a hashed login password' },
      { id: 'serve', cmd: 'jupyter lab --no-browser --ip ' + bindIp + (tls ? ' --certfile jupyter.pem --keyfile jupyter.key' : ''), does: 'start JupyterLab on port 8888' },
      { id: 'detach', cmd: 'Ctrl+a then d', does: 'leave it running in the background' },
    ];
    const outside = bindIp === '0.0.0.0';
    const scheme = tls ? 'https' : 'http';
    const matrix = { rows: lines.map((l) => l.id), cols: ['what it does'], values: lines.map((l) => [tx(l.does)]) };
    const trace = lines.map((l, i) => ({
      label: '`' + (l.cmd.length > 40 ? l.cmd.slice(0, 37) + '...' : l.cmd) + '`: ' + l.does + '.',
      code: l.id, math: l.id, vars: { line: l.id },
      ops: (i === 0 ? [clear('cmds')] : []).concat([hl('cmds', 'row:' + l.id, 'accent')]),
    }));
    return {
      lines, outside, scheme, url: scheme + '://<public-dns>:8888',
      reach: outside ? 'any computer the security group lets in' : 'only programs on the instance itself',
      fromLaptop: outside ? 'reaches Jupyter' : 'connection refused',
      matrix, steps: trace.length, trace,
    };
  }

  // ------------------------------------------------------------------ lifecycle
  // actions applied in order, starting from a fresh launch (pending → running).
  // roles: timeline (Matrix rows t0…tn)
  function lifecycle({ actions = [] }) {
    const pubs = [ADDR.publicIp1, ADDR.publicIp2, ADDR.publicIp3];
    let pubN = 0;
    let state = 'running';
    let pub = pubs[0];
    let ebs = true;
    const rows = [{ action: 'launch', via: 'pending', state, pub, ebs, error: null }];
    let errors = 0;
    for (const a of actions) {
      let via = '';
      let error = null;
      if (state === 'terminated') { error = 'a terminated instance cannot be ' + ({ stop: 'stopped', start: 'started', reboot: 'rebooted', terminate: 'terminated' }[a] || 'changed'); errors++; }
      else if (a === 'stop') { if (state !== 'running') { error = 'already stopped'; errors++; } else { via = 'stopping'; state = 'stopped'; pub = null; } }
      else if (a === 'start') { if (state !== 'stopped') { error = 'already running'; errors++; } else { via = 'pending'; state = 'running'; pubN += 1; pub = pubN < pubs.length ? pubs[pubN] : '192.0.2.' + Math.min(10 + 37 * pubN, 254); } }
      else if (a === 'reboot') { if (state !== 'running') { error = 'only a running instance reboots'; errors++; } else { via = 'rebooting'; } }
      else if (a === 'terminate') { via = 'shutting-down'; state = 'terminated'; pub = null; ebs = false; }
      rows.push({ action: a, via, state, pub, ebs, error });
    }
    const billed = (s) => s === 'running';
    const matrix = {
      rows: rows.map((_, i) => 't' + i),
      cols: ['action', 'state', 'public IP', 'private IP', 'EBS root', 'compute billed'],
      values: rows.map((r) => [tx(r.action), tx(r.error ? r.state + ' (' + r.error + ')' : (r.via ? r.via + ' → ' : '') + r.state),
        r.pub ? tt(r.pub) : DOT, r.state === 'terminated' ? DOT : tt(ADDR.privateIp), r.ebs ? tx('kept') : tx('deleted'), billed(r.state) ? tx('yes') : tx('no')]),
    };
    const distinctPublic = [...new Set(rows.map((r) => r.pub).filter(Boolean))].length;
    const trace = rows.map((r, i) => ({
      label: (i === 0 ? 'Launch: pending, then running with public IP `' + r.pub + '`.' :
        r.error ? '`' + r.action + '` is not possible: ' + r.error + '.' :
          r.action === 'stop' ? 'Stop: compute billing ends; the public IP is released; EBS stays.' :
            r.action === 'start' ? 'Start: running again, new public IP `' + r.pub + '`, same private IP.' :
              r.action === 'reboot' ? 'Reboot: same instance, same public IP.' :
                'Terminate: gone for good, root volume deleted.'),
      code: i === 0 ? 'launch' : r.action, math: i === 0 ? 'launch' : r.action,
      vars: { state: r.state, public_ip: r.pub || 'none' },
      ops: (i === 0 ? [clear('timeline')] : []).concat([hl('timeline', 'row:t' + i, r.error ? 'bad' : r.state === 'running' ? 'good' : 'warn')]),
    }));
    return { final: state, finalPublicIp: pub || 'none', privateIp: ADDR.privateIp, ebsKept: ebs, distinctPublic, errors, rows, matrix, steps: trace.length, trace };
  }

  // ------------------------------------------------------------------ quiz generators
  const RATES = [0.0464, 0.0928, 0.1856, 0.3712];
  function costDraw(rng) {
    for (;;) {
      const rate = rng.pick(RATES);
      const hoursPerDay = rng.pick([2, 3, 4, 5, 6, 8]);
      const days = rng.pick([10, 12, 15, 20, 22]);
      const runHours = hoursPerDay * days;
      const storageGiB = rng.pick([30, 50, 80, 100, 150]);
      const storageRate = 0.08;
      const c = ec2Cost({ rate, runHours, storageGiB, storageRate, ipv4Rate: 0.005, hoursPerMonth: 730 });
      const wrongNoStorage = c.compute + c.ipv4;
      const wrongAllMonth = rate * 730 + c.storage + c.ipv4;
      const wrongNoIp = c.compute + c.storage;
      if (Math.abs(wrongNoIp - c.total) < 0.05) continue;
      return { rate, hoursPerDay, days, runHours, storageGiB, storageRate, ipv4Rate: 0.005, c, wrongNoStorage, wrongAllMonth, wrongNoIp };
    }
  }
  function costQ({ rng }) {
    const d = costDraw(rng);
    const c = d.c;
    return {
      vars: {
        rate: d.rate, hoursPerDay: d.hoursPerDay, days: d.days, runHours: d.runHours, storageGiB: d.storageGiB,
        storageRate: d.storageRate, ipv4Rate: d.ipv4Rate, compute: c.compute, storage: c.storage, ipv4: c.ipv4,
        total: c.total, stoppedPart: c.stoppedPart, alwaysOn: c.alwaysOn, savings: c.savings,
        wrongNoStorage: d.wrongNoStorage, wrongAllMonth: d.wrongAllMonth, wrongNoIp: d.wrongNoIp,
        wrongComputeAllMonth: d.rate * 730, wrongStoppedZero: 0, wrongStoppedPerHour: c.storage / 730 * c.stoppedHours,
        wrongStoppedIp: c.storage + d.ipv4Rate * 730, wrongStorageRun: c.storage / 730 * d.runHours, wrongIpAllMonth: d.ipv4Rate * 730,
      },
      misconceptions: [
        { var: 'wrongNoStorage', for: 'total', feedback: 'You left out the EBS volume. Storage is billed every month, running or not.' },
        { var: 'wrongAllMonth', for: 'total', feedback: 'You billed compute for all 730 hours. Compute is billed only while the instance runs.' },
        { var: 'wrongNoIp', for: 'total', feedback: 'You left out the public IPv4 address, billed for every hour it is attached.' },
        { var: 'wrongComputeAllMonth', for: 'compute', feedback: 'That is 730 hours of compute. Multiply the rate by the hours it actually ran.' },
        { var: 'wrongStoppedZero', for: 'stoppedPart', feedback: 'Stopping ends compute billing, but the EBS volume is still billed.' },
        { var: 'wrongStoppedPerHour', for: 'stoppedPart', feedback: 'The volume is billed for the whole month, not only for the hours the instance was stopped.' },
        { var: 'wrongStoppedIp', for: 'stoppedPart', feedback: 'An auto-assigned public IP is released when the instance stops, so it is not billed while stopped.' },
        { var: 'wrongStorageRun', for: 'storage', feedback: 'Storage is billed per GB-month for the whole month, not only while the instance runs.' },
        { var: 'wrongIpAllMonth', for: 'ipv4', feedback: 'An auto-assigned public IP is billed only while attached, that is, while the instance runs.' },
        { var: 'wrongComputeAllMonth', for: 'savings', feedback: 'That is the whole always-on compute bill. Savings are always-on total minus your total.' },
        { var: 'total', for: 'savings', feedback: 'That is your bill, not the savings. Subtract it from the always-on bill.' },
      ],
    };
  }
  // Compute-only cost (the first scene's practice): rate × hours.
  function computeQ({ rng }) {
    for (;;) {
      const rate = rng.pick(RATES);
      const hours = rng.pick([3, 5, 6, 8, 10, 12, 20, 24, 40]);
      const compute = ec2Cost({ rate, runHours: hours, storageGiB: 0, storageRate: 0, ipv4Rate: 0 }).compute;
      const wrongDay = rate * 24;
      const wrongMonth = rate * 730;
      if (Math.abs(wrongDay - compute) < 0.05 || Math.abs(wrongMonth - compute) < 0.05) continue;
      return { vars: { rate, hours, compute, wrongDay, wrongMonth, wrongPerMin: rate * hours * 60 },
        misconceptions: [
          { var: 'wrongDay', for: 'compute', feedback: 'That is a full day (24 hours). Multiply by the hours it ran.' },
          { var: 'wrongMonth', for: 'compute', feedback: 'That is a whole month (730 hours) of running.' },
          { var: 'wrongPerMin', for: 'compute', feedback: 'The rate is per **hour**, not per minute: do not multiply by 60.' },
        ] };
    }
  }
  function budgetQ({ rng }) {
    for (;;) {
      const budget = rng.pick([20, 25, 30, 40, 50]);
      const rate = rng.pick(RATES.slice(1));
      const storageGiB = rng.pick([30, 50, 100]);
      const b = budgetHours({ budget, rate, storageGiB, storageRate: 0.08, ipv4Rate: 0.005 });
      if (b.left <= 2) continue;
      if (Math.abs(b.wrongNoStorage - b.hours) < 2 || Math.abs(b.wrongNoIp - b.hours) < 2) continue;
      if (Math.abs((b.hours % 1) - 0.5) < 0.05) continue; // no near-ties when rounding to a whole hour
      return { vars: { budget, rate, storageGiB, storageRate: 0.08, ipv4Rate: 0.005, storage: b.storage, left: b.left, perHour: b.perHour,
        hours: b.hours, roundedHours: Math.round(b.hours),
        wrongNoStorage: Math.round(b.wrongNoStorage), wrongNoIp: Math.round(b.wrongNoIp) },
        misconceptions: [
          { var: 'wrongNoStorage', for: 'roundedHours', feedback: 'Pay for the month\'s storage first: it is billed even while the instance is stopped.' },
          { var: 'wrongNoIp', for: 'roundedHours', feedback: 'Each running hour also pays for the public IPv4 address: divide by rate + IPv4 rate.' },
        ] };
    }
  }
  function chmodQ({ rng }) {
    for (;;) {
      const d = [rng.pick([4, 5, 6, 7]), rng.pick([0, 4, 5, 6]), rng.pick([0, 4, 5])];
      const c = chmod({ mode: d.join('') });
      const r = rwxToOctal({ rwx: c.rwx });
      if (r.wrongBits === r.modeNum || r.wrongReversed === r.modeNum) continue;
      return { answer: c.sshAccepts ? 0 : 1,
        vars: { rwx: c.rwx, mode: r.modeNum, ownerDigit: d[0], groupDigit: d[1], otherDigit: d[2], reason: c.reason,
        ownerStr: c.perms[0].str, groupStr: c.perms[1].str, otherStr: c.perms[2].str,
        sshAccepts: c.sshAccepts, verdict: c.verdict, looseBits: c.looseBits, acceptIdx: c.sshAccepts ? 0 : 1,
        wrongBits: r.wrongBits, wrongReversed: r.wrongReversed },
        misconceptions: [
          { var: 'wrongBits', for: 'mode', feedback: 'You weighted the letters 1, 2, 4. It is **r = 4, w = 2, x = 1**.' },
          { var: 'wrongReversed', for: 'mode', feedback: 'The digits go owner, group, others, in that order: the first three letters are the owner\'s.' },
        ] };
    }
  }
  function cidrQ({ rng }) {
    const prefix = rng.pick([20, 22, 24, 26, 28, 30, 32]);
    // /24 and longer: inside the 203.0.113.0/24 documentation block; shorter prefixes use private 10.x space.
    const base = prefix >= 24 ? '203.0.113.0' : '10.20.0.0';
    const c = cidrInfo({ cidr: base + '/' + prefix });
    return { vars: { cidr: base + '/' + prefix, prefix, size: c.size, hostBits: c.hostBits, wrongPow: c.wrongPow, wrongSub: c.wrongSub },
      misconceptions: [
        { var: 'wrongPow', for: 'size', feedback: 'That is $2^{n}$. The prefix bits are **fixed**; count the free bits: $2^{32-n}$.' },
        { var: 'wrongSub', for: 'size', feedback: 'That is the number of free bits, not addresses. Raise 2 to it.' },
      ] };
  }
  const PEOPLE = [ADDR.you, ADDR.stranger, '203.0.113.60', '198.51.100.12'];
  function sgCountQ({ rng }) {
    for (;;) {
      const narrow = rng.bool(0.6);
      const rules = [
        { type: 'SSH', protocol: 'TCP', port: '22', source: narrow ? ADDR.you + '/32' : '0.0.0.0/0' },
        { type: 'Custom TCP', protocol: 'TCP', port: '8888', source: rng.pick(['0.0.0.0/0', '203.0.113.0/24', ADDR.you + '/32']) },
      ];
      if (rng.bool(0.5)) rules.push({ type: 'Custom TCP', protocol: 'TCP', port: '4040', source: rng.pick(['0.0.0.0/0', ADDR.you + '/32']) });
      const tries = [];
      for (let i = 0; i < 4; i++) tries.push({ port: rng.pick([22, 8888, 4040, 8080]), ip: rng.pick(PEOPLE) });
      const res = tries.map((t) => sgMatch({ rules, port: t.port, sourceIp: t.ip }));
      const allowed = res.filter((r) => r.allowed).length;
      const portOnly = res.filter((r) => r.portOnly).length;
      const srcOnly = tries.filter((t) => rules.some((r) => cidrContains(r.source, t.ip))).length;
      if (allowed === portOnly || allowed === srcOnly || allowed === 0 || allowed === 4) continue;
      const rulesTable = '| # | type | port | source |\n|---|---|---|---|\n' + rules.map((r, i) => '| ' + (i + 1) + ' | ' + r.type + ' | ' + r.port + ' | `' + r.source + '` |').join('\n');
      const triesTable = '| try | from | to port |\n|---|---|---|\n' + tries.map((t, i) => '| ' + 'ABCD'[i] + ' | `' + t.ip + '` | ' + t.port + ' |').join('\n');
      const which = tries.map((t, i) => 'ABCD'[i] + (res[i].allowed ? ' allowed' : ' dropped')).join(', ');
      return { vars: { rulesTable, triesTable, allowed, portOnly, srcOnly, which },
        misconceptions: [
          { var: 'portOnly', for: 'allowed', feedback: 'You matched the port but not the **source**. A rule lets in only addresses inside its CIDR block.' },
          { var: 'srcOnly', for: 'allowed', feedback: 'You checked the source but not the **port**. One rule must match both the port and the source.' },
        ] };
    }
  }
  const PORT_CASES = [
    { what: 'open JupyterLab in the browser', port: 8888 },
    { what: 'look at the Spark UI of a running SparkSession', port: 4040 },
    { what: 'connect with `ssh -i bdcc.pem ubuntu@<public-dns>`', port: 22 },
  ];
  function portQ({ rng }) {
    const c = rng.pick(PORT_CASES);
    const others = PORT_CASES.filter((x) => x.port !== c.port).map((x) => x.port);
    return { vars: { what: c.what, port: c.port, wrong1: others[0], wrong2: others[1], wrongHttps: 443 },
      misconceptions: [
        { var: 'wrong1', for: 'port', feedback: 'That port belongs to a different program on the instance.' },
        { var: 'wrong2', for: 'port', feedback: 'That port belongs to a different program on the instance.' },
        { var: 'wrongHttps', for: 'port', feedback: '443 is the default HTTPS port, but Jupyter listens on its own port, given after the colon in the URL.' },
      ] };
  }
  // find-error on a monthly bill: one step uses a real mistake, later steps follow from it.
  function costErrorQ({ rng }) {
    const d = costDraw(rng);
    const c = d.c;
    const kind = rng.pick(['compute', 'storage', 'ipv4']);
    const f = (x) => x.toFixed(2);
    let compute = c.compute; let storage = c.storage; let ipv4 = c.ipv4;
    let fixVal;
    if (kind === 'compute') { compute = d.rate * 730; fixVal = c.compute; }
    if (kind === 'storage') { storage = d.storageGiB * d.storageRate / 730 * d.runHours; fixVal = c.storage; }
    if (kind === 'ipv4') { ipv4 = 0.005 * 730; fixVal = c.ipv4; }
    const total = compute + storage + ipv4;
    const steps = [
      'Compute: $' + d.rate + ' \\times ' + (kind === 'compute' ? 730 : d.runHours) + ' = ' + f(compute) + '$ dollars',
      'Storage: $' + (kind === 'storage' ? d.storageGiB + ' \\times ' + d.storageRate + ' \\times \\tfrac{' + d.runHours + '}{730}' : d.storageGiB + ' \\times ' + d.storageRate) + ' = ' + f(storage) + '$ dollars',
      'Public IPv4: $0.005 \\times ' + (kind === 'ipv4' ? 730 : d.runHours) + ' = ' + f(ipv4) + '$ dollars',
      'Total: $' + f(compute) + ' + ' + f(storage) + ' + ' + f(ipv4) + ' = ' + f(total) + '$ dollars',
    ];
    const wrong = { compute: 0, storage: 1, ipv4: 2 }[kind];
    return { vars: { rate: d.rate, runHours: d.runHours, storageGiB: d.storageGiB, steps, wrong, fixVal, kind,
      rightCompute: c.compute, rightStorage: c.storage, rightIpv4: c.ipv4, rightTotal: c.total } };
  }
  // Request-path diagnosis: draw a fault; answer = outcomeIdx, the index into symptom-mcq's options
  // (0 page loads, 1 time-out, 2 refused, 3 protocol error).
  const FAULTS = ['stopped', 'no-rule', 'localhost', 'http', 'no-session'];
  function faultQ({ rng }) {
    const fault = rng.pick(FAULTS);
    const target = fault === 'no-session' ? 'spark' : rng.pick(fault === 'localhost' || fault === 'http' ? ['jupyter'] : ['jupyter', 'spark']);
    const s = scenario({ fault, target });
    const outcomeWord = { timeout: 'times out', refused: 'says "connection refused"', mismatch: 'shows a protocol error' }[s.outcome] || s.outcome;
    const why = {
      stopped: 'The instance is stopped, so nothing answers at the address.',
      'no-rule': 'The security group has no inbound rule for that port, so it drops the packets.',
      localhost: 'Jupyter was started without `--ip 0.0.0.0`, so it listens only to the instance itself.',
      http: 'The URL says `http://`, but Jupyter was started with a certificate and expects `https://`.',
      'no-session': 'The Spark UI exists only while a SparkSession is running, and none is.',
    }[fault];
    return { answer: s.outcomeIdx,
      vars: { fault, url: s.shownUrl, outcome: s.outcome, outcomeIdx: s.outcomeIdx, outcomeWord, failAt: s.failAt, symptom: s.symptom, why } };
  }

  // ------------------------------------------------------------------ mock exam
  // One seed, one data draw: examData(rng) is called first by examQ, the only exam generator, and storyKey hashes it.
  function fnv(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16);
  }
  const EXAM_SKIPS = ['repo', 'conda', 'env', 'java', 'spark', 'pyspark'];
  const EXAM_LIVES = [['stop', 'start'], ['stop', 'start', 'stop', 'start'], ['reboot', 'stop', 'start'], ['stop', 'start', 'reboot'], ['reboot'], ['stop', 'start', 'stop', 'start', 'stop', 'start']];
  function examData(rng) {
    for (;;) {
      const team = rng.pick(['Team Kape', 'Team Sinigang', 'Team Jeepney', 'Team Halo-halo', 'Team Lumpia']);
      const cost = costDraw(rng);
      const digits = [rng.pick([4, 6, 7]), rng.pick([0, 4, 5, 6]), rng.pick([0, 4, 5])];
      const mode = chmod({ mode: digits.join('') });
      const oct = rwxToOctal({ rwx: mode.rwx });
      if (oct.wrongBits === oct.modeNum || oct.wrongReversed === oct.modeNum) continue;
      const prefix = rng.pick([24, 28, 32]);
      const rules = [
        { type: 'SSH', protocol: 'TCP', port: '22', source: rng.pick(['0.0.0.0/0', ADDR.you + '/32']) },
        { type: 'Custom TCP', protocol: 'TCP', port: '8888', source: prefix === 32 ? ADDR.you + '/32' : '203.0.113.0/' + prefix },
        { type: 'Custom TCP', protocol: 'TCP', port: '4040', source: rng.pick(['0.0.0.0/0', ADDR.you + '/32']) },
      ];
      const tries = [0, 1, 2, 3].map(() => ({ port: rng.pick([22, 8888, 4040, 8080]), ip: rng.pick(PEOPLE) }));
      const res = tries.map((t) => sgMatch({ rules, port: t.port, sourceIp: t.ip }));
      const allowed = res.filter((r) => r.allowed).length;
      const portOnly = res.filter((r) => r.portOnly).length;
      const srcOnly = tries.filter((t) => rules.some((r) => cidrContains(r.source, t.ip))).length;
      if (allowed === portOnly || allowed === srcOnly || allowed === 0 || allowed === 4) continue;
      const skip = rng.pick(EXAM_SKIPS);
      const actions = rng.pick(EXAM_LIVES);
      return { team, cost, digits, mode, oct, prefix, rules, tries, res, allowed, portOnly, srcOnly, skip, actions };
    }
  }
  function examQ({ rng }) {
    const d = examData(rng);
    const c = d.cost.c;
    const cidr = cidrInfo({ cidr: d.rules[1].source });
    const ic = installCheck({ skip: d.skip });
    const order = INSTALL.map((s) => s.id).concat(['run']);
    const failStep = order.indexOf(ic.failAt) + 1;
    const skipStep = order.indexOf(d.skip) + 1;
    const lc = lifecycle({ actions: d.actions });
    const starts = d.actions.filter((a) => a === 'start').length;
    const stepsList = INSTALL.map((s, i) => (i + 1) + '. `' + s.cmd + '`').concat(['10. Start a SparkSession in a bdcc notebook']).join('\n');
    const rulesTable = '| # | type | port | source |\n|---|---|---|---|\n' + d.rules.map((r, i) => '| ' + (i + 1) + ' | ' + r.type + ' | ' + r.port + ' | `' + r.source + '` |').join('\n');
    const triesTable = '| try | from | to port |\n|---|---|---|\n' + d.tries.map((t, i) => '| ' + 'ABCD'[i] + ' | `' + t.ip + '` | ' + t.port + ' |').join('\n');
    const which = d.tries.map((t, i) => 'ABCD'[i] + (d.res[i].allowed ? ' allowed (rule ' + d.res[i].firstMatch + ')' : ' dropped')).join(', ');
    const storyKey = fnv(JSON.stringify([d.team, d.cost.rate, d.cost.runHours, d.cost.storageGiB, d.digits, d.rules, d.tries, d.skip, d.actions]));
    return {
      vars: {
        storyKey, team: d.team,
        rate: d.cost.rate, hoursPerDay: d.cost.hoursPerDay, days: d.cost.days, runHours: d.cost.runHours, storageGiB: d.cost.storageGiB,
        storageRate: d.cost.storageRate, ipv4Rate: d.cost.ipv4Rate,
        compute: c.compute, storage: c.storage, ipv4: c.ipv4, total: c.total, stoppedPart: c.stoppedPart,
        wrongNoStorage: d.cost.wrongNoStorage, wrongAllMonth: d.cost.wrongAllMonth, wrongComputeAllMonth: d.cost.rate * 730,
        wrongStoppedZero: 0, wrongStoppedIp: c.storage + d.cost.ipv4Rate * 730,
        rwx: d.mode.rwx, mode: d.oct.modeNum, looseBits: d.mode.looseBits, verdict: d.mode.verdict, reason: d.mode.reason,
        wrongBits: d.oct.wrongBits, wrongReversed: d.oct.wrongReversed,
        rulesTable, triesTable, allowed: d.allowed, portOnly: d.portOnly, srcOnly: d.srcOnly, which,
        cidr: d.rules[1].source, size: cidr.size, hostBits: cidr.hostBits, wrongPow: cidr.wrongPow, wrongSub: cidr.wrongSub,
        skipStep, failStep, skipWhat: INSTALL[skipStep - 1].what, symptom: ic.symptom, stepsList,
        actionsText: ['launch'].concat(d.actions).join(' → '), distinctPublic: lc.distinctPublic, wrongStarts: starts,
        finalIp: lc.finalPublicIp, privateIp: lc.privateIp,
      },
      misconceptions: [
        { var: 'wrongNoStorage', for: 'total', feedback: 'You left out the EBS volume, billed all month.' },
        { var: 'wrongAllMonth', for: 'total', feedback: 'Compute is billed only for running hours, not all 730.' },
        { var: 'wrongComputeAllMonth', for: 'compute', feedback: 'That is 730 hours of compute; use the running hours.' },
        { var: 'wrongStoppedZero', for: 'stoppedPart', feedback: 'A stopped instance still pays for its volume.' },
        { var: 'wrongStoppedIp', for: 'stoppedPart', feedback: 'The auto-assigned public IP is released on stop, so it is not billed.' },
        { var: 'wrongBits', for: 'mode', feedback: 'r = 4, w = 2, x = 1, not 1, 2, 4.' },
        { var: 'wrongReversed', for: 'mode', feedback: 'The digits go owner, group, others.' },
        { var: 'portOnly', for: 'allowed', feedback: 'You matched ports but not sources.' },
        { var: 'srcOnly', for: 'allowed', feedback: 'You matched sources but not ports.' },
        { var: 'wrongPow', for: 'size', feedback: 'Count the free bits: $2^{32-n}$, not $2^n$.' },
        { var: 'wrongSub', for: 'size', feedback: 'That is the number of free bits; raise 2 to it.' },
        { var: 'skipStep', for: 'failStep', feedback: 'The skipped step itself does nothing; name the first later step that needs what it would have given.' },
        { var: 'wrongStarts', for: 'distinctPublic', feedback: 'Count the address from the launch too, not only the restarts.' },
      ],
    };
  }

  return {
    fns: { ec2Cost, budgetHours, chmod, rwxToOctal, installCheck, cidrInfo, sgMatch, ruleSet, requestFlow, scenario, jupyterServe, lifecycle },
    generators: { examQ, costQ, computeQ, budgetQ, chmodQ, cidrQ, sgCountQ, portQ, costErrorQ, faultQ },
  };
}
