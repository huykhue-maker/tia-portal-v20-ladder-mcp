'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let missed = 0;
  for (const type of ['LInt', 'ULInt', 'LWord']) {
    const run = (literal, expected) => {
      const xml = createBlockXml({ name: 'Line', type: 'FB',
        interface: { Output: [{ name: 'Q', type }] },
        networks: [{ dsl: 'MOVE(' + literal + ', #Q)' }],
      }).xml;
      assert.ok(xml.includes('<ConstantType>' + type + '</ConstantType>'));
      return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols: true, entry: 'Line',
          cases: [{ name: 'move', steps: [{ run: 1, expect: { '#Q': expected } }] }] },
      }).cases[0];
    };
    for (const value of ['9007199254740991', '16#1F_FFFF_FFFF_FFFF']) {
      assert.equal(run(value, Number.MAX_SAFE_INTEGER).status, 'passed');
    }
    for (const value of ['9007199254740993', '16#20_0000_0000_0001', '9007199254740992']) {
      const result = run(value, 1);
      if (result.status !== 'error') missed++;
      else assert.match(result.message, /invalid .* integer literal/);
    }
  }
  assert.equal(missed, 0);
}
if (require.main === module) test();
module.exports = test;
