'use strict';
// Same trusted, synthetic suite for both versions. Measure actual stdio bytes
// separately from in-process handler timing. No LLM or network provider.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const { createBlockXml } = require('../../server/ladder/block');
const here = path.resolve(__dirname, '../..');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-size-'));
const name = 'tia_test_ladder_project';
const entry = 'FB_Chatter';
const modes = ['summary', 'json'];
const versions = process.argv[2] ? [['before', path.resolve(process.argv[2])], ['current', here]] : [['current', here]];
const file = path.join(work, 'suite.json');
const cases = Array.from({ length: 12 }, (_, i) => ({
  name: 'toggle-' + (i + 1), scanMs: 10, watch: ['#Q'], init: { '#Q': false },
  steps: [{ run: 500, expectEachScan: { '#Q': false } }],
}));
try {
  fs.mkdirSync(path.join(work, 'blocks'));
  fs.writeFileSync(file, JSON.stringify({ strictSymbols: true, entry, cases }));
  fs.writeFileSync(path.join(work, 'blocks', 'signal.xml'), createBlockXml({
    type: 'FB', name: entry, interface: { Output: [{ name: 'Q', type: 'Bool' }] },
    networks: [{ dsl: 'NC(#Q) => COIL(#Q)' }],
  }).xml);
  const rows = [];
  for (const [version, root] of versions) {
    const review = require(path.join(root, 'server/offline_review')).createReview(file);
    const requests = modes.map(format => ({ format }));
    const cursor = review.handleTool(name, {}).json.nextFailureCursor;
    if (version === 'current') {
      assert(cursor);
      requests.push({ failureCursor: cursor });
    }
    const input = [{ method: 'initialize', params: { protocolVersion: '2025-06-18' } },
      ...requests.map(args => ({ method: 'tools/call', params: { name, arguments: args } }))];
    const response = spawnSync(process.execPath, ['--permission', '--allow-fs-read=*',
      path.join(root, 'server/index.js'), '--offline-review', file], {
      input: input.map((request, id) => JSON.stringify({ ...request, id, jsonrpc: '2.0' }) + '\n').join(''),
      encoding: 'utf8', timeout: 15000, maxBuffer: 8 * 1024 * 1024,
    });
    assert.equal(response.status, 0, response.error?.message || response.stderr);
    const lines = response.stdout.trimEnd().split('\n');
    for (const [i, args] of requests.entries()) {
      const format = args.format || 'next';
      const line = lines.find(text => JSON.parse(text).id === i + 1);
      const result = JSON.parse(line).result;
      assert(!result.isError);
      const data = result.structuredContent;
      assert.equal(data.ok, false);
      const samples = format !== 'json' ? data.failures.map(c => c.firstFailure) : data.cases.map(c => c.result.expects[0]);
      assert.equal(samples.length, { summary: 10, json: 12, next: 2 }[format]);
      if (format === 'next') assert.deepEqual(data.failures.map(f => f.name), ['toggle-11', 'toggle-12']);
      assert(samples.every(c => c.scan === 1 && c.violations === 250 && c.lastWrite.network === 1));
      if (version === 'current' && format === 'summary') assert.equal(data.omittedFailures, 2);
      rows.push({ version, format, responseBytes: Buffer.byteLength(line + '\n'), textBytes: Buffer.byteLength(result.content[0].text),
        run: () => review.handleTool(name, args), times: [] });
    }
  }
  for (let i = -3; i < 9; i++) {
    for (const row of rows) {
      const start = performance.now();
      const result = row.run();
      const ms = performance.now() - start;
      assert.equal(Buffer.byteLength(result.text), row.textBytes);
      if (i >= 0) row.times.push(ms);
    }
    rows.push(rows.shift());
  }
  for (const row of rows) {
    row.medianHandlerMs = +row.times.sort((a, b) => a - b)[4].toFixed(2);
    delete row.times;
    delete row.run;
  }
  const size = format => rows.find(r => r.version === 'current' && r.format === format).responseBytes;
  const allFailurePagesBytes = size('summary') + size('next');
  assert(allFailurePagesBytes < size('json'));
  console.log(JSON.stringify({ allFailurePagesBytes, node: process.version, cases: 12, scans: 6000, repeats: 9, rows }, null, 2));
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
