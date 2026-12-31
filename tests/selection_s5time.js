'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const step = (en, g, a, b, expected) => ({
    run: 1, set: { '#En': en, '#G': g, '#A': a, '#B': b },
    expect: { '#Healthy': en, ...expected },
  });
  for (const portalVersion of ['16', '20']) {
    function check(cases, { dest = 'S5Time', source = 'S5Time', input = '#A', dst = '#Dest',
      strictSymbols = true, spelling = 'S5Time', constantType } = {}) {
      let { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'A', type: source }, { name: 'B', type: 'S5Time' }],
          Output: [{ name: 'Dest', type: dest }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => SEL(#G, ' + input + ', #B, ' + dst + ', S5Time)' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const tag = 'Name="value_type" Type="Type">';
      assert.ok(xml.includes(tag + 'S5Time<'));
      xml = xml.replace(tag + 'S5Time<', tag + spelling + '<');
      if (constantType) xml = xml.replace('<ConstantValue>', '<ConstantType>' + constantType + '</ConstantType><ConstantValue>');
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line',
          cases: cases.map(({ name, steps }, i) => ({ name: name + ' ' + i, steps })) },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const diagnostic = JSON.stringify({ portalVersion, dest, source, input, dst, result });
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
    const values = [0, 100, 200, 250];
    for (const dest of ['Bool', 'Int', 'Real', 'S5Time']) {
      const cases = [];
      for (const a of values) for (const b of values) for (let mask = 0; mask < 16; mask++) {
        const steps = [];
        for (let bit = 0; bit < 4; bit++) {
          const g = Boolean(mask & (1 << bit));
          // A wrong destination must fail even when only Healthy is checked.
          const expected = dest === 'S5Time' ? { '#Dest': g ? b : a } : {};
          steps.push(step(true, g, a, b, expected), step(false, !g, a, b, expected));
        }
        cases.push({ name: dest === 'S5Time' ? 'valid' : 'destination', steps });
      }
      check(cases, { dest });
    }
    const valid = a => ({ name: 'valid', steps: [step(true, false, a, 1, { '#Dest': a })] });
    const invalid = a => ({ name: 'IN0', steps: [step(true, false, a, 100)] });
    check([0, 10, 9990, 10000, 99900, 100000, 999000, 1000000, 9990000].map(valid), { spelling: 's5time' });
    check([-10, 0.5, 1, 10010, 100100, 1001000, 10000000].map(invalid), { spelling: 'S5TIME' });
    const skipped = { name: 'valid', steps: [step(true, true, 100, 200, { '#Dest': 200 }),
      step(false, false, 1, 1, { '#Dest': 200 })] };
    for (const source of ['Time', 'LTime', 'Int', 'Real']) check([invalid(100), skipped], { source });
    for (const input of ['100', 'T#100ms', 'LT#100ms', 'S5T#1ms']) check([invalid(100), skipped], { input });
    check([valid(100)], { input: 'S5T#100ms' });
    check([valid(100)], { input: 'S5TIME#100ms', constantType: 'S5Time' });
    check([invalid(100)], { input: 'S5T#100ms', constantType: 'Time' });
    const unset = step(true, true, 0, 0);
    delete unset.set['#B'];
    check([{ name: 'IN1', steps: [unset] }]);
    const badDest = [{ name: 'destination', steps: [step(true, true, 0, 100)] }];
    for (const dest of ['Time', 'LTime']) check(badDest, { dest });
    check(badDest, { dest: 'Word', dst: '#Dest.%B0' });
    check(badDest, { dst: 'S5T#10ms' });
    check([{ name: 'valid', steps: [step(false, true, 0, 1)] }], { dest: 'Int' });
    check([valid(1)], { dest: 'Int', strictSymbols: false });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 1578, missed: 0, controls: 554 });
}
if (require.main === module) test();
module.exports = test;
