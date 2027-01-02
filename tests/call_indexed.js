'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');

function test() {
  const callee = { name: 'Split', type: 'FC',
    interface: { Output: ['Hi', 'Lo'].map(name => ({ name, type: 'Bool' })) },
    networks: [{ dsl: 'TRUE => COIL(#Hi)' }, { dsl: 'FALSE => COIL(#Lo)' }] };
  const callCatalog = { Split: callEntryFromInterface('FC', callee.interface) };
  const caller = { name: 'Line', type: 'FB',
    interface: { Input: ['I', 'J'].map(name => ({ name, type: 'Int' })),
      Output: [{ name: 'A', type: 'Array[-1..1] of Bool' }] },
    networks: [{ dsl: 'CALL("Split", Hi=#A[#I], Lo=#A[#J])' }] };
  const documents = [callee, caller].map(b => ({ name: b.name + '.xml', xml: createBlockXml(b, { callCatalog }).xml }));
  const values = [-1, 0, 1];
  const cases = values.flatMap(i => values.map(j => ({ name: i + '/' + j,
    steps: [{ run: 1, set: { '#I': i, '#J': j }, expect: i === j ? { ['#A[' + i + ']']: false } : { ['#A[' + i + ']']: true, ['#A[' + j + ']']: false } }] })));
  for (const trace of [true, false]) {
    const result = runProject('suite.json', { manifest: { entry: 'Line', strictSymbols: true, cases },
      candidate: { documents }, trace });
    if (require.main === module) console.log(result.cases.map(c => c.status));
    for (const c of result.cases) {
      const [i, j] = c.name.split('/');
      if (i === j) {
        assert.equal(c.status, 'error', c.message);
        assert.match(c.message, /Line NW1.*overlapping CALL writes.*Split/);
      } else assert.equal(c.status, 'passed', c.message);
    }
  }
  // Reuse one CALL across scans. A plan may retain pin metadata but never
  // the first scan's addresses or the outcome of the overlap check.
  const swap = [
    { run: 1, set: { '#I': -1, '#J': 1 }, expect: { '#A[-1]': true, '#A[1]': false } },
    { run: 1, set: { '#I': 1, '#J': -1 }, expect: { '#A[-1]': false, '#A[1]': true } },
  ];
  const collision = { run: 1, set: { '#I': 0, '#J': 0 }, expect: { '#A[0]': false } };
  const repeated = runProject('suite.json', { candidate: { documents }, manifest: {
    entry: 'Line', strictSymbols: true, cases: [
      { name: 'swap', steps: swap }, { name: 'later collision', steps: [...swap, collision] },
    ],
  } });
  assert.equal(repeated.cases[0].status, 'passed');
  assert.equal(repeated.cases[1].status, 'error');
  assert.match(repeated.cases[1].message, /Line NW1 scan 3: overlapping CALL writes/);
  // A sibling pin changes I from 0 to 1. Both parameter orders must write A[0].
  const outputs = [{ name: 'NextIndex', type: 'Int' }, { name: 'Mark', type: 'Bool' }];
  for (const order of [outputs, [...outputs].reverse()]) {
    const step = { name: 'Step', type: 'FC', interface: { Output: order },
      networks: [{ dsl: 'MOVE(1, #NextIndex)' }, { dsl: 'TRUE => COIL(#Mark)' }] };
    const catalog = { Step: callEntryFromInterface('FC', step.interface) };
    const line = { ...caller, interface: { Output: [...caller.interface.Output, { name: 'I', type: 'Int' }] },
      networks: [{ dsl: 'CALL("Step", NextIndex=#I, Mark=#A[#I])' }] };
    const docs = [step, line].map(b => ({ name: b.name + '.xml', xml: createBlockXml(b, { callCatalog: catalog }).xml }));
    const result = runProject('suite.json', { candidate: { documents: docs },
      manifest: { entry: 'Line', strictSymbols: true, cases: [{ name: 'snapshot', steps: [{
        run: 1, set: { '#I': 0, '#A[0]': false, '#A[1]': false },
        expect: { '#I': 1, '#A[0]': true, '#A[1]': false },
      }] }] } });
    assert.equal(result.ok, true, result.cases[0].message);
  }
}
if (require.main === module) test();
module.exports = test;
