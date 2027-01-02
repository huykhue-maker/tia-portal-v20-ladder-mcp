'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const kind of ['CTU', 'CTD', 'CTUD']) {
    const load = kind === 'CTD';
    function check(type, operand, values, valid, strictSymbols = true) {
      const dsl = 'NO(#En) => ' + kind + '(#C, PV=' + operand + (load ? ', LD=TRUE' : '') + ', CV=#Value) => COIL(#Q)';
      const { xml } = createBlockXml({ name: 'Count', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type }],
          Output: [{ name: 'Value', type: 'Int' }, { name: 'Q', type: 'Bool' }] },
        networks: [{ dsl }],
      });
      const cases = values.flatMap(([x, pv]) => [false, true].map(en => {
        const value = load ? pv : Number(en);
        return { name: kind + ' ' + x + ' ' + en, steps: [{ run: 1,
          set: { '#En': en, ...(x === undefined ? {} : { '#X': x }) },
          expect: { '#Value': value, '#Q': load ? value <= 0 : value >= pv },
        }] };
      }));
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Count.xml', xml }] },
        manifest: { strictSymbols, entry: 'Count', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ kind, type, operand, result });
        if (valid) {
          assert.equal(result.status, 'passed', diagnostic);
          controls++;
        } else if (result.status === 'passed') accepted++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.ok(result.message.includes('invalid ' + kind + ' PV:'), diagnostic);
          rejected++;
        }
      }
    }
    const small = [[1, 1], [2, 2]];
    for (const type of ['Real', 'LReal', 'Time']) check(type, '#X', small, false);
    for (const operand of ['1.0', 'T#1ms']) check('Int', operand, [[undefined, 1]], false);
    check('Word', '#X.%B1', [[undefined, 0]], false);
    check('Int', '#X', [...small, [-32768, -32768], [32767, 32767]], true);
    check('Word', '#X.%B1', [[257, 1], [514, 2]], true);
    for (const operand of ['1', '16#1']) check('Int', operand, [[undefined, 1]], true);
    check('Real', '#X', small, true, false);
  }
  if (require.main === module) console.log({ rejected, accepted, controls });
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 108, accepted: 0, controls: 120 });
}
if (require.main === module) test();
module.exports = test;
