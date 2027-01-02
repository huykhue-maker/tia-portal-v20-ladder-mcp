'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const [kind, pin] of [
    ['CTU', 'QU'], ['CTD', 'QD'], ['CTUD', 'QU'], ['CTUD', 'QD'],
    ['TON', 'Q'], ['TOF', 'Q'], ['TONR', 'Q'], ['TP', 'Q'],
  ]) {
    const timer = pin === 'Q', load = kind === 'CTD';
    function check(type, valid, { pv = 1, dst = '#Done', initial, strictSymbols = true } = {}) {
      const parameters = timer ? 'PT=T#100ms, ET=#Value'
        : 'PV=' + pv + (load ? ', LD=TRUE' : '') + ', CV=#Value';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }],
          Output: [{ name: 'Done', type }, { name: 'Value', type: timer ? 'Time' : 'Int' }] },
        networks: [{ dsl: 'NO(#En) => ' + kind + '(#Inst, ' + parameters + ', ' + pin + '=' + dst + ')' }],
      });
      const cases = [false, true].map(en => {
        const value = timer ? 0 : load ? pv : Number(en);
        const done = timer ? en && (kind === 'TOF' || kind === 'TP')
          : pin === 'QU' ? value >= pv : value <= 0;
        const set = { '#En': en }, expect = { '#Value': value };
        if (initial !== undefined) set['#Done'] = initial;
        // A sparse suite checking ET or CV alone must still validate every write.
        if (valid && strictSymbols) expect['#Done'] = initial === undefined ? done
          : done ? initial | 0x80 : initial & ~0x80;
        return { name: kind + ' ' + en, scanMs: 50, steps: [{ run: 1, set, expect }] };
      });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ kind, pin, type, dst, result });
        if (valid) {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.ok(result.message.includes('invalid ' + kind + ' ' + pin + ':'), diagnostic);
          stats.rejected++;
        }
      }
    }
    for (const pv of timer ? [1] : [1, 2]) {
      for (const type of ['Real', 'Int', 'Time']) check(type, false, { pv });
      check('Bool', true, { pv });
    }
    check('Bool', false, { dst: 'TRUE' });
    check('Word', false, { dst: '#Done.%B0', initial: 7 });
    check('Word', false, { dst: '#Done.%X7' });
    for (const initial of [0x55aa, 0xaa55]) check('Word', true, { dst: '#Done.%X7', initial });
    check('Real', true, { strictSymbols: false });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 240, missed: 0, controls: 144 });
}
if (require.main === module) test();
module.exports = test;
