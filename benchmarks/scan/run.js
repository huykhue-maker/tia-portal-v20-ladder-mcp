'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { parseArgs } = require('node:util');
const { performance } = require('node:perf_hooks');
const { createBlockXml } = require('../../server/ladder/block');
const { runProject } = require('../../server/ladder/project');
const tasks = require('./cases');

const entry = 'FB_Return';
const bool = name => ({ name, type: 'Bool' });
function xml(networks, portalVersion) {
  return createBlockXml({
    name: entry, type: 'FB', portalVersion,
    interface: {
      Input: ['Sensor', 'Returning'].map(bool), Output: [bool('Rotate')],
      Static: ['Allowed', 'Done', 'Prev', 'Kick'].map(bool),
    },
    networks: networks.map(dsl => ({ dsl })),
  }).xml;
}

function makeSuite(task, mode) {
  const steps = [...task.warm];
  const expected = { '#Rotate': task.expected[0] === '1' };
  if (mode === 'dense') {
    for (let i = 0; i < task.expected.length; i++) {
      steps.push({ ...(i === 0 && { set: task.set }), run: 1, expect: expected });
    }
  } else {
    const field = mode === 'window' ? 'expectEachScan' : 'expect';
    steps.push({ set: task.set, run: task.expected.length, [field]: expected });
  }
  return {
    entry, strictSymbols: true,
    cases: [{ name: task.id, scanMs: 50, watch: ['#Rotate'], steps }],
  };
}

function demo() {
  fs.mkdirSync('reports', { recursive: true });
  const root = fs.mkdtempSync(path.resolve('reports', 'return-demo-'));
  const task = tasks[0];
  for (const variant of ['good', 'bad']) {
    const dir = path.join(root, variant);
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, entry + '.xml'), xml(task[variant], '20'));
    const suite = { ...makeSuite(task, 'window'), blockDir: variant };
    fs.writeFileSync(path.join(root, variant + '.json'), JSON.stringify(suite, null, 2));
  }
  console.log(path.relative(process.cwd(), root));
}

// Replay identical endpoint assertions on both engines. Expand intervals
// into one-scan steps so the old runner cannot reject the new syntax.
function modelProbes(old) {
  const probes = [];
  require('../../tests/scan_checks').statefulChecks((version, dsl, xml, manifest) => {
    const test = manifest.cases[0];
    test.steps = test.steps.flatMap(step => {
      if (!step.expectEachScan) return [step];
      return Array.from({ length: step.run }, (_, i) => ({
        ...(i === 0 && step.set && { set: step.set }), run: 1, expect: step.expectEachScan,
      }));
    });
    const candidate = { documents: [{ name: 'test.xml', xml }] };
    const probe = runner => {
      const report = runner('suite.json', { manifest, candidate });
      const c = report.cases[0];
      assert(c.result && !report.analysis.summary.error, c.message);
      const failure = c.result.expects.find(e => !e.ok);
      return failure ? { t: failure.t, key: failure.key, expected: failure.expected, actual: failure.actual } : 'pass';
    };
    const current = probe(runProject);
    assert.equal(current, 'pass', dsl);
    probes.push({ version, instruction: dsl.split(' => ')[1].split('(')[0], prior: probe(old), current });
  });
  return probes;
}

function benchmark(before, repeats) {
  const old = before ? require(path.resolve(before, 'server/ladder/project.js')).runProject : runProject;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-scan-'));
  const modes = ['endpoint', 'dense', 'baseline', 'window'];
  const rows = modes.map(mode => ({ mode, steps: 0, tp: 0, fn: 0, fp: 0, tn: 0, localized: 0, ms: [] }));
  const matrix = [];
  try {
    const inputs = [];
    for (const version of ['16', '20']) for (const task of tasks) {
      const { expected, faulty } = task;
      assert(/^(0+|1+)$/.test(expected) && expected.length === faulty.length && expected !== faulty);
      const offset = task.warm.reduce((n, step) => n + (step.run ?? 1), 0);
      const first = [...faulty].findIndex((bit, i) => bit !== expected[i]);
      const baselineBlockDir = path.join(root, version + '-' + task.id);
      fs.mkdirSync(baselineBlockDir);
      fs.writeFileSync(path.join(baselineBlockDir, entry + '.xml'), xml(task.good, version));
      for (const variant of ['good', 'bad']) {
        const candidate = { documents: [{ name: entry + '.xml', xml: xml(task[variant], version) }] };
        const truth = variant === 'bad' ? faulty : expected;
        inputs.push({ task, version, variant, offset, truth, candidate, baselineBlockDir,
          firstScan: variant === 'bad' ? offset + first + 1 : null });
      }
    }

    for (const row of rows) {
      const runner = row.mode === 'window' ? runProject : old;
      const suites = tasks.map(task => makeSuite(task, row.mode));
      row.steps = suites.reduce((n, suite) => n + suite.cases[0].steps.length, 0);
      row.bytes = suites.reduce((n, suite) => n + Buffer.byteLength(JSON.stringify(suite)), 0);
      row.jobs = inputs.map(input => {
        const manifest = suites[tasks.indexOf(input.task)];
        const options = { manifest, candidate: input.candidate, trace: false };
        if (row.mode === 'baseline') options.baselineBlockDir = input.baselineBlockDir;
        return () => runner(path.join(root, 'suite.json'), options);
      });
    }
    // Rotate batch order. Run 0 warms up the engines. Timing excludes XML
    // generation, process startup, scoring, and report formatting.
    for (let round = 0; round <= repeats; round++) {
      for (let j = 0; j < rows.length; j++) {
        const row = rows[(round + j) % rows.length];
        const start = performance.now();
        const reports = row.jobs.map(job => job());
        if (round) row.ms.push(performance.now() - start);
        reports.forEach((report, i) => {
          const { task, version, variant, truth, offset, firstScan } = inputs[i];
          const test = report.cases[0];
          const label = [row.mode, task.id, version, variant].join('/');
          assert(test.result && !report.analysis.summary.error, label + ' ' + test.message);
          assert.deepEqual(test.result.warnings, [], label);
          assert.deepEqual(test.result.skipped, [], label);
          const failure = test.result.expects.find(e => !e.ok);
          const delta = report.comparison?.cases[0].firstDifference;
          const found = delta?.scan ?? (failure ? failure.t / 50 : null);
          if (row.mode === 'dense') {
            const bits = test.result.expects.map(e => Number(e.actual)).join('');
            assert.equal(bits, truth, label);
          }
          if (row.mode === 'window') {
            const check = test.result.expects[0];
            if (firstScan) assert.deepEqual(check.lastWrite, { block: entry, network: task.writer }, label);
            assert.equal(check.samples, truth.length, label);
            assert.equal(check.violations, [...truth].filter((b, k) => b !== task.expected[k]).length, label);
            assert.equal(check.scan, firstScan ?? offset + truth.length, label);
          }
          const shouldFail = row.mode === 'endpoint' ? truth.at(-1) !== task.expected.at(-1) : firstScan !== null;
          assert.equal(report.ok, !shouldFail, label);
          const expectedScan = row.mode === 'endpoint' ? offset + truth.length :
            row.mode === 'baseline' ? task.firstGlobalDifference ?? firstScan : firstScan;
          assert.equal(found, shouldFail ? expectedScan : null, label);
          if (round === 0) {
            row[firstScan === null ? (report.ok ? 'tn' : 'fp') : (report.ok ? 'fn' : 'tp')]++;
            if (found && found === firstScan) row.localized++;
            if (variant === 'bad') {
              matrix[i] ??= { id: task.id, version, firstScan };
              matrix[i][row.mode] = found;
              if (row.mode === 'window') matrix[i].lastWriteNW = failure.lastWrite.network;
            }
          }
        });
      }
    }
    for (const row of rows) {
      delete row.jobs;
      row.ms.sort((a,b) => a-b);
      row.medianMs = +row.ms[Math.floor(row.ms.length / 2)].toFixed(2);
      delete row.ms;
    }
    return { node: process.version, prior: before ? 'external' : 'current engine in legacy modes',
      repeats, inputs: inputs.length, rows, faults: matrix.filter(Boolean), probes: modelProbes(old) };
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

if (require.main === module) {
  const { values } = parseArgs({ options: { before: { type: 'string' }, demo: { type: 'boolean' } } });
  if (values.demo) demo();
  else console.log(JSON.stringify(benchmark(values.before, 9), null, 2));
}

module.exports = { benchmark };
