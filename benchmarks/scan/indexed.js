'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const load = name => require(path.join(root, 'server/ladder', name));
const { createBlockXml } = load('block');
const { callEntryFromInterface } = load('learn');
const { runProject } = load('project');

// Keep the index arithmetic identical in both variants. Only the actual
// arguments differ: literal array subscripts or alternating I and J.
function project(count, dynamic) {
  const ids = Array.from({ length: count }, (_, i) => i);
  const iface = { Output: ids.map(i => ({ name: 'Pin' + i, type: 'Bool' })) };
  const child = { name: 'Split', type: 'FC', interface: iface,
    networks: ids.map(i => ({ dsl: (i % 2 ? 'FALSE' : 'TRUE') + ' => COIL(#Pin' + i + ')' })) };
  const arrays = ids.filter(i => i % 2 === 0).map(i => ({ name: 'A' + i, type: 'Array[0..1] of Bool' }));
  const args = ids.map(i => {
    const index = dynamic ? (i % 2 ? '#J' : '#I') : i % 2;
    return 'Pin' + i + '=#A' + (i - i % 2) + '[' + index + ']';
  });
  const parent = { name: 'Line', type: 'FB',
    interface: { Output: [{ name: 'I', type: 'Int' }, { name: 'J', type: 'Int' }, ...arrays] },
    networks: ['CALL("Split", ' + args.join(', ') + ')', 'SUB(1, #I, #I, Int)', 'SUB(1, #J, #J, Int)']
      .map(dsl => ({ dsl })) };
  const callCatalog = { Split: callEntryFromInterface('FC', iface) };
  const documents = [child, parent].map(b => ({ name: b.name + '.xml', xml: createBlockXml(b, { callCatalog }).xml }));
  const steps = [1, 1, 999, 999].map((run, n) => {
    const expect = { '#I': 1 - n % 2, '#J': n % 2 };
    for (const { name } of arrays) {
      expect['#' + name + '[0]'] = !dynamic || n % 2 === 0;
      expect['#' + name + '[1]'] = dynamic && n % 2 === 1;
    }
    return { run, expect };
  });
  const manifest = { entry: 'Line', strictSymbols: true,
    cases: [{ name: 'swap', init: { '#I': 0, '#J': 1 }, steps }] };
  return { manifest, candidate: { documents }, trace: false };
}

for (const count of [2, 8]) {
  const variants = [false, true].map(dynamic => ({ dynamic, options: project(count, dynamic), samples: [] }));
  // Validate every scan in a short untimed run before sampling the longer intervals.
  for (const { options } of variants) {
    const check = structuredClone(options);
    const scenario = check.manifest.cases[0];
    scenario.steps = Array.from({ length: 16 }, (_, i) => scenario.steps[i % 2]);
    const result = runProject('suite.json', check);
    assert.equal(result.ok, true, result.cases[0].message);
    assert.equal(result.cases[0].result.scans, 16);
  }
  for (let round = 0; round < 7; round++) {
    for (const { options, samples } of (round % 2 ? [...variants].reverse() : variants)) {
      const start = performance.now();
      const result = runProject('suite.json', options);
      const elapsed = performance.now() - start;
      assert.equal(result.ok, true, result.cases[0].message);
      assert.equal(result.cases[0].result.scans, 2000);
      if (round >= 2) samples.push(elapsed);
    }
  }
  for (const { dynamic, samples } of variants) {
    console.log(count, 'outputs', dynamic ? 'dynamic' : 'static', 'median ms',
      samples.sort((a, b) => a - b)[2].toFixed(2));
  }
}
