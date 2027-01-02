'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, controls = 0, accepted = 0, wrong = 0;
  const step = (x, y, q, en = true) => ({
    run: 1, set: { '#X': x, '#Y': y, '#En': en }, expect: { '#Q': q },
  });
  const relations = [
    // Expected when X < Y, X = Y and X > Y.
    ['EQ', false, true, false], ['NE', true, false, true],
    ['GT', false, false, true], ['LT', true, false, false],
    ['GE', false, true, true], ['LE', true, true, false],
  ];
  for (const portalVersion of ['16', '20']) {
    function check(type, fn, pins, cases, inputType = 'Real') {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: inputType },
          { name: 'Y', type: inputType }], Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) & ' + fn + '(' + pins + ', ' + type + ') => COIL(#Q)' }],
      });
      const source = '<TemplateValue Name="SrcType" Type="Type">' + type + '</TemplateValue>';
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
            result.message.includes('invalid ' + fn + ' comparison input: expected ' + type + ' ')) rejected++;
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
        for (const [fn, lt, eq, gt] of relations) {
          check(type, fn, '#X, #Y', [
            { name: 'valid', steps: [step(min, max, lt), step(1, 1, eq), step(max, min, gt), step(1.5, 1, false, false)] },
            { name: 'left fraction', steps: [step(1, 1, eq), step(1.5, 1, gt)] },
            { name: 'right fraction', steps: [step(1, 1.5, lt)] },
            { name: 'low', steps: [step(min - 1, min, lt)] },
            { name: 'high', steps: [step(max, max + 1, lt)] },
          ]);
          check(type, fn, 'TRUE, #Y', [{ name: 'boolean', steps: [step(0, 1, eq)] }]);
        }
        for (const fn of ['IN_RANGE', 'OUT_RANGE']) {
          const inside = fn === 'IN_RANGE';
          check(type, fn, '1, #X, 2', [
            { name: 'valid', steps: [step(1, 0, inside), step(2, 0, inside), step(0, 0, !inside), step(1.5, 0, false, false)] },
            { name: 'value', steps: [step(1, 0, inside), step(1.5, 0, inside)] },
          ]);
          check(type, fn, '#X, 1, #Y', [
            { name: 'valid', steps: [step(min, max, inside), step(min - 1, max + 1, false, false)] },
            { name: 'min fraction', steps: [step(0.5, 2, inside)] },
            { name: 'min low', steps: [step(min - 1, 2, inside)] },
            // MIN already exceeds the value. MAX must still be validated.
            { name: 'max fraction', steps: [step(2, 2.5, !inside)] },
            { name: 'max high', steps: [step(2, max + 1, !inside)] },
          ]);
          check(type, fn, '0, TRUE, 1', [{ name: 'boolean', steps: [step(0, 0, inside)] }]);
        }
      }
    }
    for (const type of ['Real', 'LReal']) {
      for (const [fn, lt, eq, gt] of relations) check(type, fn, '#X, #Y', [
        { name: 'valid', steps: [step(-1.5, 0.5, lt), step(1.5, 1.5, eq), step(2.5, -1, gt)] },
      ]);
      for (const fn of ['IN_RANGE', 'OUT_RANGE']) check(type, fn, '0.5, #X, 2.5', [
        { name: 'valid', steps: [step(1.5, 0, fn === 'IN_RANGE'), step(3, 0, fn === 'OUT_RANGE')] },
      ]);
    }
    for (const fn of ['EQ', 'NE']) check('String', fn, '#X, #Y', [
      { name: 'valid', steps: [step('001', '1', fn === 'NE'), step('001', '001', fn === 'EQ')] },
    ], 'String');
  }
  assert.deepEqual({ rejected, controls, accepted, wrong }, { rejected: 3024, controls: 828, accepted: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
