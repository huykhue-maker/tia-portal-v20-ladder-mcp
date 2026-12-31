'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, accepted = 0, controls = 0;
  const pins = [['CTU', 'R'], ['CTUD', 'R'], ['CTD', 'LD'], ['CTUD', 'LD'], ['CTUD', 'CD']];
  for (const portalVersion of ['16', '20']) for (const [kind, pin] of pins) {
    function check(type, operand, sequences, valid, strictSymbols = true) {
      const extra = operand ? ', ' + pin + '=' + operand : '';
      const { xml } = createBlockXml({ name: 'Count', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type }],
          Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => ' + kind + '(#C, PV=1' + extra + ') => COIL(#Q)' }],
      });
      const cases = sequences.map((steps, i) => ({ name: kind + ' ' + pin + ' ' + i, steps }));
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Count.xml', xml }] },
        manifest: { strictSymbols, entry: 'Count', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ kind, pin, type, operand, result });
        if (valid) {
          assert.equal(result.status, 'passed', diagnostic);
          controls++;
        } else if (result.status === 'passed') accepted++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.ok(result.message.includes('invalid ' + kind + ' ' + pin + ': expected an initialized Bool'), diagnostic);
          rejected++;
        }
      }
    }
    const step = (en, x, q) => ({
      run: 1, set: { '#En': en, ...(x === undefined ? {} : { '#X': x }) }, expect: { '#Q': q },
    });
    // For LD start at zero. For R and CD reach the preset before the second scan.
    const hold = (low, high) => [false, true].flatMap(en => [false, true].map(on => [
      step(pin !== 'LD', low, kind === 'CTD' || pin !== 'LD'),
      step(en, on ? high : low, kind === 'CTUD' && pin === 'LD' ? en || on : !on),
    ]));
    for (const type of ['Real', 'Int', 'String']) {
      check(type, '#X', type === 'String' ? hold('0', '1') : hold(0, 1), false);
    }
    check('Word', '#X.%B0', hold(0, 1), false);
    const loading = kind === 'CTUD' && pin === 'LD';
    for (const [type, operand] of [['Bool', '#X'], ['Word', '#X.%X1'], ['Bool', 'NO(#En) | NO(#X)']]) {
      const on = operand.startsWith('NO(');
      check(type, operand, [[step(true, undefined, loading || !on)]], false);
    }
    check('Bool', '#X', hold(false, true), true);
    check('Bool', 'NO(#X)', hold(0, 1), true);
    check('Word', '#X.%X1', hold(1, 3), true);
    check('Int', '#X.%X15', hold(1, -32767), true);
    for (const operand of ['', 'FALSE', 'TRUE']) {
      check('Bool', operand, [[step(true, undefined, loading || operand !== 'TRUE')]], true);
    }
    check('Real', '#X', hold(0, 1), true, false);
  }
  if (require.main === module) console.log({ rejected, accepted, controls });
  assert.deepEqual({ rejected, accepted, controls }, { rejected: 190, accepted: 0, controls: 230 });
}
if (require.main === module) test();
module.exports = test;
