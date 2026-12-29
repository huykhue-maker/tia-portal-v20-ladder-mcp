'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { parseOperandString } = require('../server/ladder/dsl');
const { runProject } = require('../server/ladder/project');

function test() {
  for (const portalVersion of ['16', '20']) {
    const build = dsl => createBlockXml({ name: 'Line', type: 'FB', portalVersion,
      interface: { Input: [{ name: 'A', type: 'Array[0..15] of Bool' }], Output: [{ name: 'Q', type: 'Bool' }] },
      networks: [{ dsl }] }).xml;
    const source = build('NO(#A[10]) => COIL(#Q)');
    for (const value of ['16#A', '2#10_10', '8#12', '10#10', '1_0', '+10']) {
      const xml = source.replace('<ConstantValue>10<', '<ConstantValue>' + value + '<');
      const network = readBlock(xml).networks[0];
      assert.equal(network.editable, true, value);
      const rebuilt = build(network.dsl);
      assert.ok(rebuilt.includes('<ConstantValue>' + value + '</ConstantValue>'));
      for (const strictSymbols of [true, false]) {
        const result = runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml: rebuilt }] },
          manifest: { entry: 'Line', strictSymbols, cases: [{ name: value,
            steps: [true, false].map(v => ({ run: 1, set: { '#A[10]': v }, expect: { '#Q': v } })) }] } });
        assert.equal(result.ok, true, result.cases[0].message);
      }
      const typed = xml.replace('<ConstantType>DInt<', '<ConstantType>UInt<');
      assert.equal(readBlock(typed).networks[0].editable, false);
      assert.equal(readBlock(typed, { simulationOnly: true }).networks[0].complete, true);
    }
  }
  for (const [literal, type] of [['16#80000000', 'UDInt'], ['4294967295', 'UDInt'], ['-2147483649', 'LInt']]) {
    assert.equal(parseOperandString('#A[' + literal + ']').idx[0][0].type, type);
  }
  for (const value of ['2#102', '8#9', '1__0', '16#', '16#20000000000000', '-9007199254740992']) {
    assert.throws(() => parseOperandString('#A[' + value + ']'), /invalid array index/i);
  }
}
if (require.main === module) test();
module.exports = test;
