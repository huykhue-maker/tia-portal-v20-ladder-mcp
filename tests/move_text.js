'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const kinds = ['String', 'Char', 'WChar'];
  for (const portalVersion of ['16', '20']) for (const type of kinds) {
    function check(dest, fault, { source = type, src = '#X', dst = '#Dest', enabled = true,
      strictSymbols = true, values = ['A'], edit = xml => xml } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: source }],
          Output: [{ name: 'Dest', type: dest }, { name: 'Echo', type }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => MOVE(' + src + ', ' + dst + ')' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const cases = [];
      for (const a of values) for (const b of values) {
        const steps = [];
        for (const value of [a, b]) {
          // Observe the other network even when the invalid MOVE destination is never watched.
          const set = { '#En': enabled };
          if (value !== undefined) set['#X'] = value;
          if (!enabled) set['#Dest'] = 7;
          const expect = { '#Healthy': enabled };
          if (!fault && strictSymbols) {
            expect['#Dest'] = enabled ? value : 7;
            if (dst.includes('#Echo')) expect['#Echo'] = value;
          }
          steps.push({ run: 1, set, expect },
            { run: 1, set: { '#En': false, '#X': 'E' }, expect: { ...expect, '#Healthy': false } });
        }
        cases.push({ name: String(cases.length), steps });
      }
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml: edit(xml) }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ portalVersion, source, dest, src, dst, result });
        if (!fault) {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.ok(result.message.includes('invalid MOVE ' + fault + ':'), diagnostic);
          stats.rejected++;
        }
      }
    }
    const values = ['0', '1', 'A', 'B', 'C', 'D'];
    for (const dest of ['Bool', 'Int', 'Time', type]) check(dest, dest === type ? null : 'destination', { values });
    for (const dest of kinds) check(dest, dest === type ? null : 'destination', { dst: '#Echo, #Dest' });
    check('Word', 'destination', { dst: '#Dest.%B0' });
    check(type, 'destination', { dst: '0' });
    check(type, 'text input', { values: [undefined] });
    // An XML literal typed as text must not become a number through litValue.
    check(type, 'text input', { src: '1' });
    check(type, 'text input', { src: '1', edit: xml =>
      xml.replace(/<ConstantType>[^<]+<\/ConstantType>/, '')
        .replace('>1</ConstantValue>', '>' + type.toUpperCase() + "#'1'</ConstantValue>") });
    check('Int', null, { enabled: false, values: [undefined] });
    check('Int', null, { strictSymbols: false });
    if (type === 'String') check('String[12]', null, { source: 'String[8]', dst: '#Dest, #Echo',
      values: ['', '001', ' 1', 'TRUE', 'T#1s'] });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 690, missed: 0, controls: 284 });
}
if (require.main === module) test();
module.exports = test;
