export default function register() {
  // Placeholder Terms section (key-terms lookup): this module is conceptual.
  const TERMS = {
    "corrective-maintenance": {
      "name": "Corrective maintenance",
      "meaning": "Maintenance performed to fix errors in a system."
    },
    "adaptive-maintenance": {
      "name": "Adaptive maintenance",
      "meaning": "Maintenance that adds new capabilities and enhancements to a system."
    },
    "perfective-maintenance": {
      "name": "Perfective maintenance",
      "meaning": "Maintenance that improves a system's efficiency."
    },
    "preventative-maintenance": {
      "name": "Preventative maintenance",
      "meaning": "Maintenance that reduces the possibility of future system failure."
    },
    "configuration-management": {
      "name": "Configuration management",
      "meaning": "A process for controlling changes in system requirements during software development, vital when versions run in different environments."
    }
  };
  // Roles: r = the Readout in the live example.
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

  return {
    fns: { termLookup },
    generators: {},
  };
}
