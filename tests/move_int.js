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
    const unset = [{ fault: 'integer input', steps: [step(true)] }];
    const literal = (token, type) => ({ src: '1', edit: xml =>
      xml.replace(/<ConstantType>[^<]+<\/ConstantType>/, type ? '<ConstantType>' + type + '</ConstantType>' : '')
        .replace('>1</ConstantValue>', '>' + token + '</ConstantValue>') });
    const safe = Number.MAX_SAFE_INTEGER;
    const bounds = {
      SInt: [-128, 127], Int: [-32768, 32767], DInt: [-2147483648, 2147483647], LInt: [-safe, safe],
      USInt: [0, 255], UInt: [0, 65535], UDInt: [0, 4294967295], ULInt: [0, safe],
      Byte: [0, 255], Word: [0, 65535], DWord: [0, 4294967295], LWord: [0, safe],
    };
    for (const [sourceType, [lo, hi]] of Object.entries(bounds)) {
      const values = sourceType === 'DInt' ? [lo, -1, 0, 1, 32768, hi] :
        sourceType === 'Int' ? [lo, -1, 0, 1, 2, hi] : [lo, hi];
      for (const type of ['Bool', 'Time', 'Real', 'String', sourceType]) {
        const cases = [];
        for (const a of values) for (const b of values) {
          const steps = [];
          for (const x of [a, b]) {
            // The faulty projects only check the other network.
            const expected = type === sourceType ? { '#Dest': x } : {};
            steps.push(step(true, { '#X': x }, expected), step(false, { '#X': 90 }, expected));
          }
          cases.push({ fault: type !== sourceType && 'destination', steps });
        }
        check(type, cases, { sourceType });
      }
      check(sourceType, unset, { sourceType });
      check(sourceType, unset, literal('0.5', sourceType));
      const high = [{ steps: [step(true, {}, { '#Dest': hi })] }];
      check(sourceType, high, literal(String(hi), sourceType));
      check(sourceType, high, literal(sourceType.toUpperCase() + '#' + hi));
      check(sourceType, unset, literal(String(hi + 1), sourceType));
      check(sourceType, unset, literal(sourceType + '#' + (lo - 1)));
      check('Bool', [{ steps: [step(false, { '#Dest': true }, { '#Dest': true })] }], { sourceType });
      check('Bool', [{ steps: [step(true, { '#X': 1 })] }], { sourceType, strictSymbols: false });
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
    check('Int', [bad(-32769), valid(-32768), valid(32767), bad(32768)], { sourceType: 'DInt' });
    check('UDInt', [bad(-1), valid(2147483647)], { sourceType: 'DInt' });
    check('Int', [bad(32768)], { sourceType: 'DInt', dst: '#Dest, #Echo' });
    check('DInt', [bad(32768)], { sourceType: 'DInt', dst: '#Dest, #Echo' });
    check('DInt', [bad(1)], { sourceType: 'DInt', dst: '1' });
    check('DInt', unset, literal('INT#12', 'DInt'));
    check('DInt', unset, literal('DINT#2#102'));
    check('DInt', [{ steps: [step(true, {}, { '#Dest': 2147483647 })] }], literal('dint#16#7FFF_FFFF'));
    for (const prefix of ['B', 'W', 'DW', 'LW']) {
      check('DInt', [{ steps: [step(true, {}, { '#Dest': 255 })] }], literal(prefix + '#16#FF'));
    }
    check('Byte', [...unset, { steps: [step(true, { '#X': -1 }, { '#Dest': 255 })] }],
      { sourceType: 'DInt', src: '#X.%B3' });
    for (const src of ['32768', '-32769', '0.5']) check('Int', unset, { src });
    check('Int', [{ steps: [step(true, {}, { '#Dest': 32767 })] }], { src: '16#7FFF' });
    check('Int', [{ steps: [step(true, {}, { '#Dest': -1 })] }], literal('INT#-1'));
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 1034, missed: 0, controls: 356 });
}
if (require.main === module) test();
module.exports = test;
