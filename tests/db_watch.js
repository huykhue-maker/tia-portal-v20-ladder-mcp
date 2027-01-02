'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, createDbXml } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const key = name => '"DB_Line".' + name;
  for (const portalVersion of ['16', '20']) {
    const db = createDbXml({ kind: 'GlobalDB', name: 'DB_Line', portalVersion, members: [
      { name: 'I', type: 'Int', startValue: 0 }, { name: 'Limit', type: 'Int', startValue: 19 },
      { name: 'A', type: 'Array[0..1] of Int' }, { name: 'Other', type: 'Int' },
    ] });
    // Using the zero as an index distinguishes a declared zero from an uninitialized
    // value that may also display as zero in a numeric trace.
    const line = createBlockXml({ type: 'FB', name: 'Line', portalVersion,
      interface: { Input: [{ name: 'Change', type: 'Bool' }],
        Output: ['Selected', 'ReadLimit'].map(name => ({ name, type: 'Int' })) },
      networks: ['NO(#Change) => MOVE(1, "DB_Line".I)',
        'NO(#Change) => MOVE(0, "DB_Line".Limit)',
        'NO(#Change) => MOVE(37, "DB_Line".A[1])',
        'MOVE("db_line".a["DB_Line".I], #Selected)', 'MOVE("DB_Line".Limit, #ReadLimit)']
        .map(dsl => ({ dsl })),
    }).xml;
    const documents = [{ name: 'Line.xml', xml: line }, { name: 'DB_Line.xml', xml: db }];
    const before = { [key('I')]: 0, [key('Limit')]: 19, [key('A[0]')]: -7, [key('A[1]')]: 11,
      '#Selected': -7, '#ReadLimit': 19 };
    const after = { ...before, [key('I')]: 1, [key('Limit')]: 0, [key('A[1]')]: 37,
      '#Selected': 37, '#ReadLimit': 0 };
    const steps = [before, before, after, after].map((expect, i) => ({
      run: 1, set: { '#Change': i === 2, [key('Other')]: i + 5 }, expect,
    }));
    for (const trace of [true, false]) for (const watch of [undefined, Object.keys(before)]) {
      const scenario = { name: 'retain', scanMs: 10, watch, steps,
        init: { '"db_LINE".A[0]': -7, [key('A[1]')]: 11 } };
      const result = runProject('suite.json', { candidate: { documents }, trace,
        manifest: { entry: 'Line', strictSymbols: true, cases: [scenario] } });
      const c = result.cases[0];
      assert.equal(result.ok, true, c.message);
      assert.equal(c.result.scans, 4);
      const missing = db.replace('<StartValue>0</StartValue>', '');
      assert.notEqual(missing, db);
      const control = runProject('suite.json', { trace,
        candidate: { documents: [documents[0], { name: 'DB_Line.xml', xml: missing }] },
        manifest: { entry: 'Line', strictSymbols: true, cases: [scenario] } });
      assert.equal(control.cases[0].status, 'error');
      assert.match(control.cases[0].message, /initialized integer index/);
      if (!trace) {
        assert.equal(c.result.timeline, undefined);
        continue;
      }
      for (const [name, expected] of Object.entries(after)) assert.equal(c.result.final[name], expected, name);
      if (watch) {
        const changes = c.result.timeline.filter(e => e.key === key('Limit'));
        assert.deepEqual(changes.map(e => [e.t, e.to]), [[0, 19], [20, 0]]);
      }
    }
  }
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
