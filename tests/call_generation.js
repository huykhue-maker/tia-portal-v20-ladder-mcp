'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const D = require(path.join(root, 'server/ladder/dsl'));
  const B = require(path.join(root, 'server/ladder/block'));
  const cases = { accepted: 0, rejected: 0 };
  function reject(fn, rx) {
    try { fn(); cases.accepted++; }
    catch (e) { assert.match(e.message, rx); cases.rejected++; }
  }
  for (const dsl of ['CALL("A", Q=#Left, Q=#Right)', 'CALL("A", Q=#Left, q=#Right)',
    'CALL("A", inst=#Unit, Inst=#Other)', 'TON(#T, PT=T#1s, pt=T#2s)']) {
    reject(() => D.parseNetwork(dsl), /duplicate named argument/i);
  }
  // Separate actions can reuse names.
  D.parseNetwork('CALL("A", Q=#Left) => CALL("B", q=#Right)');
  for (const portalVersion of ['16', '20']) {
    const param = (name, section='Output') => ({ name, section, type: 'Bool' });
    const build = (extra, inst='') => B.createBlockXml({
      portalVersion, name: 'Line', type: 'FB', interface: { Output: [{ name: 'Lamp', type: 'Bool' }] },
      networks: [{ dsl: 'CALL("FC_Test", Ready=#Lamp' + inst + ')' }],
    }, { callCatalog: { FC_Test: { blockType: 'FC', params: [param('Ready'), ...extra] } } }).xml;
    for (const section of ['Output', 'InOut', 'Return']) {
      reject(() => build([param('Second', section)], ', Second=#Lamp'), /overlapping CALL writes/);
    }
    assert(build([param('Sense', 'Input')], ', Sense=#Lamp'));
    const xml = build([]);
    assert(B.readBlock(xml).networks[0].editable);
    for (const name of ['en', 'ENO', 'iNsT', 'ready']) {
      reject(() => build([param(name)]), /ambiguous CALL parameter/);
    }
    reject(() => build([param('Spare', 'Outpt')]), /unsupported CALL section/);
    reject(() => build([], ', inst="DB_Unit"'), /cannot take an instance/);
  }
  if (require.main === module) console.log(cases);
  assert.deepEqual(cases, { accepted: 0, rejected: 22 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
