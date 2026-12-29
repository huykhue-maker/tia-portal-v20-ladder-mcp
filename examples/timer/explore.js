'use strict';
// Precompute all traces from parsed XML, then verify against a closed-form reference.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createBlockXml } = require('../../server/ladder/block');
const { runProject } = require('../../server/ladder/project');
const { blocks: [block], mutant } = require('../../benchmarks/lad/references.json')['start-delay'];

const rates = [25, 30, 50, 80, 100, 125];
const size = 14;

function replay(portalVersion, missing) {
  const dsl = missing ? mutant.dsl : block.networks[0];
  const { xml } = createBlockXml({ ...block, portalVersion, networks: [{ dsl }] });
  const cases = rates.flatMap(scanMs => Array.from({ length: size }, (_, pulse) => ({
    name: scanMs + '/' + pulse,
    scanMs,
    steps: Array.from({ length: size }, (_, i) => {
      const n = i + 1;
      const elapsed = n === size || (!missing && n === pulse) ? 0 :
        Math.min(200, scanMs * (n - 1 - (!missing && pulse < n ? pulse : 0)));
      return { run: 1, set: { '#Request': n < size, '#Cancel': n === pulse },
        expect: { '#Ready': elapsed >= 200, '#Delay.ET': elapsed } };
    }),
  })));
  const report = runProject(path.join(__dirname, 'suite.json'), {
    manifest: { entry: block.name, strictSymbols: true, cases },
    candidate: { documents: [{ name: block.name + '.xml', xml }] },
  });
  assert.equal(report.analysis.summary.error, 0);
  assert.equal(report.cases.length, cases.length);
  return report.cases.map(({ name, result, message }) => {
    assert.ok(result, message);
    assert.deepEqual(result.skipped, []);
    assert.deepEqual(result.warnings, []);
    assert.equal(result.expects.length, 2 * size);
    assert.deepEqual(result.expects.filter(e => !e.ok), [], 'Invalid trace ' + name);
    return result.expects.filter(e => e.key === '#Delay.ET').map(e => e.actual);
  });
}

function dataset() {
  const reference = replay('16', false);
  const faulty = replay('16', true);
  assert.deepEqual(replay('20', false), reference);
  assert.deepEqual(replay('20', true), faulty);
  return { rates, size, reference, faulty };
}
function html() {
  return fs.readFileSync(path.join(__dirname, 'explore.template.html'), 'utf8')
    .replace('/*TRACES*/null', JSON.stringify(dataset()));
}
if (require.main === module) {
  if (process.argv.length !== 3) throw new Error('Usage: node examples/timer/explore.js NEW.html');
  fs.writeFileSync(process.argv[2], html(), {flag:'wx'});
}
module.exports = { dataset, html };
