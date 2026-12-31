'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');

function test() {
  for (const type of ['FC', 'FB']) {
    const child = { type, name: 'Stamp', interface: { Output: [{ name: 'Packed', type: 'Int' }] },
      networks: [{ dsl: 'MOVE(0, #Packed)' }, { dsl: 'MOVE(128, #Packed.%B1)' }] };
    const parent = { type: 'FB', name: 'Line',
      interface: { Output: [{ name: 'Packed', type: 'UInt' }, { name: 'Result', type: 'Int' }] },
      networks: [{ dsl: 'MOVE(128, #Packed.%B1)' },
        { dsl: 'CALL("Stamp", ' + (type === 'FB' ? 'inst=#Unit, ' : '') + 'Packed=#Result)' }] };
    const callCatalog = { Stamp: callEntryFromInterface(type, child.interface) };
    const documents = [parent, child].map(b => ({ name: b.name + '.xml', xml: createBlockXml(b, { callCatalog }).xml }));
    const manifest = { entry: 'Line', strictSymbols: true, cases: [{ name: type,
      steps: [{ run: 1, expect: { '#Packed': 32768, '#Result': -32768 } }] }] };
    // A slice write needs the untouched low byte in the parent. The child
    // initializes its own backing value with a full MOVE before its slice.
    const unset = runProject('suite.json', { manifest, candidate: { documents } }).cases[0];
    assert.equal(unset.status, 'error');
    assert.match(unset.message, /invalid MOVE destination: expected initialized slice backing value/);
    manifest.cases[0].init = { '#Packed': 0 };
    const result = runProject('suite.json', { manifest, candidate: { documents } });
    assert.equal(result.ok, true, JSON.stringify(result.cases[0].result?.expects || result.cases[0].message));
  }
}
if (require.main === module) test();
module.exports = test;
