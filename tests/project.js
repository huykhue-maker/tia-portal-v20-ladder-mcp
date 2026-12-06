'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { parseManifest, runProject, formatReport } = require('../server/ladder/project');
const X = require('../server/ladder/xml');
const B = require('../server/ladder/block');
const A = require('../server/ladder/analyzer');
const { createToolHandler } = require('../server/handlers');

const example = path.resolve(__dirname, '../examples/inspection');
const cli = path.resolve(__dirname, '../server/test-project.js');

module.exports = async function testProject(withMcpServer) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-suite-'));
  try {
    fs.cpSync(example, temp, { recursive: true });
    const file = path.join(temp, 'suite.json');
    const blocks = path.join(temp, 'blocks');
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    const invoke = (...args) => spawnSync(process.execPath, [cli, file, ...args], { cwd: os.tmpdir(), encoding: 'utf8' });
    const passed = invoke('--format', 'json');
    assert.strictEqual(passed.status, 0, passed.stderr || passed.stdout);
    const baseline = JSON.parse(passed.stdout);
    assert.deepStrictEqual(baseline.cases.map(c => [c.status, c.result.scans]), [['passed', 5], ['passed', 8], ['passed', 100]]);
    assert.strictEqual(baseline.blocks.length, 3);

    // Repeating a stateful case must start its timer from a fresh instance.
    manifest.cases.push({ ...manifest.cases[0], name: 'repeat' });
    manifest.cases.unshift(
      { name: 'Fail <A&B>', steps: [{ expect: { '#Ready': 1 } }] },
      { name: 'typo', steps: [{ expect: { '#Raedy': 0 } }] },
      { name: 'no assertion', steps: [{ run: 1 }] }
    );
    fs.writeFileSync(file, JSON.stringify(manifest));
    const report = runProject(file);
    assert(!report.ok);
    assert.deepStrictEqual(report.cases.map(c => c.status), ['failed', 'error', 'error', 'passed', 'passed', 'passed', 'passed']);
    assert(report.cases[1].message.includes('#Raedy'));
    assert.deepStrictEqual(report.cases[3].result, report.cases[6].result);
    const single = { ...manifest, cases: [{
      name: 'FC entry', entry: 'FC_Eligible', init: { '#Enabled': 1, '#Present': 1 },
      steps: [{ run: 1, expect: { '#Eligible': 1 } }],
    }] };
    const fcSuite = path.join(temp, 'fc-entry.json');
    fs.writeFileSync(fcSuite, JSON.stringify(single));
    assert(runProject(fcSuite).ok);
    const selective = {
      ...single,
      requirements: [{ id: 'A', description: 'Timer entry' }, { id: 'B', description: 'FC entry' }],
      cases: [{ ...manifest.cases[3], requirementIds: ['A'] }, { ...single.cases[0], requirementIds: ['B'] }],
    };
    const selected = runProject(fcSuite, { manifest: selective, scope: 'affected', targetBlock: 'FB_Delay' });
    assert(!selected.ok);
    assert.deepStrictEqual(selected.selection, { scope: 'affected', selectedOk: true, executed: 1, skipped: 1 });
    assert.deepStrictEqual(selected.cases.map(test => test.status), ['passed', 'skipped']);
    assert.strictEqual(selected.coverage.items[1].status, 'unverified');
    assert(runProject(fcSuite, { manifest: selective }).ok);
    const empty = runProject(fcSuite, { manifest: selective, scope: 'affected', targetBlock: 'FB_NotInSnapshot' });
    assert.strictEqual(empty.selection.selectedOk, null);
    assert.strictEqual(empty.selection.executed, 0);
    const junit = invoke('--format', 'junit');
    assert.strictEqual(junit.status, 1, junit.stderr);
    const suite = X.parse(junit.stdout);
    assert.strictEqual(suite.attrs.tests, '8');
    assert.strictEqual(suite.attrs.failures, '1');
    assert.strictEqual(suite.attrs.errors, '2');
    assert.strictEqual(suite.children[1].attrs.name, 'Fail <A&B>');

    const requirements = ['PASS-1', 'FAIL-1', 'ERROR-1', 'GAP-1'].map(id => ({ id, description: 'Test ' + id }));
    const coveredManifest = {
      ...manifest, requirements, cases: [
        { ...manifest.cases[3], requirementIds: ['PASS-1', 'FAIL-1'] },
        { ...manifest.cases[0], requirementIds: ['FAIL-1'] },
        { ...manifest.cases[1], requirementIds: ['ERROR-1'] },
      ],
    };
    const coverageFile = path.join(temp, 'coverage.json');
    fs.writeFileSync(coverageFile, JSON.stringify(coveredManifest));
    const coverage = runProject(coverageFile);
    assert.deepStrictEqual(coverage.coverage.counts, { passed: 1, failed: 1, unverified: 1, untested: 1, total: 4 });
    assert.strictEqual(coverage.coverage.items[1].cases.length, 2);
    assert.match(formatReport(coverage), /UNTESTED GAP-1/);
    const coverageSuite = X.parse(formatReport(coverage, 'junit'));
    assert.strictEqual(coverageSuite.attrs.tests, '8');
    assert.strictEqual(coverageSuite.attrs.errors, '3');
    const gap = { ...coveredManifest, cases: [coveredManifest.cases[0]] };
    const onlyPassingCases = runProject(coverageFile, { manifest: parseManifest(JSON.stringify(gap)) });
    assert(onlyPassingCases.cases.every(test => test.status === 'passed'));
    assert.strictEqual(onlyPassingCases.ok, false);
    assert.throws(() => parseManifest(JSON.stringify({ ...coveredManifest, requirements: [...requirements, requirements[0]] })),
      /Duplicate requirement ID/);
    assert.throws(() => parseManifest(JSON.stringify({ ...coveredManifest, requirements: requirements.slice(1) })), /unknown requirement ID/);

    await withMcpServer(async rpc => {
      const r = await rpc('tools/call', { name: 'tia_test_ladder_project', arguments: { manifestPath: file, format: 'json' } });
      assert(!r.result.isError, r.result.content[0].text);
      assert.deepStrictEqual(JSON.parse(r.result.content[0].text), report);
      const { result } = await rpc('tools/call', { name: 'tia_test_ladder_project', arguments: { manifestPath: file } });
      const summary = result.structuredContent;
      assert.strictEqual(summary.ok, false);
      assert.strictEqual(summary.passed, 4);
      assert.strictEqual(summary.total, 7);
      assert.strictEqual(summary.failures[0].entry, 'FB_Inspection');
      assert.strictEqual(summary.failures[0].firstFailure.key, '#Ready');
      assert.strictEqual(summary.failures[0].firstFailure.expected, 1);
      assert.strictEqual(summary.failures[0].firstFailure.actual, 0);
      assert.match(summary.failures[1].error, /#Raedy/);
      assert.match(summary.failures[2].error, /at least one expect or until/);
      assert(!JSON.stringify(summary).includes('timeline'));
      assert(Buffer.byteLength(JSON.stringify(result)) < Buffer.byteLength(JSON.stringify(r.result)) / 2);
      const coverageReply = (await rpc('tools/call', { name: 'tia_test_ladder_project', arguments: { manifestPath: coverageFile } })).result;
      assert(!coverageReply.isError, coverageReply.content[0].text);
      assert.deepStrictEqual(coverageReply.structuredContent.coverage.ids, {
        passed: ['PASS-1'], failed: ['FAIL-1'], unverified: ['ERROR-1'], untested: ['GAP-1'],
      });
      assert.deepStrictEqual(coverageReply.structuredContent.failures[0].requirementIds, ['FAIL-1']);
    });
    assert(formatReport(report).includes('step 1 @0ms: #Ready expected 1, got 0'));

    const delay = path.join(blocks, 'FB_Delay.xml');
    const saved = fs.readFileSync(delay, 'utf8');
    fs.copyFileSync(delay, path.join(blocks, 'duplicate.xml'));
    assert.throws(() => runProject(file), /Duplicate block: FB_Delay/);
    fs.unlinkSync(path.join(blocks, 'duplicate.xml'));
    fs.unlinkSync(delay);
    const missing = invoke();
    assert.strictEqual(missing.status, 2);
    assert(missing.stderr.includes('FB_Inspection NW2: missing CALL target FB_Delay'));
    fs.writeFileSync(delay, saved.replace('Name="Active"', 'Name="Renamed"'));
    assert.throws(() => runProject(file), /unknown parameter FB_Delay.Active/);
    fs.writeFileSync(delay, saved.replace('<Part Name="Contact"', '<Part Name="UnknownVendorPart"'));
    assert.throws(() => runProject(file), /FB_Delay NW1/);
    fs.writeFileSync(delay, saved);
    const recursive = B.createBlockXml({ type: 'FB', name: 'Loop', networks: [
      { dsl: 'CALL("Loop", inst="DB_Loop")' },
    ] }, { callCatalog: { Loop: { blockType: 'FB', params: [] } } });
    fs.writeFileSync(path.join(blocks, 'Loop.xml'), recursive.xml);
    assert.throws(() => runProject(file), /Recursive CALL: .*Loop -> Loop/);

    const coils = ['First', 'Second'].map(name => B.readBlock(B.createBlockXml({
      name, type: 'FB', interface: { Output: [{ name: 'Flag', type: 'Bool' }] },
      networks: [{ dsl: 'COIL(#Flag), COIL("Shared")' }],
    }).xml, { simulationOnly: true }));
    const findings = A.analyze(coils).findings.filter(f => f.code === 'DOUBLE_COIL');
    assert.strictEqual(findings.length, 1);
    assert(findings[0].message.includes('"Shared"'));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
};

module.exports.testLiveProject = async function testLiveProject() {
  const typed = path.resolve(__dirname, '../examples/typed-inspection');
  const requests = [];
  let revision = 'saved-project-v1';
  let ambiguous = false;
  let exports = 0;
  const bridge = {
    portalVersion: '20',
    setScope() {},
    async call(command, args) {
      assert.strictEqual(command, 'suite_snapshot');
      requests.push(args);
      if (ambiguous) throw new Error('Ambiguous plcName');
      assert.strictEqual(args.plcName, 'CPU');
      if (revision && args.knownRevision === revision) return { project: 'Demo', plc: 'CPU', revision, reused: true };
      assert.deepStrictEqual(args.blocks, ['FB_Check', 'DB_Settings']);
      assert.deepStrictEqual(args.udts, ['UDT_Inspection']);
      const documents = [...args.blocks, ...args.udts].map(name => ({
        name: name + '.xml', xml: fs.readFileSync(path.join(typed, 'blocks', name + '.xml'), 'utf8'),
      }));
      exports += documents.length;
      return { project: 'Demo', plc: 'CPU', revision, reused: false, documents,
        tagData: { tables: [{ tags: [{ name: 'PartPresent', type: 'Bool' }] }] } };
    },
  };
  const { handleTool } = createToolHandler({ bridge });
  const manifestPath = path.join(typed, 'suite.json');
  const live = { plcName: 'CPU', blocks: ['FB_Check', 'DB_Settings'], udts: ['UDT_Inspection'] };
  const { json } = await handleTool('tia_test_ladder_project', { manifestPath, live });
  assert.strictEqual(json.ok, true);
  assert.strictEqual(json.source, 'Demo / CPU');
  assert.strictEqual(json.passed, 3);
  assert.deepStrictEqual(json.snapshot, { saved: true, reused: false, exported: 3 });
  const second = (await handleTool('tia_test_ladder_project', { manifestPath, live, scope: 'affected', targetBlock: 'FB_Check' })).json;
  assert.deepStrictEqual(second.snapshot, { saved: true, reused: true, exported: 0 });
  assert(second.selection.selectedOk);
  assert.strictEqual(requests[1].knownRevision, 'saved-project-v1');
  assert.strictEqual(exports, 3);
  revision = null;
  const dirty = (await handleTool('tia_test_ladder_project', { manifestPath, live })).json;
  assert.deepStrictEqual(dirty.snapshot, { saved: false, reused: false, exported: 3 });
  revision = 'saved-project-v2';
  const saved = (await handleTool('tia_test_ladder_project', { manifestPath, live })).json;
  assert.deepStrictEqual(saved.snapshot, { saved: true, reused: false, exported: 3 });
  assert.strictEqual(requests[3].knownRevision, undefined);
  assert.strictEqual(exports, 9);
  await assert.rejects(handleTool('tia_test_ladder_project', {
    manifestPath, live: { ...live, blocks: ['FB_Check', 'fb_check'] },
  }), /distinct names/);
  assert.strictEqual(requests.length, 4);
  ambiguous = true;
  await assert.rejects(handleTool('tia_test_ladder_project', { manifestPath, live }), /Ambiguous plcName/);
};
