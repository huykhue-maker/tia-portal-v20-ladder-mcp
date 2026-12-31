'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) {
    function check(type, cases, { src = '#X', dst = '#Dest', sourceType = 'Bool',
      strictSymbols = true, edit = xml => xml } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: sourceType }],
          Output: [{ name: 'Dest', type }, { name: 'Echo', type: 'Bool' }, { name: 'Healthy', type: 'Bool' }] },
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
    for (const type of ['Int', 'Real', 'Time', 'Bool']) {
      const cases = [];
      for (let mask = 0; mask < 16; mask++) {
        const steps = [];
        for (let i = 0; i < 4; i++) {
          const x = !!(mask & (1 << i));
          const expected = type === 'Bool' ? { '#Dest': x } : {};
          steps.push(step(true, { '#X': x }, expected), step(false, { '#X': !x }, expected));
        }
        cases.push({ fault: type !== 'Bool' && 'destination', steps });
      }
      check(type, cases);
    }
    const bad = [{ fault: 'destination', steps: [step(true, { '#X': true })] }];
    const unset = [{ fault: 'input', steps: [step(true)] }];
    check('Int', bad, { dst: '#Echo, #Dest' });
    check('Bool', bad, { dst: 'FALSE' });
    check('Word', bad, { dst: '#Dest.%B0' });
    check('Word', bad, { dst: '#Dest.%X3' });
    check('Int', bad, { src: 'FALSE' });
    check('Int', bad, { src: 'TRUE', edit: xml => xml.replace('<ConstantType>Bool</ConstantType>', '') });
    check('Bool', unset);
    check('Bool', unset, { src: '2' });
    check('Bool', unset, { src: '#X.%X1', sourceType: 'Word' });
    check('Word', [{ steps: [
      step(true, { '#X': true, '#Dest': 0x55 }, { '#Dest': 0x5d, '#Echo': true }),
      step(true, { '#X': false }, { '#Dest': 0x55, '#Echo': false }),
    ] }], { dst: '#Dest.%X3, #Echo' });
    check('Bool', [{ steps: [step(true, { '#X': 2 }, { '#Dest': true }),
      step(true, { '#X': 1 }, { '#Dest': false })] }], { src: '#X.%X1', sourceType: 'Word' });
    check('Int', [{ steps: [step(false, { '#Dest': 7 }, { '#Dest': 7 })] }]);
    check('Int', [{ steps: [step(true, { '#X': true })] }], { strictSymbols: false });
    check('Int', [{ steps: [step(true, {}, { '#Dest': 1 })] }], { src: '1' });
    check('Bool', [{ steps: [step(true, {}, { '#Dest': true })] }], { src: 'TRUE' });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 114, missed: 0, controls: 44 });
}
if (require.main === module) test();
module.exports = test;
