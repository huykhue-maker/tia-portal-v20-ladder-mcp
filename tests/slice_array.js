'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  let scans = 0, detected = 0;
  for (const portalVersion of ['16', '20']) for (const [type, size] of [['SInt', 1], ['Int', 2], ['DInt', 4]]) {
    const bytes = Array.from({ length: size }, (_, i) => i);
    const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
      interface: { Input: [{ name: 'I', type: 'Int' }, { name: 'High', type: 'Byte' }],
        Output: [{ name: 'A', type: 'Array[-1..1] of ' + type }, { name: 'Whole', type },
          ...bytes.map(i => ({ name: 'Byte' + i, type: 'Byte' }))] },
      networks: ['MOVE(#High, #A[#I].%B' + (size - 1) + ')', 'MOVE(#A[#I], #Whole)',
        ...bytes.map(i => 'MOVE(#A[#I].%B' + i + ', #Byte' + i + ')')].map(dsl => ({ dsl })),
    }).xml;
    // Independent byte-level oracle, with distinct initial low bytes for each element.
    const init = { '#A[-1]': -2, '#A[0]': 17, '#A[1]': 35 };
    const cells = Object.values(init).map(value => {
      const b = Buffer.alloc(size);
      b.writeIntLE(value, 0, size);
      return b;
    });
    const steps = [[-1, 0], [1, 128], [0, 255], [1, 127], [-1, 254], [0, 0]].map(([index, high]) => {
      const selected = cells[index + 1];
      selected[size - 1] = high;
      const expect = { '#Whole': selected.readIntLE(0, size), '#A[#I]': selected.readIntLE(0, size) };
      for (const i of bytes) {
        expect['#Byte' + i] = selected[i];
        expect['#A[#I].%B' + i] = selected[i];
      }
      cells.forEach((cell, i) => { expect['#A[' + (i - 1) + ']'] = cell.readIntLE(0, size); });
      return { run: 1, set: { '#I': index, '#High': high }, expect };
    });
    for (const trace of [false, true]) {
      const run = cases => runProject('suite.json', { trace, candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { entry: 'Line', strictSymbols: true, cases } });
      const result = run([{ name: type, init, steps }]);
      const c = result.cases[0];
      assert.equal(result.ok, true, c.message || JSON.stringify(c.result.expects.filter(e => !e.ok).slice(0, 3)));
      assert.equal(c.result.scans, steps.length);
      scans += c.result.scans;
      // On the second scan A[1] has its sign bit set. Independently corrupt
      // one signed whole or unsigned byte assertion and require a mismatch.
      const bad = run(['#A[#I]', '#A[#I].%B' + (size - 1)].map(key => ({
        name: 'wrong ' + key, init, steps: [steps[0], { ...steps[1], expect: { [key]: 0 } }],
      })));
      for (const mismatch of bad.cases) {
        assert.equal(mismatch.status, 'failed', mismatch.message);
        assert.equal(mismatch.result.scans, 2);
        detected++;
      }
    }
  }
  assert.deepEqual({ scans, detected }, { scans: 72, detected: 24 });
  if (require.main === module) console.log({ scans, detected });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
