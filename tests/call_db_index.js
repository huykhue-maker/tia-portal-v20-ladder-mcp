'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, createDbXml } = require(path.join(root, 'server/ladder/block'));
  const { callEntryFromInterface } = require(path.join(root, 'server/ladder/learn'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  for (const portalVersion of ['16', '20']) {
    const db = createDbXml({ name: 'DB_Line', kind: 'GlobalDB', portalVersion, members: [
      { name: 'Flags', type: 'Array[-1..1] of Bool' },
      { name: 'Route', type: 'Array[0..1] of Int' },
    ] });
    const child = { name: 'Split', type: 'FC', portalVersion,
      interface: { Output: ['Hi', 'Lo'].map(name => ({ name, type: 'Bool' })) },
      networks: [{ dsl: 'TRUE => COIL(#Hi)' }, { dsl: 'FALSE => COIL(#Lo)' }] };
    const callCatalog = { Split: callEntryFromInterface('FC', child.interface) };
    const caller = { name: 'Line', type: 'FB', portalVersion,
      interface: { Input: ['I', 'J'].map(name => ({ name, type: 'Int' })) },
      networks: [{ dsl: 'CALL("Split", Hi="db_LINE".fLaGs["DB_line".rOUTE[#I]], Lo="Db_Line".FLAGS["db_LINE".Route[#J]])' }] };
    const documents = [child, caller].map(b => ({ name: b.name + '.xml', xml: createBlockXml(b, { callCatalog }).xml }));
    documents.push({ name: 'DB_Line.xml', xml: db });
    const init = { '"DB_Line".Route[0]': -1, '"DB_Line".Route[1]': 1, '"DB_Line".Flags[0]': true };
    const step = (i, j, hi, set = {}) => ({ run: 1, set: { '#I': i, '#J': j, ...set },
      expect: { '"DB_Line".Flags[-1]': hi, '"db_line".FLAGS[1]': !hi, '"DB_Line".Flags[0]': true } });
    const swap = [step(0, 1, true), step(1, 0, false),
      step(1, 0, true, { '"DB_LINE".route[0]': 1, '"DB_LINE".route[1]': -1 })];
    const cases = [{ name: 'swap', init, steps: swap },
      { name: 'alias', init, steps: [...swap, step(0, 1, true, { '"DB_Line".Route[0]': -1 })] },
      { name: 'inner', init, steps: [...swap, step(2, 0, true)] },
      { name: 'outer', init, steps: [...swap, step(1, 0, true, { '"DB_Line".Route[1]': 2 })] }];
    for (const trace of [false, true]) {
      const run = list => runProject('suite.json', { trace, candidate: { documents },
        manifest: { entry: 'Line', strictSymbols: true, cases: list } });
      const result = run(cases.slice(0, 1));
      assert.equal(result.ok, true, result.cases[0].message);
      const errors = run(cases.slice(1)).cases;
      assert.equal(errors.length, 3);
      for (const c of errors) {
        assert.equal(c.status, 'error', c.message);
        assert.match(c.message, /Line NW1 scan 4:/);
      }
      assert.match(errors[0].message, /overlapping CALL writes Split\.Hi .*\[-1\].*Split\.Lo .*\[-1\]/);
      assert.match(errors[1].message, /outside 0\.\.1/);
      assert.match(errors[2].message, /outside -1\.\.1/);
    }
  }
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
