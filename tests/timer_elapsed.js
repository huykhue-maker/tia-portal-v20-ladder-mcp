'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const kind of ['TON', 'TONR', 'TP', 'TOF']) {
    const off = kind === 'TOF', pulse = kind === 'TP';
    function check(type, ms, valid, { dst = '#Value', timer = 'Time', strictSymbols = true } = {}) {
      const pt = (timer === 'Time' ? 'T#' : 'LT#') + (ms === 0.5 ? '500us' : ms + 'ms');
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }],
          Output: [{ name: 'Q', type: 'Bool' }, { name: 'Value', type }] },
        networks: [{ dsl: 'NO(#En) => ' + kind + '(#T, Type=' + timer + ', PT=' + pt + ', ET=' + dst + ') => COIL(#Q)' }],
      });
      // Even if the suite watches only Q, ET must be writable.
      function expect(q, et) {
        return dst === '#Value' ? { '#Q': q, '#Value': et } : { '#Q': q };
      }
      const scanMs = ms > 100 ? ms : 50;
      const steps = [{ run: 1, set: { '#En': true }, expect: expect(off || pulse, 0) }];
      if (off) steps.push({ run: 1, set: { '#En': false }, expect: expect(true, 0) });
      steps.push({ run: Math.ceil(ms / scanMs), expect: expect(!off && !pulse, ms) });
      const [result] = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases: [{ name: 'elapsed', scanMs, steps }] },
      }).cases;
      const diagnostic = JSON.stringify({ kind, type, dst, ms, timer, result });
      if (valid) {
        assert.equal(result.status, 'passed', diagnostic);
        stats.controls++;
      } else if (result.status === 'passed') stats.missed++;
      else {
        assert.equal(result.status, 'error', diagnostic);
        assert.ok(result.message.includes('invalid ' + kind + ' ET:'), diagnostic);
        stats.rejected++;
      }
    }
    for (const ms of [50, 100]) {
      for (const type of ['Real', 'LReal', 'Int']) check(type, ms, false);
      check('Time', ms, true);
      check('LTime', ms, true);
    }
    check('Time', 50, false, { dst: 'T#1s' });
    check('Word', 50, false, { dst: '#Value.%B0' });
    check('Real', 50, true, { strictSymbols: false });
    for (const ms of [0.5, 2147483647, 2147483648]) {
      check('Time', ms, ms === 2147483647, { timer: 'LTime' });
      check('LTime', ms, true, { timer: 'LTime' });
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 80, missed: 0, controls: 72 });
}
if (require.main === module) test();
module.exports = test;
