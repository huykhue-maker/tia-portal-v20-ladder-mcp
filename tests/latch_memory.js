'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0, nextId = 0;
  for (const portalVersion of ['16', '20']) for (const fn of ['SR', 'RS']) {
    const primary = fn === 'SR', pin = primary ? 'R1' : 'S1';
    const step = (en, x, q, bit) => ({
      run: 1, set: { '#En': en, '#X': x },
      expect: { '#Q': q, ...(bit === undefined ? {} : { '#Bit': bit }) },
    });
    const valid = (init, steps) => ({ name: 'valid ' + nextId++, init, steps });
    function check(type, expr, cases, strictSymbols = true) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: 'Bool' }],
          Static: [{ name: 'Bit', type }], Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => ' + fn + '(' + expr + ', ' + pin + '=#X, Q=#Q)' }],
      });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const r of results) {
        if (r.name.startsWith('valid ')) {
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
    function invalid(value, fixed) {
      const cases = [];
      for (const en of [false, true]) for (const x of [false, true]) {
        const q = fixed ?? (x ? !primary : en ? primary : Boolean(value));
        cases.push({ name: 'bad ' + en + x, init: value === undefined ? {} : { '#Bit': value },
          steps: [step(en, x, q)] });
      }
      return cases;
    }
    for (const [type, value] of [['Real', 1.5], ['Int', 2], ['String', '1'], ['DInt', 0], ['Word', 1]]) {
      check(type, '#Bit', invalid(value));
    }
    check('Word', '#Bit.%B0', invalid(1));
    check('Word', '#Bit.%X1', invalid(undefined));
    check('Bool', 'TRUE', invalid(undefined, true));
    check('Bool', 'FALSE', invalid(undefined, false));
    const scans = [step(true, false, primary, primary), step(false, false, primary, primary),
      step(true, true, !primary, !primary), step(false, false, !primary, !primary)];
    check('Bool', '#Bit', [
      invalid(undefined)[0],
      // A write can initialize a whole Bool on its first scan.
      valid({}, scans), valid({}, [step(false, true, !primary, !primary)]),
      valid({ '#Bit': true }, [step(false, false, true, true), ...scans]),
      valid({ '#Bit': false }, [step(false, false, false, false), ...scans]),
    ]);
    // Keep unrelated bits, including the high bit, across both kinds of write.
    for (const [type, base] of [['Word', 32769], ['Int', -32767]]) {
      check(type, '#Bit.%X1', [valid({ '#Bit': base }, [
        step(false, false, false, base), step(true, false, primary, primary ? base + 2 : base),
        step(false, false, primary, primary ? base + 2 : base),
        step(true, true, !primary, primary ? base : base + 2),
      ])]);
    }
    check('Real', '#Bit', [valid({ '#Bit': 1.5 }, [step(false, false, true), step(true, false, primary)])], false);
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 148, accepted: 0, controls: 28 });
}
if (require.main === module) test();
module.exports = test;
