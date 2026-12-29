'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const xml = createBlockXml({ type: 'FB', name: 'Line',
    interface: { Input: [{ name: 'Enable', type: 'Bool' }, { name: 'A', type: 'Array[-1..16] of Int' }],
      Output: [{ name: 'Q', type: 'Int' }] },
    networks: [{ dsl: 'NO(#Enable) => MOVE(#A[1], #Q)' }],
  }).xml;
  const run = (literal, enabled, index, type = 'DInt') => {
    const source = xml.replace('<ConstantType>DInt</ConstantType>', '<ConstantType>' + type + '</ConstantType>')
      .replace('<ConstantValue>1</ConstantValue>', '<ConstantValue>' + literal + '</ConstantValue>');
    return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml: source }] },
      manifest: { entry: 'Line', strictSymbols: true, cases: [{ name: 'literal',
        steps: [{ run: 1, set: { '#Enable': enabled, '#Q': 7, ['#A[' + index + ']']: 42 },
          expect: { '#Q': enabled ? 42 : 7 } }] }] } });
  };
  for (const enabled of [false, true]) {
    for (const literal of ['2#102', '8#18', '2#_1', '16#1_', '1__0', '0xA', '1.0', '1e1', ' ']) {
      assert.throws(() => run(literal, enabled, 1), /Array index must be an integer/, literal);
    }
    for (const type of ['Bool', 'Real', 'Time']) {
      assert.throws(() => run('1', enabled, 1, type), /Array index must be an integer/, type);
    }
    for (const [literal, index] of [['-1', -1], ['1_0', 10], ['2#10_10', 10], ['8#12', 10], ['10#10', 10], ['16#A', 10]]) {
      const result = run(literal, enabled, index);
      assert.ok(result.ok, literal + ' ' + result.cases[0].message);
    }
    assert.throws(() => run('16#11', enabled, 1), /outside -1\.\.16/);
  }
}
if (require.main === module) test();
module.exports = test;
