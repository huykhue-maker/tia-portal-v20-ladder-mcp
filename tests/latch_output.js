'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const fn of ['SR', 'RS']) {
    const primary = fn === 'SR', pin = primary ? 'R1' : 'S1';
    function check(type, dst, valid, base, strictSymbols = true) {
      const tail = dst ? ', Q=' + dst + ')' : ') => COIL(#Q)';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: 'Bool' }],
          Static: [{ name: 'Bit', type: 'Bool' }], Output: [{ name: 'Q', type }] },
        networks: [{ dsl: 'NO(#En) => ' + fn + '(#Bit, ' + pin + '=#X' + tail }],
      });
      const cases = [];
      for (const en of [false, true]) for (const x of [false, true]) {
        const init = { '#Bit': false };
        if (base !== undefined) init['#Q'] = base;
        // Only watch Q in invalid cases. Its type must be checked by the latch itself.
        function step(e, s, q) {
          const expect = { '#Bit': q };
          if (valid) expect['#Q'] = base === undefined ? q : base + (q ? 2 : 0);
          return { run: 1, set: { '#En': e, '#X': s }, expect };
        }
        const steps = [step(en, x, x ? !primary : en && primary)];
        if (valid) steps.push(step(true, false, primary), step(false, false, primary),
          step(true, true, !primary), step(false, false, !primary));
        cases.push({ name: fn + ' ' + en + x, init, watch: ['#Q'], steps });
      }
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
          assert.ok(r.message.includes('invalid ' + fn + ' Q:'), r.message);
          rejected++;
        }
      }
    }
    for (const type of ['Real', 'Int', 'String']) check(type, '#Q', false);
    check('Word', '#Q.%B0', false, 1);
    check('Word', '#Q.%X1', false);
    for (const literal of ['TRUE', 'FALSE']) check('Bool', literal, false);
    check('Bool', '#Q', true);
    check('Bool', null, true);
    check('Word', '#Q.%X1', true, 32769);
    check('Int', '#Q.%X1', true, -32767);
    check('Real', '#Q', true, undefined, false);
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 112, accepted: 0, controls: 80 });
}
if (require.main === module) test();
module.exports = test;
