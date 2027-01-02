'use strict';
// Run one controlled semantic change at a time, only inside a private scratch copy.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const sim = 'ladder/simulator.js';
const reader = 'ladder/reader.js';
const changes = [
  ['lost edge history', 'model', sim, "const old = this.edgeMemory(n.mem, f, strictPin, n.t === 'rtrig' ? 'RTRIG' : 'FTRIG');", 'const old = false;'],
  ['frozen memory bit', 'model', sim, 'this.write(n.mem, rlo, f);', ''],
  ['wrong falling edge', 'model', sim, '(!rlo && old)', '(!rlo && !old)'],
  ['shared FB state', 'model', sim, 'const k = this.resolveKey(a.inst, f);', 'const k = a.name;'],
  ['short run', 'timing', sim, '(duration + period - 1n)', 'duration'],
  ['previous image', 'timing', sim, '!(strictProject && pendingScan) && matches()', 'matches()'],
  ['overrun timeout', 'timing', sim, 'i < maxScans', 'i <= maxScans'],
  ['unchecked index', 'arrays', sim, 'f.validateIndex?.(resolved, where);', ''],
  ['shortened upper bound', 'arrays', 'ladder/project_symbols.js', 'value > upper', 'value >= upper'],
  ['skip compact watch', 'arrays', sim, 'if (!this.trace || this.timelineTruncated)', 'if (this.timelineTruncated)'],
  ['ignore OR cardinality', 'xml', reader, 'Number(card) !== count', 'false'],
  ['allow duplicate ID', 'xml', reader, 'if (parts.has(uid))', 'if (false)'],
  ['allow two operands', 'xml', reader, "m.k === 'ident').length > 1", "m.k === 'ident').length > 2"],
  ['count all loaded blocks', 'execution', 'handlers.js', 'report.ok && Object.values(report.execution).every(names => names.length === 0)', 'report.ok'],
  ['count late calls', 'execution', sim, 'results.checkedBlockCount = checkedBlockCount;', 'results.checkedBlockCount = sim.executedBlocks.size;'],
];
const source = path.resolve(__dirname, '../..');
const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-mutants-'));
function run(group) {
  return spawnSync(process.execPath, [path.join(source, 'tests', 'v3_' + group + '.js'), copy],
    { cwd: copy, timeout: 10000, encoding: 'utf8' });
}
try {
  fs.cpSync(path.join(source, 'server'), path.join(copy, 'server'), { recursive: true });
  fs.copyFileSync(path.join(source, 'package.json'), path.join(copy, 'package.json'));
  const groups = new Set(changes.map(change => change[1]));
  for (const group of groups) {
    const control = run(group);
    assert.equal(control.status, 0, group + ' control ' + (control.error || control.stderr));
  }
  const survivors = [];
  for (const [name, group, file, needle, replacement] of changes) {
    const target = path.join(copy, 'server', file);
    const code = fs.readFileSync(target, 'utf8');
    assert.equal(code.split(needle).length, 2, 'Update the mutation site for ' + name);
    fs.writeFileSync(target, code.replace(needle, replacement));
    const result = run(group);
    fs.writeFileSync(target, code);
    if (result.status === 0) survivors.push(name);
    else {
      // A timeout, invalid mutation or harness error is not a successful detection.
      assert.equal(result.status, 1, name + ' ' + (result.error || result.signal));
      assert.match(result.stderr, /ERR_ASSERTION/, name + ' ' + result.stderr);
    }
  }
  console.log(JSON.stringify({ controls: groups.size, applied: changes.length,
    detected: changes.length - survivors.length, survivors }));
  if (survivors.length) process.exitCode = 1;
} finally {
  fs.rmSync(copy, { recursive: true, force: true });
}
