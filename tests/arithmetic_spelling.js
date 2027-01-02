'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let invalid = 0, controls = 0, accepted = 0, unchecked = 0, wrong = 0;
  const step = (x, q) => ({ run: 1, set: { '#X': x }, expect: { '#Q': q } });
  for (const portalVersion of ['16', '20']) {
    function check(type, spelling, call, steps, expectedError = false) {
      const block = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'X', type: 'Real' }], Output: [{ name: 'Q', type: expectedError ? 'Real' : type }] },
        networks: [{ dsl: call + ', #Q, ' + type + ')' }],
      });
      const template = '>' + type + '</TemplateValue>';
      assert.ok(block.xml.includes(template));
      const xml = block.xml.replace(template, '>' + spelling + '</TemplateValue>');
      const result = runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: call, steps }] },
      }).cases[0];
      if (expectedError) {
        invalid++;
        if (result.status === 'passed') accepted++;
        else if (result.status !== 'error') unchecked++;
        else assert.match(result.message, /arithmetic input|unsafe .* result/);
      } else {
        controls++;
        if (result.status !== 'passed') wrong++;
      }
    }
    for (const type of ['Int', 'UDInt', 'LWord', 'LInt']) {
      for (const spelling of [type.toUpperCase(), type.toLowerCase()]) {
        // Even unused operands must be validated before narrowing or selecting a minimum.
        for (const [call, q] of [['ADD(1, #X', 2.5], ['SUB(#X, 1', 0.5], ['MUL(#X, 0', 0],
          ['DIV(3, #X', 2], ['MOD(3, #X', 0], ['MIN(1, #X', 1], ['MAX(2, #X', 2],
          ['SQR(#X', 2.25]]) {
          check(type, spelling, call, [step(1.5, q)], true);
        }
        check(type, spelling, 'DIV(7, 2', [step(0, 3)]);
        check(type, spelling, 'SQR(#X', [step(3, 9)]);
      }
      check(type, type, 'SQR(#X', [step(2, 4), step(1.5, type === 'Int' || type === 'UDInt' ? 2 : 2.25)], true);
      check(type, type, 'SQR(TRUE', [step(0, 1)], true);
    }
    for (const type of ['LInt', 'ULInt', 'LWord']) {
      check(type, type, 'SQR(#X', [step(100000000, 1e16)], true);
      check(type, type, 'SQR(#X', [step(90000000, 8100000000000000)]);
    }
    // Overflow must leave the previous value intact, even with noncanonical XML casing.
    check('Int', 'INT', 'SQR(#X', [step(-2, 4), step(182, 4)]);
    check('Int', 'int', 'ADD(1, #X', [step(2, 3), step(32767, 3)]);
    for (const type of ['Real', 'LReal']) check(type, type.toUpperCase(), 'SQR(#X', [step(-1.5, 2.25)]);
  }
  assert.deepEqual({ invalid, controls, accepted, unchecked, wrong },
    { invalid: 150, controls: 46, accepted: 0, unchecked: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
