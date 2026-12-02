export default function register() {
  // Placeholder Terms section (key-terms lookup): this module is conceptual.
  const TERMS = {
    'range-check': {
      name: 'Range check',
      meaning: 'A validation rule that verifies a data item falls between a specified minimum and maximum value.',
    },
    'reasonableness-check': {
      name: 'Reasonableness check',
      meaning: 'A validation rule that flags values that are questionable but not necessarily wrong.',
    },
    'detail-report': {
      name: 'Detail report',
      meaning: 'A report that produces one or more lines of output for each record processed.',
    },
    'exception-report': {
      name: 'Exception report',
      meaning: 'A report that displays only those records that meet specific conditions.',
    },
    'diskless-workstation': {
      name: 'Diskless workstation',
      meaning: 'A network terminal that supports a full-featured user interface but limits the printing or copying of data.',
    },
  };

  // Trace roles: r (the Readout in the live example).
  function termLookup({ term }) {
    const hit = TERMS[term] || { name: 'Unknown term', meaning: 'Not in this lookup' };
    const vars = { term, name: hit.name, meaning: hit.meaning };
    return {
      name: hit.name,
      meaning: hit.meaning,
      trace: [
        { label: 'Look up "{=name}".', code: 'lookup', math: 'lookup', vars,
          ops: [{ role: 'r', cmd: 'clear' }, { role: 'r', cmd: 'highlight', args: { sel: 'item:0', tone: 'accent' } }] },
        { label: '{=name}: {=meaning}', code: 'answer', math: 'answer', vars,
          ops: [{ role: 'r', cmd: 'highlight', args: { sel: 'item:1', tone: 'good' } }] },
      ],
    };
  }

  return {
    fns: { termLookup },
    generators: {},
  };
}
