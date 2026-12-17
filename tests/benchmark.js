'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const B = require('../server/ladder/block');

const benchmark = path.join(__dirname, '..', 'benchmarks', 'lad');
const invoke = (...args) => spawnSync(process.execPath, [path.join(benchmark, 'run.js'), ...args], {
  encoding: 'utf8', timeout: 30000,
});

module.exports = function testBenchmark() {
  const reference = invoke();
  assert.equal(reference.status, 0, reference.stderr || reference.stdout);
  const report = JSON.parse(reference.stdout);
  assert.equal(report.kind, 'reference-replay');
  assert.equal(report.summary.firstPass, 6);
  assert.equal(report.summary.usage.mcpCalls, 13);
  assert.equal(report.summary.usage.inputTokens, null);
  assert.equal(report.negativeControls.filter(test => test.detected).length, 6);
  assert(report.tasks.every(task => task.attempts[0].coverage.counts.passed === 3));

  const sizes = report.representation;
  assert.equal(sizes.blocks.length, 7);
  assert.equal(new Set(sizes.blocks.map(row => row.name)).size, 7);
  assert(sizes.blocks.every(row => row.networks > 0 && row.editable === row.networks));
  for (const key of ['xmlBytes', 'formattedBytes']) {
    assert(sizes.blocks.every(row => Number.isSafeInteger(row[key]) && row[key] > 0));
    assert.equal(sizes[key], sizes.blocks.reduce((total, row) => total + row[key], 0));
  }
  assert(sizes.formattedBytes < sizes.xmlBytes);

  const root = fs.realpathSync(os.tmpdir());
  const directory = fs.mkdtempSync(path.join(root, 'tia-benchmark-test-'));
  try {
    const fixture = JSON.parse(fs.readFileSync(path.join(benchmark, 'references.json'), 'utf8'))['motor-latch'];
    const target = fixture.blocks[0];
    for (const [folder, dsl] of [['invalid', fixture.mutant.dsl], ['valid', target.networks[0]]]) {
      fs.mkdirSync(path.join(directory, folder));
      const block = B.createBlockXml({ ...target, networks: [{ dsl }] });
      fs.writeFileSync(path.join(directory, folder, target.name + '.xml'), block.xml);
    }
    const events = [
      { type: 'item.started', item: { id: 'call_1', type: 'mcp_tool_call' } },
      { type: 'item.completed', item: { id: 'call_1', type: 'mcp_tool_call' } },
      { type: 'item.completed', item: { id: 'call_2', type: 'command_execution' } },
      { type: 'turn.completed', usage: { input_tokens: 30, output_tokens: 15, cached_input_tokens: 20 } },
    ];
    fs.writeFileSync(path.join(directory, 'turn.jsonl'), events.map(event => JSON.stringify(event)).join('\n'));
    const record = {
      benchmarkSha256: report.benchmarkSha256,
      tasks: { 'motor-latch': [
        { blockDir: 'invalid', wallMs: 50, codexJsonl: 'turn.jsonl' },
        { blockDir: 'valid', wallMs: 75, mcpCalls: 2, inputTokens: 50, outputTokens: 10, cachedInputTokens: 25 },
      ] },
    };
    const agentRun = path.join(directory, 'agent.json');
    fs.writeFileSync(agentRun, JSON.stringify(record));
    const scored = invoke('score', agentRun);
    assert.equal(scored.status, 1, scored.stderr);
    const scoredReport = JSON.parse(scored.stdout);
    const motor = scoredReport.tasks.find(task => task.id === 'motor-latch');
    assert.deepEqual(motor.usage, { wallMs: 125, mcpCalls: 3, inputTokens: 80, outputTokens: 25, cachedInputTokens: 45 });
    assert.equal(scoredReport.summary.attempted, 1);
    assert.equal(scoredReport.summary.firstPass, 0);
    assert.equal(motor.revisions, 1);
    assert.equal(motor.attemptsToPass, 2);
    assert.equal(motor.timeToPassMs, 125);
    assert.deepEqual(motor.attempts[0].coverage.ids.failed, ['MOTOR-03']);
    // A measured trace must not silently turn into a cheaper manual estimate.
    const first = record.tasks['motor-latch'][0];
    for (const [key, value] of Object.entries({ mcpCalls: 0, inputTokens: 29, outputTokens: 0, cachedInputTokens: 19 })) {
      first[key] = value;
      fs.writeFileSync(agentRun, JSON.stringify(record));
      const conflict = invoke('score', agentRun);
      assert.equal(conflict.status, 2, key + ': expected conflicting trace usage to fail');
      assert.match(conflict.stderr, new RegExp('conflicts with Codex trace: ' + key));
      delete first[key];
    }
    first.mcpCalls = 1;
    fs.writeFileSync(agentRun, JSON.stringify(record));
    assert.deepEqual(JSON.parse(invoke('score', agentRun).stdout).summary, scoredReport.summary);
    record.benchmarkSha256 = 'stale';
    fs.writeFileSync(agentRun, JSON.stringify(record));
    const stale = invoke('score', agentRun);
    assert.equal(stale.status, 2);
    assert.match(stale.stderr, /differs from the frozen benchmark/);
  } finally {
    const resolved = fs.realpathSync(directory);
    assert.equal(path.dirname(resolved), root);
    assert(path.basename(resolved).startsWith('tia-benchmark-test-'));
    fs.rmSync(resolved, { recursive: true, force: true });
  }
};
