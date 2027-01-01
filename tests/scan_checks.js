'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { createBlockXml } = require('../server/ladder/block');
const { runProject, formatReport, summarizeReport } = require('../server/ladder/project');
const { createToolHandler } = require('../server/handlers');

const entry = 'FB_Test';
const bool = name => ({ name, type: 'Bool' });
function xmlFor(networks, portalVersion = '20') {
  return createBlockXml({
    type: 'FB', name: entry, portalVersion,
    interface: {
      Input: [...['In', 'Reset', 'Down', 'Load', 'Unused'].map(bool), { name: 'Preset', type: 'Time' }],
      Output: [bool('Q'), bool('Other'), { name: 'Count', type: 'Int' }],
      Static: [bool('Prev')],
    },
    networks: networks.map(dsl => ({ dsl })),
  }).xml;
}
const suite = steps => ({ entry, strictSymbols: true, cases: [{ name: 'window', scanMs: 50, steps }] });
function run(xml, steps, options = {}) {
  return runProject('suite.json', {
    manifest: suite(steps), candidate: { documents: [{ name: 'FB_Test.xml', xml }] }, ...options,
  });
}

async function projectChecks(withMcpServer) {
  const xml = xmlFor(['NO(#In) & RTRIG(#Prev) => COIL(#Q)', 'NO(#In) => TON(#T, PT=T#100ms) => COIL(#Other)']);
  const step = { set: { '#In': true }, run: 4, expectEachScan: { '#Other': false, '#Q': false }, expect: { '#Q': false } };
  const steps = [{ run: 1 }, step];
  const report = run(xml, steps, { trace: false });
  assert.equal(report.cases[0].status, 'failed', report.cases[0].message);
  const [late, early, final] = report.cases[0].result.expects;
  assert.deepEqual([late.scan, late.violations, early.scan, early.violations, final.ok], [4, 2, 2, 1, true]);
  assert.equal(summarizeReport(report).failures[0].firstFailure, early);
  assert.deepEqual(early.lastWrite, { block: entry, network: 1 });
  assert.deepEqual(late.lastWrite, { block: entry, network: 2 });
  const retained = run(xmlFor(['NO(#In) => SET(#Q)']), [
    { set: { '#In': true }, run: 1, expectEachScan: { '#Q': true } },
    { set: { '#In': false }, run: 2, expectEachScan: { '#Q': false } },
  ]);
  assert.equal(retained.cases[0].result.expects[1].lastWrite, null);
  const caller = runProject(path.resolve(__dirname, '../examples/inspection/suite.json'), {
    manifest: { ...suite([{ set: { '#Present': false, '#Enabled': false }, run: 1,
      expectEachScan: { '#Ready': true } }]), entry: 'FB_Inspection' },
  });
  assert.deepEqual(caller.cases[0].result.expects[0].lastWrite, { block: 'FB_Inspection', network: 2 });
  assert.equal(run(xml, [{ run: 1, expectEachScan: { '#Q': false } }]).ok, true);
  for (const invalid of [
    { run: 0 }, { run: '1s' }, { run: 1.5 }, { until: { '#Q': true } },
    ...[{}, [], null, { '#Q': 0 }, { '#Count': true }, { '#Unknown': false }, { '#Unused': false }]
      .map(expectEachScan => ({ expectEachScan })),
  ]) {
    assert.equal(run(xml, [{ ...step, ...invalid }]).cases[0].status, 'error', JSON.stringify(invalid));
  }
  assert.match(run(xml, steps, { manifest: { ...suite(steps), strictSymbols: false } }).cases[0].message, /strictSymbols/);
  const truncated = run(xmlFor(['NC(#Q) => COIL(#Q)']), [
    { run: 10002 }, { run: 2, expectEachScan: { '#Q': false } },
  ]);
  assert.equal(truncated.cases[0].result.timelineTruncated, true);
  assert.equal(truncated.cases[0].result.expects[0].scan, 10003);
  assert.match(formatReport(truncated, 'html'), /Timeline truncated/);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-window-'));
  try {
    const manifestPath = path.join(dir, 'suite.json');
    const manifest = suite(steps);
    manifest.blockDir = '.';
    manifest.requirements = [{ id: 'RET', description: 'No actuation' }];
    manifest.cases[0].requirementIds = ['RET'];
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    fs.writeFileSync(path.join(dir, 'block.xml'), xml);
    const cli = path.resolve(__dirname, '../server/test-project.js');
    for (const format of ['text', 'html', 'junit', 'json']) {
      const result = spawnSync(process.execPath, [cli, manifestPath, '--format', format], { encoding: 'utf8' });
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stdout, /first failing scan 2, last write FB_Test NW1/);
      if (format === 'json') assert.equal(JSON.parse(result.stdout).coverage.counts.failed, 1);
      if (format === 'html') assert(!result.stdout.includes('scanMs=undefined'));
    }
    await withMcpServer(async rpc => {
      const { result } = await rpc('tools/call', { name: 'tia_test_ladder_project', arguments: { manifestPath } });
      assert.deepEqual(result.structuredContent.failures[0].firstFailure, early);
      assert.equal(result.structuredContent.eachScanSignalSamples, 8);
    });
    const { handleTool } = createToolHandler({ bridge: { portalVersion: '20', setScope() {}, call() { assert.fail('no bridge calls'); } } });
    await assert.rejects(handleTool('tia_test_ladder_project', { live: {}, manifestPath }), /expectEachScan/);
    await assert.rejects(handleTool('tia_plcsim_runtime', { action: 'verify_suite', instanceName: 'mock', manifestPath }), /expectEachScan/);
    await assert.rejects(handleTool('tia_download_and_online', {
      action: 'prepare_download', manifestPath, plcName: 'Mock', pcInterface: 'PLCSIM', blocks: [entry],
    }), /expectEachScan/);
    await assert.rejects(handleTool('tia_dry_run_ladder', {
      entry, inlineBlocks: [{ name: entry, networks: ['NO(#In) => COIL(#Q)'] }], scenario: { steps },
    }), /expectEachScan/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function statefulChecks(onFixture) {
  for (const version of ['16', '20']) {
    const check = (dsl, steps) => {
      const xml = xmlFor([dsl], version);
      const report = run(xml, steps);
      if (onFixture) onFixture(version, dsl, xml, suite(steps));
      assert(report.ok, formatReport(report));
    };
    check('NO(#In) => TONR(#T, PT=T#200ms, R=NO(#Reset)) => COIL(#Q)', [
      { set: { '#In': true, '#Reset': false }, run: 5, expect: { '#Q': true } },
      { set: { '#Reset': true }, expect: { '#T.ET': 0, '#Q': false } },
      { set: { '#Reset': false }, run: 1, expect: { '#T.ET': 0, '#Q': false } },
      { run: 1, expect: { '#T.ET': 50 } },
      { set: { '#In': false }, run: 3, expect: { '#T.ET': 100 } },
      { set: { '#In': true }, run: 2, expectEachScan: { '#Q': false } },
      { run: 1, expect: { '#Q': true } },
      { set: { '#In': false }, run: 2, expectEachScan: { '#Q': true } },
    ]);
    check('NO(#In) => TON(#T, PT=#Preset) => COIL(#Q)', [
      { set: { '#In': true, '#Preset': 150 }, run: 1 },
      { set: { '#Preset': 50 }, run: 2, expectEachScan: { '#Q': false } },
      { run: 1, expect: { '#Q': true } },
      { set: { '#In': false } }, { set: { '#In': true }, run: 2, expect: { '#Q': true } },
    ]);
    check('NO(#In) => TP(#T, PT=#Preset) => COIL(#Q)', [
      { set: { '#In': true, '#Preset': 150 }, run: 1 },
      { set: { '#In': false, '#Preset': 50 }, run: 2, expectEachScan: { '#Q': true } },
      { run: 1, expect: { '#Q': false } },
    ]);
    check('NO(#In) => TOF(#T, PT=#Preset) => COIL(#Q)', [
      { set: { '#In': true, '#Preset': 150 }, run: 1 },
      { set: { '#In': false }, run: 1 },
      { set: { '#Preset': 50 }, run: 2, expectEachScan: { '#Q': true } },
      { run: 1, expect: { '#Q': false } },
    ]);
    check('NO(#In) => CTUD(#C, PV=32767, LD=NO(#Load), CD=NO(#Down), R=NO(#Reset), CV=#Count) => COIL(#Q)', [
      { set: { '#Load': true, '#Down': false, '#Reset': false }, expect: { '#Count': 32767 } },
      { set: { '#Load': false, '#In': true, '#Down': true }, expect: { '#Count': 32767 } },
      { set: { '#In': false, '#Down': false } },
      { set: { '#Down': true }, run: 2, expect: { '#Count': 32766 } },
      { set: { '#Reset': true, '#Load': true }, expect: { '#Count': 0 } },
    ]);
  }
}
module.exports = { projectChecks, statefulChecks };
