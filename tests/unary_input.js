'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const step = (x, q, enabled = true) => ({
    run: 1, set: { '#X': x, '#En': enabled }, expect: { '#Q': q },
  });
  // Integer result at X=1, followed by the real input and result.
  const samples = [
    ['SQRT', 1, 2.25, 1.5], ['EXP', 2, 0.5, Math.sqrt(Math.E)], ['LN', 0, 0.5, -Math.LN2],
    ['SIN', 0, Math.PI / 2, 1], ['COS', 0, Math.PI, -1], ['TAN', 1, Math.PI / 4, 1],
    ['ASIN', 1, 0.5, Math.PI / 6], ['ACOS', 0, 0.5, Math.PI / 3], ['ATAN', 0, 0.5, Math.atan(0.5)],
  ];
  let rejected = 0, guarded = 0, controls = 0;
  for (const portalVersion of ['16', '20']) {
    function check(fn, type, cases, pin = '#X') {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'X', type: 'Real' }, { name: 'En', type: 'Bool' }],
          Output: [{ name: 'Q', type: 'Real' }] },
        networks: [{ dsl: 'NO(#En) => ' + fn + '(' + pin + ', #Q, ' + type + ')' }],
      });
      const source = '<TemplateValue Name="SrcType" Type="Type">' + type + '</TemplateValue>';
      assert.ok(xml.includes(source));
      for (const spelling of [type, type.toUpperCase(), type.toLowerCase()]) {
        const changed = xml.replace(source, source.replace('>' + type + '<', '>' + spelling + '<'));
        const results = runProject('suite.json', {
          candidate: { documents: [{ name: 'Line.xml', xml: changed }] },
          manifest: { strictSymbols: true, entry: 'Line', cases },
        }).cases;
        for (const result of results) {
          const detail = [portalVersion, fn, spelling, result.name, result.message].join(' ');
          if (result.name === 'valid') {
            assert.equal(result.status, 'passed', detail);
            controls++;
          } else if (result.name === 'unsafe') {
            assert.equal(result.status, 'error', detail);
            assert.ok(result.message.includes('unsafe ' + type + ' result in ' + fn), detail);
            guarded++;
          } else {
            assert.equal(result.status, 'error', detail);
            assert.ok(result.message.includes('invalid ' + fn + ' arithmetic input: expected ' + type + ' '), detail);
            rejected++;
          }
        }
      }
    }
    for (const [fn, q, realX, realQ] of samples) {
      for (const [bits, types] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
        [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
        for (const type of types) {
          const signed = type === types.at(-1);
          const max = bits === 64 ? Number.MAX_SAFE_INTEGER : 2 ** (bits - Number(signed)) - 1;
          const min = !signed ? 0 : bits === 64 ? -max : -max - 1;
          check(fn, type, [
            { name: 'fraction', steps: [step(1, q), step(realX, realQ)] },
            { name: 'low', steps: [step(min - 1, 0)] },
            { name: 'high', steps: [step(max + 1, 0)] },
            { name: 'valid', steps: [step(1, q), step(realX, q, false)] },
          ]);
          check(fn, type, [{ name: 'boolean', steps: [step(1, q)] }], 'TRUE');
        }
      }
      for (const type of ['Real', 'LReal']) {
        check(fn, type, [{ name: 'valid', steps: [step(realX, realQ)] }]);
      }
    }
    for (const type of ['Int', 'LInt']) {
      check('SQRT', type, [{ name: 'valid', steps: [step(8, 2), step(-1, 2)] }]);
    }
    check('EXP', 'SInt', [{ name: 'valid', steps: [step(1, 2), step(5, 2)] }]);
    for (const type of ['LInt', 'ULInt', 'LWord']) {
      const n = 80000000;
      check('SQRT', type, [{ name: 'valid', steps: [
        step(n * n - 1, n - 1), step(n * n, n), step(n * n + 1, n),
      ] }]);
      check('EXP', type, [{ name: 'unsafe', steps: [step(37, 0)] }]);
      if (type !== 'LInt') check('TAN', type, [{ name: 'unsafe', steps: [step(2, 0)] }]);
    }
  }
  assert.deepEqual({ rejected, guarded, controls }, { rejected: 2592, guarded: 30, controls: 792 });
}
if (require.main === module) test();
module.exports = test;
