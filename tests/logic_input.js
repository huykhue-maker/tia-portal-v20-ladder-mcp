'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let accepted = 0, unchecked = 0, wrong = 0;
  for (const portalVersion of ['16', '20']) {
    for (const [width, names] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
      [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
      for (const type of names) {
        const signed = names.at(-1) === type;
        const max = width === 64 ? Number.MAX_SAFE_INTEGER : 2 ** (width - Number(signed)) - 1;
        const min = !signed ? 0 : width === 64 ? Number.MIN_SAFE_INTEGER : -max - 1;
        for (const fn of ['W_AND', 'W_OR', 'W_XOR']) {
          const identity = fn === 'W_AND' ? (signed ? -1 : max) : 0;
          const run = (args, steps) => {
            const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
              interface: { Input: [{ name: 'X', type: 'Real' }], Output: [{ name: 'Q', type }] },
              networks: [{ dsl: fn + '(' + args + ', #Q, ' + type + ')' }],
            }).xml;
            return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
              manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: fn, steps }] },
            }).cases[0];
          };
          const step = expected => ({ run: 1, expect: { '#Q': expected } });
          const invalid = result => {
            if (result.status === 'passed') accepted++;
            else if (result.status !== 'error') unchecked++;
            else assert.match(result.message, /logic (input|result)|integer literal|unsafe .* operand/);
          };
          // Exercise all three positions, including a value masked out by AND/OR.
          invalid(run(['TRUE', identity], [step(1)]));
          invalid(run([identity, 'T#1ms'], [step(1)]));
          invalid(run([identity, identity, 1.5], [step(1)]));
          if (fn === 'W_AND') invalid(run([0, '#X'], [{ ...step(0), set: { '#X': 1.5 } }]));
          if (fn === 'W_OR') invalid(run([max, '#X'], [{ ...step(max), set: { '#X': 1.5 } }]));
          invalid(run([identity, min - 1], [step(max)]));
          invalid(run([max + 1, identity], [step(min)]));
          const first = { ...step(1), set: { '#X': 1 } };
          const args = [identity, '#X', identity];
          invalid(run(args, [first, { ...step(1), set: { '#X': 1.5 } }]));
          for (const [input, expected] of [[min, min], [max, max], ['16#7_F', 127]]) {
            if (run([identity, input], [step(expected)]).status !== 'passed') wrong++;
          }
          if (run(args, [first, { ...step(2), set: { '#X': 2 } }]).status !== 'passed') wrong++;
          if (type === 'LInt' && fn === 'W_XOR') {
            // The result is -2^53, outside the simulator's safe range.
            invalid(run([-1, max], [step(0)]));
          }
        }
      }
    }
  }
  assert.deepEqual({ accepted, unchecked, wrong }, { accepted: 0, unchecked: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
