'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const type of ['String', 'Char', 'WChar']) {
    const other = type === 'String' ? 'Char' : 'String';
    function check(dest, fault, { aType = type, dst = '#Dest', inputs = '#A, #B', unset = false,
      enabled = true, strictSymbols = true, spelling = type, values = [['0', 'A'], ['1', 'B']] } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'A', type: aType }, { name: 'B', type }],
          Output: [{ name: 'Dest', type: dest }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => SEL(#G, ' + inputs + ', ' + dst + ', ' + type + ')' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const tag = 'Name="value_type" Type="Type">';
      const doc = xml.replace(tag + type + '<', tag + spelling + '<');
      if (spelling !== type) assert.notEqual(doc, xml);
      const cases = [];
      for (const g of [false, true]) for (const a of values[0]) for (const b of values[1]) {
        const set = { '#En': enabled, '#G': g, '#A': aType === 'Int' ? 1 : a, '#B': b };
        if (unset) delete set['#B'];
        if (!enabled) set['#Dest'] = 7;
        const error = typeof fault === 'function' ? fault(g) : fault;
        const expect = { '#Healthy': enabled };
        // Watch a separate network so invalid writes cannot be caught by expect alone.
        if (!error && strictSymbols) expect['#Dest'] = !enabled ? 7 : g ? b : a;
        const steps = [{ run: 1, set, expect }];
        if (!error && enabled && strictSymbols) steps.push({ run: 1, set: { '#En': false, '#G': !g },
          expect: { ...expect, '#Healthy': false } });
        cases.push({ name: (error || 'valid') + ' ' + cases.length, steps });
      }
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml: doc }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ type, dest, dst, portalVersion, result });
        const [pin] = result.name.split(' ');
        if (pin === 'valid') {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.ok(result.message.includes('invalid SEL ' + pin + ':'), diagnostic);
          stats.rejected++;
        }
      }
    }
    for (const dest of ['Bool', 'Int', 'Time', other]) check(dest, 'destination');
    check(type, 'destination', { dst: '0' });
    check('Word', 'destination', { dst: '#Dest.%B0' });
    check(type, g => !g && 'IN0', { aType: other });
    check(type, g => !g && 'IN0', { aType: 'Int' });
    check(type, g => !g && 'IN0', { inputs: 'TRUE, #B' });
    check(type, g => g && 'IN1', { unset: true });
    check(type, null, { spelling: type.toUpperCase() });
    check('Int', null, { enabled: false, unset: true });
    check('Int', null, { strictSymbols: false });
    if (type === 'String') check('String[12]', null, { aType: 'String[8]', spelling: 'string',
      values: [['001', '', 'T#1s'], ['1', ' true ', 'FALSE']] });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 384, missed: 0, controls: 276 });
}
if (require.main === module) test();
module.exports = test;
