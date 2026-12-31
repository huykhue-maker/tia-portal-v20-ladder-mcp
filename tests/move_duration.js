'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const sourceType of ['Time', 'LTime']) {
    function check(type, cases, { src = '#X', dst = '#Dest',
      strictSymbols = true, edit = xml => xml } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: sourceType }],
          Output: [{ name: 'Dest', type }, { name: 'Echo', type: 'LTime' }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => MOVE(' + src + ', ' + dst + ')' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml: edit(xml) }] },
        manifest: { strictSymbols, entry: 'Line', cases: cases.map(({ steps }, i) => ({ name: String(i), steps })) },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const { fault } = cases[Number(result.name)];
        const diagnostic = JSON.stringify({ portalVersion, sourceType, src, dst, type, result });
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
    const step = (enabled, set, expect) => ({ run: 1, set: { '#En': enabled, ...set },
      expect: { '#Healthy': enabled, ...expect } });
    const values = [0, 1, 100, 250, 1000, 65535];
    for (const type of ['Bool', 'Real', 'Int', 'Time', 'LTime']) {
      const cases = [];
      const valid = ['Time', 'LTime'].includes(type);
      for (const a of values) for (const b of values) {
        const steps = [];
        for (const x of [a, b]) {
          // A bad write must fail even if the suite only observes Healthy.
          const expected = valid ? { '#Dest': x } : {};
          steps.push(step(true, { '#X': x }, expected), step(false, { '#X': 99 }, expected));
        }
        cases.push({ fault: !valid && 'destination', steps });
      }
      check(type, cases);
    }
    const bad = [{ fault: 'destination', steps: [step(true, { '#X': 100 })] }];
    check('Bool', bad, { dst: '#Echo, #Dest' });
    check('Word', bad, { dst: '#Dest.%B0' });
    check('Time', bad, { dst: 'T#1ms' });
    check('Int', bad, { src: 'T#1ms' });
    check('Time', bad, { src: 'LT#500us' });
    const unset = [{ fault: 'duration input', steps: [step(true)] }];
    check('LTime', unset);
    const invalid = sourceType === 'Time' ? [0.5, 2147483648, -2147483649] : [1e10, 1e-7];
    check('LTime', invalid.map(x => ({ fault: 'duration input', steps: [step(true, { '#X': x })] })));
    if (sourceType === 'LTime') {
      const narrow = [0.5, 2147483648, -2147483649];
      check('Time', narrow.map(x => ({ fault: 'destination', steps: [step(true, { '#X': x })] })));
      check('LTime', [...narrow, -0.000001, 0.000001].map(x => ({
        steps: [step(true, { '#X': x }, { '#Dest': x })] })));
    }
    const literal = (value, type) => ({ src: 'T#100ms', edit: xml =>
      xml.replace('<ConstantValue>T#100ms', (type ? '<ConstantType>' + type + '</ConstantType>' : '') +
        '<ConstantValue>' + value) });
    check('LTime', unset, literal('T#500us'));
    check('LTime', unset, literal('LT#0.1ns'));
    check('LTime', unset, literal('T#oops'));
    check('LTime', unset, literal(sourceType === 'Time' ? 'LT#1ms' : 'T#1ms', sourceType));
    check('Time', [-2147483648, 2147483647].map(x => ({
      steps: [step(true, { '#X': x }, { '#Echo': x, '#Dest': x })] })), { dst: '#Echo, #Dest' });
    check('Int', [{ steps: [step(false, { '#Dest': 7 }, { '#Dest': 7 })] }]);
    check('Int', [{ steps: [step(true, { '#X': 250 }, { '#Dest': 250 })] }], { strictSymbols: false });
    const token = sourceType === 'Time' ? 'TIME#-1s' : 'LTIME#-500us';
    for (const type of [sourceType, null]) {
      check('LTime', [{ steps: [step(true, {}, { '#Dest': sourceType === 'Time' ? -1000 : -0.5 })] }],
        literal(token, type));
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 488, missed: 0, controls: 322 });
}
if (require.main === module) test();
module.exports = test;
