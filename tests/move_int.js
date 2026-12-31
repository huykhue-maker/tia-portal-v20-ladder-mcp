'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) {
    function check(type, cases, { src = '#X', dst = '#Dest', sourceType = 'Int',
      strictSymbols = true, edit = xml => xml } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: sourceType }],
          Output: [{ name: 'Dest', type }, { name: 'Echo', type: 'Int' }, { name: 'Healthy', type: 'Bool' }] },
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
        const diagnostic = JSON.stringify({ portalVersion, src, dst, type, result });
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
    const values = [-32768, -1, 0, 1, 2, 32767];
    for (const type of ['Bool', 'Time', 'String', 'Int']) {
      const cases = [];
      for (const a of values) for (const b of values) {
        const steps = [];
        for (const x of [a, b]) {
          // The faulty projects only check the other network.
          const expected = type === 'Int' ? { '#Dest': x } : {};
          steps.push(step(true, { '#X': x }, expected), step(false, { '#X': 99 }, expected));
        }
        cases.push({ fault: type !== 'Int' && 'destination', steps });
      }
      check(type, cases);
    }
    const bad = x => ({ fault: 'destination', steps: [step(true, { '#X': x })] });
    const valid = x => ({ steps: [step(true, { '#X': x }, { '#Dest': x })] });
    check('UInt', [bad(-1), valid(0), valid(32767)]);
    check('SInt', [bad(-129), valid(-128), valid(127), bad(128)]);
    check('DInt', [valid(-32768), valid(32767)]);
    check('Real', [bad(1)]);
    check('Bool', [bad(0)], { dst: '#Echo, #Dest' });
    check('Int', [bad(7)], { dst: '123' });
    check('Word', [bad(1)], { dst: '#Dest.%X0' });
    check('Word', [bad(1), { steps: [
      step(true, { '#X': 255, '#Dest': 0x55 }, { '#Dest': 0xff55, '#Echo': 255 }),
      step(true, { '#X': 0 }, { '#Dest': 0x55, '#Echo': 0 }),
    ] }], { dst: '#Dest.%B1, #Echo' });
    check('Word', [{ fault: 'destination', steps: [step(true, { '#X': 256, '#Dest': 1 })] }],
      { dst: '#Dest.%B1' });
    const unset = [{ fault: 'integer input', steps: [step(true)] }];
    check('Int', unset);
    for (const src of ['32768', '-32769', '0.5']) check('Int', unset, { src });
    check('Int', [{ steps: [step(true, {}, { '#Dest': 32767 })] }], { src: '16#7FFF' });
    check('Int', [{ steps: [step(true, {}, { '#Dest': -1 })] }], { src: '1',
      edit: xml => xml.replace('<ConstantType>Int</ConstantType>', '').replace('>1</ConstantValue>', '>INT#-1</ConstantValue>') });
    check('Bool', [{ steps: [step(false, { '#Dest': true }, { '#Dest': true })] }]);
    check('Bool', [{ steps: [step(true, { '#X': 1 })] }], { strictSymbols: false });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 242, missed: 0, controls: 94 });
}
if (require.main === module) test();
module.exports = test;
