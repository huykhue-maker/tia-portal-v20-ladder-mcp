'use strict';

// Creates its own headless TIA session and disposable engineering projects. No PLC connection is used.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

module.exports = async function testTiaIsolation(withMcpServer) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'tia-isolation-'));
  await withMcpServer(async rpc => {
    const files = new Set();
    const call = async (name, args = {}) => (await rpc('tools/call', { name, arguments: args })).result;
    const success = async (name, args) => {
      const result = await call(name, args);
      assert(!result.isError, result.content[0].text);
      return result.content[0].text;
    };
    const denied = async (name, args, expected) => {
      const result = await call(name, args);
      assert(result.isError, 'Expected refusal from ' + name);
      assert.match(result.content[0].text, expected);
    };
    const plcA = 'PLC_A', plcB = 'PLC_B', blockName = 'FB_BackupTest', group = 'Engineering/Logic';
    const rollback = (plcName, backupFile) => ({ action: 'restore', plcName, blockName, group, backupFile });
    const createPlc = plcName => success('tia_hardware_config', { action: 'add_plc', plcName });
    const createBlock = plcName => success('tia_create_ladder_block', {
      plcName, type: 'FB', name: blockName, number: 201, group, outXmlPath: path.join(directory, 'input.xml'), importToTia: true,
      interface: { Input: [{ name: 'In1', type: 'Bool' }], Output: [{ name: 'Flag', type: 'Bool' }] },
      networks: [{ title: 'Original', dsl: 'NO(#In1) => COIL(#Flag)' }],
    });
    const patch = { blockName, group, ops: [{ op: 'replace', nw: 1, title: 'Updated', dsl: 'NC(#In1) => COIL(#Flag)' }] };
    const edit = async plcName => {
      await success('tia_compile', { plcName });
      const result = await success('tia_patch_ladder_network', { ...patch, plcName });
      const file = /^BACKUP: (.+)$/m.exec(result)[1];
      files.add(file);
      return path.basename(file);
    };
    const createProject = name => success('tia_hardware_config', { action: 'create_project', name, directory });
    const read = async plcName => { await success('tia_compile', { plcName }); return success('tia_read_ladder', { blockName, plcName }); };
    let connected = false;
    try {
      await success('tia_connect', { mode: 'headless' });
      connected = true;
      await createProject('ProjectA');
      const createdA = await createPlc(plcA);
      assert(!/Security settings applied:/.test(createdA), 'add_plc must preserve CPU security unless explicitly requested');
      await createBlock(); // Single PLC is unambiguous.
      const backupA = await edit();
      await createPlc(plcB);
      const connections = await call('tia_download_and_online', { action: 'list_connections', plcName: plcA });
      assert(!connections.isError);
      const available = connections.structuredContent.modes.flatMap(mode => mode.pcInterfaces.map(pc => ({ ...pc, mode: mode.name }))).find(pc => pc.targetInterfaces.length);
      if (available) {
        const manifestPath = path.join(directory, 'download-suite.json');
        fs.writeFileSync(manifestPath, JSON.stringify({ entry: blockName, strictSymbols: true, cases: [{
          name: 'Input switches output', steps: [{ set: { '#In1': true }, expect: { '#Flag': false } }],
        }] }));
        const prepare = { action: 'prepare_download', plcName: plcA, mode: available.mode, pcInterface: available.name,
          targetAddress: '127.0.0.1', blocks: [blockName], manifestPath };
        await success('tia_compile', { plcName: plcA });
        await success('tia_save_project');
        const liveSuite = { manifestPath, live: { plcName: plcA, blocks: [blockName] } };
        const preview = await call('tia_test_ladder_project', { ...liveSuite, scope: 'affected', targetBlock: blockName });
        assert(!preview.isError, preview.content[0].text);
        assert.strictEqual(preview.structuredContent.selection.selectedOk, true);
        assert.deepStrictEqual(preview.structuredContent.snapshot, { saved: true, reused: false, exported: 1 });
        const acceptance = await call('tia_test_ladder_project', liveSuite);
        assert(!acceptance.isError, acceptance.content[0].text);
        assert.strictEqual(acceptance.structuredContent.ok, true);
        assert.deepStrictEqual(acceptance.structuredContent.snapshot, { saved: true, reused: true, exported: 0 });
        await denied('tia_download_and_online', { ...prepare, targetInterfaceIndex: 9999 }, /targetInterfaceIndex/);
        const plan = await call('tia_download_and_online', prepare);
        assert(!plan.isError && plan.structuredContent.ready, plan.content[0].text);
        assert.strictEqual(plan.structuredContent.verification.passed, 1);
        assert.strictEqual(plan.structuredContent.target.targetAddress, '127.0.0.1');
        assert.strictEqual(plan.structuredContent.operatorApprovalRequired, true);
        await success('tia_upsert_tags', { plcName: plcA, tags: [{ name: 'AfterPlan', type: 'Bool', address: '%M8.0' }] });
        const dirty = await call('tia_test_ladder_project', liveSuite);
        assert(!dirty.isError, dirty.content[0].text);
        assert.deepStrictEqual(dirty.structuredContent.snapshot, { saved: false, reused: false, exported: 1 });
        const confirm = { action: 'download', confirmationId: plan.structuredContent.confirmationId };
        await denied('tia_download_and_online', confirm, /Save the TIA project|compiled revision/);
        await denied('tia_download_and_online', confirm, /valid confirmationId/);
        await success('tia_save_project');
        const savedPlan = await call('tia_download_and_online', prepare);
        assert(!savedPlan.isError && savedPlan.structuredContent.ready, savedPlan.content[0].text);
        await success('tia_upsert_tags', { plcName: plcA, tags: [{ name: 'AfterSave', type: 'Bool', address: '%M8.1' }] });
        await success('tia_save_project');
        await denied('tia_download_and_online', { action: 'download', confirmationId: savedPlan.structuredContent.confirmationId }, /compiled revision/);
        console.log('  [PASS] Prepared download rejects changed saved and unsaved revisions and refuses reuse.');
      } else {
        console.log('  [INFO] Download preparation fixture needs a local PC interface with a target; isolation continues.');
      }
      await denied('tia_download_and_online', { action: 'go_online', plcName: plcA, pcInterface: 'No Such Interface' }, /Exact PC interface name/);
      await createBlock(plcB);
      await denied('tia_patch_ladder_network', patch, /specify plcName/);
      await denied('tia_rollback_block', rollback(undefined, backupA), /specify plcName/);
      await denied('tia_upsert_tags', { table: 'Test', tags: [{ name: 'Fixture', type: 'Bool', address: '%M0.0' }] }, /specify plcName/);
      await denied('tia_rollback_block', rollback(plcB, backupA), /No matching verified backup/);
      await denied('tia_rollback_block', { ...rollback(plcA, backupA), group: 'Wrong' }, /group does not match/);
      assert.match(await read(plcB), /NO\(#In1\)/);
      await success('tia_rollback_block', rollback(plcA, backupA));
      assert.match(await read(plcA), /NO\(#In1\)/);
      await success('tia_close_project');
      await createProject('ProjectB');
      await createPlc(plcA);
      await createBlock(plcA);
      const backupB = await edit(plcA);
      await denied('tia_rollback_block', rollback(plcA, backupA), /No matching verified backup/);
      assert.match(await read(plcA), /NC\(#In1\)/);
      await success('tia_rollback_block', rollback(plcA)); // latest in ProjectB
      assert.match(await read(plcA), /NO\(#In1\)/);
      const fullPath = [...files].find(file => path.basename(file) === backupB);
      fs.appendFileSync(fullPath, '\n');
      await denied('tia_rollback_block', rollback(plcA, backupB), /checksum mismatch/);
    } finally {
      if (connected) await success('tia_close_project', { disconnect: true, closeTia: true });
      for (const file of files) {
        fs.rmSync(file, { force: true });
        fs.rmSync(file + '.json', { force: true });
      }
      fs.rmSync(directory, { recursive: true, force: true });
    }
  }, 180000);
};
