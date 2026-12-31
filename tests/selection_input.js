'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, controls = 0, accepted = 0, wrong = 0;
  const step = (g, x, y, q, en = true) => ({
    run: 1, set: { '#En': en, '#G': g, '#X': x, '#Y': y }, expect: { '#Q': q },
  });
  for (const portalVersion of ['16', '20']) {
    function check(type, pins, cases, io = 'Real') {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'G', type: 'Bool' },
          { name: 'X', type: io }, { name: 'Y', type: io }], Output: [{ name: 'Q', type }] },
        networks: [{ dsl: 'NO(#En) => SEL(#G, ' + pins + ', #Q, ' + type + ')' }],
      });
      const source = '<TemplateValue Name="value_type" Type="Type">' + type + '</TemplateValue>';
      assert.ok(xml.includes(source));
      for (const spelling of [type, type.toLowerCase(), type.toUpperCase()]) {
        const changed = xml.replace(source, source.replace('>' + type + '<', '>' + spelling + '<'));
        const results = runProject('suite.json', {
          candidate: { documents: [{ name: 'Line.xml', xml: changed }] },
          manifest: { strictSymbols: true, entry: 'Line', cases },
        }).cases;
        assert.equal(results.length, cases.length);
        for (const result of results) {
          if (result.name === 'valid') {
            if (result.status === 'passed') controls++;
            else wrong++;
          } else if (result.status === 'passed') accepted++;
          else if (result.status === 'error' &&
            result.message.includes('invalid SEL selection input: expected ' + type + ' ')) rejected++;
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
        // Never inspect the unselected input. When disabled, retain the prior output.
        const cases = [{ name: 'valid', steps: [
          step(false, min, 1.5, min), step(true, min - 1, max, max),
          step(false, 1.5, max + 1, max, false), step(true, 1.5, max + 1, max, false),
          step(false, 1, max + 1, 1),
        ] }];
        // Keep the expected output in range so manifest validation reaches
        // the invalid source on the second scan. Only a SEL input error passes.
        for (const value of [1.5, min - 1, max + 1]) {
          cases.push({ name: 'IN0 ' + value, steps: [step(true, value, 1, 1), step(false, value, 1, 1)] },
            { name: 'IN1 ' + value, steps: [step(false, 1, value, 1), step(true, 1, value, 1)] });
        }
        check(type, '#X, #Y', cases);
        for (const g of [false, true]) check(type, g ? '#X, TRUE' : 'TRUE, #Y', [
          { name: 'valid', steps: [step(!g, 2, 2, 2)] },
          { name: 'boolean', steps: [step(g, 2, 2, 1)] },
        ]);
      }
    }
    for (const [type, x, y] of [['Real', 0.5, -1.5], ['LReal', -0.5, 1.5],
      ['String', '001', '1'], ['Bool', true, false]]) {
      check(type, '#X, #Y', [{ name: 'valid', steps: [step(false, x, y, x), step(true, x, y, y)] }], type);
    }
  }
  assert.deepEqual({ rejected, controls, accepted, wrong }, { rejected: 576, controls: 240, accepted: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
