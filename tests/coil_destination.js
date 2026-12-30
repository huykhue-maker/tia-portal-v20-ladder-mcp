'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const fn of ['SR', 'RS']) {
    const primary = fn === 'SR', pin = primary ? 'R1' : 'S1';
    for (const kind of ['COIL', 'NCOIL', 'SET', 'RESET']) {
      const conditional = kind === 'SET' || kind === 'RESET';
      function check(type, dst, valid, base, strictSymbols = true) {
        const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: 'Bool' }],
            Static: [{ name: 'Bit', type: 'Bool' }], Output: [{ name: 'Q', type }] },
          networks: [{ dsl: 'NO(#En) => ' + fn + '(#Bit, ' + pin + '=#X) => ' + kind + '(' + dst + ')' }],
        });
        const cases = [];
        for (const en of [false, true]) for (const x of [false, true]) {
          const init = { '#Bit': false };
          const slice = dst.includes('.%X');
          if (base !== undefined) init['#Q'] = base;
          let q = slice ? !!(base & 2) : base;
          function step(e, s, bit) {
            // Watch only in rejection cases. No manifest type check should hide the bug.
            const expect = { '#Bit': bit };
            if (valid) {
              if (!conditional) q = kind === 'COIL' ? bit : !bit;
              else if (bit) q = kind === 'SET';
              if (q !== undefined) expect['#Q'] = slice ? (base & ~2) + (q ? 2 : 0) : q;
            }
            return { run: 1, set: { '#En': e, '#X': s }, expect };
          }
          const steps = [step(en, x, x ? !primary : en && primary)];
          if (valid || (slice && base === undefined)) {
            // Drive a write after the first scan even for a previously idle SET or RESET.
            steps.push(step(true, false, primary), step(false, false, primary),
              step(true, true, !primary), step(false, false, !primary));
          }
          cases.push({ name: kind + ' ' + en + x, init, watch: ['#Q'], steps });
        }
        if (valid && conditional && type === 'Word') {
          // A dormant conditional coil need not read the word before it is supplied.
          cases.push({ name: kind + ' delayed word', init: { '#Bit': false }, steps: [
            { run: 1, set: { '#En': false, '#X': false }, expect: { '#Bit': false } },
            { run: 1, set: { '#En': primary, '#X': !primary, '#Q': kind === 'SET' ? 1 : 3 },
              expect: { '#Bit': true, '#Q': kind === 'SET' ? 3 : 1 } },
          ] });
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
            assert.ok(r.message.includes('invalid ' + kind + ' destination:'), r.message);
            rejected++;
          }
        }
      }
      for (const type of ['Real', 'Int', 'String']) check(type, '#Q', false);
      check('Word', '#Q.%B0', false, 1);
      check('Word', '#Q.%X1', false);
      for (const literal of ['TRUE', 'FALSE']) check('Bool', literal, false);
      check('Bool', '#Q', true);
      check('Bool', '#Q', true, kind === 'RESET');
      check('Word', '#Q.%X1', true, 32769);
      check('Int', '#Q.%X1', true, -32765);
      check('Real', '#Q', true, undefined, false);
    }
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 448, accepted: 0, controls: 328 });
}
if (require.main === module) test();
module.exports = test;
