'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const kind of ['CTU', 'CTD', 'CTUD']) {
    const load = kind === 'CTD';
    function check(type, valid, { pv = 1, dst = '#Value', initial, strictSymbols = true } = {}) {
      const dsl = 'NO(#En) => ' + kind + '(#C, PV=' + pv + (load ? ', LD=TRUE' : '') + ', CV=' + dst + ') => COIL(#Q)';
      const { xml } = createBlockXml({ name: 'Count', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }],
          Output: [{ name: 'Value', type }, { name: 'Q', type: 'Bool' }] },
        networks: [{ dsl }],
      });
      const cases = [false, true].map(en => {
        const value = load ? pv : Number(en);
        const set = { '#En': en };
        const expect = { '#Q': load ? value <= 0 : value >= pv };
        if (initial !== undefined) set['#Value'] = initial;
        // Even a suite watching only Q must reject invalid CV writes.
        if (valid || ['Real', 'LReal', 'Time'].includes(type)) {
          expect['#Value'] = dst === '#Value' ? value : (value << 8) | (initial & 255);
        }
        return { name: kind + ' ' + en, steps: [{ run: 1, set, expect }] };
      });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Count.xml', xml }] },
        manifest: { strictSymbols, entry: 'Count', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ kind, type, dst, pv, result });
        if (valid) {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.ok(result.message.includes('invalid ' + kind + ' CV:'), diagnostic);
          stats.rejected++;
        }
      }
    }
    for (const pv of [1, 2]) {
      for (const type of ['Real', 'LReal', 'Time']) check(type, false, { pv });
      check('Int', true, { pv });
    }
    check('Bool', false);
    check('Int', false, { dst: '1' });
    check('Word', false, { dst: '#Value.%X0', initial: 7 });
    check('Word', false, { dst: '#Value.%B1' });
    check('Word', true, { dst: '#Value.%B1', initial: 0xa55a });
    check('Real', true, { strictSymbols: false });
    if (load) {
      for (const pv of [-129, -128, 127, 128]) check('SInt', pv >= -128 && pv <= 127, { pv });
      for (const pv of [-1, 0, 255, 256]) check('Word', pv >= 0 && pv <= 255, { dst: '#Value.%B1', initial: 7, pv });
      check('LInt', true, { pv: -32768 });
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 136, missed: 0, controls: 68 });
}
if (require.main === module) test();
module.exports = test;
