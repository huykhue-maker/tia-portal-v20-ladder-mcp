'use strict';
// Insert one extra rail, leaving the manifest and both expected outputs unchanged.
const assert = require('node:assert/strict');
const path = require('node:path');
const { examples } = require('../examples/inspection/wiring');

function test(root = path.resolve(__dirname, '..')) {
  const { readBlock } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const stats = { controls: 0, blocked: 0, sparsePass: 0, denseFail: 0 };
  function run(xml, dense) {
    const steps = (dense ? [true, false] : [true]).map(start => ({
      run: 1, set: { '#Start': start }, expect: { '#Ready': start, '#Lamp': start },
    }));
    return runProject('suite.json', {
      candidate: { documents: [{ name: 'rail.xml', xml }] },
      manifest: { entry: 'FB_A', strictSymbols: true, cases: [{ name: 'follow', steps }] },
    });
  }
  for (const profile of ['16', '20']) {
    const { original } = examples(profile);
    const wires = original.match(/<Wire\b[^>]*>[\s\S]*?<\/Wire>/g);
    assert.equal(wires.length, 5);
    for (const wire of wires) {
      const ends = wire.match(/<[^>]+\/>/g);
      const swapped = original.replace(wire, wire.slice(0, wire.indexOf('>') + 1) + ends.reverse().join('') + '</Wire>');
      assert.equal(run(swapped, true).ok, true);
      stats.controls++;
      for (const bad of [wire.replace('>', '><Powerrail />'), wire.replace('</Wire>', '<Powerrail /></Wire>')]) {
        const xml = original.replace(wire, bad);
        const nw = readBlock(xml, { simulationOnly: true }).networks[0];
        if (nw.complete) {
          if (run(xml, false).ok) stats.sparsePass++;
          if (!run(xml, true).ok) stats.denseFail++;
          continue;
        }
        assert(nw.notes.includes('ambiguous Powerrail on Wire ' + wire.match(/UId="(\d+)"/)[1]), nw.notes.join(' '));
        assert.equal(readBlock(xml).networks[0].editable, false);
        assert.throws(() => run(xml, false), /rail.xml: FB_A NW1:/);
        stats.blocked++;
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.equal(stats.blocked, 20);
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
