'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  for (const portalVersion of ['16', '20']) for (const kind of ['TON', 'TONR', 'TP', 'TOF']) {
    const off = kind === 'TOF', pulse = kind === 'TP';
    function check(type, operand, values, valid, timer = 'Time', strictSymbols = true, constantType) {
      let { xml } = createBlockXml({ name: 'Delay', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type }],
          Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => ' + kind + '(#T, PT=' + operand + ', Type=' + timer + ') => COIL(#Q)' }],
      });
      if (constantType) xml = xml.replace('<ConstantValue>', '<ConstantType>' + constantType + '</ConstantType><ConstantValue>');
      const cases = values.map(x => {
        const steps = [{ run: 1, set: { '#En': true, '#X': x }, expect: { '#Q': off || pulse } }];
        // TOF starts timing on the falling edge. Do not read PT again while timing.
        if (off) steps.push({ run: 1, set: { '#En': false }, expect: { '#Q': true } });
        if (x > 50) steps.push({ run: 1, set: { '#X': 0 }, expect: { '#Q': off || pulse } });
        steps.push({ run: 1, set: { '#X': 0 }, expect: { '#Q': !off && !pulse } });
        return { name: kind + ' ' + x, scanMs: 50, steps };
      });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Delay.xml', xml }] },
        manifest: { strictSymbols, entry: 'Delay', cases },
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
          assert.ok(result.message.includes('invalid ' + kind + ' PT:'), diagnostic);
          rejected++;
        }
      }
    }
    const delays = [50, 100];
    for (const type of ['Real', 'LReal', 'Int']) check(type, '#X', delays, false);
    check('Word', '#X.%B0', delays, false);
    for (const operand of ['100', '100.0']) check('Time', operand, [100], false);
    check('Time', 'LT#100ms', [100], false, 'Time', true, 'Time');
    check('Time', 'T#100ms', [100], true, 'Time', true, 'Time');
    check('Time', '#X', delays, true);
    check('LTime', '#X', [0.5, ...delays], true, 'LTime');
    check('Time', 'TIME#100ms', [100], true);
    check('LTime', 'LT#500us', [0.5], true, 'LTime');
    check('Real', '#X', delays, true, 'Time', false);
  }
  if (require.main === module) console.log({ rejected, accepted, controls });
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 88, accepted: 0, controls: 80 });
}
if (require.main === module) test();
module.exports = test;
