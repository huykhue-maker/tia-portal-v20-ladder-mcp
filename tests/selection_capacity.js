'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) {
    function check(type, capacity, strictSymbols = true) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'A', type: 'String[8]' }, { name: 'B', type: 'String[8]' }],
          Output: [{ name: 'Dest', type }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => SEL(#G, #A, #B, #Dest, String)' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const cases = [];
      for (const gate of [false, true]) {
        function add(value, other, overflow) {
          const set = { '#En': true, '#G': gate, '#A': gate ? other : value, '#B': gate ? value : other };
          const expect = { '#Healthy': true };
          // Invalid runs must fail in SEL, independently of an output assertion.
          if (!overflow && strictSymbols) expect['#Dest'] = value;
          const steps = [{ run: 1, set, expect }];
          if (!overflow) steps.push({ run: 1, set: { '#En': false, '#G': !gate, '#A': '12345678', '#B': '87654321' },
            expect: { ...expect, '#Healthy': false } });
          cases.push({ name: (overflow ? 'overflow ' : 'valid ') + cases.length, steps });
        }
        for (let length = 0; length <= 8; length++) {
          const value = (gate ? '😀' : 'A').repeat(length);
          add(value, value, strictSymbols && length > capacity);
        }
        // A nonselected input can exceed the destination even when EN is true.
        add('0', '12345678', false);
        add(' ', '87654321', false);
      }
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ portalVersion, type, strictSymbols, result });
        if (result.name.startsWith('valid ')) {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.match(result.message, /invalid SEL destination:.*capacity/, diagnostic);
          stats.rejected++;
        }
      }
    }
    for (let n = 1; n <= 8; n++) check('String[' + n + ']', n);
    check('String', Infinity);
    check('String[1]', 1, false);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 112, missed: 0, controls: 328 });
}
if (require.main === module) test();
module.exports = test;
