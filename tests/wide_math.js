'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let missed = 0;
  for (const type of ['LInt', 'ULInt', 'LWord']) {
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
    const max = Number.MAX_SAFE_INTEGER;
    assert.equal(run('ADD', [max - 1, 1], max).status, 'passed');
    assert.equal(run('DIV', [7, 2], 3).status, 'passed');
    assert.equal(run('MOD', [7, 2], 1).status, 'passed');
    if (type === 'LInt') assert.equal(run('DIV', [-7, 2], -3).status, 'passed');
    for (const [fn, args] of [['ADD', [max, 2]], ['MUL', [max, 2]], ['MUL', [max, 2, 0]], ['SUB', type === 'LInt' ? [-max, 2] : [1, 2]]]) {
      const result = run(fn, args, 1);
      if (result.status !== 'error') missed++;
      else assert.match(result.message, /unsafe .* result/);
    }
  }
  assert.equal(missed, 0);
}
if (require.main === module) test();
module.exports = test;
