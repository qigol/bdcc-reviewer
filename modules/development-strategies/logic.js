export default function register() {
  // Key-terms lookup (the placeholder Math & Code section of this conceptual module).
  const TERMS = {
    "make-or-buy-decision": {
      "name": "Make or buy decision",
      "meaning": "The choice between developing software in-house and purchasing a commercial package."
    },
    "value-added-reseller": {
      "name": "Value-added reseller",
      "meaning": "A firm that enhances a commercial package by adding custom features and configuring it for a particular industry."
    },
    "offshoring": {
      "name": "Offshoring",
      "meaning": "Relocating IT development, support and operations to countries other than where the business operates, mainly to cut costs."
    },
    "software-as-a-service": {
      "name": "Software as a service",
      "meaning": "Software rented as a service rather than bought as a product; the vendor installs, configures and maintains it."
    },
    "benchmarking": {
      "name": "Benchmarking",
      "meaning": "An evaluation tool that measures a package's performance by timing how it processes a specific number of transactions."
    }
  };

  // Roles: r (the Readout in the live example).
  function termLookup({ term }) {
    const hit = TERMS[term] || { name: 'Unknown term', meaning: 'Not in this lookup' };
    const vars = { term, name: hit.name, meaning: hit.meaning };
    return {
      name: hit.name, meaning: hit.meaning,
      trace: [
        { label: 'Look up "{=name}".', code: 'lookup', math: 'lookup', vars,
          ops: [{ role: 'r', cmd: 'clear' }, { role: 'r', cmd: 'highlight', args: { sel: 'item:0', tone: 'accent' } }] },
        { label: '{=name}: {=meaning}', code: 'answer', math: 'answer', vars,
          ops: [{ role: 'r', cmd: 'highlight', args: { sel: 'item:1', tone: 'good' } }] },
      ],
    };
  }

  const pretty = (c) => String(c).replace(/-/g, ' ');

  // Unweighted evaluation model: each vendor's total points is the plain sum of its category ratings.
  // scores: matrix payload {rows: vendor labels, cols: categories, values: ratings}; vendor: the row to walk.
  // Roles: m (the ratings Matrix).
  function evalTotals({ scores, vendor }) {
    const rows = scores.rows, cols = scores.cols, values = scores.values;
    const totals = values.map((r) => r.reduce((a, b) => a + b, 0));
    let bi = 0;
    for (let i = 1; i < totals.length; i++) if (totals[i] > totals[bi]) bi = i;
    const vi = Math.max(0, rows.indexOf(vendor));
    const v = rows[vi];
    const trace = [];
    let total = 0;
    trace.push({
      label: 'Start Vendor {=v} at $T = 0$.', code: 'start', math: 'start', vars: { v, total: 0 },
      ops: [{ role: 'm', cmd: 'clear' }, { role: 'm', cmd: 'highlight', args: { sel: 'row:' + v, tone: 'accent' } }],
    });
    cols.forEach((c, j) => {
      const s = values[vi][j];
      const before = total;
      total += s;
      trace.push({
        label: pretty(c) + ': $' + before + ' + ' + s + ' = ' + total + '$.', code: 'add', math: 'add',
        vars: { v, category: pretty(c), score: s, total },
        ops: [{ role: 'm', cmd: 'highlight', args: { sel: 'cell:' + v + ',' + c, tone: 'accent' } }],
      });
    });
    trace.push({
      label: 'Totals: ' + rows.map((r, i) => r + ' = ' + totals[i]).join(', ') + '. Most points: Vendor ' + rows[bi] + '.',
      code: 'best', math: 'best', vars: { best: rows[bi], bestTotal: totals[bi] },
      ops: [{ role: 'm', cmd: 'highlight', args: { sel: 'row:' + rows[bi], tone: 'good' } }],
    });
    return {
      totals, vendor: v, vendorTotal: totals[vi], vendorLabel: 'Vendor ' + v,
      best: rows[bi], bestLabel: 'Vendor ' + rows[bi], bestIdx: bi, bestTotal: totals[bi], trace,
    };
  }

  // Quiz: a fresh unweighted model with three vendors and four categories, ratings 1 to 10, one clear winner.
  function evalQ({ rng }) {
    const rows = ['A', 'B', 'C'];
    const cols = ['Price', 'Completion-date', 'Layout-design', 'References'];
    for (let tries = 0; tries < 500; tries++) {
      const values = rows.map(() => cols.map(() => rng.int(1, 10)));
      const ask = rng.int(0, 2);
      const r = evalTotals({ scores: { rows, cols, values }, vendor: rows[ask] });
      const sorted = r.totals.slice().sort((a, b) => b - a);
      if (sorted[0] === sorted[1]) continue;
      // The vendor with the best price rating must not be the winner, so "pick the cheapest" is a real mistake.
      let pi = 0;
      for (let i = 1; i < 3; i++) if (values[i][0] > values[pi][0]) pi = i;
      if (pi === r.bestIdx || values.filter((x) => x[0] === values[pi][0]).length > 1) continue;
      const askTotal = r.vendorTotal;
      return {
        vars: {
          scores: { rows, cols, values },
          askLabel: r.vendorLabel,
          askSum: values[ask].join(' + '),
          askTotal,
          forgotLast: askTotal - values[ask][3],
          avgScore: askTotal / 4,
          tA: r.totals[0], tB: r.totals[1], tC: r.totals[2],
          winnerIdx: r.bestIdx,
          winnerLabel: r.bestLabel,
          winnerTotal: r.bestTotal,
          priceLabel: 'Vendor ' + rows[pi],
        },
      };
    }
    throw new Error('evalQ: no draw');
  }

  return {
    fns: { termLookup, evalTotals },
    generators: { evalQ },
  };
}
