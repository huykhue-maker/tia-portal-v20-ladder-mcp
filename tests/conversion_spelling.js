'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const step = (x, q) => ({ run: 1, set: { '#X': x }, expect: { '#Q': q } });
  let rounded = 0, held = 0, rejected = 0, real = 0;
  for (const portalVersion of ['16', '20']) {
    function check(fn, type, cases) {
      const args = fn === 'SCALE_X' ? '0, #X, 1' : '#X';
      const block = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'X', type: 'Real' }], Output: [{ name: 'Q', type }] },
        networks: [{ dsl: fn + '(' + args + ', #Q, Real, ' + type + ')' }],
      });
      const dest = '<TemplateValue Name="DestType" Type="Type">' + type + '</TemplateValue>';
      assert.ok(block.xml.includes(dest));
      for (const spelling of [type, type.toUpperCase(), type.toLowerCase()]) {
        const xml = block.xml.replace(dest, dest.replace('>' + type + '<', '>' + spelling + '<'));
        const { cases: results } = runProject('suite.json', {
          candidate: { documents: [{ name: 'Line.xml', xml }] },
          manifest: { strictSymbols: true, entry: 'Line', cases },
        });
        for (const result of results) {
          if (result.name === 'round' && result.status === 'passed') rounded++;
          if (result.name === 'hold' && result.status === 'passed') held++;
          if (result.name.startsWith('guard') && result.status === 'error' && /unsafe .* result/.test(result.message)) rejected++;
          if (result.name === 'real' && result.status === 'passed') real++;
        }
      }
    }
    for (const [fn, expected] of [['CONV', 1], ['SCALE_X', 1], ['ROUND', 1], ['TRUNC', 0], ['CEIL', 1], ['FLOOR', 0]]) {
      for (const [bits, types] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
        [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
        for (const type of types) {
          const cases = [{ name: 'round', steps: [step(0.6, expected)] }];
          if (bits < 64) {
            const overflow = 2 ** (bits - Number(type === types.at(-1)));
            cases.push({ name: 'hold', steps: [step(3, 3), step(overflow, 3)] });
          } else {
            cases.push({ name: 'guard', steps: [step(2 ** 53, 0)] });
            if (type !== 'LInt') cases.push({ name: 'guard negative', steps: [step(-1, 0)] });
          }
          check(fn, type, cases);
        }
      }
      if (fn === 'CONV' || fn === 'SCALE_X') {
        for (const type of ['Real', 'LReal']) check(fn, type, [{ name: 'real', steps: [step(0.6, 0.6)] }]);
      }
    }
  }
  assert.deepEqual({ rounded, held, rejected, real }, { rounded: 432, held: 324, rejected: 180, real: 24 });
}
if (require.main === module) test();
module.exports = test;
