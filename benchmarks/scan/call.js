'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const load = name => require(path.join(root, 'server/ladder', name));
const { createBlockXml } = load('block');
const { callEntryFromInterface } = load('learn');
const { runProject } = load('project');

for (const count of [1, 8, 32]) {
  const ids = Array.from({ length: count }, (_, i) => i);
  const pins = prefix => ids.map(i => ({ name: prefix + i, type: 'Bool' }));
  const iface = { Input: pins('In'), Output: pins('Out') };
  const child = { name: 'Copy', type: 'FC', interface: iface,
    networks: ids.map(i => ({ dsl: 'NO(#In' + i + ') => COIL(#Out' + i + ')' })) };
  const args = ids.map(i => 'In' + i + '=#In' + i + ', Out' + i + '=#Out' + i).join(', ');
  const parent = { name: 'Line', type: 'FB', interface: iface,
    networks: [{ dsl: 'CALL("Copy", ' + args + ')' }] };
  const callCatalog = { Copy: callEntryFromInterface('FC', iface) };
  const documents = [child, parent].map(b => ({ name: b.name + '.xml', xml: createBlockXml(b, { callCatalog }).xml }));
  const values = (prefix, phase) => Object.fromEntries(ids.map(i => ['#' + prefix + i, (i + phase) % 2 === 0]));
  const manifest = { entry: 'Line', strictSymbols: true, cases: [{ name: 'alternate',
    steps: [0, 1].map(p => ({ run: 1000, set: values('In', p), expect: values('Out', p) })) }] };
  const samples = [];
  for (let round = 0; round < 7; round++) {
    const start = performance.now();
    const result = runProject('suite.json', { manifest, candidate: { documents }, trace: false });
    assert.equal(result.ok, true);
    if (round >= 2) samples.push(performance.now() - start);
  }
  console.log(count, 'pairs median ms', samples.sort((a, b) => a - b)[2].toFixed(2));
}
