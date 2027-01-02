'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) for (const sourceType of ['Real', 'LReal']) {
    function check(type, cases, { src = '#X', dst = '#Dest',
      strictSymbols = true, edit = xml => xml } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: sourceType }],
          Output: [{ name: 'Dest', type }, { name: 'Echo', type: 'LReal' }, { name: 'Healthy', type: 'Bool' }] },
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
    const values = [-1.5, -1, 0, 0.25, 1, 1024.5];
    for (const type of ['Bool', 'Int', 'Time', 'String', 'Real', 'LReal']) {
      const cases = [];
      const valid = ['Real', 'LReal'].includes(type);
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
    const bad = [{ fault: 'destination', steps: [step(true, { '#X': 1.25 })] }];
    check('Bool', bad, { dst: '#Echo, #Dest' });
    check('Word', bad, { dst: '#Dest.%B0' });
    check('Real', bad, { dst: '1.5' });
    check('Int', bad, { src: '1.5', edit: xml => xml.replace('<ConstantType>Int<', '<ConstantType>Real<') });
    const unset = [{ fault: 'real input', steps: [step(true)] }];
    check('Real', unset);
    const literal = (value, type = sourceType) => ({ src: '1.5', edit: xml =>
      xml.replace('<ConstantType>Real</ConstantType>', type ? '<ConstantType>' + type + '</ConstantType>' : '')
        .replace('>1.5</ConstantValue>', '>' + value + '</ConstantValue>') });
    for (const value of ['1e900', 'T#1s', 'TRUE', '1__5', '16#FF', '0xFF',
      sourceType === 'Real' ? 'LREAL#1.5' : 'REAL#1.5']) check('Real', unset, literal(value));
    check('Real', [{ steps: [step(true, { '#X': -1.25 }, { '#Echo': -1.25, '#Dest': -1.25 })] }],
      { dst: '#Echo, #Dest' });
    check('Int', [{ steps: [step(false, { '#Dest': 7 }, { '#Dest': 7 })] }]);
    check('Int', [{ steps: [step(true, { '#X': 0.5 }, { '#Dest': 0.5 })] }], { strictSymbols: false });
    check('Real', [{ steps: [step(true, {}, { '#Dest': 0.0015 })] }], literal('1.5e-3'));
    const token = sourceType.toUpperCase() + '#-1_024.5';
    check('Real', unset, literal(sourceType + '#oops', null));
    for (const type of [sourceType, null]) {
      check('Real', [{ steps: [step(true, {}, { '#Dest': -1024.5 })] }], literal(token, type));
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 628, missed: 0, controls: 312 });
}
if (require.main === module) test();
module.exports = test;
