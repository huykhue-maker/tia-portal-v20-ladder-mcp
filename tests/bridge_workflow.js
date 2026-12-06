'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');
const { BridgeClient } = require('../server/bridge_client');
const { createToolHandler } = require('../server/handlers');

async function testTimeout() {
  const client = new BridgeClient({ executable: process.execPath, executableArgs: [__filename, 'fixture'] });
  try {
    await client.call('status', {}, 3000);
    await assert.rejects(client.call('download', {}, 10), { code: 'BRIDGE_TIMEOUT', outcome: 'unknown' });
    assert.equal(client.diagnostics().draining.command, 'download');
    assert.throws(() => client.call('import_block', {}), { code: 'BRIDGE_BUSY', outcome: 'not_started' });
    for (let i = 0; i < 40 && client.diagnostics().draining; i++) await sleep(25);
    const { draining, lastUncertain, recentCommands } = client.diagnostics();
    assert.equal(draining, null);
    assert.equal(lastUncertain.command, 'download');
    assert.equal(lastUncertain.resolution, 'bridge_replied');
    assert.equal(lastUncertain.reportedState, 'Success');
    assert(recentCommands.some(item => item.command === 'download' && item.outcome === 'unknown' && item.elapsedMs >= 8));
    await client.call('status', {}, 3000);
  } finally {
    const proc = client.proc;
    client.shutdown();
    if (proc) await once(proc, 'close');
  }
}

async function testPrepare() {
  const base = path.join(__dirname, '..', 'examples', 'typed-inspection');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'tia-download-test-'));
  try {
    const manifestPath = path.join(directory, 'suite.json');
    const manifest = JSON.parse(fs.readFileSync(path.join(base, 'suite.json')));
    const documents = ['FB_Check', 'DB_Settings', 'UDT_Inspection'].map(name => ({
      name: name + '.xml', xml: fs.readFileSync(path.join(base, 'blocks', name + '.xml'), 'utf8'),
    }));
    const calls = [];
    const bridge = {
      portalVersion: '20',
      setScope() {},
      async call(command, args) {
        calls.push({ command, args });
        if (command === 'download_snapshot') return {
          plc: 'PLC_A', revision: 'saved-revision', documents,
          tagData: { tables: [{ tags: [{ name: 'PartPresent', type: 'Bool' }] }] },
        };
        if (command === 'prepare_download') return { ready: true, confirmationId: 'test-plan', target: { targetAddress: '127.0.0.1' } };
        assert.equal(command, 'download');
        return { plc: 'PLC_A', messages: [], state: 'Success' };
      },
    };
    const { handleTool } = createToolHandler({ bridge });
    const call = args => handleTool('tia_download_and_online', args);
    const request = {
      action: 'prepare_download', plcName: 'PLC_A', pcInterface: 'Test adapter', targetAddress: '127.0.0.1',
      blocks: ['FB_Check', 'DB_Settings'], udts: ['UDT_Inspection'], manifestPath,
    };
    await assert.rejects(call({ action: 'download', plcName: 'PLC_A' }), /confirmationId/);
    await assert.rejects(call({ action: 'download', confirmationId: 'test-plan', targetAddress: '127.0.0.2' }), /only confirmationId/);
    await assert.rejects(call({ ...request, targetAddress: 'not an IP' }), /valid targetAddress/);
    assert.equal(calls.length, 0);
    const incorrect = structuredClone(manifest);
    incorrect.cases[0].steps[0].expect['#Ready'] = 0;
    fs.writeFileSync(manifestPath, JSON.stringify(incorrect));
    const failed = (await call(request)).json;
    assert.equal(failed.ready, false);
    assert.equal(failed.verification.failures[0].firstFailure.key, '#Ready');
    assert.deepEqual(calls.map(item => item.command), ['download_snapshot']);
    fs.writeFileSync(manifestPath, JSON.stringify(manifest));
    const plan = (await call(request)).json;
    assert.equal(plan.ready, true);
    assert.equal(plan.verification.passed, 3);
    assert.deepEqual(plan.verification.verifiedLadBlocks, ['FB_Check']);
    assert.equal(calls.at(-1).args.expectedRevision, 'saved-revision');
    assert.equal(calls.at(-1).args.targetAddress, '127.0.0.1');
    await call({ action: 'download', confirmationId: plan.confirmationId });
    assert.deepEqual(calls.at(-1), { command: 'download', args: { confirmationId: 'test-plan' } });
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

if (require.main === module && process.argv[2] === 'fixture') {
  const reader = require('node:readline').createInterface({ input: process.stdin });
  reader.on('line', async line => {
    const { id, cmd } = JSON.parse(line);
    if (cmd === 'download') await sleep(250);
    process.stdout.write(JSON.stringify({ id, ok: true, data: { state: 'Success' } }) + '\n');
  });
}

module.exports = { testTimeout, testPrepare };
