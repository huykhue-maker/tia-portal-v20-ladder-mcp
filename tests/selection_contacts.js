'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  const step = (x, q, en = true) => ({
    run: 1, set: { '#En': en, ...(x === undefined ? {} : { '#X': x }) }, expect: { '#Q': q },
  });
  for (const portalVersion of ['16', '20']) {
    function check(type, gate, steps, invalid = [], strictSymbols = true) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type }],
          Static: [{ name: 'M', type: 'Bool' }], Output: [{ name: 'Q', type: 'Int' }] },
        networks: [{ dsl: 'NO(#En) => SEL(' + gate + ', 10, 20, #Q, Int)' }],
      });
      const init = { '#M': false, '#Q': 77 };
      const cases = [{ name: 'valid', steps, init },
        ...invalid.map((s, i) => ({ name: gate + ' ' + i, steps: [s], init }))];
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
          assert.match(r.message, /invalid SEL gate G/);
          rejected++;
        }
      }
    }
    for (const [gate, on, off] of [
      ['NO(#X)', 20, 10], ['NC(#X)', 10, 20],
      ['NO(#En) & (NC(#En) | NO(#X))', 20, 10],
      // Even if the other branch decides the result, check all contacts.
      ['NO(#En) | NC(#X)', 20, 20], ['NC(#En) & NO(#X)', 10, 10],
    ]) {
      check('Real', gate, [step(1.5, 77, false)], [1.5, -1, 2, 1, 0].map(x => step(x, x ? on : off)));
      check('Bool', gate, [step(false, off), step(true, on), step(0, off), step(1, on)], [step(undefined, off)]);
    }
    check('Word', 'NO(#X.%X1)', [step(1, 10), step(2, 20)], [step(undefined, 10)]);
    check('Int', 'NO(#En) & GT(#X, 1, Int)', [step(1, 10), step(2, 20)]);
    check('Real', 'NO(#X)', [step(1.5, 20), step(0, 10)], [], false);
    // A literal cannot store the preceding scan's state.
    for (const gate of ['RTRIG(FALSE)', 'FTRIG(TRUE)', 'PCONTACT(#En, FALSE)', 'NCONTACT(#En, TRUE)']) {
      const pulse = gate.startsWith('R') || gate.startsWith('P');
      check('Bool', gate, [step(true, 77, false)], [{ ...step(true, pulse ? 20 : 10), run: 2 }]);
    }
    for (const [fn, on] of [['RTRIG', 20], ['FTRIG', 10]]) {
      check('Int', fn + '(#X)', [step(0, 77, false)], [step(0, on)]);
      check('Bool', fn + '(#X)', [step(false, on), step(undefined, 10)]);
    }
    for (const [fn, on] of [['PCONTACT', 20], ['NCONTACT', 10]]) {
      check('Int', fn + '(#En, #X)', [step(0, 77, false)], [step(0, on)]);
      check('Real', fn + '(#X, #M)', [step(1.5, 77, false)], [step(1.5, on)]);
      check('Bool', fn + '(#X, #M)', [step(true, on), step(true, 10), step(false, 30 - on)]);
    }
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 82, accepted: 0, controls: 54 });
}
if (require.main === module) test();
module.exports = test;
