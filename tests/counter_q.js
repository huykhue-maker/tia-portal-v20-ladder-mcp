'use strict';

// A single counter output may be spelled Q in an exported network.
// Independent six-scan table: load/reset, rise, hold, fall, rise, reload.
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, readBlock } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const entry = 'FB_Batch';
  const bool = name => ({ name, type: 'Bool' });
  const stat = { original: 0, directLost: 0, chainBlocked: 0, replayed: 0, refused: 0 };
  for (const portalVersion of ['16','20']) {
    const make = dsl => createBlockXml({ type: 'FB', name: entry, portalVersion,
      interface: { Input: [bool('Tick'), bool('Clear')], Output: [bool('Done'), { name: 'Value', type: 'Int' }] },
      networks: [{ dsl }],
    }).xml;
    function run(xml, steps, requireOutputs) {
      return runProject('suite.json', {
        candidate: { documents: [{ name: 'counter.xml', xml }] },
        manifest: { entry, strictSymbols: true, cases: [{ name: 'batch', steps, requireOutputs }] },
      });
    }
    function refuse(xml) {
      assert.throws(() => run(xml, [{ run: 1, expect: { '#Value': 0 } }]), /counter.xml: FB_Batch NW1:.*(duplicate pin|counter pin)/);
      stat.refused++;
    }
    for (const [kind, pin, clear, counts] of [
      ['CTU', 'QU', 'R', [0, 1, 1, 1, 2, 0]],
      ['CTD', 'QD', 'LD', [2, 1, 1, 1, 0, 2]],
    ]) {
      const prefix = 'NO(#Tick) => ' + kind + '(#Batch, PV=2, ' + clear + '=NO(#Clear), CV=#Value';
      const steps = counts.map((value, i) => ({
        run: 1, set: { '#Tick': [1,2,4].includes(i), '#Clear': i === 0 || i === 5 },
        expect: { '#Value': value, '#Done': i === 4 },
      }));
      for (const direct of [true, false]) {
        const old = make(prefix + (direct ? ', ' + pin + '=#Done)' : ') => COIL(#Done)'));
        const required = { '#Done': [false,true] };
        assert.equal(run(old, steps, required).ok, true);
        stat.original++;
        const xml = old.replace('Name="' + pin + '"', 'Name="Q"');
        assert.notEqual(old, xml);
        const n = readBlock(xml, { simulationOnly: true }).networks[0];
        if (!n.complete) { stat.chainBlocked++; continue; }
        if (!run(xml, steps, required).ok) {
          // Checking CV alone previously hid the missing explicit Q binding.
          assert.equal(run(xml, steps.map(s => ({ ...s, expect: { '#Value': s.expect['#Value'] } }))).ok, true);
          stat.directLost++;
          continue;
        }
        const withMember = steps.map(s => ({ ...s, expect: { ...s.expect, '#Batch.Q': s.expect['#Done'] } }));
        assert.equal(run(xml, withMember, required).ok, true);
        const row = readBlock(xml).networks[0];
        assert.equal(row.editable, false);
        assert.match(row.notes.join(' '), /read-only.*\.Q/);
        assert.match(n.notes.join(' '), /read-only.*\.Q/);
        stat.replayed++;
        const name = xml.match(/<NameCon UId="\d+" Name="Q" \/>/)[0];
        refuse(xml.replace(name, name + name.replace('"Q"', '"' + pin + '"')));
        refuse(xml.replace(name, name.replace('"Q"', kind === 'CTU' ? '"QD"' : '"QU"')));
        refuse(xml.replace(name, name.replace('"Q"', '"Quality"')));
      }
    }
    if (stat.replayed) {
      const both = make('NO(#Tick) => CTUD(#Batch, PV=2, R=NO(#Clear), CV=#Value, QU=#Done)');
      refuse(both.replace('Name="QU"', 'Name="Q"'));
    }
  }
  if (stat.replayed) {
    const { inspect, format } = require(path.join(root, 'server/check-xml'));
    const sample = path.join(root, 'examples/counter');
    const view = inspect(path.join(sample, 'blocks'), { wiring: true });
    assert(view.readable);
    assert.match(format(view, 'text'), /read-only CTU#24.Q/);
    assert.match(format(view, 'html'), /CTU#24.Q<\/span>/);
    assert.equal(runProject(path.join(sample, 'suite.json')).ok, true);
  }
  if (require.main === module) console.log(stat);
  assert.deepEqual(stat, { original: 8, directLost: 0, chainBlocked: 0, replayed: 8, refused: 26 });
}

if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
