'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const type of ['Real', 'LReal']) {
    function check(dest, fault, { dst = '#Dest', strictSymbols = true, enabled = true,
      spelling = type, inputs = '#A, #B', aType = type, unset = false } = {}) {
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
      for (const g of [false, true]) for (const a of [-1.5, 0.5]) for (const b of [2.5, 9.5]) {
        const set = { '#En': enabled, '#G': g, '#A': a, '#B': b };
        if (unset) delete set['#B'];
        if (aType === 'Time') set['#A'] = 100;
        if (aType === 'Word') delete set['#A'];
        if (!enabled) set['#Dest'] = 7;
        const error = typeof fault === 'function' ? fault(g) : fault;
        // Invalid writes must be caught even when only the other network is observed.
        const expect = { '#Healthy': enabled };
        if (!error) expect['#Dest'] = !enabled ? 7 : g ? b : a;
        const steps = [{ run: 1, set, expect }];
        if (!error && enabled) steps.push({ run: 1, set: { '#En': false, '#G': !g },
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
    for (const dest of ['Bool', 'Int', 'Time']) check(dest, 'destination');
    check(type, 'destination', { dst: '0.5', spelling: type.toUpperCase() });
    check('Word', 'destination', { dst: '#Dest.%B0', spelling: type.toLowerCase() });
    check(type, g => !g && 'IN0', { inputs: 'TRUE, #B' });
    check(type, g => g && 'IN1', { unset: true });
    check(type, g => !g && 'IN0', { aType: 'Time' });
    check(type, g => !g && 'IN0', { aType: 'Word', inputs: '#A.%B0, #B' });
    check('Real', null);
    check('LReal', null);
    check('Int', null, { enabled: false });
    check('Int', null, { strictSymbols: false });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 224, missed: 0, controls: 192 });
}
if (require.main === module) test();
module.exports = test;
