'use strict';
const assert = require('node:assert/strict');
const { parseOperandString } = require('../server/ladder/dsl');
const { checkCallWrites } = require('../server/ladder/call_writes');

function test() {
  // Independent oracle: enumerate occupied bits of one DWord and a memory area.
  const operands = [];
  function add(text, area, start, count) {
    const bits = new Set(Array.from({ length: count }, (_, i) => area + (start + i)));
    operands.push({ op: parseOperandString(text), bits, text });
  }
  add('#Flags', 'F', 0, 32);
  for (const [kind, width] of [['X', 1], ['B', 8], ['W', 16], ['D', 32]]) {
    for (let i = 0; i < 32 / width; i++) {
      add('#flags.%' + kind + i, 'F', i * width, width);
      const address = width === 1 ? Math.floor(i / 8) + '.' + (i % 8) : kind + i * width / 8;
      add('%M' + address, 'M', i * width, width);
    }
  }
  add('%Q0.0', 'Q', 0, 1);
  add('%MW1', 'M', 8, 16);
  for (const a of operands) for (const b of operands) {
    const validate = () => checkCallWrites('Split', [{ pin: 'Left', op: a.op }, { pin: 'Right', op: b.op }], 'Line NW1: ');
    if ([...a.bits].some(bit => b.bits.has(bit))) assert.throws(validate, /overlapping CALL writes/, a.text + ' ' + b.text);
    else assert.doesNotThrow(validate, a.text + ' ' + b.text);
  }
  if (require.main === module) console.log(operands.length ** 2, 'pairs');
}
if (require.main === module) test();
module.exports = test;
