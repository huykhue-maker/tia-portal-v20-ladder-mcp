'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) {
    function check(destType, valid, { type = 'Int', dst = '#Dest', initial, strictSymbols = true,
      enabled = true, pairs = [[-3, 2], [-3, 9], [7, 2], [7, 9]] } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'A', type }, { name: 'B', type }],
          Output: [{ name: 'Dest', type: destType }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => SEL(#G, #A, #B, ' + dst + ', ' + type + ')' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const cases = [];
      for (const g of [false, true]) for (const [a, b] of pairs) {
        const set = { '#En': enabled, '#G': g, '#A': a, '#B': b };
        if (initial !== undefined) set['#Dest'] = initial;
        const expect = { '#Healthy': enabled };
        const value = g ? b : a;
        const ok = typeof valid === 'function' ? valid(value) : valid;
        // Reject an invalid destination even if the case watches only the other network.
        if (ok) expect['#Dest'] = !enabled ? initial : dst === '#Dest' ? value : (value << 8) | (initial & 255);
        const steps = [{ run: 1, set, expect }];
        if (ok && enabled) steps.push({ run: 1, set: { '#En': false, '#G': !g }, expect: { ...expect, '#Healthy': false } });
        cases.push({ name: (ok ? 'valid ' : 'invalid ') + cases.length, steps });
      }
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ destType, dst, type, portalVersion, result });
        if (result.name.startsWith('valid ')) {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.match(result.message, /invalid SEL destination:/, diagnostic);
          stats.rejected++;
        }
      }
    }
    for (const type of ['Bool', 'Time', 'Real']) check(type, false);
    check('Int', true);
    check('Int', false, { dst: '7' });
    check('Word', false, { dst: '#Dest.%X1', initial: 1 });
    check('Word', false, { dst: '#Dest.%B1' });
    check('Word', n => n >= 0 && n <= 255, { dst: '#Dest.%B1', initial: 0xa55a, pairs: [[-1, 0], [255, 256]] });
    check('SInt', n => n >= -128 && n <= 127, { pairs: [[-129, -128], [127, 128]] });
    check('Real', true, { enabled: false, initial: 1.5 });
    check('Real', true, { strictSymbols: false });
    for (const type of ['SInt', 'USInt', 'Byte', 'UInt', 'Word', 'DInt', 'UDInt', 'DWord', 'LInt', 'ULInt', 'LWord']) {
      check('LReal', false, { type, pairs: [[0, 1]] });
      check('LInt', true, { type, pairs: [[0, 1]] });
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 148, missed: 0, controls: 100 });
}
if (require.main === module) test();
module.exports = test;
