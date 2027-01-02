'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, createDbXml, readBlock } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  for (const portalVersion of ['16', '20']) {
    const build = dsl => createBlockXml({ name: 'Line', type: 'FB', portalVersion,
      interface: { Input: [{ name: 'A', type: 'Array[0..1] of Bool' }, { name: 'Packed', type: 'Word' },
        { name: 'I', type: 'Int' }, { name: 'Keys', type: 'Array[0..1] of Word' }],
        Output: [{ name: 'Q', type: 'Bool' }] }, networks: [{ dsl }] }).xml;
    const source = build('NO(#A[#Packed]) => COIL(#Q)').replace('<Component Name="Packed"',
      '<Component Name="Packed" SliceAccessModifier="b1"');
    const db = createDbXml({ name: 'Store', kind: 'GlobalDB', members: [{ name: 'Packed', type: 'Word' }] });
    function run(xml, trace, steps) {
      return runProject('suite.json', { trace, candidate: { documents: [{ name: 'Line.xml', xml }, { name: 'Store.xml', xml: db }] },
        manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: 'index', steps }] } }).cases[0];
    }
    const sample = (set, expected = true) => ({ run: 1, set: { '#A[0]': true, '#A[1]': false, ...set }, expect: { '#Q': expected } });
    for (const trace of [true, false]) {
      const missing = run(source, trace, [sample({})]);
      assert.equal(missing.status, 'error');
      assert.match(missing.message, /initialized integer index #Packed\.%B1/);
      for (const [index, variable] of [['#Packed', '#Packed'], ['#Keys[#I]', '#Keys[1]'], ['"Store".Packed', '"store".packed']]) {
        const xml = build('NO(#A[' + index + '.%B1]) => COIL(#Q)');
        const network = readBlock(xml).networks[0];
        assert.equal(network.editable, true, network.notes.join(' '));
        assert.ok(network.dsl.includes(index + '.%B1'));
        const unset = run(xml, trace, [sample({ '#I': 1 })]);
        assert.equal(unset.status, 'error');
        assert.match(unset.message, /initialized integer index/);
        const c = run(xml, trace, [sample({ '#I': 1, [variable]: 255 }), sample({ [variable]: 256 }, false)]);
        assert.equal(c.status, 'passed', c.message);
        assert.match(run(xml, trace, [sample({ '#I': 1, [variable]: 512 })]).message, /outside 0\.\.1/);
      }
    }
    assert.throws(() => run(build('NO(#A[#Packed.%X0]) => COIL(#Q)'), false, [sample({})]), /non-integer index/);
  }
}
if (require.main === module) test();
module.exports = test;
