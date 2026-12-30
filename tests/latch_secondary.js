'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const fn of ['SR', 'RS']) {
    const pin = fn === 'SR' ? 'R1' : 'S1';
    // The secondary pin wins if both are true, even after a retained scan.
    const primary = fn === 'SR', secondary = !primary;
    const step = (en, x, q) => ({
      run: 1, set: { '#En': en, ...(x === undefined ? {} : { '#X': x }) },
      expect: { '#Q': q, '#Bit': q },
    });
    function check(type, expr, valid, invalid = [], strictSymbols = true) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type }],
          Static: [{ name: 'Bit', type: 'Bool' }, { name: 'M', type: 'Bool' }],
          Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => ' + fn + '(#Bit, ' + pin + '=' + expr + ', Q=#Q)' }],
      });
      const init = { '#Bit': false, '#M': false };
      const cases = invalid.map((s, i) => ({ name: expr + ' ' + i, init, steps: [s] }));
      if (valid) cases.push({ name: 'valid', init, steps: valid });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const r of results) {
        if (r.name === 'valid') {
          assert.equal(r.status, 'passed', JSON.stringify(r));
          controls++;
        } else if (r.status === 'passed') accepted++;
        else {
          assert.equal(r.status, 'error', JSON.stringify(r));
          assert.ok(r.message.includes('invalid ' + fn + ' ' + pin + ':'), r.message);
          rejected++;
        }
      }
    }
    for (const expr of ['#X', 'NO(#X)', 'NC(#En) & NO(#X) | NO(#X)']) {
      const scans = [step(false, true, secondary), step(false, false, secondary),
        step(true, 0, primary), step(false, 0, primary), step(true, 1, secondary)];
      check('Bool', expr, scans, [step(false, undefined, false)]);
      const invalid = [];
      for (const en of [true, false]) for (const x of [1.5, -1, 2, 0, 1]) {
        invalid.push(step(en, x, x ? secondary : en && primary));
      }
      check('Real', expr, null, invalid);
      check('Real', expr, [step(false, 1.5, secondary), step(true, 0, primary)], [], false);
    }
    check('Bool', 'NC(#X)', [step(false, false, secondary), step(true, true, primary)]);
    check('Word', '#X.%X1', [step(false, 2, secondary), step(true, 1, primary)], [step(true, undefined, primary)]);
    check('Int', 'GT(#X, 1, Int)', [step(true, 2, secondary), step(true, 1, primary)]);
    check('Bool', 'PCONTACT(#X, #M)', [step(true, true, secondary), step(true, true, primary),
      step(true, false, primary), step(false, true, secondary)]);
    for (const literal of ['0', '1', 'TRUE', 'FALSE']) {
      check('Bool', literal, [step(true, true, ['1', 'TRUE'].includes(literal) ? secondary : primary)]);
    }
    for (const literal of ['2', '-1', '1.5']) check('Bool', literal, null, [step(true, true, primary)]);
    check('Bool', 'RTRIG(FALSE)', null, [step(true, true, secondary)]);
    check('Real', 'PCONTACT(#X, #M)', null, [step(false, 1.5, secondary)]);
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 156, accepted: 0, controls: 56 });
}

if (require.main === module) test();
module.exports = test;
