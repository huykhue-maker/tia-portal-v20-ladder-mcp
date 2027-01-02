'use strict';

const D = require('./dsl');
const O = require('./operand');

// One last write and at most two successful observations per selected output.
// A retained bit can be checked later. An assignment by the test is not a LAD write.
class OutputEvidence {
  constructor(required, block) {
    if (!block.resolveType) throw new Error('requireOutputs needs strictSymbols: true');
    if (!required || typeof required !== 'object' || Array.isArray(required) || !Object.keys(required).length) {
      throw new Error('requireOutputs needs a non-empty map of local Bool outputs to state lists');
    }
    this.outputs = new Map();
    for (const [key, values] of Object.entries(required)) {
      const op = D.parseOperandString(key);
      if (op.k !== 'local' || op.path.length !== 1 || op.idx || op.slice || O.text(op) !== key ||
          !block.outputs.includes(op.path[0]) || !/^bool$/i.test(block.resolveType(op))) {
        throw new Error('requireOutputs needs a canonical scalar Bool output of ' + block.name + ': ' + key);
      }
      if (!Array.isArray(values) || !values.length || values.length > 2 ||
          !values.every(v => typeof v === 'boolean') || new Set(values).size !== values.length) {
        throw new Error('requireOutputs ' + key + ' needs [false], [true] or both states once');
      }
      this.outputs.set(key, { states: new Map(values.map(value => [value, null])) });
    }
  }

  write(key, site, scan) {
    const output = this.outputs.get(key);
    if (!output) return;
    if (!site) throw new Error('Do not set required output ' + key + ' in init or set');
    output.site = site;
    output.scan = scan;
  }

  observe(key, actual, step, scan) {
    const output = this.outputs.get(key);
    if (!output?.site || (typeof actual !== 'boolean' && actual !== 0 && actual !== 1)) return;
    const value = Boolean(actual);
    if (output.states.get(value) === null) {
      output.states.set(value, { step, scan, lastWrite: { ...output.site, scan: output.scan } });
    }
  }

  finish() {
    const rows = [];
    for (const [key, output] of this.outputs) {
      for (const [value, witness] of output.states) rows.push({ key, value, witness });
    }
    return rows;
  }
}

module.exports = { OutputEvidence };
