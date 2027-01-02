'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let missed = 0;
  for (const type of ['LWord', 'ULInt']) {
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
    const high = 2 ** 52, mid = 2 ** 32;
    for (const [fn, inputs, expected] of [
      ['W_AND', [high + 3, high + 5], high + 1],
      ['W_OR', [mid, high, 7], high + mid + 7],
      ['W_XOR', [high, mid, high + 1], mid + 1],
      ['W_AND', [Number.MAX_SAFE_INTEGER, high + mid, mid], mid],
      ['W_XOR', [high, high], 0],
      ['W_OR', [1, 2], 3],
    ]) {
      const result = run(fn, inputs, expected);
      if (result.status !== 'passed') missed++;
    }
  }
  assert.equal(missed, 0);
}
if (require.main === module) test();
module.exports = test;
