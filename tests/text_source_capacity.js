'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const points = Array.from('Á😀e\u0301 010');
  for (const portalVersion of ['16', '20']) for (const select of [true, false]) {
    function check(a, b = a, strictSymbols = true) {
      const type = n => n === Infinity ? 'String' : 'String[' + n + ']';
      const dsl = select ? 'SEL(#G, #A, #B, #Dest, String)' : 'MOVE(#A, #Dest, #Echo)';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'A', type: type(a) }, { name: 'B', type: type(b) }],
          Output: [{ name: 'Dest', type: 'String[8]' }, { name: 'Echo', type: 'String' },
            { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => ' + dsl }, { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const cases = [];
      for (const gate of select ? [false, true] : [false]) {
        const limit = gate ? b : a;
        function add(value, other, overflow) {
          const set = { '#En': true, '#G': gate, '#A': gate ? other : value, '#B': gate ? value : other };
          const expect = { '#Healthy': true };
          // Watch only the independent coil in invalid cases.
          if (!overflow && strictSymbols) {
            expect['#Dest'] = value;
            if (!select) expect['#Echo'] = value;
          }
          const steps = [{ run: 1, set, expect }];
          if (!overflow) steps.push({ run: 1, set: { '#En': false, '#G': !gate, '#A': 'ZZZZZZZZ', '#B': 'ZZZZZZZZ' },
            expect: { ...expect, '#Healthy': false } });
          const pin = select ? 'SEL IN' + Number(gate) : 'MOVE text input';
          cases.push({ name: (overflow ? pin : 'valid') + '/' + cases.length, steps });
        }
        for (let n = 0; n <= points.length; n++) add(points.slice(0, n).join(''), '', strictSymbols && n > limit);
        if (select) add('0', '12345678', false);
      }
      const rows = runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases } }).cases;
      assert.equal(rows.length, cases.length);
      for (const row of rows) {
        const pin = row.name.split('/')[0];
        const diagnostic = JSON.stringify({ a, b, select, portalVersion, row });
        if (pin === 'valid') {
          assert.equal(row.status, 'passed', diagnostic);
          stats.controls++;
        } else if (row.status === 'passed') stats.missed++;
        else {
          assert.equal(row.status, 'error', diagnostic);
          assert.ok(row.message.includes('invalid ' + pin + ': String capacity exceeded'), diagnostic);
          stats.rejected++;
        }
      }
    }
    for (let n = 1; n <= 8; n++) check(n);
    if (select) {
      check(1, 8);
      check(8, 1);
    }
    check(Infinity);
    check(1, 1, false);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 196, missed: 0, controls: 464 });
}
if (require.main === module) test();
module.exports = test;
