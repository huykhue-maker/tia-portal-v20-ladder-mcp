'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let missed = 0;
  for (const type of ['LWord', 'ULInt', 'LInt', 'SInt', 'Int', 'DInt', 'USInt', 'UInt', 'UDInt']) {
    const run = (fn, args, expected) => {
      const xml = createBlockXml({ name: 'Line', type: 'FB',
        interface: { Output: [{ name: 'Q', type }] },
        networks: [{ dsl: fn + '(' + args + ', #Q, ' + type + ')' }],
      }).xml;
      return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols: true, entry: 'Line',
          cases: [{ name: fn, steps: [{ run: 1, expect: { '#Q': expected } }] }] },
      }).cases[0];
    };
    const width = { SInt: 8, Int: 16, DInt: 32 }[type.replace(/^U/, '')];
    if (width) {
      const signBit = 2 ** (width - 1);
      const samples = type.startsWith('U') ? [
        ['SHR', signBit, 1, signBit / 2], ['SHL', 1, width - 1, signBit],
        ['SHR', signBit, width, 0],
      ] : [
        ['SHR', -7, 1, -4], ['SHR', -1, 0, -1], ['SHR', -3, width, -1],
        ['SHR', -signBit, width + 1, -1], ['SHL', 1, width - 1, -signBit],
        ['SHL', -2, 1, -4], ['SHL', -1, width, 0], ['SHR', 7, 1, 3],
      ];
      for (const [fn, value, count, expected] of samples) {
        if (run(fn, [value, count], expected).status !== 'passed') missed++;
      }
      continue;
    }
    const signed = type === 'LInt' ? [
      ['SHR', -7, 1, -4], ['SHR', -1, 0, -1], ['SHR', -2, 63, -1],
      ['SHR', -3, 64, -1], ['SHL', -1, 40, -(2 ** 40)],
      ['SHL', -(2 ** 32) + 1, 32, 2 ** 32], ['SHL', -1, 64, 0],
    ] : [];
    for (const [fn, input, count, expected] of [
      ...signed,
      ['SHL', 1, 32, 2 ** 32], ['SHL', 1, 52, 2 ** 52],
      ['SHR', 2 ** 40, 32, 256], ['SHR', 2 ** 40, 0, 2 ** 40],
      ['SHL', 2 ** 32 + 1, 32, 2 ** 32], ['SHL', 1, 64, 0], ['SHR', 7, 1, 3],
    ]) {
      const result = run(fn, [input, count], expected);
      if (result.status !== 'passed') missed++;
    }
    const unsafe = run('SHL', [1, 53], 0);
    if (unsafe.status !== 'error') missed++;
    else assert.match(unsafe.message, /unsafe .* shift/);
  }
  assert.equal(missed, 0);
}
if (require.main === module) test();
module.exports = test;
