export default function register() {
  // Placeholder Terms section (key-terms lookup): this module is conceptual.
  // Trace roles: r (the Readout in the section's live example).
  const TERMS = {
    "system-architecture": {
      "name": "System architecture",
      "meaning": "The translation of a system's logical design into a physical structure of hardware, software, data, network support, processing methods and security."
    },
    "thin-client": {
      "name": "Thin client",
      "meaning": "A design that keeps all or most of the processing logic on the server, which can cause network latency."
    },
    "knee-of-the-curve": {
      "name": "Knee of the curve",
      "meaning": "The point near a system's capacity where its response time to requests starts increasing significantly."
    },
    "star-network": {
      "name": "Star network",
      "meaning": "A network built around one central device that manages it and acts as the conduit for all network traffic."
    },
    "extended-service-set": {
      "name": "Extended Service Set (ESS)",
      "meaning": "A wireless topology of several linked coverage areas, so a user can roam from one to another seamlessly."
    }
  };
  function termLookup({ term }) {
    const hit = TERMS[term] || { name: 'Unknown term', meaning: 'Not in this lookup' };
    const vars = { term, name: hit.name, meaning: hit.meaning };
    return {
      name: hit.name, meaning: hit.meaning,
      trace: [
        { label: 'Look up "{=name}".', code: 'lookup', math: 'lookup', vars,
          ops: [{ role: 'r', cmd: 'clear' }, { role: 'r', cmd: 'highlight', args: { sel: 'item:0', tone: 'accent' } }] },
        { label: '{=name}: its meaning.', code: 'answer', math: 'answer', vars,
          ops: [{ role: 'r', cmd: 'highlight', args: { sel: 'item:1', tone: 'good' } }] },
      ],
    };
  }

  return {
    fns: { termLookup },
    generators: {},
  };
}
