'use strict';

// Generate a portable lesson from the fixed training fixture. Never open a bridge.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { readManifest, runProject } = require('../../server/ladder/project');

function measure(mode) {
  const file = path.join(__dirname, 'outputs.json');
  const manifest = readManifest(file);
  const test = manifest.cases[0];
  if (mode === 'gap') delete test.steps[1].expect;
  const documents = ['FB_Inspection.xml', 'FB_Delay.xml', 'functions/FC_Eligible.xml'].map(name => {
    let xml = fs.readFileSync(path.join(__dirname, 'blocks', name), 'utf8');
    if (mode === 'late' && name === 'FB_Delay.xml') {
      assert.equal(xml.split('T#200ms').length, 2);
      xml = xml.replace('T#200ms', 'T#250ms');
    }
    return { name, xml };
  });
  const report = runProject(file, { manifest, candidate: { documents } });
  const { result, message } = report.cases[0];
  assert(result && !result.timelineTruncated, message);
  assert.equal(result.scanMs, 50);
  assert.equal(result.scans, 6);
  const status = report.coverage.items[0].status;
  assert.equal(status, { full: 'passed', gap: 'unverified', late: 'failed' }[mode]);
  const series = test.watch.map(key => {
    let value = 0;
    return Array.from({ length: result.scans }, (_, i) => {
      for (const event of result.timeline) {
        if (event.key === key && event.t === i * result.scanMs) value = event.to;
      }
      return value;
    });
  });
  // Preset starts at scan 1 (0 ms). A part leaves just before scan 6.
  assert.deepEqual(series.map(row => row.join('')),
    ['111110', '111111', '111110', mode === 'late' ? '000000' : '000010']);
  const expected = Array(result.scans).fill('?');
  for (const check of result.expects.filter(e => e.key === '#Ready')) {
    const end = check.t / result.scanMs;
    const start = end - (check.kind === 'eachScan' ? check.samples : 1);
    assert.equal(typeof check.expected, 'boolean');
    assert.equal(check.ok, mode !== 'late' || check.step !== 2);
    expected.fill(Number(check.expected), start, end);
  }
  assert.deepEqual(expected, [0, 0, 0, 0, mode === 'gap' ? '?' : 1, 0]);
  const high = result.outputEvidence.find(e => e.key === '#Ready' && e.value);
  assert.equal(high.witness?.scan, mode === 'full' ? 5 : undefined);
  return { status, series, expected };
}

function buildLesson() {
  const samples = ['full', 'gap', 'late'].map(measure);
  const html = fs.readFileSync(path.join(__dirname, 'lesson.template.html'), 'utf8');
  return html.replace('/*SAMPLES*/null', JSON.stringify(samples));
}

if (require.main === module) {
  const out = process.argv[2];
  if (process.argv.length !== 3 || !out.endsWith('.html')) {
    console.error('Usage: node examples/inspection/lesson.js <new-file.html>');
    process.exitCode = 2;
  } else {
    try {
      fs.writeFileSync(out, buildLesson(), { encoding: 'utf8', flag: 'wx' });
      console.log('Offline exercise ready:', out);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 2;
    }
  }
}
module.exports = { buildLesson, measure };
