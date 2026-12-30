'use strict';

// A healthy second network hides missing timer outputs from a sparse suite.
// Mutate the source pins after generation, never the expected test result.
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, readBlock } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const entry = 'FB_Hold';
  const bool = name => ({ name, type: 'Bool' });
  const stats = { controls: 0, blocked: 0, missed: 0 };
  function run(xml) {
    return runProject('suite.json', {
      candidate: { documents: [{ name: 'hold.xml', xml }] },
      manifest: { entry, strictSymbols: true, cases: [{ name: 'sparse', steps: [
        { run: 1, set: { '#Tick': true, '#Clear': false }, expect: { '#Healthy': true } },
      ] }] },
    });
  }
  function control(xml, outputs) {
    const nw = readBlock(xml, { simulationOnly: true }).networks[0];
    assert(nw.complete, nw.notes.join(' '));
    for (const output of outputs) assert(nw.dsl.includes(output), nw.dsl);
    assert.equal(run(xml).ok, true);
    stats.controls++;
  }
  function reject(xml, reason) {
    const nw = readBlock(xml, { simulationOnly: true }).networks[0];
    if (nw.complete) {
      assert.equal(run(xml).ok, true);
      stats.missed++;
      return;
    }
    assert.match(nw.notes.join(' '), reason);
    assert.equal(readBlock(xml).networks[0].editable, false);
    assert.throws(() => run(xml), /hold.xml: FB_Hold NW1:/);
    stats.blocked++;
  }
  for (const portalVersion of ['16', '20']) {
    for (const kind of ['TON', 'TOF', 'TP', 'TONR', 'CTU', 'CTD', 'CTUD']) {
      const counter = kind.startsWith('C');
      const value = counter ? 'CV' : 'ET';
      const done = counter ? (kind === 'CTD' ? 'QD' : 'QU') : 'Q';
      const reset = kind === 'TONR' ? ', R=#Clear' : '';
      const params = counter ? 'PV=2' : 'PT=T#100ms';
      const xml = createBlockXml({ name: entry, type: 'FB', portalVersion,
        interface: { Input: [bool('Tick'), bool('Clear')],
          Output: [bool('Done'), bool('Healthy'), { name: 'Elapsed', type: counter ? 'Int' : 'Time' }] },
        networks: [
          { dsl: 'NO(#Tick) => ' + kind + '(#T, ' + params + ', ' + done + '=#Done, ' + value + '=#Elapsed' + reset + ')' },
          { dsl: 'NO(#Tick) => COIL(#Healthy)' },
        ],
      }).xml;
      control(xml, ['#Done', '#Elapsed']);
      for (const pin of [done, value]) {
        const wire = xml.match(/<Wire\b[^>]*>[\s\S]*?<\/Wire>/g).find(w => w.includes('Name="' + pin + '"'));
        const id = wire.match(/<IdentCon [^>]+\/>/)[0];
        const open = '<OpenCon UId="999" />';
        const optional = xml.replace(wire, wire.replace(id, open));
        control(optional, [pin === done ? '#Elapsed' : '#Done']);
        reject(xml.replace(wire, wire.replace(id, '')), /incomplete Wire/);
        reject(xml.replace(wire, wire.replace(id, id + open)), /ambiguous OpenCon/);
      }
      if (counter) continue;
      control(xml.replace('Name="ET"', 'Name="et"').replace('Name="Q"', 'Name="q"'), ['#Done', '#Elapsed']);
      for (const pin of reset ? ['Q', 'ET', 'R'] : ['Q', 'ET']) {
        const bad = xml.replace('Name="' + pin + '"', 'Name="' + pin + 'x"');
        assert.notEqual(bad, xml);
        reject(bad, new RegExp('unsupported timer pin ' + kind + '#[0-9]+\\.' + pin + 'x'));
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.equal(stats.missed, 0);
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
