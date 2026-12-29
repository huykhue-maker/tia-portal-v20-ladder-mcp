'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { readBlock } = require(path.join(root, 'server/ladder/block'));
  const { emptyLearned } = require(path.join(root, 'server/ladder/learn'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const dir = path.join(root, 'examples/inspection');
  const read = file => fs.readFileSync(path.join(dir, file), 'utf8');
  const xml = read('blocks/FB_Inspection.xml');
  const run = source => runProject('suite.json', {
    candidate: { documents: [
      { name: 'FB_Inspection.xml', xml: source },
      { name: 'FB_Delay.xml', xml: read('blocks/FB_Delay.xml') },
      { name: 'FC_Eligible.xml', xml: read('blocks/functions/FC_Eligible.xml') },
    ] },
    manifest: JSON.parse(read('outputs.json')),
  });
  assert.equal(run(xml).ok, true);
  assert.deepEqual(readBlock(xml).networks.map(n => n.editable), [true, true]);
  const inst = xml.match(/<Instance\b[^>]*>[\s\S]*?<\/Instance>/)[0];
  const same = inst.replace(/UId="\d+"/, 'UId="801"');
  const other = same.replace('Name="Delay"', 'Name="Other"');
  assert.notEqual(same, inst);
  assert.notEqual(other, same);
  // Different UIds isolate ambiguity from duplicate identifier checks.
  const variants = [
    [xml.replace(inst, inst + same), 1],
    [xml.replace(inst, inst + other), 1],
    [xml.replace(inst, other + inst), 1],
    [xml.replace(inst, inst + other + same.replace('801', '802')), 1],
    [xml.replace('</CallInfo>', same.replace('801', '803') + other + '</CallInfo>'), 0],
  ];
  for (const [source, index] of variants) {
    const learned = emptyLearned();
    const networks = readBlock(source, { simulationOnly: true, ctx: { learned } }).networks;
    assert.deepEqual(Object.keys(learned.calls), [index === 0 ? 'FB_Delay' : 'FC_Eligible']);
    assert.doesNotMatch(networks[index].dsl, /inst=/i);
    assert.equal(networks[index].complete, false);
    assert.match(networks[index].notes.join(' '), /multiple Instance elements at Call#\d+/);
    assert.equal(networks[1 - index].complete, true);
    assert.equal(readBlock(source).networks[index].editable, false);
    assert.throws(() => run(source), new RegExp('FB_Inspection NW' + (index + 1) + ':.*multiple Instance'));
  }
  if (require.main === module) console.log({ blocked: variants.length });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
