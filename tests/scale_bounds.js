'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, controls = 0, accepted = 0, wrong = 0;
  const step = (lo, ratio, hi, q, enabled = true) => ({
    run: 1, set: { '#Lo': lo, '#Ratio': ratio, '#Hi': hi, '#En': enabled }, expect: { '#Q': q },
  });
  for (const portalVersion of ['16', '20']) {
    function check(type, cases, args = '#Lo, #Ratio, #Hi') {
      const block = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'Lo', type: 'Real' }, { name: 'Ratio', type: 'Real' },
          { name: 'Hi', type: 'Real' }, { name: 'En', type: 'Bool' }], Output: [{ name: 'Q', type }] },
        networks: [{ dsl: 'NO(#En) => SCALE_X(' + args + ', #Q, Real, ' + type + ')' }],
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
          if (result.name.startsWith('valid')) {
            if (result.status === 'passed') controls++;
            else wrong++;
          } else if (result.status === 'passed') accepted++;
          else if (result.status === 'error' && /invalid SCALE_X conversion input/.test(result.message)) rejected++;
          else wrong++;
        }
      }
    }
    for (const [bits, types] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
      [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
      for (const type of types) {
        const signed = type === types.at(-1);
        const max = bits === 64 ? Number.MAX_SAFE_INTEGER : 2 ** (bits - Number(signed)) - 1;
        const min = !signed ? 0 : bits === 64 ? -max : -max - 1;
        // The endpoint chosen by VALUE must not mask an invalid opposite bound.
        const cases = [
          { name: 'valid limits', steps: [step(min, 0, 0, min), step(0, 1, max, max)] },
          { name: 'valid ratio', steps: [step(1, 0.5, 4, 3), step(-1.5, 1, max + 1, 3, false)] },
          { name: 'fractional MIN', steps: [step(0, 1, 2, 2), step(0.5, 1, 2, 2)] },
          { name: 'fractional MAX', steps: [step(0, 0, 1, 0), step(0, 0, 1.5, 0)] },
          { name: 'low MIN', steps: [step(min - 1, 1, 0, 0)] },
          { name: 'high MAX', steps: [step(0, 0, max + 1, 0)] },
        ];
        if (type === 'LInt') cases.push(
          { name: 'valid wide endpoint', steps: [step(min, 1, 2, 2)] },
          { name: 'valid wide midpoint', steps: [step(min, 0.5, 2, -4503599627370494)] },
        );
        check(type, cases);
        check(type, [{ name: 'Bool MIN', steps: [step(0, 1, 2, 2)] }], 'TRUE, #Ratio, #Hi');
        check(type, [{ name: 'Bool MAX', steps: [step(0, 0, 2, 0)] }], '#Lo, #Ratio, TRUE');
      }
    }
    for (const type of ['Real', 'LReal']) {
      check(type, [{ name: 'valid fractional bounds', steps: [step(0.5, 0.25, 1.5, 0.75)] }]);
    }
  }
  assert.deepEqual({ rejected, controls, accepted, wrong }, { rejected: 432, controls: 168, accepted: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
