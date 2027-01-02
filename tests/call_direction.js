'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, readBlock } = require(path.join(root, 'server/ladder/block'));
  const { callEntryFromInterface } = require(path.join(root, 'server/ladder/learn'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const stats = { controls: 0, blocked: 0, passed: 0 };
  const bool = name => ({ name, type: 'Bool' });
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    const callee = createBlockXml({ name: 'CopyBit', type, portalVersion,
      interface: { Input: [bool('Sense')], Output: [bool('Ready')] },
      networks: [{ dsl: 'NO(#Sense) => COIL(#Ready)' }],
    }).xml;
    const entry = callEntryFromInterface(type, readBlock(callee).interface);
    const caller = { name: 'Line', type: 'FB', portalVersion,
      interface: { Input: [bool('Start')], Output: [bool('Lamp')] },
      networks: [{ dsl: 'CALL("CopyBit", ' + (type === 'FB' ? 'inst=#Unit, ' : '') + 'Sense=#Start, Ready=#Lamp)' }],
    };
    const xml = createBlockXml(caller, { callCatalog: { CopyBit: entry } }).xml;
    const run = (source, strictSymbols, target = callee) => runProject('suite.json', {
      candidate: { documents: [{ name: 'Line.xml', xml: source }, { name: 'CopyBit.xml', xml: target }] },
      manifest: { entry: 'Line', strictSymbols, cases: [{ name: 'follow',
        steps: [true, false].map(start => ({ run: 1, set: { '#Start': start }, expect: { '#Lamp': start } })),
      }] },
    });
    for (const strict of [true, false]) {
      assert.equal(run(xml.replace('Parameter Name="Sense"', 'Parameter Name="sENSE"'), strict).ok, true);
      stats.controls++;
      for (const [pin, section] of [['Sense', 'Input'], ['Ready', 'Output']]) {
        for (const wrong of ['Input', 'Output', 'InOut', 'Return']) {
          if (wrong === section) continue;
          const source = xml.replace('Parameter Name="' + pin + '" Section="' + section + '"',
            'Parameter Name="' + pin + '" Section="' + wrong + '"');
          assert.notEqual(source, xml);
          let result;
          try { result = run(source, strict); }
          catch (error) {
            assert.equal(error.message, 'Line NW1: CALL CopyBit.' + pin + ' declares ' + wrong + ', expected ' + section);
            stats.blocked++;
            continue;
          }
          assert.equal(result.ok, true);
          stats.passed++;
        }
      }
      // When replaying R6, finish counting direction failures before asserting.
      if (stats.passed) continue;
      const extra = xml.replace('</CallInfo>', '<Parameter Name="Spare" Section="Input" Type="Bool" /></CallInfo>');
      assert.throws(() => run(extra, strict), /Line NW1: unknown parameter CopyBit.Spare/);
      const spare = callee.replace('<Section Name="Input">', '<Section Name="Input"><Member Name="Spare" Datatype="Bool" />');
      assert.equal(run(extra, strict, spare).ok, true);
      if (type === 'FC') {
        const ret = extra.replace('Name="Spare" Section="Input"', 'Name="Ret_Val" Section="Return"');
        assert.equal(run(ret, strict, callee.replace('Datatype="Void"', 'Datatype="Bool"')).ok, true);
        assert.throws(() => run(ret, strict), /unknown parameter CopyBit.Ret_Val/);
      }
      const duplicate = callee.replace('Name="Ready"', 'Name="sENSE"');
      assert.notEqual(duplicate, callee);
      assert.throws(() => run(xml, strict, duplicate), /ambiguous parameter CopyBit.sENSE/);
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 8, blocked: 48, passed: 0 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
