'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  function step(g, q, en = true) {
    const set = { '#En': en };
    if (g !== undefined) set['#G'] = g;
    return { run: 1, set, expect: { '#Q': q } };
  }
  for (const portalVersion of ['16', '20']) {
    function check(type, gate, cases, strictSymbols = true) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type }],
          Output: [{ name: 'Q', type: 'Int' }] },
        networks: [{ dsl: 'NO(#En) => SEL(' + gate + ', 10, 20, #Q, Int)' }],
      });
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
    for (const [type, values] of [['Real', [1.5, -1, 2, 0, 1]], ['LReal', [0.5, 0, 1]],
      ['Int', [-1, 0, 1, 2]], ['String', ['1', '0', 'text']]]) {
      check(type, '#G', [
        { name: 'valid', steps: [step(values[0], 77, false)], init: { '#Q': 77 } },
        ...values.map(g => ({ name: type + ' ' + g, steps: [step(g, Number(g) ? 20 : 10)] })),
      ]);
    }
    for (const gate of ['2', '-1', '1.5']) check('Bool', gate, [
      { name: 'valid', steps: [step(false, 77, false)], init: { '#Q': 77 } },
      { name: gate, steps: [step(false, 10)] },
    ]);
    for (const gate of ['0', '1', 'TRUE', 'FALSE']) check('Bool', gate, [
      { name: 'valid', steps: [step(true, gate === '1' || gate === 'TRUE' ? 20 : 10)] },
    ]);
    check('Bool', '#G', [
      { name: 'valid', steps: [step(false, 10), step(true, 20), step(false, 20, false), step(0, 10), step(1, 20)] },
      { name: 'uninitialized', steps: [step(undefined, 10)] },
    ]);
    check('Bool', 'NO(#G) & NO(#En)', [{ name: 'valid', steps: [step(false, 10), step(true, 20)] }]);
    check('Word', '#G.%X1', [
      { name: 'valid', steps: [step(undefined, 77, false), step(1, 10), step(2, 20)], init: { '#Q': 77 } },
      { name: 'uninitialized base', steps: [step(undefined, 10)] },
    ]);
    check('Int', 'GT(#G, 1, Int)', [{ name: 'valid', steps: [step(1, 10), step(2, 20)] }]);
    check('Real', '#G', [{ name: 'valid', steps: [step(0, 10), step(1.5, 20)] }], false);
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 40, accepted: 0, controls: 32 });
}
if (require.main === module) test();
module.exports = test;
