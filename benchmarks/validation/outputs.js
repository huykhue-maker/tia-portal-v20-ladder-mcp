'use strict';

// Hand-written sampled truth tables, before running either implementation.
// The last field of each row is the expected output vector, in pin order.
const path = require('node:path');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { createBlockXml } = require('../../server/ladder/block');
const stations = [
  ['Direction', ['Forward','Reverse','Stop'], ['F','R'],
    ['NO(#Forward) & NC(#Reverse) & NC(#Stop) => COIL(#F)', 'NO(#Reverse) & NC(#Forward) & NC(#Stop) => COIL(#R)'],
    ['000:00','100:10','110:00','010:01','011:00']],
  ['Crossing', ['Green','Amber','Fault'], ['Go','Wait','Red'],
    ['NO(#Green) & NC(#Amber) & NC(#Fault) => COIL(#Go)', 'NO(#Amber) & NC(#Fault) => COIL(#Wait)',
      'NO(#Fault) | (NC(#Green) & NC(#Amber)) => COIL(#Red)'],
    ['000:001','100:100','110:010','010:010','011:001','101:001']],
  ['Fill', ['Low','Full','Trip'], ['Pump'],
    ['(NO(#Low) | NO(#Pump)) & NC(#Full) & NC(#Trip) => COIL(#Pump)'],
    ['000:0','100:1','000:1','010:0','110:0','100:1','101:0','000:0']],
  ['Stroke', ['Start','End','Timeout'], ['Extend','Alarm'],
    ['(NO(#Start) | NO(#Extend)) & NC(#End) & NC(#Timeout) => COIL(#Extend)',
      'NO(#Timeout) & NC(#End) => COIL(#Alarm)'],
    ['000:00','100:10','000:10','001:01','000:00','100:10','010:00','111:00']],
  ['Sort', ['Present','Reject','Jam'], ['Divert','Advance'],
    ['NO(#Present) & NO(#Reject) & NC(#Jam) => COIL(#Divert)', 'NO(#Present) & NC(#Reject) & NC(#Jam) => COIL(#Advance)'],
    ['000:00','100:01','110:10','111:00','111:00','101:00','000:00']],
];
const bool = name => ({ name, type: 'Bool' });
const pins = (names, bits) => Object.fromEntries(names.map((name, i) => ['#' + name, bits[i] === '1']));
function fixtures() {
  const work = [];
  for (const portalVersion of ['16', '20']) {
    for (const [entry, inputs, outputs, logic, table] of stations) {
      const { xml } = createBlockXml({ name: entry, type: 'FB', portalVersion,
        interface: { Input: inputs.map(bool), Output: outputs.map(bool) }, networks: logic.map(dsl => ({ dsl })) });
      const steps = table.map(row => {
        const [a, b] = row.split(':');
        return { set: pins(inputs, a), run: 1, expect: pins(outputs, b) };
      });
      const watch = outputs.map(name => '#' + name);
      const requireOutputs = Object.fromEntries(watch.map(key => [key, [false, true]]));
      // Simulate an author dropping all output checks, or just the high state
      // for the first output. The other assertions and LAD logic are unchanged.
      const weak = steps.map(({ set, run }) => ({ set, run, expect: set }));
      const partial = steps.map(({ set, run, expect }) => {
        const copy = { ...expect };
        if (copy[watch[0]]) delete copy[watch[0]];
        return { set, run, expect: { ...set, ...copy } };
      });
      const inverted = structuredClone(steps);
      inverted[0].expect[watch[0]] = !inverted[0].expect[watch[0]];
      const cases = Object.entries({ complete: steps, weak, partial, inverted }).map(([name, steps]) =>
        ({ name, steps, watch, requireOutputs, requirementIds: [name] }));
      const requirements = cases.map(({ name }) => ({ id: name, description: entry + ' ' + name }));
      work.push({ candidate: { documents: [{ name: entry + '.xml', xml }] }, manifest: { entry, strictSymbols: true, requirements, cases } });
    }
  }
  return work;
}
function benchmark() {
  const jobs = fixtures();
  const { runProject } = require('../../server/ladder/project');
  function run(fn, guarded) {
    const totals = { validPassed: 0, gapsAccepted: 0, gapsUnverified: 0, wrongFailed: 0 };
    for (const { candidate, manifest } of jobs) {
      const cases = guarded ? manifest.cases : manifest.cases.map(({ requireOutputs, ...c }) => c);
      const report = fn('bench.json', { manifest: { ...manifest, cases }, candidate, trace: false });
      const [complete, weak, partial, inverted] = report.coverage.items;
      totals.validPassed += Number(complete.status === 'passed');
      totals.wrongFailed += Number(inverted.status === 'failed');
      for (const gap of [weak, partial]) {
        totals.gapsAccepted += Number(gap.status === 'passed');
        totals.gapsUnverified += Number(gap.status === 'unverified');
      }
    }
    return totals;
  }
  const before = require.main === module && process.argv[2]
    ? require(path.resolve(process.argv[2], 'server/ladder/project')).runProject : runProject;
  const methods = { legacy: () => run(before, false), guarded: () => run(runProject, true) };
  const results = {};
  for (const [name, fn] of Object.entries(methods)) results[name] = fn();
  assert.deepEqual(results.legacy, { validPassed: 10, gapsAccepted: 20, gapsUnverified: 0, wrongFailed: 10 });
  assert.deepEqual(results.guarded, { validPassed: 10, gapsAccepted: 0, gapsUnverified: 20, wrongFailed: 10 });
  if (require.main === module) {
    const times = { legacy: [], guarded: [] };
    for (let i = 0; i < 12; i++) {
      for (const name of i % 2 ? ['guarded','legacy'] : ['legacy','guarded']) {
        const start = performance.now();
        const output = methods[name]();
        if (i >= 3) times[name].push(performance.now() - start);
        assert.deepEqual(output, results[name]);
      }
    }
    for (const [name, samples] of Object.entries(times)) results[name].medianMs = +samples.sort((a,b) => a-b)[4].toFixed(2);
    console.log(JSON.stringify(results));
  }
}
if (require.main === module) benchmark();
module.exports = benchmark;
