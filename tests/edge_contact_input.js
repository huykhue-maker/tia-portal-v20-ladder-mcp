'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const contact of ['PCONTACT', 'NCONTACT']) {
    const rising = contact === 'PCONTACT';
    function check(type, operand, values, valid, strictSymbols = true, prefix = '') {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type }], Static: [{ name: 'M', type: 'Bool' }],
          Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: prefix + contact + '(' + operand + ', #M) => COIL(#Q)' }],
      });
      const cases = values.map(([input, signal], i) => {
        // Start opposite to the signal, then hold it. Memory must be updated
        // exactly once per scan, even when the path already decided the result.
        const set = input === undefined ? {} : { '#En': input };
        const steps = [true, false].map(first => ({
          run: 1, set, expect: { '#M': signal,
            '#Q': prefix ? prefix === 'NO(TRUE) | ' : first && signal === rising },
        }));
        return { name: 'case' + i, init: { '#M': !signal }, steps };
      });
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
          assert.ok(r.message.includes('invalid ' + contact + ' signal:'), r.message);
          rejected++;
        }
      }
    }
    const binary = [[0, false], [1, true]];
    for (const type of ['Int', 'Real']) check(type, '#En', binary, false);
    check('String', '#En', [['0', false], ['1', true]], false);
    check('Word', '#En.%B0', binary, false);
    check('Word', '#En.%X1', [[undefined, false]], false);
    check('Bool', '#En', [[undefined, false], [false, false], [true, true], ...binary], true);
    check('Word', '#En.%X1', [[1, false], [2, true]], true);
    check('Int', '#En.%X15', [[1, false], [-32768, true]], true);
    check('Bool', 'TRUE', [[undefined, true]], true);
    check('Bool', 'FALSE', [[undefined, false]], true);
    check('Real', '#En', binary, true, false);
    for (const prefix of ['NO(TRUE) | ', 'NO(FALSE) & ']) {
      check('Int', '#En', binary, false, true, prefix);
      check('Bool', '#En', binary, true, true, prefix);
    }
  }
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 52, accepted: 0, controls: 68 });
}
if (require.main === module) test();
module.exports = test;
