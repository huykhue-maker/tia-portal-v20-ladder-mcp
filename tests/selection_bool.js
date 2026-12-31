'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) {
    function check(destType, fault, { dst = '#Dest', inputs = '#A, #B', initial,
      aType = 'Bool', bType = 'Bool', strictSymbols = true, enabled = true, spelling = 'Bool' } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'A', type: aType }, { name: 'B', type: bType }],
          Output: [{ name: 'Dest', type: destType }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => SEL(#G, ' + inputs + ', ' + dst + ', Bool)' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const cases = [], faults = [];
      for (const g of [false, true]) for (const a of [false, true]) for (const b of [false, true]) {
        const set = { '#En': enabled, '#G': g, '#A': aType === 'Bool' ? a : +a, '#B': bType === 'Bool' ? b : +b };
        if (initial !== undefined) set['#Dest'] = initial;
        const expect = { '#Healthy': enabled };
        const error = typeof fault === 'function' ? fault(g) : fault;
        faults.push(error);
        if (!error && strictSymbols) {
          const bit = g ? b : a;
          expect['#Dest'] = !enabled ? initial : dst === '#Dest' ? bit : bit ? initial | 128 : initial & ~128;
        }
        cases.push({ name: String(cases.length), steps: [{ run: 1, set, expect }] });
      }
      const doc = xml.replace('Name="value_type" Type="Type">Bool<', 'Name="value_type" Type="Type">' + spelling + '<');
      if (spelling !== 'Bool') assert.notEqual(doc, xml);
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml: doc }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const error = faults[Number(result.name)];
        const diagnostic = JSON.stringify({ destType, dst, aType, bType, portalVersion, result });
        if (!error) {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.ok(result.message.includes('invalid SEL ' + error + ':'), diagnostic);
          stats.rejected++;
        }
      }
    }
    for (const type of ['Int', 'Time', 'Real']) check(type, 'destination');
    check('Bool', null);
    check('Bool', 'destination', { dst: 'TRUE' });
    check('Word', 'destination', { dst: '#Dest.%B0', initial: 123 });
    check('Word', 'destination', { dst: '#Dest.%X7' });
    for (const initial of [0x55aa, 0xaa55]) check('Word', null, { dst: '#Dest.%X7', initial });
    check('Int', null, { enabled: false, initial: 7 });
    check('Int', null, { strictSymbols: false });
    check('Bool', g => !g && 'IN0', { aType: 'Int', spelling: 'BOOL' });
    check('Bool', g => g && 'IN1', { bType: 'Real', spelling: 'bool' });
    check('Bool', g => g && 'IN1', { inputs: '#A, 2' });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 120, missed: 0, controls: 104 });
}
if (require.main === module) test();
module.exports = test;
