'use strict';
const O = require('./operand');

const bits = { X: 1, B: 8, W: 16, D: 32 };

// Compare half-open bit intervals within the same operand or absolute area.
// Use the same check on the decoded arguments and on resolved array indices.
function checkCallWrites(name, writes, where) {
  if (writes.length < 2) return;
  const regions = new Map();
  for (const { pin, op } of writes) {
    let key, start = 0, end = Infinity;
    if (op.k === 'abs') {
      key = '%' + O.AREA_LETTER[op.area];
      start = Number(op.bitOffset);
      end = start + bits[O.WIDTH_OF[op.type] || 'W'];
    } else {
      key = O.text({ ...op, slice: undefined }).toLowerCase();
      const slice = O.parseSlice(op.slice);
      if (slice) {
        const width = bits[slice.kind];
        start = slice.index * width;
        end = start + width;
      }
    }
    if (!regions.has(key)) regions.set(key, []);
    regions.get(key).push({ start, end, pin, op });
  }
  for (const parts of regions.values()) {
    parts.sort((a, b) => a.start - b.start);
    for (let i = 1; i < parts.length; i++) {
      const a = parts[i - 1], b = parts[i];
      if (a.end > b.start) {
        throw new Error(where + 'overlapping CALL writes ' + name + '.' + a.pin + ' (' + O.text(a.op) +
          ') and ' + name + '.' + b.pin + ' (' + O.text(b.op) + ')');
      }
    }
  }
}

module.exports = { checkCallWrites };
