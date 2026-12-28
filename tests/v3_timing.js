'use strict';

const path = require('node:path');
const assert = require('node:assert/strict');

function testTiming(root = path.resolve(__dirname, '..')) {
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const { createBlockXml } = require(path.join(root, 'server/ladder/block'));
  const { runScans } = require(path.join(root, 'server/ladder/simulator'));
  let state = 3701, different = 0, count = 0;
  function check(duration, scanMs, expected) {
    if (runScans(duration, scanMs, 'timing') !== expected) different++;
    count++;
  }
  for (let i = 0; i < 1000; ++i) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const dt = 1 + state % 103;
    const ms = (state >>> 8) % 50_000;
    // Integer reference, never parse the duration with the simulator.
    check(ms + 'ms', dt, Math.floor((ms + dt - 1) / dt));
    check('LT#' + (i * dt) + 'ms1ns', dt, i + 1);
    check(i, dt, i);
  }
  check('2.007s', 3, 669);
  check('T#2s7ms', 3, 669);
  check('51ms', 50, 2);
  const prior = { set: { '#Req': false }, run: 1 };
  const changed = { set: { '#Req': true }, run: 0 };
  const wait = (state, timeout = '20ms') => ({ until: { '#On': state }, timeout });
  const scenarios = [
    [[{ ...changed, ...wait(false) }], false, 2],
    [[prior, { set: changed.set, ...wait(false) }], false, 3],
    [[prior, changed, wait(false, '10ms')], false, 2],
    [[{ set: prior.set, ...wait(false, '9ms') }], false, 0],
    [[{ set: prior.set, ...wait(false, '10ms') }], true, 1],
    [[{ set: changed.set, ...wait(true, '10ms') }], true, 1],
    [[prior, wait(false, 0)], true, 1],
    [[{ set: changed.set, run: 1, ...wait(true, 0) }], true, 1],
    [[wait(false, 10)], false, 1, changed.set],
    [[{ set: changed.set, run: '11ms', expect: { '#On': true } }], true, 2],
  ];
  const missed = [];
  for (const portalVersion of ['16', '20']) {
    const entry = 'Permit';
    const { xml } = createBlockXml({ type: 'FB', name: entry, portalVersion,
      interface: { Input: [{ name: 'Req', type: 'Bool' }], Output: [{ name: 'On', type: 'Bool' }] },
      networks: [{ dsl: 'NO(#Req) => COIL(#On)' }] });
    const cases = scenarios.map(([steps, , , init], i) => ({ name: 'case ' + i, steps, init, scanMs: 10 }));
    const report = runProject('suite.json', { manifest: { entry, strictSymbols: true, cases },
      candidate: { documents: [{ name: 'Permit.xml', xml }] } });
    report.cases.forEach(({ result, name }, i) => {
      if (result?.ok !== scenarios[i][1] || result?.scans !== scenarios[i][2]) missed.push(portalVersion + '/' + name);
    });
  }
  if (require.main === module) console.log({ seed: 3701, count, different, cases: scenarios.length * 2, missed });
  assert.deepEqual({ different, missed }, { different: 0, missed: [] });
  const { timeoutScans } = require(path.join(root, 'server/ladder/simulator'));
  assert.equal(timeoutScans('LT#9ms999us999ns', 10), 0);
  assert.equal(timeoutScans('LT#10ms1ns', 10), 1);
  assert.equal(timeoutScans('LT#2.007s', 3), 669);
  assert.throws(() => runScans('0.1ns', 10, 'timing'), /invalid run/);
  assert.throws(() => runScans('-1ns', 10, 'timing'), /invalid run/);
}
module.exports = testTiming;
if (require.main === module) testTiming(process.argv[2] && path.resolve(process.argv[2]));
