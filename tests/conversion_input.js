'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let rejected = 0, controls = 0, accepted = 0, wrong = 0;
  const step = (x, q, enabled = true) => ({
    run: 1, set: { '#X': x, '#Enabled': enabled }, expect: { '#Q': q },
  });
  // Expected results for 1.5, -1.5 and 2.5, independent of simulator rounding.
  const rounding = [['TRUNC', 1, -1, 2], ['ROUND', 2, -2, 2], ['CEIL', 2, -1, 3], ['FLOOR', 1, -2, 2]];
  for (const portalVersion of ['16', '20']) {
    function check(type, call, cases, dest = 'Real') {
      const block = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'X', type: 'Real' }, { name: 'Enabled', type: 'Bool' }],
          Output: [{ name: 'Q', type: dest }] },
        networks: [{ dsl: 'NO(#Enabled) => ' + call + ', #Q, ' + type + ', ' + dest + ')' }],
      });
      const source = '<TemplateValue Name="SrcType" Type="Type">' + type + '</TemplateValue>';
      assert.ok(block.xml.includes(source));
      for (const spelling of [type, type.toUpperCase(), type.toLowerCase()]) {
        const xml = block.xml.replace(source, source.replace('>' + type + '<', '>' + spelling + '<'));
        const results = runProject('suite.json', {
          candidate: { documents: [{ name: 'Line.xml', xml }] },
          manifest: { strictSymbols: true, entry: 'Line', cases },
        }).cases;
        for (const result of results) {
          if (result.name === 'valid') {
            if (result.status === 'passed') controls++;
            else wrong++;
          } else if (result.status === 'passed') accepted++;
          else if (result.status === 'error' &&
            result.message.includes('invalid ' + call.split('(')[0] + ' conversion input: expected ' + type + ' ')) rejected++;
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
        for (const [fn, positive] of rounding) {
          check(type, fn + '(#X', [
            { name: 'valid', steps: [step(3, 3), step(1.5, 3, false), step(1, 1)] },
            { name: 'fraction', steps: [step(3, 3), step(1.5, positive)] },
          ], 'DInt');
          // A real destination isolates source range checks from integer output overflow.
          check(type, fn + '(#X', [
            { name: 'valid', steps: [step(min, min), step(max, max)] },
            { name: 'low', steps: [step(min - 1, min - 1)] },
            { name: 'high', steps: [step(max + 1, max + 1)] },
          ]);
          check(type, fn + '(TRUE', [{ name: 'bool', steps: [step(1, 1)] }], 'DInt');
        }
        check(type, 'CONV(#X', [
          { name: 'valid', steps: [step(min, min), step(max, max), step(1.5, max, false)] },
          { name: 'fraction', steps: [step(1, 1), step(1.5, 1.5)] },
          { name: 'range', steps: [step(max + 1, max + 1)] },
        ]);
        check(type, 'NORM_X(0, #X, 3', [
          { name: 'valid', steps: [step(2, 2 / 3), step(1.5, 2 / 3, false)] },
          { name: 'fraction', steps: [step(0, 0), step(1.5, 0.5)] },
          { name: 'range', steps: [step(min - 1, (min - 1) / 3)] },
        ]);
        check(type, 'NORM_X(#X, 2, 3', [
          { name: 'valid', steps: [step(1, 0.5), step(3, 0.5)] },
          { name: 'min fraction', steps: [step(1.5, 1 / 3)] },
        ]);
        check(type, 'NORM_X(0, 1, #X', [{ name: 'max fraction', steps: [step(1.5, 2 / 3)] }]);
        check(type, 'CONV(TRUE', [{ name: 'bool', steps: [step(1, 1)] }]);
        check(type, 'NORM_X(1, #X, 1', [{ name: 'equal bounds', steps: [step(1.5, 0)] }]);
        check(type, 'SCALE_X(0, #X, 4', [
          { name: 'valid', steps: [step(1, 4), step(0.5, 4, false), step(0, 0)] },
          { name: 'fraction', steps: [step(1, 4), step(0.5, 2)] },
        ], 'Int');
        check(type, 'SCALE_X(0.0, #X, 1.0', [
          { name: 'valid', steps: [step(min, min), step(max, max)] },
          { name: 'low', steps: [step(min - 1, min - 1)] },
          { name: 'high', steps: [step(max + 1, max + 1)] },
        ]);
        check(type, 'SCALE_X(0.5, #X, 1.5', [{ name: 'valid', steps: [step(1, 1.5)] }]);
        check(type, 'SCALE_X(2, #X, 2', [{ name: 'equal bounds', steps: [step(0.5, 2)] }]);
        check(type, 'SCALE_X(0, TRUE, 1', [{ name: 'bool', steps: [step(1, 1)] }]);
      }
    }
    for (const type of ['Real', 'LReal']) {
      for (const [fn, positive, negative, tie] of rounding) {
        check(type, fn + '(#X', [
          { name: 'valid', steps: [step(1.5, positive), step(-1.5, negative), step(2.5, tie)] },
        ], 'DInt');
      }
      check(type, 'CONV(#X', [{ name: 'valid', steps: [step(1.5, 1.5)] }]);
      check(type, 'NORM_X(0.0, #X, 3.0', [{ name: 'valid', steps: [step(1.5, 0.5)] }]);
      check(type, 'SCALE_X(0, #X, 3', [{ name: 'valid', steps: [step(0.5, 2)] }], 'Int');
      check(type, 'SCALE_X(0.5, #X, 1.5', [{ name: 'valid', steps: [step(0.25, 0.75)] }]);
    }
  }
  assert.deepEqual({ rejected, controls, accepted, wrong }, { rejected: 2088, controls: 1104, accepted: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
