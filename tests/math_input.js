'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function run(portalVersion, type, fn, args, steps) {
  const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
    interface: { Input: [{ name: 'X', type: 'Real' }], Output: [{ name: 'Q', type }] },
    networks: [{ dsl: fn + '(' + args + ', #Q, ' + type + ')' }],
  }).xml;
  return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
    manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: fn, steps }] },
  }).cases[0];
}

function test() {
  let accepted = 0, unchecked = 0, wrong = 0;
  const step = (x, expected) => ({ run: 1, set: { '#X': x }, expect: { '#Q': expected } });
  for (const version of ['16', '20']) {
    for (const [width, names] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
      [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
      for (const type of names) {
        const signed = type === names.at(-1);
        const max = width === 64 ? Number.MAX_SAFE_INTEGER : 2 ** (width - Number(signed)) - 1;
        const min = !signed ? 0 : width === 64 ? Number.MIN_SAFE_INTEGER : -max - 1;
        const invalid = (fn, args, steps) => {
          const result = run(version, type, fn, args, steps);
          if (result.status === 'passed') accepted++;
          else if (result.status !== 'error') unchecked++;
          else assert.match(result.message, /arithmetic input|integer literal|unsafe .* operand/);
        };
        // #X changes after a valid scan. Even operands hidden by a zero or
        // discarded by a min/max must be validated before computing a result.
        for (const [fn, args, first, second] of [
          ['ADD', [1, '#X'], 2, 2], ['SUB', ['#X', 1], 0, 0], ['MUL', [0, 1, '#X'], 0, 0],
          ['DIV', [3, '#X'], 3, 2], ['MOD', [3, '#X'], 0, 0],
          ['MIN', [0, '#X'], 0, 0], ['MAX', ['#X', 2], 2, 2],
        ]) invalid(fn, args, [step(1, first), step(1.5, second)]);
        invalid('ADD', ['TRUE', 1], [step(0, 2)]);
        invalid('SUB', [2, 'T#1ms'], [step(0, 1)]);
        invalid('MUL', [0, 1, 1.5], [step(0, 0)]);
        invalid('ADD', ['#X', 1], [step(min - 1, min)]);
        invalid('SUB', ['#X', 1], [step(max + 1, max)]);
        const valid = (fn, args, steps) => {
          if (run(version, type, fn, args, steps).status !== 'passed') wrong++;
        };
        valid('ADD', ['#X', 0], [step(min, min), step(max, max)]);
        valid('SUB', [max, '#X'], [step(max, 0)]);
        valid('MUL', ['#X', 1, '16#7_F'], [step(1, 127)]);
        valid('DIV', [7, 2], [step(0, 3)]);
        valid('MOD', [7, 2], [step(0, 1)]);
        valid('MIN', [min, max], [step(0, min)]);
        valid('MAX', [min, max], [step(0, max)]);
      }
    }
    for (const type of ['Real', 'LReal']) {
      assert.equal(run(version, type, 'ADD', ['#X', 1], [step(1.5, 2.5)]).status, 'passed');
    }
  }
  assert.deepEqual({ accepted, unchecked, wrong }, { accepted: 0, unchecked: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
