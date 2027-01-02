'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const contact of ['NO', 'NC']) {
    for (const coil of ['COIL', 'NCOIL']) {
      const invert = (contact === 'NC') !== (coil === 'NCOIL');
      function check(type, operand, values, valid, strictSymbols = true, prefix = '') {
        const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: { Input: [{ name: 'En', type }], Output: [{ name: 'Q', type: 'Bool' }] },
          networks: [{ dsl: prefix + contact + '(' + operand + ') => ' + coil + '(#Q)' }],
        });
        const cases = values.map(([input, signal], i) => ({
          name: 'case' + i, steps: [{ run: 1, set: input === undefined ? {} : { '#En': input },
            expect: { '#Q': invert !== signal } }],
        }));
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
            assert.ok(r.message.includes('invalid ' + contact + ' contact:'), r.message);
            rejected++;
          }
        }
      }
      const binary = [[0, false], [1, true]];
      for (const type of ['Int', 'Real']) check(type, '#En', binary, false);
      check('String', '#En', [['0', false], ['1', true]], false);
      check('Word', '#En.%B0', binary, false);
      check('Word', '#En.%X1', [[undefined, false]], false);
      check('Bool', '#En', [[undefined, false]], true);
      check('Bool', '#En', [...binary, [false, false], [true, true]], true);
      check('Word', '#En.%X1', [[1, false], [2, true]], true);
      check('Int', '#En.%X15', [[1, false], [-32768, true]], true);
      check('Bool', 'TRUE', [[undefined, true]], true);
      check('Bool', 'FALSE', [[undefined, false]], true);
      check('Real', '#En', binary, true, false);
      // A parallel true or a series false still must not mask an invalid contact.
      check('Int', '#En', [[1, contact === 'NO']], false, true, 'NO(TRUE) | ');
      check('Int', '#En', [[0, contact === 'NC']], false, true, 'NO(FALSE) & ');
    }
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 88, accepted: 0, controls: 104 });
}
if (require.main === module) test();
module.exports = test;
