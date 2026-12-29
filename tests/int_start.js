'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let accepted = 0;
  for (const type of ['SInt', 'USInt', 'Int', 'UInt', 'DInt', 'UDInt']) {
    const bits = { SInt: 8, Int: 16, DInt: 32 }[type.replace(/^U/, '')];
    const min = type.startsWith('U') ? 0 : -(2 ** (bits - 1));
    const max = 2 ** bits + min - 1;
    const line = createBlockXml({ name: 'Line', type: 'FB',
      interface: { Static: [{ name: 'Count', type, startValue: 1 }], Output: [{ name: 'Q', type: 'Bool' }] },
      networks: [{ dsl: 'NO(#Q) => COIL(#Q)' }],
    }).xml;
    const run = (value, expected = 1) => runProject('suite.json', {
      candidate: { documents: [{ name: 'Line.xml', xml: line.replace('>1</StartValue>', '>' + value + '</StartValue>') }] },
      manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: 'count', steps: [{ run: 1, expect: { '#Count': expected } }] }] },
    });
    for (const value of [min, max]) assert.equal(run(type + '#' + value, value).ok, true);
    assert.equal(run(type + '#16#A', 10).ok, true);
    for (const value of [min - 1, max + 1, 'REAL#1', '1.5', 'TRUE', '']) {
      try { run(value); accepted++; }
      catch (err) { assert.match(err.message, /Line.xml: invalid .* StartValue for Count/); }
    }
  }
  assert.equal(accepted, 0);
}
if (require.main === module) test();
module.exports = test;
