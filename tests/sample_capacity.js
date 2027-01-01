'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, falsePass: 0, mismatches: 0, controls: 0 };
  const mixed = Array.from('😀Áe\u0301 010');
  for (const portalVersion of ['16', '20']) {
    function check(n, strictSymbols = true) {
      const type = n === Infinity ? 'String' : 'String[' + n + ']';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'A', type: 'String[1]' }],
          Output: [{ name: 'Active', type: 'Bool' }, { name: 'Dest', type }] },
        networks: [{ dsl: 'NO(#Active) => MOVE(#A, #Dest)' }, { dsl: 'NO(#En) => COIL(#Active)' }],
      });
      const cases = [];
      const target = { '#Dest': 'Z' };
      function add(status, kind, init, steps) {
        cases.push({ name: [status, kind, cases.length].join('/'), scanMs: 10, init, steps });
      }
      for (let length = 0; length <= 8; length++) {
        const invalid = strictSymbols && length > n;
        for (const value of ['A'.repeat(length), mixed.slice(0, length).join('')]) {
          const init = { '#En': true, '#A': 'Z', '#Active': false, '#Dest': value };
          const scan = { run: 1, expect: { '#Active': true } };
          // The second scan would overwrite the first sample and mask the error.
          add(invalid ? 'error' : 'passed', 'until', init, [scan, { until: target, timeout: 10 }]);
          add(invalid ? 'error' : 'failed', 'until', init, [scan, { until: target, timeout: 0 }]);
          add(invalid ? 'error' : 'failed', 'expect', init, [scan, { expect: target }]);
          // With fresh inputs, strict until waits for a scan before sampling.
          if (strictSymbols) {
            add(invalid ? 'error' : 'passed', 'until', init, [{ until: target, timeout: 20 }]);
            add('passed', 'unused', init, [scan, { set: { '#En': true }, until: target, timeout: 10 }]);
          }
        }
      }
      const rows = runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases } }).cases;
      assert.equal(rows.length, cases.length);
      for (const [i, row] of rows.entries()) {
        const [status, kind] = row.name.split('/');
        const diagnostic = JSON.stringify({ portalVersion, type, row });
        if (status !== 'error') {
          assert.equal(row.status, status, diagnostic);
          stats.controls++;
        } else if (row.status === 'passed') stats.falsePass++;
        else if (row.status === 'failed') stats.mismatches++;
        else {
          const step = cases[i].steps.length;
          assert.equal(row.status, 'error', diagnostic);
          assert.ok(row.message.includes('step ' + step + ' ' + kind + ' #Dest actual: String capacity exceeded (' + n + ')'), diagnostic);
          stats.rejected++;
        }
      }
    }
    for (let n = 1; n <= 8; n++) check(n);
    check(Infinity);
    check(1, false);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 448, falsePass: 0, mismatches: 0, controls: 1280 });
}
if (require.main === module) test();
module.exports = test;
