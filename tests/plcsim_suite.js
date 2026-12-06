'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createToolHandler } = require('../server/handlers');

module.exports = async function testPlcsimSuite() {
  const root = fs.realpathSync(os.tmpdir());
  const temp = fs.mkdtempSync(path.join(root, 'tia-plcsim-suite-'));
  try {
    fs.cpSync(path.join(__dirname, '../examples/inspection'), temp, { recursive: true });
    const manifestPath = path.join(temp, 'suite.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    manifest.strictSymbols = true;
    manifest.requirements = [{ id: 'TIMER-1', description: 'Timer reaches Ready' }];
    manifest.cases[0].requirementIds = ['TIMER-1'];
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    let available = false;
    let altered = false;
    let truncated = false;
    let calls = [];
    const bridge = {
      portalVersion: '20',
      setScope() {},
      async call(command, args) {
        assert.strictEqual(command, 'plcsim_runtime');
        calls.push(args.action);
        if (args.action === 'status') return { runtimeAvailable: available, runtimeNote: 'fixture',
          instances: [{ name: 'Virtual_Test', id: 8, operatingState: 'Run' }] };
        assert.equal(args.action, 'run_sequence');
        assert.equal(args.instanceName, 'Virtual_Test');
        assert.equal(args.expectedInstanceId, 8);
        assert.equal(args.requireRun, true);
        assert.deepEqual(args.steps[0], { write: { '%I0.0': false, '%I0.1': false }, waitMs: 100 });
        assert.deepEqual(args.steps[1].write, { '%I0.0': 1, '%I0.1': 1 });
        assert.equal(args.steps[1].waitMs, 200);
        assert.deepEqual(args.steps[2].until, { '%Q0.1': 1 });
        assert.equal(args.steps[2].untilTimeoutMs, 50);
        const assertions = args.steps.flatMap((step, index) => ['until', 'expect'].flatMap(kind =>
          Object.entries(step[kind] || {}).map(([signal, value]) => ({
            step: index + 1, kind, signal, expected: value, actual: !!value, ok: true,
          }))));
        if (altered) assertions[2] = { ...assertions[2], actual: false, ok: false, tMs: 245 };
        if (truncated) assertions.pop();
        return { instanceName: args.instanceName, passed: !altered, elapsedMs: 520, assertions };
      },
    };
    const { handleTool } = createToolHandler({ bridge });
    const request = {
      action: 'verify_suite', manifestPath, instanceName: 'Virtual_Test',
      inputBindings: { '#Present': '%I0.0', '#Enabled': '%I0.1' }, outputBindings: { '#Eligible': '%Q0.0', '#Ready': '%Q0.1' },
      resetSteps: [{ write: { '#Present': false, '#Enabled': false }, waitMs: 100 }],
    };
    const run = args => handleTool('tia_plcsim_runtime', { ...request, ...args });
    await assert.rejects(run({ inputBindings: { ...request.inputBindings, '#Enabled': '%Q0.0' } }), /input addresses/);
    assert.deepEqual(calls, []);
    assert.equal((await run()).json.status, 'runtime_unavailable');
    assert.deepEqual(calls, ['status']);
    available = true;
    const matched = (await run()).json;
    assert.equal(matched.status, 'matched');
    assert.equal(matched.ok, true);
    assert.equal(matched.cases[0].matched, 3);
    assert.deepEqual(matched.cases[0].requirementIds, ['TIMER-1']);
    altered = true;
    const mismatch = (await run()).json;
    assert.equal(mismatch.status, 'mismatch');
    assert.deepEqual(mismatch.cases[0].firstDifference, { step: 2, kind: 'until', key: '#Ready',
      signal: '%Q0.1', model: true, plcsim: false, expectationPassed: false, atMs: 245 });
    truncated = true;
    assert.equal((await run()).json.status, 'incomplete_runtime_report');
  } finally {
    const resolved = fs.realpathSync(temp);
    assert.equal(path.dirname(resolved), root);
    assert(path.basename(resolved).startsWith('tia-plcsim-suite-'));
    fs.rmSync(resolved, { recursive: true, force: true });
  }
};
