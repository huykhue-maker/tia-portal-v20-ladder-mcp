'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const points = Array.from('Á😀e\u0301 010');
  for (const portalVersion of ['16', '20']) for (const rel of ['EQ', 'NE']) {
    function check(a, b, gated = false, strictSymbols = true) {
      const type = n => n === Infinity ? 'String' : 'String[' + n + ']';
      const dsl = (gated ? 'NO(#En) & ' : '') + rel + '(#A, #B) => COIL(#Match)';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'A', type: type(a) },
          { name: 'B', type: type(b) }], Output: [{ name: 'Match', type: 'Bool' }] },
        networks: [{ dsl }],
      });
      const cases = [];
      function add(left, right, enabled, overflow) {
        const label = strictSymbols && enabled && overflow ? overflow : 'valid';
        const set = { '#A': left, '#B': right, '#En': enabled };
        const match = enabled && (rel === 'EQ' ? left === right : left !== right);
        cases.push({ name: label + '/' + cases.length, steps: [{ run: 1, set, expect: { '#Match': match } }] });
      }
      for (let length = 0; length <= 8; length++) {
        const value = gated ? points.slice(0, length).join('') : 'A'.repeat(length);
        const pin = length > a ? 'IN1' : length > b ? 'IN2' : '';
        if (!gated) add(value, value, true, pin);
        else {
          add(a < b ? value : 'Z', a < b ? 'Z' : value, true, pin);
          add(value, value, false, '');
        }
      }
      const results = runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases } }).cases;
      assert.equal(results.length, cases.length);
      for (const row of results) {
        const pin = row.name.split('/')[0];
        const diagnostic = JSON.stringify({ a, b, portalVersion, rel, row });
        if (pin === 'valid') {
          assert.equal(row.status, 'passed', diagnostic);
          stats.controls++;
        } else if (row.status === 'passed') stats.missed++;
        else {
          assert.equal(row.status, 'error', diagnostic);
          assert.ok(row.message.includes('invalid ' + rel + ' ' + pin + ': String capacity exceeded'), diagnostic);
          stats.rejected++;
        }
      }
    }
    for (let n = 1; n <= 8; n++) {
      check(n, 8);
      check(8, n);
      check(n, Infinity, true);
      check(Infinity, n, true);
    }
    check(1, 1, false, false);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 448, missed: 0, controls: 1316 });
}
if (require.main === module) test();
module.exports = test;
