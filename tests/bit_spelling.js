'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let valid = 0, rejected = 0;
  const step = (x, q) => ({ run: 1, set: { '#X': x }, expect: { '#Q': q } });
  for (const portalVersion of ['16', '20']) {
    for (const [bits, types] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
      [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
      for (const type of types) {
        const signed = type === types.at(-1);
        // Include bit 31 in unsigned DWord and bits above 31 in wide types.
        const x = signed ? -4 : 2 ** (bits === 64 ? 40 : bits - 1);
        const left = signed || bits === 64 ? x * 2 : 0;
        const invalid = bits === 64 ? 2 ** 53 : 2 ** (bits - Number(signed));
        for (const [fn, operand, expected] of [
          ['W_AND', x, x], ['W_OR', 1, x + 1], ['W_XOR', 1, x + 1],
          ['SHL', 1, left], ['SHR', 1, x / 2],
        ]) {
          const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
            interface: { Input: [{ name: 'X', type: 'Real' }], Output: [{ name: 'Q', type }] },
            networks: [{ dsl: fn + '(#X, ' + operand + ', #Q, ' + type + ')' }],
          }).xml;
          const template = '>' + type + '</TemplateValue>';
          assert.ok(xml.includes(template));
          for (const spelling of [type.toLowerCase(), type.toUpperCase()]) {
            const candidate = { documents: [{ name: 'Line.xml',
              xml: xml.replace(template, '>' + spelling + '</TemplateValue>') }] };
            const first = step(x, expected);
            const cases = [{ name: 'valid', steps: [first] },
              { name: 'fraction', steps: [first, step(1.5, 0)] },
              { name: 'range', steps: [first, step(invalid, 0)] }];
            const [control, ...bad] = runProject('suite.json', { candidate,
              manifest: { strictSymbols: true, entry: 'Line', cases } }).cases;
            if (control.status === 'passed') valid++;
            for (const result of bad) {
              if (result.status === 'error' && /invalid .* (logic|shift) input/.test(result.message)) rejected++;
            }
          }
        }
      }
    }
  }
  assert.deepEqual({ valid, rejected }, { valid: 240, rejected: 480 });
}
if (require.main === module) test();
module.exports = test;
