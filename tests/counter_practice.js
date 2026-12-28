'use strict';
const assert = require('node:assert/strict');
const { exercises, lesson } = require('../examples/counter/practice');

function test() {
  const cases = exercises();
  const seen = new Set();
  for (const rows of cases) {
    assert.equal(rows.length, 8);
    const bits = rows.map(row => row[0]).join('');
    seen.add(bits);
    rows.forEach(([tick, reset, value, done], i) => {
      assert.equal(reset, +(i===0 || i===7));
      if (reset) assert.equal(tick, 0);
      const count = reset ? 0 : bits.slice(0,i+1).split('01').length - 1;
      assert.equal(value, count);
      assert.equal(done, +(count>=2));
    });
    assert.ok(rows.some(row => row[3]));
  }
  assert.equal(cases.length, 42);
  assert.equal(seen.size, cases.length);
  assert.ok(lesson().includes(JSON.stringify(cases)));
}
if (require.main === module) test();
module.exports = test;
