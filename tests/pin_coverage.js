'use strict';

// Each mutation is masked by a check of the unaffected first output.
// The decoder must reject the structure before it executes that check.
const path = require('node:path');
const assert = require('node:assert/strict');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, readBlock } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const entry = 'FB_Transfer';
  const missed = [], controls = [];
  let rejected = 0;
  function run(xml, expect) {
    return runProject('suite.json', {
      candidate: { documents: [{ name: 'sample.xml', xml }] },
      manifest: { entry, strictSymbols: true, cases: [{ name: 'copy', steps: [{ run: 1, expect }] }] },
    });
  }
  function reject(xml, label, reason) {
    const result = readBlock(xml, { simulationOnly: true }).networks[0];
    if (result.complete) {
      assert.equal(run(xml, { '#A': 7 }).ok, true, label);
      missed.push(label);
      return;
    }
    assert.match(result.notes.join(' '), reason, label);
    assert.equal(readBlock(xml).networks[0].editable, false);
    assert.throws(() => run(xml, { '#A': 7 }), /sample.xml: FB_Transfer NW1:/);
    rejected++;
  }
  for (const portalVersion of ['16', '20']) {
    function fixture(dsl, expect) {
      const xml = createBlockXml({ name: entry, type: 'FB', portalVersion,
        interface: { Output: ['A', 'B', 'C', 'D', 'E'].map(name => ({ name, type: 'Int' })) },
        networks: [{ dsl }],
      }).xml;
      assert.equal(run(xml, expect).ok, true, dsl);
      controls.push(dsl);
      return xml;
    }
    for (let size = 2; size <= 5; size++) {
      const pins = ['#A','#B','#C','#D','#E'].slice(0, size);
      const xml = fixture('MOVE(7, ' + pins.join(', ') + ')', Object.fromEntries(pins.map(p => [p, 7])));
      const wire = xml.match(/<Wire\b[^>]*>[\s\S]*?<\/Wire>/g).find(w => w.includes('Name="out' + size + '"'));
      assert(wire);
      const card = xml.match(/<TemplateValue Name="Card"[^>]*>\d+<\/TemplateValue>/)[0];
      const reason = /MOVE.*(destination|Card|pin)/i;
      reject(xml.replace(wire, ''), 'missing tail', reason);
      reject(xml.replace(wire, wire.replace(/<IdentCon [^>]+\/>/, '<OpenCon UId="999"/>')), 'open tail', reason);
      reject(xml.replace(card, card.replace('>' + size, '>1')), 'wrong Card', reason);
      reject(xml.replace(card, card + card), 'duplicate Card', reason);
      reject(xml.replace(card, card.replace('>' + size, '>999999999')), 'oversized Card', reason);
      reject(xml.replace(card, '').replace('Name="out2"', 'Name="out77"'), 'gap without Card', reason);
      reject(xml.replace(card, '').replace('Name="out2"', 'Name="ot2"'), 'unknown pin', reason);
    }
    const mixed = fixture('MOVE(7, #A), ADD(2, 3, 4, #B, Int)', { '#A': 7, '#B': 9 });
    reject(mixed.replace('Name="in3"', 'Name="in5"').replace('>3</TemplateValue>', '>2</TemplateValue>'),
      'gap after second term', /Add.*pin/);
    reject(mixed.replace('>3</TemplateValue>', '>2</TemplateValue>'), 'short Card', /Add.*Card/);
    const chained = fixture('MOVE(7, #A), MOVE(4, #B) => MOVE(3, #C)', { '#A': 7, '#B': 4, '#C': 3 });
    const [, b, c] = Array.from(chained.matchAll(/<Part Name="Move" UId="(\d+)"/g), m => m[1]);
    const enable = '<NameCon UId="' + b + '" Name="en" />';
    assert(chained.includes(enable));
    reject(chained.replace(enable, '').replace('</Wires>', '<Wire UId="500"><NameCon UId="' +
      c + '" Name="eno"/>' + enable + '</Wire></Wires>'), 'detached ENO loop', /unreachable action/);
  }
  const summary = { controls: controls.length, rejected, missed: missed.length };
  if (require.main === module) console.log(summary);
  assert.deepEqual(missed, [], 'Silently accepted ' + missed.length + ' damaged networks');
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
