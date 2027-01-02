'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, createDbXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { controls: 0, wrong: 0, blocked: 0, accepted: 0 };
  const marker = '<StartValue>TRUE</StartValue>';
  const start = value => '<StartValue>' + value + '</StartValue>';
  for (const portalVersion of ['16', '20']) for (const global of [true, false]) {
    const flag = { name: 'Flag', type: 'Bool', startValue: true };
    const line = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
      interface: { Static: global ? [] : [flag], Output: [{ name: 'Q', type: 'Bool' }] },
      networks: [{ dsl: 'NO(' + (global ? '"Store".Flag' : '#Flag') + ') => COIL(#Q)' }],
    }).xml;
    const db = createDbXml({ name: 'Store', kind: 'GlobalDB', portalVersion, members: [flag] });
    const run = (content, value) => {
      const documents = [{ name: 'Line.xml', xml: global ? line : line.replace(marker, content) }];
      if (global) documents.push({ name: 'Store.xml', xml: db.replace(marker, content) });
      return runProject('suite.json', { candidate: { documents }, manifest: {
        strictSymbols: true, entry: 'Line', cases: [{ name: 'start', steps: [{ run: 1, expect: { '#Q': value } }] }],
      } });
    };
    for (const value of ['TRUE', 'false', '1', '0', 'BOOL#TRUE', 'Bool#False', 'bool#1', 'BOOL#0']) {
      const result = run(start(value), /(?:TRUE|1)$/i.test(value));
      if (result.ok) stats.controls++;
      else stats.wrong++;
    }
    for (const content of [marker + marker, marker + start('FALSE'), start('FALSE') + marker,
      start(''), start('2'), start('TRU'), start('INT#1'), start('BOOL#FALSE!')]) {
      try { run(content, false); stats.accepted++; }
      catch (err) {
        assert.match(err.message, /^(Store|Line)\.xml: (multiple StartValue|invalid Bool StartValue).*Flag/);
        stats.blocked++;
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 32, wrong: 0, blocked: 32, accepted: 0 });
}
if (require.main === module) test();
module.exports = test;
