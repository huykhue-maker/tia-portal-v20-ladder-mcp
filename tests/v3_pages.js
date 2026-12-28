'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

function testPages(root = path.resolve(__dirname, '..')) {
  const { createReview } = require(path.join(root, 'server/offline_review'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-pages-'));
  try {
    fs.cpSync(path.join(__dirname, '../examples/inspection'), dir, { recursive: true });
    const file = path.join(dir, 'suite.json');
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    manifest.strictSymbols = true;
    const pass = manifest.cases[0];
    const bad = Array.from({ length: 23 }, (_, i) => ({
      name: 'fault ' + i,
      steps: [{ run: 1, expect: { [i === 20 ? '#Typo' : '#Ready']: true } }],
    }));
    manifest.cases = [pass, ...bad.slice(0, 10), manifest.cases[1], ...bad.slice(10)];
    fs.writeFileSync(file, JSON.stringify(manifest));
    const tool = 'tia_test_ladder_project';
    const call = args => createReview(file).handleTool(tool, args).json;
    const first = call({});
    assert.equal(first.omittedFailures, 13);
    assert.equal(typeof first.nextFailureCursor, 'string');
    const failureCursor = first.nextFailureCursor;
    const middle = call({ failureCursor });
    const last = call({ format: 'summary', failureCursor: middle.nextFailureCursor });
    const pages = [first, middle, last];
    assert.deepEqual(pages.map(p => [p.failures.length, p.omittedFailures ?? 0]), [[10, 13], [10, 3], [3, 0]]);
    assert.equal(last.nextFailureCursor, undefined);
    assert(pages.every(p => !p.ok && p.passed === 2 && p.total === 25 && !p.cases));
    assert.deepEqual(pages.flatMap(p => p.failures.map(c => c.name)), bad.map(c => c.name));
    assert.equal(last.failures[0].status, 'error');
    assert.match(last.failures[0].error, /Typo/);
    assert.deepEqual(call({}), first);
    assert.equal(call({ format: 'json' }).cases.length, 25);
    for (const value of ['', null, {}, 10, '../suite.json', failureCursor + '/', '0.' + 'a'.repeat(64), '99.' + 'a'.repeat(64)]) {
      assert.throws(() => call({ failureCursor: value }), /offline review/i);
    }
    assert.throws(() => call({ failureCursor, format: 'json' }), /offline review/i);
    assert.throws(() => call({ failureCursor, manifestPath: file }), /offline review/i);
    const request = { jsonrpc: '2.0', method: 'tools/call', id: 1, params: { name: tool, arguments: { failureCursor } } };
    const run = spawnSync(process.execPath, ['--permission', '--allow-fs-read=*', path.join(root, 'server/index.js'), '--offline-review', file],
      { encoding: 'utf8', input: JSON.stringify(request) + '\n', timeout: 10000 });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(JSON.parse(run.stdout).result.structuredContent, JSON.parse(JSON.stringify(middle)));
    // Even a change in the last page must invalidate a request for the second one.
    manifest.cases.at(-1).name += ' changed';
    fs.writeFileSync(file, JSON.stringify(manifest));
    assert.throws(() => call({ failureCursor }), /changed/i);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
if (require.main === module) testPages(process.argv[2] && path.resolve(process.argv[2]));
module.exports = testPages;
