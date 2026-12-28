'use strict';
// All preparation calls below terminate at an in-memory fake. No hardware or bridge process.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

async function testExecution(root = path.resolve(__dirname, '..')) {
  const load = file => require(path.join(root, 'server', file));
  const { createToolHandler } = load('handlers');
  const { createBlockXml } = load('ladder/block');
  const { callEntryFromInterface } = load('ladder/learn');
  const { parseManifest, runProject, formatReport, summarizeReport } = load('ladder/project');
  const bool = name => ({ name, type: 'Bool' });
  const entry = 'FB_Gate';
  const child = { name: 'FC_Enable', type: 'FC', interface: { Output: [bool('Q')] },
    networks: [{ dsl: 'TRUE => COIL(#Q)' }] };
  const gate = { name: entry, type: 'FB', interface: { Input: [bool('Run')], Output: [bool('Active')] },
    networks: [{ dsl: 'FALSE => COIL(#Active)' }, { dsl: 'NO(#Run) => CALL("FC_Enable", Q=#Active)' }] };
  const callCatalog = { FC_Enable: callEntryFromInterface('FC', child.interface) };
  const documents = [gate, child].map(b => ({ name: b.name + '.xml', xml: createBlockXml(b, { callCatalog }).xml }));
  const calls = [];
  const bridge = {
    portalVersion: '20', setScope() {},
    async call(command) {
      calls.push(command);
      if (command === 'download_snapshot') return { plc: 'Lab', documents, revision: 'fixture', tagData: { tables: [] } };
      assert.equal(command, 'prepare_download');
      return { ready: true };
    },
  };
  const { handleTool } = createToolHandler({ bridge });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-evidence-'));
  try {
    const manifestPath = path.join(dir, 'suite.json');
    const test = (name, ...steps) => ({ name, steps });
    const active = { set: { '#Run': true }, run: 1, expect: { '#Active': true } };
    const idle = { set: { '#Run': false }, run: 1, expect: { '#Active': false } };
    const data = { expect: { '#Run': false } };
    const suite = cases => ({ entry, strictSymbols: true, cases });
    const prepare = async cases => {
      calls.length = 0;
      fs.writeFileSync(manifestPath, JSON.stringify(suite(cases)));
      const reply = await handleTool('tia_download_and_online', { action: 'prepare_download',
        plcName: 'Lab', pcInterface: 'PLCSIM', manifestPath, blocks: [entry, child.name] });
      return reply.json;
    };
    const valid = test('valid', active);
    const blocked = [
      [test('no scan', { expect: { '#Active': false } })],
      [test('self-assigned', { set: { '#Active': true }, run: 0, expect: { '#Active': true } })],
      [test('not called', idle)],
      [test('called too late', idle, { set: active.set, run: 1 })],
      [valid, test('snapshot', data)],
      [valid, test('no subsequent assertion', data, { run: 1 })],
    ];
    let unsafe = 0;
    for (const cases of blocked) {
      const res = await prepare(cases);
      if (res.ready || res.verification.ok || res.verification.verifiedLadBlocks.length ||
          calls.join() !== 'download_snapshot') unsafe++;
    }
    const good = await prepare([test('both paths', idle, active)]);
    assert.equal(good.ready, true);
    assert.deepEqual(calls, ['download_snapshot', 'prepare_download']);
    assert.deepEqual(good.verification.verifiedLadBlocks, [entry, child.name]);
    const typos = ['strictSymbol', 'baslineBlockDir'].filter(field => {
      try { parseManifest(JSON.stringify({ ...suite([valid]), [field]: true })); return true; }
      catch (error) { assert.match(error.message, /Unknown project manifest field/); return false; }
    });
    if (require.main === module) console.log({ blocked: blocked.length, unsafe, typos });
    assert.deepEqual({ unsafe, typos }, { unsafe: 0, typos: [] });
    const run = manifest => runProject(manifestPath, { manifest, candidate: { documents }, trace: false });
    const partial = run(suite(blocked[2]));
    assert.equal(partial.ok, true); // the idle-path test itself passed
    assert.deepEqual(partial.execution.unexecutedBlocks, [child.name]);
    assert.deepEqual(partial.cases[0].result.executedBlocks, [entry]);
    assert.match(formatReport(partial), /FC_Enable/);
    assert.match(formatReport(partial, 'html'), /not exercised.*FC_Enable/i);
    const late = run(suite(blocked[3]));
    assert.deepEqual(late.execution.unexecutedBlocks, []);
    assert.deepEqual(late.execution.blocksWithoutSubsequentCheck, [child.name]);
    const req = run({ ...suite([{ ...test('init', data), requirementIds: ['A'] }]),
      requirements: [{ id: 'A', description: 'Actuation' }] });
    assert.equal(req.ok, false);
    assert.equal(req.coverage.counts.unverified, 1);
    const many = run(suite(Array.from({ length: 12 }, (_, i) => test('miss ' + i, { ...idle, expect: active.expect }))));
    assert.equal(summarizeReport(many).omittedFailures, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
if (require.main === module) testExecution(process.argv[2] && path.resolve(process.argv[2]));
module.exports = testExecution;
