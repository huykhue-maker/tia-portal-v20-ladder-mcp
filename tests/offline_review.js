'use strict';
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

module.exports = function review() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-review-'));
  try {
    fs.cpSync(path.resolve(__dirname, '../examples/inspection'), dir, { recursive: true });
    const file = path.join(dir, 'suite.json');
    const outHtmlPath = path.join(dir, 'unexpected.html');
    const manifest = { strictSymbols: true, entry: 'FB_Inspection', cases: [{
      name: 'premature', scanMs: 50, watch: ['#Ready'],
      steps: [{ set: { '#Present': true, '#Enabled': true }, run: 6, expectEachScan: { '#Ready': false } }],
    }] };
    fs.writeFileSync(file, JSON.stringify(manifest));
    const name = 'tia_test_ladder_project';
    const call = (args, tool = name) => ({ method: 'tools/call', params: { name: tool, arguments: args } });
    const messages = [
      { method: 'initialize', params: { protocolVersion: '2025-06-18' } }, { method: 'tools/list' },
      call({}), call({ format: 'json' }), call({}, 'tia_status'), call({}, 'tia_create_ladder_block'),
      call({ outHtmlPath }), call({ live: {} }), call({ manifestPath: file }), call({ scope: 'affected' }),
      call({ format: 'html' }), call(null), call(false), call([]), call({ format: 'summary' }),
    ];
    const input = messages.map((msg, id) => JSON.stringify({ jsonrpc: '2.0', id, ...msg })).join('\n') + '\n';
    // Node 24 disallows file writes and spawning a bridge in this child.
    const start = (...args) => spawnSync(process.execPath, [
      '--permission', '--allow-fs-read=*', path.resolve(__dirname, '../server/index.js'), ...args,
    ], { input, encoding: 'utf8', timeout: 10000 });
    const run = start('--offline-review', file);
    assert.equal(run.status, 0, run.stderr);
    const replies = run.stdout.trim().split('\n').map(line => JSON.parse(line));
    assert.equal(replies.length, messages.length);
    const results = new Map(replies.map(({ id, result }) => [id, result]));
    assert.equal(results.get(0).serverInfo.name, 'tia-ladder-offline-review');
    assert.deepEqual(results.get(1).tools.map(t => t.name), [name]);
    assert.equal(results.get(1).tools[0].annotations.readOnlyHint, true);
    assert.deepEqual(Object.keys(results.get(1).tools[0].inputSchema.properties), ['format', 'failureCursor']);
    const summary = results.get(2).structuredContent;
    assert.equal(summary.ok, false);
    const check = summary.failures[0].firstFailure;
    assert.deepEqual(check.lastWrite, { block: 'FB_Inspection', network: 2 });
    assert.equal(check.scan, 5);
    assert.equal(check.violations, 2);
    const full = results.get(3).structuredContent.cases[0].result;
    assert.deepEqual(full.expects[0], check);
    assert.equal(full.timeline[0].t, 200);
    for (let id = 4; id < messages.length - 1; id++) {
      assert.equal(results.get(id).isError, true, 'request ' + id);
      assert.match(results.get(id).content[0].text, /offline review/i);
    }
    assert.deepEqual(results.get(messages.length - 1).structuredContent, summary);
    assert(!fs.existsSync(outHtmlPath));
    for (const args of [['--offline-review'], ['--offline-review', file + '.missing'], ['--offline-reveiw', file]]) {
      const invalid = start(...args);
      assert.equal(invalid.status, 1);
      assert.match(invalid.stderr, /Usage:|ENOENT/);
      assert.equal(invalid.stdout, '');
    }
  } finally {
    fs.rmSync(dir, { force: true, recursive: true });
  }
};
