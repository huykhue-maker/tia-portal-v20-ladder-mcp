'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { runProject, formatReport, summarizeReport } = require('../server/ladder/project');
const { createBlockXml } = require('../server/ladder/block');
const { createToolHandler } = require('../server/handlers');
const entry = 'FB_Latch';
const bool = name => ({ name, type: 'Bool' });

async function testOutputs() {
  const on = { set: { '#Start': true }, run: 1 };
  const hold = { set: { '#Start': false }, run: 2, expectEachScan: { '#Q': true } };
  const stop = { set: { '#Stop': true }, until: { '#Q': 0 }, timeout: '10ms' };
  const requireOutputs = { '#Q': [true, false] };
  const good = { name: 'cycle', requireOutputs, steps: [on, hold, stop], requirementIds: ['R'], watch: ['#Q'] };
  const manifest = { entry, strictSymbols: true, requirements: [{ id: 'R', description: 'cycle' }], cases: [good] };
  const xmlFor = (portalVersion, override) => createBlockXml({ name: entry, type: 'FB', portalVersion,
    interface: { Input: [bool('Start'), bool('Stop')], Output: [bool('Q'), { name: 'Count', type: 'Int' }] },
    networks: (override || ['NO(#Start) => SET(#Q)', 'NO(#Stop) => RESET(#Q)']).map(dsl => ({ dsl })),
  }).xml;
  for (const version of ['16', '20']) {
    const xml = xmlFor(version);
    const run = (change, options = {}, fixture = xml) => runProject('suite.json', {
      manifest: { ...manifest, cases: [{ ...good, ...change }] },
      candidate: { documents: [{ name: 'latch.xml', xml: fixture }] }, ...options });
    for (const trace of [true, false]) {
      const pass = run({}, { trace });
      assert.equal(pass.ok, true, JSON.stringify(pass.cases));
      const [high, low] = pass.cases[0].result.outputEvidence;
      assert.deepEqual(high.witness, { step: 2, scan: 3, lastWrite: { block: entry, network: 1, scan: 1 } });
      assert.deepEqual(low.witness, { step: 3, scan: 4, lastWrite: { block: entry, network: 2, scan: 4 } });
      assert.match(formatReport(pass, 'html'), /Required output checks/);
      const gap = run({ steps: [on, hold] }, { trace });
      assert.equal(gap.ok, false);
      assert.equal(gap.coverage.counts.unverified, 1);
      assert.equal(gap.cases[0].result.ok, false);
      assert.match(summarizeReport(gap).failures[0].error, /#Q=false/);
      for (const format of ['text', 'html', 'junit']) assert.match(formatReport(gap, format), /Missing post-write/);
      const fail = run({ steps: [on, { expect: { '#Q': false } }] }, { trace });
      assert.equal(fail.coverage.counts.failed, 1);
      assert.equal(summarizeReport(fail).failures[0].firstFailure.actual, true);
    }
    // An untouched latch reads zero by convention. A later write cannot justify that earlier check.
    const early = run({ steps: [{ run: 1, expect: { '#Q': false } }, on, hold, { set: stop.set, run: 1 }] });
    assert.match(early.cases[0].message, /#Q=false/);
    assert.equal(run({ steps: [on, { expect: { '#Start': true } }] }).ok, false);
    assert.equal(run({ steps: [on, { expect: { '#"Q"': 1 } }, stop] }).ok, true);
    for (const invalid of [null, [], {}, { '#Q': [] }, { '#Q': [1] }, { '#Q': [true, true] }, { '#Q': false },
      { '#Start': [true] }, { '#Count': [false] }, { '#Q.%X0': [true] }, { '#X': [false] }, { '#"Q"': [true] }]) {
      assert.equal(run({ requireOutputs: invalid }).cases[0].status, 'error', JSON.stringify(invalid));
    }
    assert.match(run({ init: { '#Q': false } }).cases[0].message, /Do not set/);
    assert.match(run({ steps: [on, { set: { '#"Q"': true } }, hold, stop] }).cases[0].message, /Do not set/);
    assert.match(run({}, { manifest: { ...manifest, strictSymbols: false } }).cases[0].message, /strictSymbols/);
    const long = run({ steps: [{ run: 10001, expect: { '#Q': true } }, { run: 1, expect: { '#Q': false } }] },
      {}, xmlFor(version, ['NC(#Q) => COIL(#Q)']));
    assert(long.ok && long.cases[0].result.timelineTruncated);
  }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-output-'));
  try {
    const file = path.join(dir, 'suite.json');
    fs.writeFileSync(path.join(dir, 'latch.xml'), xmlFor('20'));
    const gap = { ...manifest, blockDir: '.', cases: [{ ...good, steps: [on, { expect: { '#Start': true } }] }] };
    fs.writeFileSync(file, JSON.stringify(gap));
    const same = runProject(file, { baselineBlockDir: '.' });
    assert.equal(same.comparison.cases[0].status, 'error');
    const request = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'tia_test_ladder_project', arguments: {} } };
    const rpc = spawnSync(process.execPath, ['--permission', '--allow-fs-read=*', path.resolve(__dirname, '../server/index.js'),
      '--offline-review', file], { input: JSON.stringify(request) + '\n', encoding: 'utf8', timeout: 10000 });
    assert.equal(rpc.status, 0, rpc.stderr);
    const result = JSON.parse(rpc.stdout).result;
    assert.deepEqual(result.structuredContent, JSON.parse(result.content[0].text));
    assert.match(result.structuredContent.failures[0].error, /Missing post-write/);
    const { handleTool } = createToolHandler({ bridge: { portalVersion: '20', setScope() {}, call() { assert.fail('no bridge'); } } });
    await assert.rejects(handleTool('tia_test_ladder_project', { live: {}, manifestPath: file }), /requireOutputs/);
    await assert.rejects(handleTool('tia_plcsim_runtime', { action: 'verify_suite', instanceName: 'mock', manifestPath: file }), /requireOutputs/);
    await assert.rejects(handleTool('tia_download_and_online', {
      action: 'prepare_download', manifestPath: file, plcName: 'Mock', pcInterface: 'PLCSIM', blocks: [entry],
    }), /requireOutputs/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const demo = path.resolve(__dirname, '../examples/inspection/outputs.json');
  const report = runProject(demo, { baselineBlockDir: 'blocks' });
  assert.equal(report.ok, true);
  assert.equal(report.cases[0].result.outputEvidence[1].witness.lastWrite.network, 2);
}
if (require.main === module) testOutputs();
module.exports = testOutputs;
