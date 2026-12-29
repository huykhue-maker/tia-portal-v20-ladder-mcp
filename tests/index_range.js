'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const stats = { controls: 0, blocked: 0, accepted: 0 };
  function check(type, literal, value, valid, enabled) {
    // Keep the value inside the array even when outside its declared literal type.
    const xml = createBlockXml({ type: 'FB', name: 'Line',
      interface: { Input: [{ name: 'Enable', type: 'Bool' }],
        Output: [{ name: 'A', type: 'Array[0..2] of Int' }] },
      networks: [{ dsl: 'NO(#Enable) => MOVE(42, #A[1])' }],
    }).xml.replace('Array[0..2]', 'Array[' + (value - 1) + '..' + (value + 1) + ']')
      .replace('<ConstantType>DInt</ConstantType>', '<ConstantType>' + type + '</ConstantType>')
      .replace('<ConstantValue>1</ConstantValue>', '<ConstantValue>' + literal + '</ConstantValue>');
    assert.ok(xml.includes('Array[' + (value - 1) + '..'));
    const run = () => runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
      manifest: { entry: 'Line', strictSymbols: true, cases: [{ name: type + '/' + literal,
        steps: [{ run: 1, set: { '#Enable': enabled }, expect: { '#Enable': enabled } }] }] } });
    if (valid) {
      const r = run();
      assert.equal(r.ok, true, r.cases[0].message);
      if (enabled) assert.equal(r.cases[0].result.final['#A[' + value + ']'], 42);
      stats.controls++;
    } else {
      try { assert.equal(run().ok, true); stats.accepted++; }
      catch (err) {
        assert.match(err.message, new RegExp('Line NW1: Array index ' + value + ' outside ' + type + ' range'));
        stats.blocked++;
      }
    }
  }
  for (const enabled of [false, true]) {
    for (const [type, lo, hi] of [['SInt', -128, 127], ['USInt', 0, 255], ['Byte', 0, 255],
      ['Int', -32768, 32767], ['UInt', 0, 65535], ['Word', 0, 65535],
      ['DInt', -2147483648, 2147483647], ['UDInt', 0, 4294967295], ['DWord', 0, 4294967295]]) {
      for (const value of [lo - 1, lo, hi, hi + 1]) check(type, String(value), value, value >= lo && value <= hi, enabled);
    }
    check('SInt', '16#7F', 127, true, enabled);
    check('SInt', '16#80', 128, false, enabled);
    check('UInt', '16#FF_FF', 65535, true, enabled);
    check('UInt', '16#1_0000', 65536, false, enabled);
    for (const type of ['ULInt', 'LWord']) check(type, '-1', -1, false, enabled);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 40, blocked: 44, accepted: 0 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
