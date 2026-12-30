'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const fn of ['PCONTACT', 'NCONTACT', 'RTRIG', 'FTRIG']) {
    const rising = fn === 'PCONTACT' || fn === 'RTRIG';
    function check(type, operand, cases, valid, strictSymbols = true, prefix = '') {
      const expr = fn.endsWith('CONTACT') ? fn + '(#En, ' + operand + ')'
        : 'NO(#En) & ' + fn + '(' + operand + ')';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }], Static: [{ name: 'M', type }],
          Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: prefix + expr + ' => COIL(#Q)' }],
      });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const r of results) {
        if (valid) {
          assert.equal(r.status, 'passed', JSON.stringify(r));
          controls++;
        } else if (r.status === 'passed') accepted++;
        else {
          assert.equal(r.status, 'error', JSON.stringify(r));
          assert.ok(r.message.includes('invalid ' + fn + ' memory:'), r.message);
          rejected++;
        }
      }
    }
    const step = (en, q, m) => ({
      run: 1, set: { '#En': en }, expect: { '#Q': q, ...(m === undefined ? {} : { '#M': m }) },
    });
    // Observe only Q so that checking the expected memory type cannot mask an invalid write.
    const held = (en, initial, first = en === rising, second = false) => ({
      name: 'hold ' + en, init: initial === undefined ? {} : { '#M': initial },
      steps: [step(en, first), step(en, second)],
    });
    const numeric = [held(false, 1), held(true, 0)];
    for (const type of ['Int', 'Real']) check(type, '#M', numeric, false);
    check('String', '#M', [held(false, '1'), held(true, '0')], false);
    check('Word', '#M.%B0', numeric, false);
    check('Word', '#M.%X1', [held(true, undefined)], false);
    // A literal makes the pulse repeat on the second scan.
    check('Bool', rising ? 'FALSE' : 'TRUE', [held(rising, undefined, true, true)], false);
    check('Int', '#M', [held(true, 0, true, true)], false, true, 'NO(TRUE) | ');
    check('Int', '#M', [held(true, 0, false)], false, true, 'NO(FALSE) & ');

    const sequence = (initial, low, high) => ({
      name: 'initial ' + initial, init: initial === undefined ? {} : { '#M': initial },
      steps: [step(true, rising && initial !== high, high), step(true, false, high),
        step(false, !rising, low), step(false, false, low), step(true, rising, high)],
    });
    check('Bool', '#M', [undefined, false, true].map(v => sequence(v, false, true)), true);
    for (const [type, low] of [['Word', 32769], ['Int', -32767]]) {
      check(type, '#M.%X1', [low, low + 2].map(v => sequence(v, low, low + 2)), true);
    }
    check('Real', '#M', numeric, true, false);
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 96, accepted: 0, controls: 72 });
}
if (require.main === module) test();
module.exports = test;
