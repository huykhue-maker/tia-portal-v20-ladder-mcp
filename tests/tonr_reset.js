'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) {
    function check(type, reset, sequences, valid, strictSymbols = true) {
      const { xml } = createBlockXml({ name: 'Hold', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type }],
          Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => TONR(#T, PT=T#100ms' + (reset ? ', R=' + reset : '') + ') => COIL(#Q)' }],
      });
      const cases = sequences.map((steps, i) => ({ name: 'reset ' + i, scanMs: 50, steps }));
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Hold.xml', xml }] },
        manifest: { strictSymbols, entry: 'Hold', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        if (valid) {
          assert.equal(result.status, 'passed', JSON.stringify({ type, reset, result }));
          controls++;
        } else if (result.status === 'passed') accepted++;
        else {
          assert.equal(result.status, 'error', JSON.stringify(result));
          assert.match(result.message, /invalid TONR R: expected an initialized Bool/);
          rejected++;
        }
      }
    }
    const step = (en, x, q, run = 1) => ({
      run, set: { '#En': en, ...(x === undefined ? {} : { '#X': x }) }, expect: { '#Q': q },
    });
    // Reach Q, then vary both pins. R must still be evaluated while IN is low.
    const holds = (low, high) => [false, true].flatMap(en => [false, true].map(clear => [
      step(true, low, true, 3), step(en, clear ? high : low, !clear),
    ]));
    for (const type of ['Real', 'Int', 'String']) {
      check(type, '#X', type === 'String' ? holds('0', '1') : holds(0, 1), false);
    }
    check('Word', '#X.%B0', holds(0, 1), false);
    for (const [type, reset] of [['Bool', '#X'], ['Word', '#X.%X1'], ['Bool', 'NO(#En) | NO(#X)']]) {
      check(type, reset, [false, true].map(en => [step(en, undefined, false)]), false);
    }
    check('Bool', '#X', holds(false, true), true);
    check('Bool', 'NO(#X)', holds(0, 1), true);
    check('Word', '#X.%X1', holds(1, 3), true);
    check('Int', '#X.%X15', holds(1, -32767), true);
    for (const reset of ['', 'FALSE', 'TRUE']) {
      check('Bool', reset, [[step(true, undefined, reset !== 'TRUE', 3)]], true);
    }
    check('Real', '#X', holds(0, 1), true, false);
  }
  if (require.main === module) console.log({ rejected, accepted, controls });
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 44, accepted: 0, controls: 46 });
}
if (require.main === module) test();
module.exports = test;
