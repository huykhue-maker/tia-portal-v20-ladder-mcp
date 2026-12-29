'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { Simulator } = require(path.join(root, 'server/ladder/simulator'));
  const O = require(path.join(root, 'server/ladder/operand'));
  const stats = { controls: 0, blockedReads: 0, blockedWrites: 0, readThrough: 0, changed: 0, ignored: 0 };
  const sim = new Simulator({ blocks: { Line: { name: 'Line' } } }, { entry: 'Line' });
  const read = op => sim.read(op, sim.root);
  const write = (op, value) => sim.write(op, value, sim.root);
  const seed = 0xFFFFFFFF;
  for (const make of [O.local, O.global]) {
    const base = make(['Packed']);
    for (const [kind, width] of Object.entries({ X: 1, B: 8, W: 16, D: 32 })) {
      for (let i = 0; i < 64 / width; i++) {
        const op = make(['Packed'], undefined, kind + i);
        assert.equal(op.slice, kind + i);
        write(base, seed);
        if (i * width < 32) {
          // Arithmetic oracle avoids JS shift counts wrapping modulo 32.
          const mask = 2 ** width - 1;
          assert.equal(read(op), kind === 'X' ? true : mask);
          write(op, 0);
          assert.equal(read(base), seed - mask * 2 ** (i * width));
          assert.equal(read(op), kind === 'X' ? false : 0);
          const pattern = 0x89ABCDEF;
          write(base, pattern);
          const expected = Math.floor(pattern / 2 ** (i * width)) % (mask + 1);
          assert.equal(read(op), kind === 'X' ? Boolean(expected) : expected);
          stats.controls++;
          continue;
        }
        try { read(op); stats.readThrough++; }
        catch (err) { assert.match(err.message, /32-bit slice/); stats.blockedReads++; }
        try {
          write(op, 0);
          if (read(base) === seed) stats.ignored++;
          else stats.changed++;
        } catch (err) {
          assert.match(err.message, /32-bit slice/);
          assert.equal(read(base), seed);
          stats.blockedWrites++;
        }
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 78, blockedReads: 78, blockedWrites: 78, readThrough: 0, changed: 0, ignored: 0 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
