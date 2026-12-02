export default function register(sdk) {
  const { round } = sdk;
  // ------------------------------------------------------------------ constants
  // Instance specs. vcpu/mem/ec2 (m5.xlarge) from the deck's console screenshot (slide 8, us-east-1).
  // yarnMiB = EMR default yarn.nodemanager.resource.memory-mb (AWS Release Guide, checked 2026-12-01).
  // emr = EMR per-instance uplift: an EXAMPLE rate (see SOURCE_NOTES "Prices"); m5.2xlarge modelled at 2x.
  const INSTANCES = {
    'm5.xlarge': { vcpu: 4, memGiB: 16, yarnMiB: 12288, ec2: 0.192, emr: 0.048 },
    'm5.2xlarge': { vcpu: 8, memGiB: 32, yarnMiB: 24576, ec2: 0.384, emr: 0.096 },
  };
  const ACCT = '111122223333'; // AWS documentation example account ids, never real ones
  const OTHER = '444455556666';
  const MIN_OVERHEAD_MIB = 384;
  const OVERHEAD_FACTOR = 0.1;
  const DECISIONS = ['allow', 'explicit-deny', 'implicit-deny'];
  const DECISION_TEXT = {
    allow: 'Allowed',
    'explicit-deny': 'Denied by an explicit Deny',
    'implicit-deny': 'Denied: nothing allows it (implicit deny)',
  };

  // ------------------------------------------------------------------ helpers
  const asList = (x) => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);
  const hl = (role, sel, tone = 'accent') => ({ role, cmd: 'highlight', args: { sel, tone } });
  const ann = (role, sel, text) => ({ role, cmd: 'annotate', args: { sel, text } });
  const clr = (role) => ({ role, cmd: 'clear' });
  const ok = (b) => (b ? '\\checkmark' : '\\times');
  function tt(s) {
    const esc = String(s).replace(/[\\{}_$&#%^~]/g, (c) => (c === '\\' ? '\\textbackslash{}' : c === '^' ? '\\^{}' : c === '~' ? '\\~{}' : '\\' + c));
    return '\\texttt{' + esc + '}';
  }
  function money(x) {
    return '\\$' + (Math.round(x * 100) / 100).toFixed(2);
  }

  // Wildcard match: * = any run of characters (also none), ? = exactly one character.
  function wildMatch(pattern, value, caseInsensitive = false) {
    if (value === undefined || value === null) return false;
    const re = '^' + String(pattern).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$';
    return new RegExp(re, caseInsensitive ? 'i' : '').test(String(value));
  }

  function accountOfArn(arn) {
    const parts = String(arn).split(':');
    return parts.length >= 5 ? parts[4] : '';
  }

  // Does a statement's Principal cover the caller? Identity policies have no Principal (the caller is whoever holds the policy).
  function principalMatches(stPrincipal, reqPrincipal) {
    if (stPrincipal === undefined) return true;
    if (stPrincipal === '*') return true;
    if (!reqPrincipal) return false;
    for (const p of asList(stPrincipal.Service)) if (reqPrincipal.Service !== undefined && wildMatch(p, reqPrincipal.Service)) return true;
    for (const p of asList(stPrincipal.AWS)) {
      if (reqPrincipal.AWS === undefined) continue;
      if (p === '*') return true;
      const acct = /^\d{12}$/.test(p) ? p : /^arn:aws:iam::(\d{12}):root$/.test(p) ? p.split(':')[4] : null;
      if (acct !== null) { if (accountOfArn(reqPrincipal.AWS) === acct) return true; continue; }
      if (wildMatch(p, reqPrincipal.AWS)) return true;
    }
    return false;
  }

  // Conditions: every operator and every key inside it must hold (AND); a key's value list is OR.
  function conditionCheck(cond, context) {
    const details = [];
    if (!cond) return { ok: true, details };
    for (const op of Object.keys(cond)) {
      for (const k of Object.keys(cond[op])) {
        const expected = asList(cond[op][k]);
        const actual = context ? context[k] : undefined;
        let pass;
        if (actual === undefined) pass = false;
        else if (op === 'StringEquals') pass = expected.some((e) => String(e) === String(actual));
        else if (op === 'StringLike' || op === 'ArnLike' || op === 'ArnEquals') pass = expected.some((e) => wildMatch(e, actual));
        else pass = false;
        details.push({ op, key: k, expected: expected.join(' or '), actual: actual === undefined ? null : actual, ok: pass });
      }
    }
    return { ok: details.every((d) => d.ok), details };
  }

  function statementCheck(st, req) {
    const actionOk = asList(st.Action).some((a) => wildMatch(a, req.action, true));
    const resourceOk = st.Resource === undefined ? true : asList(st.Resource).some((r) => wildMatch(r, req.resource));
    const principalOk = principalMatches(st.Principal, req.principal);
    const cond = conditionCheck(st.Condition, req.context);
    return { actionOk, resourceOk, principalOk, conditionOk: cond.ok, conditions: cond.details,
      applies: actionOk && resourceOk && principalOk && cond.ok };
  }

  // ------------------------------------------------------------------ policy evaluation
  // roles: table (Matrix of statements, rows = Sid)
  // policies: [{ name, kind: 'identity' | 'resource', statements: [{Sid, Effect, Action, Resource?, Principal?, Condition?}] }]
  // request: { principal: {AWS | Service}, principalAccount?, action, resource, resourceAccount?, context? }
  function evaluatePolicy({ policies, request }) {
    const req = request;
    const cross = !!(req.principalAccount && req.resourceAccount && req.principalAccount !== req.resourceAccount);
    const rows = [];
    const values = [];
    const checks = [];
    const trace = [{ code: 'request', math: 'request', label: 'Request: `' + req.action + '` on `' + req.resource + '`. Check every statement.', vars: { action: req.action },
      ops: [clr('table')] }];
    for (const pol of policies) {
      for (const st of pol.statements) {
        const c = statementCheck(st, req);
        const sid = st.Sid;
        rows.push(sid);
        values.push([
          '\\text{' + st.Effect + '}',
          ok(c.principalOk),
          ok(c.actionOk),
          ok(c.resourceOk),
          ok(c.conditionOk),
          c.applies ? '\\textbf{yes}' : '\\text{no}',
        ]);
        checks.push({ policy: pol.name, kind: pol.kind, sid, effect: st.Effect, ...c });
        const why = !c.principalOk ? 'Principal does not match' : !c.actionOk ? 'Action does not match' : !c.resourceOk ? 'Resource does not match'
          : !c.conditionOk ? 'a Condition fails' : 'every part matches: it applies';
        trace.push({ code: 'check', math: 'check', label: '`' + sid + '` (' + st.Effect + ', ' + pol.kind + ' policy): ' + why + '.', vars: { sid, applies: c.applies },
          ops: [hl('table', 'row:' + sid, c.applies ? (st.Effect === 'Deny' ? 'bad' : 'good') : 'muted'), ann('table', 'cell:' + sid + ',applies', c.applies ? st.Effect : 'skip')] });
      }
    }
    const applied = checks.filter((c) => c.applies);
    const explicitDeny = applied.some((c) => c.effect === 'Deny');
    const identityAllow = applied.some((c) => c.effect === 'Allow' && c.kind === 'identity');
    const resourceAllow = applied.some((c) => c.effect === 'Allow' && c.kind === 'resource');
    const allowed = !explicitDeny && (cross ? identityAllow && resourceAllow : identityAllow || resourceAllow);
    const decision = explicitDeny ? 'explicit-deny' : allowed ? 'allow' : 'implicit-deny';
    let reason;
    if (explicitDeny) reason = 'An explicit Deny applies, and a Deny always wins.';
    else if (allowed) reason = cross ? 'Cross-account: the caller\'s identity policy AND the resource policy both allow it.' : 'An Allow applies and no Deny does.';
    else if (cross && (identityAllow || resourceAllow)) reason = 'Cross-account: only one side allows it (' + (identityAllow ? 'identity' : 'resource') + ' policy); both must.';
    else reason = 'No statement allows it, so the default implicit deny stands.';
    trace.push({ code: 'decide', math: 'decide', label: 'Decision: **' + DECISION_TEXT[decision] + '**. ' + reason, vars: { decision },
      ops: [hl('table', applied.map((c) => 'row:' + c.sid), decision === 'allow' ? 'good' : 'bad')] });
    return {
      decision, decisionIndex: DECISIONS.indexOf(decision), decisionText: DECISION_TEXT[decision], reason, allowed,
      crossAccount: cross, explicitDeny, identityAllow, resourceAllow,
      applied: applied.map((c) => c.sid), nApplied: applied.length, nStatements: checks.length, checks,
      matrix: { rows, cols: ['effect', 'principal', 'action', 'resource', 'condition', 'applies'], values },
      trace,
    };
  }

  // Flat inputs for lessons: builds the request object, then evaluates. roles: table.
  // caller: 'user' (an IAM user in `account`), 'service' (an AWS service principal `service`).
  function checkRequest({ policies, action, resource, service, userArn, principalAccount, resourceAccount, sourceAccount, sourceArn }) {
    const principal = service ? { Service: service } : { AWS: userArn || 'arn:aws:iam::' + ACCT + ':user/student' };
    const context = {};
    if (sourceAccount) {
      context['aws:SourceAccount'] = sourceAccount;
      context['aws:SourceArn'] = sourceArn || 'arn:aws:elasticmapreduce:us-east-1:' + sourceAccount + ':editor/e-EXAMPLE1';
    }
    const r = evaluatePolicy({ policies, request: { principal, action, resource, principalAccount, resourceAccount, context } });
    return { ...r, action, resource, principalText: service || principal.AWS, context };
  }

  // The Studio user's requests in the studio-access section. roles: table.
  const STUDIO_ASKS = {
    'url-own': ['elasticmapreduce:CreateStudioPresignedUrl', 'arn:aws:elasticmapreduce:us-east-1:111122223333:studio/es-EXAMPLESTUDIO1'],
    'url-other': ['elasticmapreduce:CreateStudioPresignedUrl', 'arn:aws:elasticmapreduce:us-east-1:111122223333:studio/es-OTHERSTUDIO9'],
    attach: ['elasticmapreduce:AttachEditor', 'arn:aws:elasticmapreduce:us-east-1:111122223333:editor/e-EXAMPLE1'],
    terminate: ['elasticmapreduce:TerminateJobFlows', 'arn:aws:elasticmapreduce:us-east-1:111122223333:cluster/j-EXAMPLE1'],
  };
  function studioAccess({ policies, ask }) {
    const [action, resource] = STUDIO_ASKS[ask];
    return checkRequest({ policies, action, resource });
  }

  // ------------------------------------------------------------------ ARNs
  // roles: arn (Matrix with one row per field)
  function parseArn({ arn }) {
    const parts = String(arn).split(':');
    const valid = parts.length >= 6 && parts[0] === 'arn';
    const [, partition = '', service = '', region = '', account = ''] = parts;
    const resource = parts.slice(5).join(':');
    const cut = resource.search(/[/:]/);
    const resourceType = cut >= 0 ? resource.slice(0, cut) : '';
    const resourceId = cut >= 0 ? resource.slice(cut + 1) : resource;
    const fields = [['partition', partition], ['service', service], ['region', region], ['account', account], ['resource', resource]];
    const matrix = { rows: fields.map((f) => f[0]), cols: ['value'], values: fields.map((f) => [f[1] === '' ? '\\text{(empty)}' : tt(f[1])]) };
    const say = {
      partition: 'the AWS partition (`aws` for normal regions)', service: 'the service that owns it',
      region: 'the region; empty for global services such as IAM and S3 buckets', account: 'the 12-digit account id; empty for S3 buckets',
      resource: 'the thing itself: a type and an id or path',
    };
    const trace = [{ code: 'split', math: 'split', label: 'Split the ARN at the colons. The first piece must be `arn`.', vars: { pieces: parts.length }, ops: [clr('arn')] }];
    for (const [k, v] of fields) {
      trace.push({ code: k, math: k, label: '`' + k + '` = ' + (v === '' ? '(empty)' : '`' + v + '`') + ': ' + say[k] + '.', vars: { [k]: v },
        ops: [hl('arn', 'row:' + k, v === '' ? 'warn' : 'good')] });
    }
    const empties = fields.filter((f) => f[1] === '').map((f) => f[0]);
    return { valid, partition, service, region, account, resource, resourceType, resourceId,
      emptyText: empties.length ? empties.join(' and ') : 'none',
      emptyFields: fields.filter((f) => f[1] === '').map((f) => f[0]), matrix, trace };
  }

  // ------------------------------------------------------------------ capacity (executors per node)
  // roles: sheet (Matrix worksheet, rows = quantities)
  function capacity({ instanceType = 'm5.xlarge', coreCount = 3, taskCount = 0, execCores = 2, execMemGiB = 4, upTo = 99 }) {
    const spec = INSTANCES[instanceType];
    const execMiB = execMemGiB * 1024;
    const overheadMiB = Math.max(MIN_OVERHEAD_MIB, OVERHEAD_FACTOR * execMiB);
    const containerMiB = execMiB + overheadMiB;
    const byMem = Math.floor(spec.yarnMiB / containerMiB);
    const byCores = Math.floor(spec.vcpu / execCores);
    const perNode = Math.min(byMem, byCores);
    const limitedBy = byMem < byCores ? 'memory' : byCores < byMem ? 'cores' : 'both';
    const workers = coreCount + taskCount;
    const slots = perNode * workers;
    const totalCores = slots * execCores;
    const nodes = 1 + workers;
    const leftoverMiB = spec.yarnMiB - perNode * containerMiB;
    const rowsDef = [
      ['yarn', 'YARN memory per node (MiB)', spec.yarnMiB],
      ['overhead', 'overhead = max(384, 10%) (MiB)', overheadMiB],
      ['container', 'container = memory + overhead (MiB)', containerMiB],
      ['by-mem', 'fit by memory', byMem],
      ['by-cores', 'fit by vCPU', byCores],
      ['per-node', 'executors per node', perNode],
      ['workers', 'worker nodes (core + task)', workers],
      ['slots', 'executors on the cluster', slots],
    ];
    const sheet = {
      rows: rowsDef.map((r) => r[0]), cols: ['value'],
      values: rowsDef.map((r, i) => [i < upTo ? (Number.isInteger(r[2]) ? r[2] : Math.round(r[2] * 10) / 10) : null]),
    };
    const labels = Object.fromEntries(rowsDef.map((r) => [r[0], r[1]]));
    const trace = [
      { label: '`' + instanceType + '`: ' + spec.vcpu + ' vCPU; YARN may hand out $' + spec.yarnMiB + '$ MiB per node.', code: 'spec', math: 'spec',
        vars: { vcpu: spec.vcpu, yarnMiB: spec.yarnMiB }, patch: { capUpTo: 1 }, ops: [clr('sheet'), hl('sheet', 'row:yarn')] },
      { label: 'Overhead $= \\max(384,\\ 0.10 \\times ' + execMiB + ') = ' + round(overheadMiB, 1) + '$ MiB.', code: 'overhead', math: 'overhead',
        vars: { overheadMiB }, patch: { capUpTo: 2 }, ops: [hl('sheet', 'row:overhead')] },
      { label: 'Container $= ' + execMiB + ' + ' + round(overheadMiB, 1) + ' = ' + round(containerMiB, 1) + '$ MiB.', code: 'container', math: 'container',
        vars: { containerMiB }, patch: { capUpTo: 3 }, ops: [hl('sheet', 'row:container')] },
      { label: 'By memory: $\\lfloor ' + spec.yarnMiB + ' / ' + round(containerMiB, 1) + ' \\rfloor = ' + byMem + '$.', code: 'bymem', math: 'bymem',
        vars: { byMem }, patch: { capUpTo: 4 }, ops: [hl('sheet', 'row:by-mem')] },
      { label: 'By vCPU: $\\lfloor ' + spec.vcpu + ' / ' + execCores + ' \\rfloor = ' + byCores + '$.', code: 'bycores', math: 'bycores',
        vars: { byCores }, patch: { capUpTo: 5 }, ops: [hl('sheet', 'row:by-cores')] },
      { label: 'Take the smaller: $\\min(' + byMem + ', ' + byCores + ') = ' + perNode + '$ per node (' + (limitedBy === 'both' ? 'both limits agree' : limitedBy + ' runs out first') + ').',
        code: 'pernode', math: 'pernode', vars: { perNode }, patch: { capUpTo: 6 }, ops: [hl('sheet', 'row:per-node', 'good')] },
      { label: 'Only core and task nodes run executors: ' + workers + ' workers. The primary runs none.', code: 'workers', math: 'workers',
        vars: { workers }, patch: { capUpTo: 7 }, ops: [hl('sheet', 'row:workers')] },
      { label: 'Executors $= ' + perNode + ' \\times ' + workers + ' = ' + slots + '$.', code: 'slots', math: 'slots',
        vars: { slots }, patch: { capUpTo: 8 }, ops: [hl('sheet', 'row:slots', 'good')] },
    ];
    return { instanceType, vcpu: spec.vcpu, memGiB: spec.memGiB, yarnMiB: spec.yarnMiB, execMiB, overheadMiB, containerMiB,
      byMem, byCores, perNode, limitedBy, workers, nodes, slots, totalCores, leftoverMiB, sheet, labels, steps: trace.length, trace };
  }

  // Instance table for display (Matrix).
  function instanceTable() {
    const types = Object.keys(INSTANCES);
    return {
      rows: types.map((t) => t.replace('.', '-')), cols: ['vCPU', 'GiB', 'YARN MiB', 'EC2 $/h', 'EMR $/h'],
      values: types.map((t) => { const s = INSTANCES[t]; return [s.vcpu, s.memGiB, s.yarnMiB, s.ec2, s.emr]; }),
      types,
    };
  }
  function instanceSpec({ instanceType }) {
    return { ...INSTANCES[instanceType] };
  }

  // ------------------------------------------------------------------ cost
  // roles: sheet (Matrix worksheet)
  function clusterCost({ instanceType = 'm5.xlarge', nodes = 4, hours = 3, ec2Rate, emrRate, upTo = 99 }) {
    const spec = INSTANCES[instanceType];
    const ec2 = ec2Rate === undefined || ec2Rate === null ? spec.ec2 : ec2Rate;
    const emr = emrRate === undefined || emrRate === null ? spec.emr : emrRate;
    const seconds = Math.round(hours * 3600);
    const billedSeconds = Math.max(60, seconds);
    const billedHours = billedSeconds / 3600;
    const perNodeHour = ec2 + emr;
    const nodeHours = nodes * billedHours;
    const ec2Cost = nodeHours * ec2;
    const emrCost = nodeHours * emr;
    const total = ec2Cost + emrCost;
    const rowsDef = [
      ['rate', 'per node-hour = EC2 + EMR ($)', perNodeHour],
      ['billed', 'billed hours per node', billedHours],
      ['node-hours', 'node-hours', nodeHours],
      ['ec2', 'EC2 part ($)', ec2Cost],
      ['emr', 'EMR part ($)', emrCost],
      ['total', 'total ($)', total],
    ];
    const sheet = { rows: rowsDef.map((r) => r[0]), cols: ['value'], values: rowsDef.map((r, i) => [i < upTo ? Math.round(r[2] * 10000) / 10000 : null]) };
    const trace = [
      { label: 'Per node-hour: $' + ec2 + ' + ' + emr + ' = ' + round(perNodeHour, 3) + '$ dollars (EC2 plus the EMR fee).', code: 'rate', math: 'rate',
        vars: { perNodeHour }, ops: [clr('sheet'), hl('sheet', 'row:rate')] },
      { label: 'Billed time: ' + seconds + ' s' + (seconds < 60 ? ', raised to the 60 s minimum' : '') + ' = ' + round(billedHours, 4) + ' h per node.', code: 'billed', math: 'billed',
        vars: { billedSeconds }, ops: [hl('sheet', 'row:billed')] },
      { label: 'Every node is billed, the primary too: $' + nodes + ' \\times ' + round(billedHours, 4) + ' = ' + round(nodeHours, 4) + '$ node-hours.', code: 'nodehours', math: 'nodehours',
        vars: { nodeHours }, ops: [hl('sheet', 'row:node-hours')] },
      { label: 'Total $= ' + round(nodeHours, 4) + ' \\times ' + round(perNodeHour, 3) + ' = ' + round(total, 2) + '$ dollars.', code: 'total', math: 'total',
        vars: { total }, ops: [hl('sheet', ['row:ec2', 'row:emr']), hl('sheet', 'row:total', 'good')] },
    ];
    return { instanceType, ec2Rate: ec2, emrRate: emr, perNodeHour, seconds, billedSeconds, billedHours, nodes, nodeHours, ec2Cost, emrCost, total,
      totalText: money(total), sheet, labels: Object.fromEntries(rowsDef.map((r) => [r[0], r[1]])), trace };
  }

  // Forgetting to terminate vs an idle auto-termination timeout.
  function idleSaving({ instanceType = 'm5.xlarge', nodes = 4, workHours = 3, idleTimeoutMin = 60, forgotHours = 12 }) {
    const withAuto = clusterCost({ instanceType, nodes, hours: workHours + idleTimeoutMin / 60 });
    const withoutAuto = clusterCost({ instanceType, nodes, hours: workHours + forgotHours });
    const saving = withoutAuto.total - withAuto.total;
    return { withAuto: withAuto.total, withoutAuto: withoutAuto.total, saving, hoursWith: workHours + idleTimeoutMin / 60,
      hoursWithout: workHours + forgotHours, perNodeHour: withAuto.perNodeHour, timeoutSeconds: idleTimeoutMin * 60 };
  }

  // ------------------------------------------------------------------ steps
  // roles: steps (Matrix: one row per step)
  function stepRun({ nSteps = 4, failAt = 0, actionOnFailure = 'CONTINUE' }) {
    const states = [];
    const trace = [{ code: 'pending', math: 'pending', label: 'All ' + nSteps + ' steps start as PENDING; they run one at a time, in order.', vars: { nSteps }, ops: [clr('steps')] }];
    let stopped = false;
    for (let i = 1; i <= nSteps; i++) {
      let s;
      if (stopped) s = 'CANCELLED';
      else if (i === failAt) s = 'FAILED';
      else s = 'COMPLETED';
      states.push(s);
      let why = s === 'COMPLETED' ? 'runs and finishes' : s === 'FAILED' ? 'fails' : 'never runs: cancelled';
      if (i === failAt) {
        why += actionOnFailure === 'CONTINUE' ? '. CONTINUE: go on with the next step' : actionOnFailure === 'CANCEL_AND_WAIT' ? '. CANCEL_AND_WAIT: cancel the rest, keep the cluster' : '. TERMINATE_CLUSTER: cancel the rest, shut the cluster down';
        if (actionOnFailure !== 'CONTINUE') stopped = true;
      }
      trace.push({ code: 'run', math: 'run', label: 'Step ' + i + ' ' + why + '.', vars: { step: i, state: s },
        ops: [hl('steps', 'row:step' + i, s === 'COMPLETED' ? 'good' : s === 'FAILED' ? 'bad' : 'muted'), ann('steps', 'cell:step' + i + ',state', s)] });
    }
    const terminated = failAt > 0 && failAt <= nSteps && actionOnFailure === 'TERMINATE_CLUSTER';
    const clusterState = terminated ? 'TERMINATED_WITH_ERRORS' : 'WAITING';
    const completed = states.filter((s) => s === 'COMPLETED').length;
    const cancelled = states.filter((s) => s === 'CANCELLED').length;
    trace.push({ code: 'end', math: 'end', label: 'The cluster ends in **' + clusterState + '**' + (terminated ? ': every node is gone, and so is HDFS data.' : ': it keeps running (and billing) until you end it.'),
      vars: { clusterState, completed } });
    const matrix = { rows: states.map((_, i) => 'step' + (i + 1)), cols: ['state'], values: states.map((s) => ['\\text{' + s + '}']) };
    return { states, completed, cancelled, failed: states.filter((s) => s === 'FAILED').length, clusterState, terminated, matrix, trace };
  }

  // spark-submit arguments of an EMR Spark step (Type=Spark adds the spark-submit command itself).
  function stepArgs({ deployMode = 'client', pyFiles = 's3://<bucket>/code/src.zip', script = 's3://<bucket>/code/src/job.py', scriptArgs = [] }) {
    const args = ['--deploy-mode', deployMode, '--py-files', pyFiles, script, ...scriptArgs];
    const driverWhere = deployMode === 'cluster' ? 'in a YARN container on a worker (core or task) node' : 'on the primary node, where spark-submit runs';
    return { args, argsText: args.join(','), driverWhere, nArgs: args.length };
  }

  // ------------------------------------------------------------------ worksheets for scenes
  function capacitySheetLabeled(p) {
    const r = capacity(p);
    return { ...r, rowsText: r.sheet.rows.map((k) => r.labels[k]) };
  }

  // The console's Create-cluster form as the lab fills it (slides 7-10), revealed row by row.
  function consoleForm({ upTo = 99, coreSize = 3 }) {
    const rowsDef = [
      ['name', '\\text{lab-cluster}'],
      ['release', tt('emr-spark-8.1.0')],
      ['bundle', '\\text{Spark Interactive}'],
      ['apps', '\\text{Spark 4.1.1, Livy 0.9.0, JupyterEnterpriseGateway 2.6.0}'],
      ['primary', tt('m5.xlarge') + '\\ (4\\ \\text{vCPU},\\ 16\\ \\text{GiB})'],
      ['core', tt('m5.xlarge')],
      ['task', '\\text{group removed}'],
      ['core-size', coreSize],
      ['spot', '\\text{not ticked (On-Demand)}'],
    ];
    const machines = 1 + coreSize;
    return {
      matrix: { rows: rowsDef.map((r) => r[0]), cols: ['setting'], values: rowsDef.map((r, i) => [i < upTo ? r[1] : null]) },
      machines, vcpus: machines * INSTANCES['m5.xlarge'].vcpu, workers: coreSize,
    };
  }

  // Which subnet (and so which zone) the cluster launches in; the offer column stays '?' until revealed.
  function subnetCheck({ subnets, subnet, reveal = false }) {
    const rows = subnets.rows;
    const hit = rows.find((r) => r[0] === subnet) || rows[0];
    const ok = hit[2] === 'yes';
    return {
      subnet: hit[0], zone: hit[1], ok,
      verdict: ok ? 'm5.xlarge is offered here: the cluster can start' : 'm5.xlarge is not offered in this zone: the launch fails',
      matrix: { rows: rows.map((r) => r[0]), cols: ['zone', 'm5.xlarge'],
        values: rows.map((r) => [tt(r[1]), reveal ? (r[2] === 'yes' ? '\\checkmark' : '\\times') : '?']) },
    };
  }

  // ------------------------------------------------------------------ quiz generators

  function capacityQ({ rng, difficulty }) {
    for (;;) {
      const instanceType = difficulty === 3 ? rng.pick(['m5.xlarge', 'm5.2xlarge']) : 'm5.xlarge';
      const execCores = rng.pick([1, 2, 3, 4]);
      // level 1 asks for the container size, so keep executors small enough for the 384 MiB floor to matter
      const execMemGiB = difficulty === 1 ? rng.pick([1, 2, 3]) : rng.pick([1, 2, 3, 4, 5, 6, 8]);
      const coreCount = rng.int(2, 8);
      const taskCount = difficulty >= 2 ? rng.int(0, 3) : 0;
      const c = capacity({ instanceType, coreCount, taskCount, execCores, execMemGiB });
      if (c.perNode < 1 || execCores > c.vcpu) continue;
      // keep the "larger limit" mistake distinguishable from the answer
      if (difficulty >= 2 && c.byMem === c.byCores) continue;
      const noOverheadPerNode = Math.min(Math.floor(c.yarnMiB / c.execMiB), c.byCores);
      const flatContainer = c.execMiB * 1.1; // 10% without the 384 MiB floor
      const largerLimit = Math.max(c.byMem, c.byCores);
      const withPrimary = c.perNode * (c.workers + 1);
      const noTask = c.perNode * coreCount;
      const misconceptions = [
        { var: 'wrongNoContainerOverhead', for: 'containerMiB', feedback: 'You left out the memory overhead. YARN must fit executor memory **plus** overhead: max(384 MiB, 10%).' },
        { var: 'wrongWithPrimary', for: 'slots', feedback: 'The primary node runs no executors. Count only core and task nodes.' },
        { var: 'wrongPerNodeOnly', for: 'slots', feedback: 'That is one node. Multiply executors per node by the number of worker nodes.' },
      ];
      if (Math.abs(flatContainer - c.containerMiB) > 1) misconceptions.push({ var: 'wrongFlatContainer', for: 'containerMiB', feedback: 'You used 10% without the 384 MiB floor. For small executors the overhead is at least 384 MiB.' });
      if (noOverheadPerNode !== c.perNode) misconceptions.push({ var: 'wrongNoOverhead', for: 'perNode', feedback: 'You divided YARN memory by the executor memory alone. Each container also needs its overhead.' });
      if (largerLimit !== c.perNode) misconceptions.push({ var: 'wrongLargerLimit', for: 'perNode', feedback: 'You took the larger of the two limits. The node runs out of the scarcer resource first, so take the **smaller**.' });
      if (noTask !== c.slots) misconceptions.push({ var: 'wrongNoTask', for: 'slots', feedback: 'Task nodes run executors too. Count core **and** task nodes.' });
      return {
        vars: { instanceType, execCores, execMemGiB, coreCount, taskCount, vcpu: c.vcpu, yarnMiB: c.yarnMiB, execMiB: c.execMiB,
          overheadMiB: c.overheadMiB, containerMiB: c.containerMiB, byMem: c.byMem, byCores: c.byCores, perNode: c.perNode,
          workers: c.workers, nodes: c.nodes, slots: c.slots, limitedBy: c.limitedBy,
          wrongNoOverhead: noOverheadPerNode, wrongFlatContainer: flatContainer, wrongNoContainerOverhead: c.execMiB,
          wrongLargerLimit: largerLimit, wrongWithPrimary: withPrimary, wrongNoTask: noTask, wrongPerNodeOnly: c.perNode },
        misconceptions,
      };
    }
  }

  function costQ({ rng, difficulty }) {
    for (;;) {
      const instanceType = difficulty === 3 ? rng.pick(['m5.xlarge', 'm5.2xlarge']) : 'm5.xlarge';
      const coreCount = rng.int(2, 8);
      const nodes = coreCount + 1;
      const hours = rng.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8]);
      const c = clusterCost({ instanceType, nodes, hours });
      const noEmr = nodes * hours * c.ec2Rate;
      const noPrimary = coreCount * hours * c.perNodeHour;
      const onePerHour = hours * c.perNodeHour;
      if (Math.abs(noEmr - c.total) < 0.05 || Math.abs(noPrimary - c.total) < 0.05) continue;
      const idle = idleSaving({ instanceType, nodes, workHours: hours, idleTimeoutMin: rng.pick([30, 60, 120]), forgotHours: rng.pick([8, 10, 12, 16]) });
      return {
        vars: { instanceType, coreCount, nodes, hours, ec2Rate: c.ec2Rate, emrRate: c.emrRate, perNodeHour: c.perNodeHour, nodeHours: c.nodeHours,
          total: c.total, wrongNoEmr: noEmr, wrongNoPrimary: noPrimary, wrongOneNode: onePerHour,
          idleTimeoutMin: idle.timeoutSeconds / 60, timeoutSeconds: idle.timeoutSeconds, forgotHours: idle.hoursWithout - hours,
          withAuto: idle.withAuto, withoutAuto: idle.withoutAuto, saving: idle.saving,
          wrongSavingOneNode: idle.saving / nodes, wrongSavingNoTimeout: nodes * (idle.hoursWithout - hours) * c.perNodeHour },
        misconceptions: [
          { var: 'wrongNoEmr', for: 'total', feedback: 'You priced EC2 only. EMR adds its own per-instance fee on top of the EC2 price.' },
          { var: 'wrongNoPrimary', for: 'total', feedback: 'The primary node is an EC2 instance too and is billed like the others.' },
          { var: 'wrongOneNode', for: 'total', feedback: 'That is one node. Multiply by every node in the cluster.' },
          { var: 'wrongSavingOneNode', for: 'saving', feedback: 'That is the saving for one node. Every node stops when the cluster terminates.' },
          { var: 'wrongSavingNoTimeout', for: 'saving', feedback: 'Auto-termination waits for the idle timeout first, so the cluster still bills for that idle time.' },
        ],
      };
    }
  }

  function billedQ({ rng }) {
    {
      // a run that fails within a minute: the one-minute minimum is what the item checks
      const seconds = rng.pick([15, 20, 30, 40, 45, 50]);
      const nodes = rng.int(3, 9);
      const c = clusterCost({ instanceType: 'm5.xlarge', nodes, hours: seconds / 3600 });
      const wrongNoMin = nodes * (seconds / 3600) * c.perNodeHour;
      const wrongFullHour = nodes * Math.ceil(seconds / 3600) * c.perNodeHour;
      return {
        vars: { seconds, nodes, perNodeHour: c.perNodeHour, billedSeconds: c.billedSeconds, total: c.total, totalCents: c.total * 100,
          wrongNoMinCents: wrongNoMin * 100, wrongFullHourCents: wrongFullHour * 100, short: seconds < 60 },
        misconceptions: [
          { var: 'wrongNoMinCents', feedback: 'Billing has a one-minute minimum per instance: a run shorter than 60 s is billed as 60 s.' },
          { var: 'wrongFullHourCents', feedback: 'EMR bills per second, not per started hour.' },
        ],
      };
    }
  }

  const AOF = ['CONTINUE', 'CANCEL_AND_WAIT', 'TERMINATE_CLUSTER'];
  function stepQ({ rng }) {
    for (;;) {
      const nSteps = rng.int(3, 7);
      const failAt = rng.int(1, nSteps - 1);
      const actionOnFailure = rng.pick(AOF);
      const r = stepRun({ nSteps, failAt, actionOnFailure });
      const wrongAll = nSteps - 1;
      const wrongNone = failAt - 1;
      const misconceptions = [
        { var: 'wrongCountFailed', for: 'completed', feedback: 'A FAILED step is not COMPLETED. Count only the steps that finished.' },
        actionOnFailure === 'CONTINUE'
          ? { var: 'wrongNone', for: 'completed', feedback: 'With CONTINUE the later steps still run after the failed one.' }
          : { var: 'wrongAll', for: 'completed', feedback: 'Only CONTINUE runs the steps after a failure. ' + actionOnFailure + ' cancels them.' },
      ];
      return {
        vars: { nSteps, failAt, actionOnFailure, completed: r.completed, cancelled: r.cancelled, clusterState: r.clusterState,
          clusterIdx: r.terminated ? 1 : 0, wrongAll, wrongNone, wrongCountFailed: r.completed + 1, afterFail: nSteps - failAt,
          laterFate: actionOnFailure === 'CONTINUE' ? 'still run and complete' : 'are cancelled and never run' },
        misconceptions,
      };
    }
  }

  // A small identity policy on two demo buckets; the target decision is drawn first so all three outcomes come up.
  function policyQ({ rng, difficulty }) {
    const actions = ['s3:GetObject', 's3:PutObject', 's3:DeleteObject', 's3:ListBucket'];
    const target = rng.int(0, 2);
    for (let tries = 0; ; tries++) {
      const bucket = rng.pick(['demo-notes', 'demo-data']);
      const statements = [
        { Sid: 'ReadWriteObjects', Effect: 'Allow', Action: rng.pick(['s3:*Object', 's3:Get*', 's3:*']), Resource: 'arn:aws:s3:::' + bucket + '/*' },
      ];
      if (difficulty >= 2 || rng.bool(0.5)) statements.push({ Sid: 'NoDeletes', Effect: 'Deny', Action: 's3:Delete*', Resource: '*' });
      if (difficulty === 3) statements.push({ Sid: 'ListOwnBucket', Effect: 'Allow', Action: 's3:ListBucket', Resource: 'arn:aws:s3:::' + bucket });
      const action = rng.pick(actions);
      const reqBucket = rng.bool(0.7) ? bucket : rng.pick(['demo-notes', 'demo-data', 'demo-logs'].filter((b) => b !== bucket));
      const resource = action === 's3:ListBucket' ? 'arn:aws:s3:::' + reqBucket : 'arn:aws:s3:::' + reqBucket + '/notebook.ipynb';
      const policies = [{ name: 'student-policy', kind: 'identity', statements }];
      const r = evaluatePolicy({ policies, request: { principal: { AWS: 'arn:aws:iam::' + ACCT + ':user/student' }, action, resource } });
      if (r.decisionIndex !== target && tries < 200) continue;
      const policyJson = JSON.stringify({ Version: '2012-10-17', Statement: statements }, null, 2);
      return {
        vars: { policyJson, action, resource, decision: r.decision, decisionText: r.decisionText, reason: r.reason, applied: r.applied.join(', ') || 'none' },
        answer: r.decisionIndex,
      };
    }
  }

  function arnQ({ rng }) {
    const pool = [
      'arn:aws:elasticmapreduce:us-east-1:' + ACCT + ':studio/es-EXAMPLESTUDIO1',
      'arn:aws:iam::' + ACCT + ':role/EMR_EC2_DefaultRole',
      'arn:aws:s3:::demo-notes/problem1.ipynb',
      'arn:aws:elasticmapreduce:ap-southeast-1:' + OTHER + ':cluster/j-EXAMPLECLUSTER',
      'arn:aws:ec2:us-west-2:' + ACCT + ':subnet/subnet-EXAMPLE',
      'arn:aws:iam::' + OTHER + ':user/reviewer',
    ];
    const fieldsAll = ['service', 'region', 'account', 'resource'];
    const arn = rng.pick(pool);
    const p = parseArn({ arn });
    const field = rng.pick(fieldsAll);
    const val = p[field] === '' ? '(empty)' : p[field];
    // options: the true value and three other pieces of the same ARN / plausible values
    const cand = [p.service, p.region || '(empty)', p.account || '(empty)', p.resource, p.partition];
    const uniq = [...new Set(cand)].filter((x) => x !== val);
    const distract = rng.sample(uniq, Math.min(3, uniq.length));
    while (distract.length < 3) distract.push(['us-east-1', ACCT, 'aws', '(empty)'].find((x) => x !== val && !distract.includes(x)));
    const opts = rng.shuffle([val, ...distract]);
    return { vars: { arn, field, value: val, emptyFields: p.emptyFields.join(', ') || 'none' }, options: opts.map((o) => '`' + o + '`'), answer: opts.indexOf(val) };
  }

  // find-error: a capacity worked solution with one wrong step (forgot overhead, counted the primary, or cores-only).
  function capErrQ({ rng }) {
    for (;;) {
      const execCores = rng.pick([1, 2]);
      const execMemGiB = rng.pick([2, 3, 4, 5]);
      const coreCount = rng.int(3, 6);
      const c = capacity({ instanceType: 'm5.xlarge', coreCount, execCores, execMemGiB });
      const kind = rng.pick(['overhead', 'primary', 'min']);
      let container = c.containerMiB;
      let perNode = c.perNode;
      let workers = c.workers;
      let wrong;
      if (kind === 'overhead') { container = c.execMiB; wrong = 1; }
      const byMem = Math.floor(c.yarnMiB / container);
      if (kind === 'min') { perNode = Math.max(byMem, c.byCores); wrong = 3; } else perNode = Math.min(byMem, c.byCores);
      if (kind === 'primary') { workers = c.workers + 1; wrong = 4; }
      const slots = perNode * workers;
      if (slots === c.slots) continue;
      if (kind === 'overhead' && byMem === c.byMem) continue;
      if (kind === 'min' && byMem === c.byCores) continue;
      const steps = [
        'Each m5.xlarge worker offers $12288$ MiB to YARN and has $4$ vCPU.',
        'Container $= ' + c.execMiB + (kind === 'overhead' ? '' : ' + ' + round(c.overheadMiB, 1)) + ' = ' + round(container, 1) + '$ MiB.',
        'By memory: $\\lfloor 12288 / ' + round(container, 1) + ' \\rfloor = ' + byMem + '$; by vCPU: $\\lfloor 4 / ' + execCores + ' \\rfloor = ' + c.byCores + '$.',
        'Executors per node $= ' + (kind === 'min' ? '\\max' : '\\min') + '(' + byMem + ', ' + c.byCores + ') = ' + perNode + '$.',
        'Nodes running executors: ' + (kind === 'primary' ? '$1 + ' + coreCount + ' = ' + workers + '$ (primary and core)' : '$' + workers + '$ core nodes') + '.',
        'Executors on the cluster $= ' + perNode + ' \\times ' + workers + ' = ' + slots + '$.',
      ];
      const fix = kind === 'overhead' ? c.containerMiB : kind === 'min' ? c.perNode : c.workers;
      return { vars: { steps, wrong, fix, coreCount, execCores, execMemGiB, correctSlots: c.slots, kind } };
    }
  }

  // Level-3 case: plan the lab cluster (executors, cost, who reads S3).
  function caseQ({ rng }) {
    const cap = capacityQ({ rng, difficulty: 2 }).vars;
    const hours = rng.pick([2, 3, 4]);
    const c = clusterCost({ instanceType: cap.instanceType, nodes: cap.nodes, hours });
    return { vars: { ...cap, hours, total: c.total, perNodeHour: c.perNodeHour, wrongNoEmr: cap.nodes * hours * c.ec2Rate,
      wrongNoPrimary: cap.workers * hours * c.perNodeHour } };
  }

  // ================================================================== MOCK EXAM (exam.yaml)
  // One seed → one scenario: every exam generator calls examData(rng) FIRST, then may use rng further.
  function fnv(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16);
  }
  const EXAM_REQUESTS = [
    ['s3:GetObject', 'results/part-00000.csv'],
    ['s3:ListBucket', ''],
    ['s3:PutObject', 'results/notes.txt'],
    ['s3:DeleteObject', 'results/part-00000.csv'],
  ];
  const REQ_TEXT = ['download `results/part-00000.csv`', 'list the bucket', 'upload `results/notes.txt`', 'delete `results/part-00000.csv`'];
  // reason index: 0 a Deny matches · 1 both sides allow · 2 only one side allows · 3 neither side allows
  function reasonIdx(r) {
    if (r.explicitDeny) return 0;
    if (r.allowed) return 1;
    return r.identityAllow || r.resourceAllow ? 2 : 3;
  }

  const ID_POOL = [['s3:Get*', 's3:List*'], ['s3:GetObject'], ['s3:*'], ['s3:GetObject', 's3:PutObject'], ['s3:List*'], ['s3:*Object'], ['s3:Put*', 's3:List*']];
  const GRANT_POOL = [['s3:GetObject'], ['s3:GetObject', 's3:ListBucket'], ['s3:GetObject', 's3:PutObject'], ['s3:*Object'],
    ['s3:ListBucket'], ['s3:*Object', 's3:ListBucket'], ['s3:PutObject'], ['s3:PutObject', 's3:ListBucket']];
  // The partner's identity policy, the bucket policy, and the decisions on the four requests.
  function buildShare(bucket, partnerArn, idActions, grant, guard) {
    const polIdentity = [{ name: 'partner-identity', kind: 'identity', statements: [{ Sid: 'PartnerS3', Effect: 'Allow', Action: idActions, Resource: '*' }] }];
    const st = [{ Sid: 'PartnerReads', Effect: 'Allow', Principal: { AWS: partnerArn }, Action: grant,
      Resource: grant.includes('s3:ListBucket') ? ['arn:aws:s3:::' + bucket, 'arn:aws:s3:::' + bucket + '/*'] : 'arn:aws:s3:::' + bucket + '/*' }];
    if (guard) st.push({ Sid: 'NobodyDeletes', Effect: 'Deny', Principal: '*', Action: 's3:DeleteObject', Resource: 'arn:aws:s3:::' + bucket + '/*' });
    const polBucket = [{ name: 'bucket-policy', kind: 'resource', statements: st }];
    const evals = EXAM_REQUESTS.map(([action, key]) => evaluatePolicy({ policies: [...polIdentity, ...polBucket],
      request: { principal: { AWS: partnerArn }, principalAccount: OTHER, resourceAccount: ACCT, action,
        resource: 'arn:aws:s3:::' + bucket + (key ? '/' + key : '') } }));
    return { polIdentity, polBucket, evals };
  }
  // Constant lookup, computed once: pattern "odd request index:only-allowed?" → policy pairs giving exactly one
  // allowed or exactly one denied request (so the pick-one item has a unique answer). Names don't change outcomes.
  const SHARE_TABLE = (() => {
    const t = {};
    for (let i = 0; i < ID_POOL.length; i++) for (let g = 0; g < GRANT_POOL.length; g++) for (const guard of [false, true]) {
      const { evals } = buildShare('b', 'arn:aws:iam::' + OTHER + ':user/p', ID_POOL[i], GRANT_POOL[g], guard);
      const n = evals.filter((r) => r.allowed).length;
      if (n !== 1 && n !== 3) continue;
      const key = evals.findIndex((r) => r.allowed === (n === 1)) + ':' + (n === 1);
      (t[key] = t[key] || []).push([i, g, guard]);
    }
    return t;
  })();

  function examData(rng) {
    const instanceType = rng.pick(['m5.xlarge', 'm5.2xlarge']);
    let cap;
    let execCores;
    let execMemGiB;
    let coreCount;
    let taskCount;
    for (;;) {
      execCores = rng.pick([1, 2, 3, 4]);
      execMemGiB = rng.pick([2, 3, 4, 5, 6]);
      coreCount = rng.int(3, 6);
      taskCount = rng.int(0, 2);
      cap = capacity({ instanceType, coreCount, taskCount, execCores, execMemGiB });
      if (cap.perNode >= 1 && cap.byMem !== cap.byCores && execCores <= cap.vcpu) break;
    }
    const hours = rng.pick([2, 3, 4, 5, 6]);
    const idleTimeoutMin = rng.pick([30, 60, 120]);
    const forgotHours = rng.pick([8, 10, 12, 14]);
    const cost = clusterCost({ instanceType, nodes: cap.nodes, hours });
    const idle = idleSaving({ instanceType, nodes: cap.nodes, workHours: hours, idleTimeoutMin, forgotHours });

    // the cross-account share
    const bucket = rng.pick(['demo-nightly-results', 'demo-ride-metrics', 'demo-sales-output']);
    const partner = rng.pick(['auditor', 'analyst', 'reviewer']);
    const partnerArn = 'arn:aws:iam::' + OTHER + ':user/' + partner;
    // pick an outcome pattern (which request is the odd one out), then a policy pair that produces it
    const patterns = Object.keys(SHARE_TABLE).sort();
    const [ia, ig, guard] = rng.pick(SHARE_TABLE[rng.pick(patterns)]);
    const { polIdentity, polBucket, evals } = buildShare(bucket, partnerArn, ID_POOL[ia], GRANT_POOL[ig], guard);
    let target;
    // the request the two-tier part asks about: draw the kind of verdict first, then a request (not the odd one) with it
    {
      const want = rng.int(0, 2);
      const others = [0, 1, 2, 3].filter((i) => !(evals[i].allowed === (evals.filter((r) => r.allowed).length === 1)));
      const withWant = others.filter((i) => evals[i].decisionIndex === want);
      target = withWant.length ? rng.pick(withWant) : rng.pick(others);
    }
    const policyJson = (p) => JSON.stringify({ Version: '2012-10-17', Statement: p[0].statements }, null, 2);

    // the trust check: EMR for this account, EMR for another account, or the wrong service
    const trustCase = rng.int(0, 2);
    const trustService = trustCase === 2 ? 'ec2.amazonaws.com' : 'elasticmapreduce.amazonaws.com';
    const trustAccount = trustCase === 1 ? OTHER : ACCT;
    const trustPolicy = [{ name: 'studio-role-trust', kind: 'resource', statements: [{ Sid: 'TrustEMR', Effect: 'Allow',
      Principal: { Service: 'elasticmapreduce.amazonaws.com' }, Action: 'sts:AssumeRole',
      Condition: { StringEquals: { 'aws:SourceAccount': ACCT }, ArnLike: { 'aws:SourceArn': 'arn:aws:elasticmapreduce:us-east-1:' + ACCT + ':*' } } }] }];
    const trust = checkRequest({ policies: trustPolicy, action: 'sts:AssumeRole', resource: 'arn:aws:iam::' + ACCT + ':role/studio-service-role',
      service: trustService, sourceAccount: trustAccount });

    // the nightly steps
    const nSteps = rng.int(3, 6);
    const failAt = rng.int(1, nSteps - 1);
    const actionOnFailure = rng.pick(AOF);
    const steps = stepRun({ nSteps, failAt, actionOnFailure });

    const key = { instanceType, execCores, execMemGiB, coreCount, taskCount, hours, idleTimeoutMin, forgotHours, bucket, partner,
      pi: polIdentity[0].statements, pb: polBucket[0].statements, target, trustCase, nSteps, failAt, actionOnFailure };
    return { instanceType, execCores, execMemGiB, coreCount, taskCount, cap, hours, idleTimeoutMin, forgotHours, cost, idle,
      bucket, partner, partnerArn, identityJson: policyJson(polIdentity), bucketJson: policyJson(polBucket), evals, target,
      trustService, trustAccount, trust, trustCase, nSteps, failAt, actionOnFailure, steps, storyKey: fnv(JSON.stringify(key)) };
  }

  // The story and every case/identification item: one generator, all answers from the fns above.
  function examQ({ rng }) {
    const d = examData(rng);
    const c = d.cap;
    const t = d.evals[d.target];
    const allowedList = d.evals.map((r, i) => (r.allowed ? REQ_TEXT[i] : null)).filter(Boolean).join('; ');
    return {
      vars: {
        storyKey: d.storyKey,
        instanceType: d.instanceType, coreCount: d.coreCount, taskCount: d.taskCount, nodes: c.nodes, workers: c.workers,
        vcpu: c.vcpu, yarnMiB: c.yarnMiB, execCores: d.execCores, execMemGiB: d.execMemGiB, execMiB: c.execMiB,
        overheadMiB: c.overheadMiB, containerMiB: c.containerMiB, byMem: c.byMem, byCores: c.byCores, perNode: c.perNode,
        limitedBy: c.limitedBy, slots: c.slots,
        wrongNoOverheadContainer: c.execMiB, wrongLarger: Math.max(c.byMem, c.byCores), wrongWithPrimary: c.perNode * (c.workers + 1),
        hours: d.hours, ec2Rate: d.cost.ec2Rate, emrRate: d.cost.emrRate, perNodeHour: d.cost.perNodeHour, nodeHours: d.cost.nodeHours,
        total: d.cost.total, wrongNoEmr: d.cost.ec2Cost, wrongNoPrimaryCost: c.workers * d.hours * d.cost.perNodeHour,
        idleTimeoutMin: d.idleTimeoutMin, timeoutSeconds: d.idleTimeoutMin * 60, forgotHours: d.forgotHours,
        withAuto: d.idle.withAuto, withoutAuto: d.idle.withoutAuto, saving: d.idle.saving,
        wrongSavingNoTimeout: c.nodes * d.forgotHours * d.cost.perNodeHour, wrongSavingOneNode: d.idle.saving / c.nodes,
        bucket: d.bucket, partner: d.partner, partnerArn: d.partnerArn, identityJson: d.identityJson, bucketJson: d.bucketJson,
        nAllowed: d.evals.filter((r) => r.allowed).length, allowedList: allowedList || 'none',
        wrongBucketOnly: d.evals.filter((r) => r.resourceAllow && !r.explicitDeny).length,
        tgtText: REQ_TEXT[d.target], tgtDecIdx: t.decisionIndex, tgtDecText: t.decisionText, tgtReasonIdx: reasonIdx(t), tgtReason: t.reason,
        trustService: d.trustService, trustAccount: d.trustAccount, trustIdx: d.trust.allowed ? 0 : 1,
        trustReasonIdx: d.trustCase, trustText: d.trust.decisionText,
        nSteps: d.nSteps, failAt: d.failAt, actionOnFailure: d.actionOnFailure, completed: d.steps.completed, cancelled: d.steps.cancelled,
        clusterState: d.steps.clusterState, clusterIdx: d.steps.terminated ? 1 : 0, afterFail: d.nSteps - d.failAt,
        wrongCountFailed: d.steps.completed + 1,
        wrongAllAfter: d.actionOnFailure === 'CONTINUE' ? d.failAt - 1 : d.nSteps - 1,
      },
    };
  }

  // Which request is allowed? Options are the four requests; exactly one allowed one is the answer.
  function examPolicyPickQ({ rng }) {
    const d = examData(rng);
    const nAllowed = d.evals.filter((r) => r.allowed).length;
    const ask = nAllowed === 1 ? 'allowed' : 'denied'; // examData guarantees exactly one of the kind asked
    const ans = d.evals.findIndex((r) => (ask === 'allowed' ? r.allowed : !r.allowed));
    return {
      vars: { storyKey: d.storyKey, bucket: d.bucket, partner: d.partner, identityJson: d.identityJson, bucketJson: d.bucketJson,
        askWord: ask === 'allowed' ? '**allowed**' : '**denied**', oddOne: ask === 'allowed' ? 'the only allowed one' : 'the only denied one',
        answerText: REQ_TEXT[ans], why: d.evals[ans].reason },
      options: REQ_TEXT.map((x) => x.charAt(0).toUpperCase() + x.slice(1)),
      answer: ans,
    };
  }

  // Who acts? One step of the team's day; options are the four identities.
  const ROLE_SCENES = [
    ['A teammate presses **Create cluster** in the console', 0],
    ['EMR starts the core nodes as EC2 instances', 1],
    ['EMR shuts every node down when the cluster is terminated', 1],
    ['The nightly Spark job on a core node reads its input from S3', 2],
    ['The nightly job writes its results to the team bucket', 2],
    ['EMR Studio saves a Workspace notebook to the Studio bucket', 3],
  ];
  function examRoleQ({ rng }) {
    const d = examData(rng);
    const [scene, ans] = rng.pick(ROLE_SCENES);
    return { vars: { storyKey: d.storyKey, scene, roleName: ['your IAM user\'s policy', 'the EMR service role', 'the EC2 instance profile', 'the Studio service role'][ans] }, answer: ans };
  }

  return {
    fns: { evaluatePolicy, checkRequest, studioAccess, parseArn, capacity, capacitySheetLabeled, instanceTable, instanceSpec, clusterCost, idleSaving, stepRun, stepArgs, consoleForm, subnetCheck },
    generators: { capacityQ, costQ, billedQ, stepQ, policyQ, arnQ, capErrQ, caseQ, examQ, examPolicyPickQ, examRoleQ },
  };
}
