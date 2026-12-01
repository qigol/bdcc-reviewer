export default function register() {
  // Placeholder workbench section (key-terms lookup): this module is conceptual.
  const TERMS = {
    "primary-key": {
      "name": "Primary key",
      "meaning": "A field or fields that uniquely and minimally identifies a member of an entity and cannot contain null values."
    },
    "foreign-key": {
      "name": "Foreign key",
      "meaning": "A field in one table that must match a primary key value in another table for a relationship between them to exist."
    },
    "first-normal-form": {
      "name": "First normal form",
      "meaning": "The stage a table design reaches when it no longer contains any repeating group."
    },
    "data-warehouse": {
      "name": "Data warehouse",
      "meaning": "An integrated collection of data that can include seemingly unrelated information, no matter where it is stored in the company."
    },
    "cipher-code": {
      "name": "Cipher code",
      "meaning": "A code that uses a keyword to encode a number, such as hiding a store's cost on a price tag."
    }
  };
  // Roles: r (the live Readout).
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
