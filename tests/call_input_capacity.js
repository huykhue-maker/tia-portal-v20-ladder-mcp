'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const mixed = Array.from('😀Áe\u0301 010');
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    for (const section of ['Input', 'InOut']) {
      function check(source, target, strictSymbols = true) {
        const xml = createBlockXml({ name: 'Reader', type, portalVersion,
          interface: { [section]: [{ name: 'A', type: target }], Output: [{ name: 'Q', type: 'Bool' }] },
          networks: [{ dsl: 'TRUE => COIL(#Q)' }],
        }).xml;
        const callCatalog = { Reader: callEntryFromInterface(type, readBlock(xml).interface) };
        const instance = type === 'FB' ? 'inst=#Unit, ' : '';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: { Input: [{ name: 'X', type: source }, { name: 'En', type: 'Bool' }],
            Output: [{ name: 'Q', type: 'Bool' }] },
          networks: [{ dsl: 'NO(#En) => CALL("Reader", ' + instance + 'A=#X, Q=#Q)' }],
        }, { callCatalog }).xml;
        const bound = t => t === 'String' ? Infinity : Number(t.slice(7, -1));
        const limit = Math.min(bound(source), bound(target));
        const cases = [];
        function step(value, enabled) {
          return { run: 1, set: { '#En': enabled, '#X': value, '#Q': false }, expect: { '#Q': enabled } };
        }
        for (let length = 0; length <= 8; length++) {
          for (const value of ['A'.repeat(length), mixed.slice(0, length).join('')]) {
            for (const enabled of [true, false]) {
              const invalid = strictSymbols && enabled && length > limit;
              const name = (invalid ? 'error/' : 'passed/') + cases.length;
              // Reuse the same call plan with new data. A disabled scan must skip the transfer.
              cases.push({ name, steps: [step('Z', true), step(value, enabled), step('', true)] });
            }
          }
        }
        const rows = runProject('suite.json', {
          candidate: { documents: [{ name: 'Line.xml', xml: caller }, { name: 'Reader.xml', xml }] },
          manifest: { strictSymbols, entry: 'Line', cases },
        }).cases;
        assert.equal(rows.length, cases.length);
        for (const row of rows) {
          if (row.name.startsWith('error/')) {
            if (row.status !== 'error') stats.missed++;
            else {
              assert.ok(row.message.includes('invalid CALL Reader.A: String capacity exceeded (' + limit + ')'), row.message);
              stats.rejected++;
            }
          } else {
            assert.equal(row.status, 'passed', JSON.stringify(row));
            stats.controls++;
          }
        }
      }
      for (let n = 1; n <= 8; n++) {
        check('String[8]', 'String[' + n + ']');
        check('String[' + n + ']', 'String');
      }
      check('String', 'String');
      check('String[8]', 'String[1]', false);
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 896, missed: 0, controls: 4288 });
}
if (require.main === module) test();
module.exports = test;
