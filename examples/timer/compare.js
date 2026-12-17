'use strict';

// Read the same generated XML that the project runner sees. No bridge or MCP host.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createBlockXml, parseBlock } = require('../../server/ladder/block');
const { runProject } = require('../../server/ladder/project');
const fixture = require('../../benchmarks/lad/references.json')['start-delay'];
const suite = path.join(__dirname, 'suite.json');

function simulate(portalVersion, dsl) {
  const spec = fixture.blocks[0];
  const { xml } = createBlockXml({ ...spec, portalVersion, networks: [{ dsl }] });
  const block = parseBlock(xml);
  assert.equal(block.portalVersion, portalVersion);
  const version = portalVersion === '16' ? 'v4' : 'v5';
  assert(block.networks[0].flg.attrs.xmlns.endsWith('/FlgNet/' + version));
  const report = runProject(suite, { candidate: { documents: [{ name: spec.name + '.xml', xml }] } });
  const test = report.cases[0];
  assert.equal(report.analysis.summary.error, 0);
  assert(test.result, test.message);
  assert.deepEqual(test.result.skipped, []);
  assert.deepEqual(test.result.warnings, []);
  return test.result;
}

function compare(portalVersion) {
  const good = simulate(portalVersion, fixture.blocks[0].networks[0]);
  const bad = simulate(portalVersion, fixture.mutant.dsl);
  assert.equal(good.ok, true);
  assert.equal(bad.ok, false, 'The suite must catch the missing Cancel contact');
  const failed = bad.expects.filter(check => !check.ok);
  assert.deepEqual(failed.map(check => [check.key, check.t, check.expected, check.actual]), [
    ['#Ready', 250, false, true], ['#Ready', 350, false, true],
  ]);
  // Timeline events use scan start times. Assertions run at the end of the scan.
  const edges = (result, key) => result.timeline.filter(ev => ev.key === key).map(ev => [ev.t, ev.to]);
  const traces = {
    request: edges(good, '#Request'), cancel: edges(good, '#Cancel'),
    expected: edges(good, '#Ready'), faulty: edges(bad, '#Ready'),
  };
  assert.deepEqual(traces.request, edges(bad, '#Request'));
  assert.deepEqual(traces.cancel, edges(bad, '#Cancel'));
  assert.deepEqual(traces.expected, [[350, 1], [450, 0]]);
  assert.deepEqual(traces.faulty, [[200, 1], [450, 0]]);
  assert.equal(good.time, bad.time);
  return { traces, duration: good.time };
}

if (require.main === module) {
  for (const version of ['16', '20']) {
    const { traces } = compare(version);
    console.log('V' + version + ' XML | reference PASS | missing Cancel detected | Ready at ' +
      traces.expected[0][0] + ' ms vs ' + traces.faulty[0][0] + ' ms (scan start)');
  }
}

module.exports = { compare };
