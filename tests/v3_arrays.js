'use strict';
// Synthetic LAD. Expected access is determined directly by each declaration,
// independently of simulator storage. Out-of-bounds reads must not return zero.
const assert = require('node:assert/strict');
const path = require('node:path');

function testArrays(root = path.resolve(__dirname, '..')) {
  const load = file => require(path.join(root, 'server/ladder', file));
  const { createBlockXml, createDbXml } = load('block');
  const { callEntryFromInterface } = load('learn');
  const { runProject } = load('project');
  const arr = 'Array[-1..1] of Bool';
  const members = fields => Object.entries(fields).map(([name, type]) => ({ name, type }));
  const block = (name, sections, ...dsl) => ({
    type: name.startsWith('FC_') ? 'FC' : 'FB', name,
    interface: Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, members(v)])),
    networks: dsl.map(dsl => ({ dsl })),
  });
  const line = (input, ...dsl) => block('Line', { Input: input, Output: { Q: 'Bool' } }, ...dsl);
  const misses = [];
  let valid = 0, invalid = 0, falsePasses = 0;
  function check(name, blocks, steps, reason, options = {}) {
    const { db, trace = false, ...extra } = options;
    const callCatalog = Object.fromEntries(blocks.map(d => [d.name, callEntryFromInterface(d.type, d.interface)]));
    const documents = blocks.map(d => ({ name: d.name + '.xml', xml: createBlockXml(d, { callCatalog }).xml }));
    if (db) documents.push({ name: 'DB.xml', xml: db });
    const manifest = { strictSymbols: true, entry: 'Line', cases: [{ name, steps, ...extra }] };
    let status, message, ok;
    try {
      const result = runProject('suite.json', { manifest, candidate: { documents }, trace });
      ({ status, message } = result.cases[0]);
      ok = result.ok;
    } catch (error) {
      status = 'error';
      message = error.message;
      ok = false;
    }
    if (reason) {
      invalid++;
      if (ok) falsePasses++;
      if (ok || status !== 'error' || !reason.test(message)) misses.push({ name, status, message });
    } else {
      valid++;
      assert(ok && status === 'passed', name + ': ' + (message || status));
    }
  }
  const outside = /outside -1\.\.1/;
  const step = (set, value = false) => [{ set, run: 1, expect: { '#Q': value } }];
  const local = line({ A: arr, I: 'Int' }, 'NO(#A[#I]) => COIL(#Q)');
  for (const i of [-2, -1, 0, 1, 2]) {
    const inRange = i >= -1 && i <= 1;
    check('local ' + i, [local], step({ '#I': i, ...(inRange && { ['#A[' + i + ']']: true }) }, inRange), inRange ? null : outside);
  }
  for (const [r, c] of [[-1, 5], [1, 6], [2, 5], [1, 4]]) {
    const matrix = line({ A: 'Array[-1..1,5..6] of Bool', R: 'Int', C: 'Int' }, 'TRUE => COIL(#A[#R,#C])', 'NO(#A[#R,#C]) => COIL(#Q)');
    check('matrix ' + r + ',' + c, [matrix], step({ '#R': r, '#C': c }, true), r > 1 ? outside : c < 5 ? /outside 5\.\.6/ : null);
  }
  const db = createDbXml({ name: 'DB', kind: 'GlobalDB', members: members({ A: arr }) });
  const global = line({ I: 'Int' }, 'NO("DB".A[#I]) => COIL(#Q)');
  check('global', [global], step({ '#I': -1, '"db".a[-1]': true }, true), null, { db });
  check('global overflow', [global], step({ '#I': 2 }), outside, { db });
  const idle = line({ A: arr, I: 'Int' }, 'TRUE => COIL(#Q)');
  const bad = { '#I': 2, '#A[#I]': true };
  check('init', [idle], step({}, true), outside, { init: bad });
  check('set', [idle], step(bad, true), outside);
  for (const field of ['expect', 'until']) {
    check(field, [idle], [{ set: { '#I': 2 }, run: 1, [field]: { '#A[#I]': false } }], outside);
  }
  for (const trace of [false, true]) {
    const watch = ['#A[#I]'];
    check('watch ' + trace, [idle], [...step({ '#I': 2 }, true), ...step({ '#I': 1 }, true)], outside, { watch, trace });
  }
  for (const [name, inst] of [['FC_Pick', ''], ['FB_Pick', 'inst=#Unit, ']]) {
    // Caller and callee intentionally declare different ranges under the same name.
    const outer = line({ I: 'Int', A: 'Array[0..9] of Bool' }, 'CALL("' + name + '", ' + inst + 'I=#I, Q=#Q)');
    const inner = block(name, { Input: { I: 'Int' }, Temp: { A: arr }, Output: { Q: 'Bool' } },
      'TRUE => COIL(#A[#I])', 'NO(#A[#I]) => COIL(#Q)');
    for (const i of [-1, 2]) check(name + i, [outer, inner], step({ '#I': i }, true), i === 2 ? outside : null);
  }
  const writer = line({ I: 'Int', A: arr }, 'CALL("FC_Out", Q=#A[#I])', 'TRUE => COIL(#Q)');
  const out = block('FC_Out', { Output: { Q: 'Bool' } }, 'TRUE => COIL(#Q)');
  check('caller output address', [writer, out], step({ '#I': 2 }, true), outside);
  const reader = block('FC_Read', { Input: { A: arr }, Output: { Q: 'Bool' } }, 'NO(#A[0]) => COIL(#Q)');
  check('aggregate call', [line({ A: arr }, 'CALL("FC_Read", A=#A, Q=#Q)'), reader], step({ '#A[0]': true }), /scalar|aggregate/i);
  check('aggregate parameter', [line({ A: arr }, 'CALL("FC_Read", A=#A[0], Q=#Q)'), reader], step({ '#A[0]': true }), /scalar|aggregate/i);
  for (const bounds of ['2..1', 'Low..High', '0..9007199254740992']) {
    const invalidArray = line({ A: 'Array[' + bounds + '] of Bool', I: 'Int' }, 'NO(#A[#I]) => COIL(#Q)');
    check('unsupported ' + bounds, [invalidArray], step({ '#I': 1 }), /array bounds/i);
  }
  const fraction = line({ I: 'Int', A: arr }, 'MOVE(0.5, #I)', 'NO(#A[#I]) => COIL(#Q)');
  check('fractional', [fraction], step({}), /integer/);
  check('uninitialized', [local], step({}), /integer/);
  const bump = line({ I: 'Int', A: arr }, 'ADD(#I, 1, #I, Int)', 'NO(#A[#I]) => COIL(#Q)');
  check('second scan', [bump], [{ set: { '#I': 0 }, run: 2, expect: { '#Q': false } }], outside);
  if (require.main === module) console.log(JSON.stringify({ valid, invalid, falsePasses, misses: misses.length }));
  assert.deepEqual(misses, []);
}

if (require.main === module) testArrays(process.argv[2] && path.resolve(process.argv[2]));
module.exports = testArrays;
