'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, createDbXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { controls: 0, blocked: 0, falsePasses: 0 };
  for (const portalVersion of ['16', '20']) {
    const db = createDbXml({ name: 'Store', kind: 'GlobalDB', portalVersion, members: [
      { name: 'A', type: 'Array[0..1] of Bool', startValue: '[TRUE,FALSE]' },
      { name: 'Ready', type: 'Bool', startValue: true },
    ] });
    const marker = '<StartValue>[TRUE,FALSE]</StartValue>';
    assert.ok(db.includes(marker));
    const line = operand => createBlockXml({ name: 'Line', type: 'FB', portalVersion,
      interface: { Output: [{ name: 'Q', type: 'Bool' }] },
      networks: [{ dsl: 'NO(' + operand + ') => COIL(#Q)' }] }).xml;
    const indexed = line('"store".a[0]');
    const scalar = line('"Store".Ready');
    for (const trace of [false, true]) for (const watch of [[], ['#Q']]) {
      const run = (xml, source, expect, init = {}) => runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }, { name: 'Store.xml', xml: source }] },
        manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: 'first', watch, init,
          steps: [{ run: 1, expect: { '#Q': expect } }] }] }, trace,
      });
      for (const source of [db, db.replace(marker, '<Subelement Path="[0]"><StartValue>TRUE</StartValue></Subelement>')]) {
        assert.equal(run(scalar, source, true).ok, true);
        stats.controls++;
        try {
          const result = run(indexed, source, false);
          if (result.ok) stats.falsePasses++;
        } catch (error) {
          assert.match(error.message, /Line NW1: Unsupported array initializer.*a\[0\]/);
          stats.blocked++;
        }
      }
      const plain = db.replace(marker, '');
      for (const flag of [true, false]) {
        assert.equal(run(indexed, plain, flag, { '"Store".A[0]': flag }).ok, true);
        stats.controls++;
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 32, blocked: 16, falsePasses: 0 });
}
if (require.main === module) test();
module.exports = test;
