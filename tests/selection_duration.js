'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const type of ['Time', 'LTime']) {
    function check(dest, fault, { dst = '#Dest', strictSymbols = true, enabled = true, spelling = type,
      input = '#A', source = type, unset = false, values = [0, 100] } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'A', type: source }, { name: 'B', type }],
          Output: [{ name: 'Dest', type: dest }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => SEL(#G, ' + input + ', #B, ' + dst + ', ' + type + ')' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const tag = 'Name="value_type" Type="Type">';
      const doc = xml.replace(tag + type + '<', tag + spelling + '<');
      if (spelling !== type) assert.notEqual(doc, xml);
      const cases = [];
      for (const g of [false, true]) for (const a of values) for (const b of [1, 250]) {
        const set = { '#En': enabled, '#G': g, '#A': a, '#B': b };
        if (unset) delete set['#B'];
        if (!enabled) set['#Dest'] = 7;
        const error = typeof fault === 'function' ? fault(g, a) : fault;
        // Watch only the independent network in negative cases.
        const expect = { '#Healthy': enabled };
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
        const diagnostic = JSON.stringify({ type, dest, input, dst, portalVersion, result });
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
    for (const dest of ['Bool', 'Int', 'Real']) check(dest, 'destination');
    check(type, 'destination', { dst: 'T#1ms' });
    check('Word', 'destination', { dst: '#Dest.%B0' });
    const badA = g => !g && 'IN0';
    for (const source of ['Int', 'Real']) check(type, badA, { source });
    check(type, badA, { input: '100' });
    check(type, badA, { input: 'T#500us' });
    check(type, g => g && 'IN1', { unset: true });
    check('Time', null, { spelling: type.toLowerCase() });
    check('LTime', null, { spelling: type.toUpperCase(), values: [-2147483648, 2147483647] });
    check(type, null, { input: 'T#-1ms', values: [-1] });
    check('Int', null, { enabled: false, unset: true });
    check('Int', null, { strictSymbols: false });
    check(type, badA, { values: [0.0000001, 1e10] });
    if (type === 'Time') {
      check('LTime', badA, { source: 'LTime', values: [0.5, 2147483648, -2147483649] });
    } else {
      check('Time', g => !g && 'destination', { values: [0.5, 2147483648, -2147483649] });
      check(type, null, { input: 'LT#500us', values: [0.5] });
      check(type, null, { values: [-0.000001, 0.000001] });
      check(type, badA, { source: 'Time', values: [0.5, 2147483648, -2147483649] });
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 292, missed: 0, controls: 300 });
}
if (require.main === module) test();
module.exports = test;
