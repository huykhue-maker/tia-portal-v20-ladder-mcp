'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const missed = [];
  for (const portalVersion of ['16', '20']) {
    for (const [width, names] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
      [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
      for (const type of names) {
        const signed = names.at(-1) === type;
        const max = width === 64 ? Number.MAX_SAFE_INTEGER : 2 ** (width - Number(signed)) - 1;
        const min = !signed ? 0 : width === 64 ? Number.MIN_SAFE_INTEGER : -max - 1;
        for (const fn of ['SHL', 'SHR']) {
          const run = (input, steps) => {
            const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
              interface: { Input: [{ name: 'X', type: 'Real' }], Output: [{ name: 'Q', type }] },
              networks: [{ dsl: fn + '(' + input + ', 0, #Q, ' + type + ')' }],
            }).xml;
            return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
              manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: fn, steps }] },
            }).cases[0];
          };
          const step = expected => ({ run: 1, expect: { '#Q': expected } });
          const invalid = (label, result) => {
            if (result.status !== 'error') missed.push([portalVersion, type, fn, label, result.status]);
            else assert.match(result.message, /shift (input|operand)|integer literal/);
          };
          // A zero-bit shift must still validate IN. Expect the old lossy
          // conversion so a false pass is visible on the previous simulator.
          for (const [input, expected] of [['TRUE', 1], ['T#1ms', 1], [1.5, 1], [min - 1, max], [max + 1, min]]) {
            invalid(input, run(input, [step(expected)]));
          }
          const first = { ...step(1), set: { '#X': 1 } };
          invalid('late', run('#X', [first, { ...step(1), set: { '#X': 1.5 } }]));
          for (const [input, expected] of [[min, min], [max, max], ['16#7_F', 127]]) {
            const result = run(input, [step(expected)]);
            assert.equal(result.status, 'passed', result.message);
          }
          const valid = run('#X', [first, { ...step(2), set: { '#X': 2 } }]);
          assert.equal(valid.status, 'passed', valid.message);
        }
      }
    }
  }
  assert.equal(missed.length, 0, 'accepted invalid shift inputs: ' + missed.length + ', first: ' + missed[0]);
}
if (require.main === module) test();
module.exports = test;
