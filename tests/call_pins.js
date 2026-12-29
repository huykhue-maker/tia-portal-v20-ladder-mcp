'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, readBlock } = require(path.join(root, 'server/ladder/block'));
  const { callEntryFromInterface } = require(path.join(root, 'server/ladder/learn'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const stats = { controls: 0, blocked: 0, passed: 0, other: 0 };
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
    const id = xml.match(/<Call UId="(\d+)"/)[1];
    const run = source => runProject('suite.json', {
      candidate: { documents: [{ name: 'Line.xml', xml: source }, { name: 'CopyBit.xml', xml: callee }] },
      manifest: { entry: 'Line', strictSymbols: true, cases: [{ name: 'follow',
        steps: [true, false].map(start => ({ run: 1, set: { '#Start': start }, expect: { '#Lamp': start } })),
      }] },
    });
    function reject(source, reason) {
      assert.notEqual(source, xml);
      let nw;
      try { nw = readBlock(source, { simulationOnly: true }).networks[0]; }
      catch (e) { if (require.main === module) console.log(e.message); stats.other++; return; }
      if (nw.complete || !nw.notes.some(note => reason.test(note))) {
        try {
          if (run(source).ok) { stats.passed++; return; }
        } catch { /* Old code may fail late for an unrelated reason. */ }
        stats.other++;
        return;
      }
      assert.equal(readBlock(source).networks[0].editable, false);
      assert.throws(() => run(source), /Line.xml: Line NW1:/);
      stats.blocked++;
    }
    for (const source of [xml, xml.replace('Name="en"', 'Name="EN"').replace('Name="Ready" />', 'Name="reaDY" />'),
      xml.replace('</Wires>', '<Wire UId="777"><NameCon UId="' + id + '" Name="eno" /><OpenCon UId="778" /></Wire></Wires>')]) {
      assert.equal(run(source).ok, true);
      stats.controls++;
    }
    for (const wire of xml.match(/<Wire\b[^>]*>[\s\S]*?<\/Wire>/g)) {
      reject(xml.replace(wire, wire.replace('</Wire>', '<NameCon UId="' + id + '" Name="Readyy" /></Wire>')),
        /unsupported CALL pin CopyBit#\d+\.Readyy/);
    }
    const param = xml.match(/<Parameter Name="Sense"[^>]*\/>/)[0];
    for (const name of ['EN', 'eNo', 'sEnSe']) {
      reject(xml.replace(param, param + param.replace('Sense', name)), /ambiguous CALL parameter/);
    }
    reject(xml.replace(param, param.replace('Section="Input"', 'Section="Outpt"')), /unsupported CALL section/);
    reject(xml.replace(param, param.replace(' Name="Sense"', '')), /missing CALL parameter name/);
    reject(xml.replace('</CallInfo>', '</CallInfo><CallInfo Name="Other" BlockType="FC" />'), /expected one CallInfo/);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 12, blocked: 36, passed: 0, other: 0 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
