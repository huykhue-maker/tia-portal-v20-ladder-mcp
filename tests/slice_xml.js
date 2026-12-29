'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');

function test() {
  for (const portalVersion of ['16', '20']) {
    const build = dsl => createBlockXml({ type: 'FB', name: 'Line', portalVersion,
      interface: { Output: [{ name: 'Q', type: 'Bool' }] }, networks: [{ dsl }] }).xml;
    const xml = build('NO("Packet".Flags.%X1) => COIL(#Q)');
    const network = source => readBlock(source).networks[0];
    assert.equal(network(xml).editable, true);
    assert.match(network(xml).dsl, /%X1/i);
    const bad = (source, reason) => {
      const nw = readBlock(source, { simulationOnly: true }).networks[0];
      assert.equal(network(source).editable, false);
      assert.equal(nw.complete, false);
      assert.match(nw.notes.join(' '), reason);
    };
    for (const invalid of ['x64', 'B8', 'w4', 'D2', '', 'bad']) {
      const changed = xml.replace('SliceAccessModifier="x1"', 'SliceAccessModifier="' + invalid + '"');
      assert.notEqual(changed, xml);
      bad(changed, /invalid slice modifier/);
    }
    const early = xml.replace('Name="Packet"', 'Name="Packet" SliceAccessModifier="x2"');
    bad(early, /non-final component/);
    bad(early.replace(' SliceAccessModifier="x1"', ''), /non-final component/);
    const timer = build('TON(#Clock, PT=T#1s)');
    assert.equal(network(timer).editable, true);
    bad(timer.replace('Name="Clock" />', 'Name="Clock" SliceAccessModifier="x0" />'), /slice on instance/);
    assert.throws(() => build('TON(#Clock.%X0, PT=T#1s)'), /slice on instance/);
  }
}
if (require.main === module) test();
module.exports = test;
