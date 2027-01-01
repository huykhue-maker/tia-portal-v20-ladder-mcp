'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const points = Array.from('😀Áe\u0301 010');
  for (const portalVersion of ['16', '20']) {
    function check(n, strictSymbols = true) {
      const type = n === Infinity ? 'String' : 'String[' + n + ']';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'A', type }],
          Output: [{ name: 'Active', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => COIL(#Active)' }],
      });
      const cases = [];
      for (const kind of ['expect', 'until']) {
        function add(actual, expected, status) {
          const assertion = kind === 'expect' ? { run: 1 } : { timeout: 0 };
          const set = { '#En': true, '#A': actual };
          cases.push({ name: [status, kind, cases.length].join('/'), steps: [
            { set, run: 1, expect: { '#Active': true } }, { ...assertion, [kind]: { '#A': expected } },
          ] });
        }
        for (let length = 0; length <= points.length; length++) {
          const status = strictSymbols && length > n ? 'error' : 'passed';
          const ascii = 'A'.repeat(length);
          add(ascii, ascii, status);
          if (strictSymbols) {
            const mixed = points.slice(0, length).join('');
            add(mixed, mixed, status);
            // Only the target is oversized. This must be an error, not a failed assertion.
            add('Z', mixed, status === 'error' ? 'error' : 'failed');
          }
        }
      }
      // Merely setting an unused variable is not an assertion about it.
      cases.push({ name: 'passed/unused', init: { '#A': 'too long for eight' },
        steps: [{ run: 1, set: { '#En': false }, expect: { '#Active': false } },
          { run: 1, set: { '#A': 'still too long' }, expect: { '#Active': false } }] });
      const rows = runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases } }).cases;
      assert.equal(rows.length, cases.length);
      for (const row of rows) {
        const [status, kind] = row.name.split('/');
        const diagnostic = JSON.stringify({ portalVersion, type, row });
        if (status === 'error') {
          if (row.status !== 'error') stats.missed++;
          else {
            assert.ok(row.message.includes('step 2 ' + kind + ' #A: String capacity exceeded (' + n + ')'), diagnostic);
            stats.rejected++;
          }
        } else {
          assert.equal(row.status, status, diagnostic);
          stats.controls++;
        }
      }
    }
    for (let n = 1; n <= 8; n++) check(n);
    check(Infinity);
    check(1, false);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 336, missed: 0, controls: 692 });
}
if (require.main === module) test();
module.exports = test;
