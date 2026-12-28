'use strict';

// Oracle: both buttons must be true. Removing the permit contact produces
// precisely one bad pulse, even if the numeric channel stays within tolerance.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

function check(root = path.resolve(__dirname, '..')) {
  const load = name => require(path.join(root, 'server/ladder', name));
  const { createBlockXml, createDbXml } = load('block');
  const { runProject, formatReport, summarizeReport } = load('project');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-bool-'));
  let missed = 0, detected = 0, controls = 0;
  try {
    const file = path.join(dir, 'test.json');
    const entry = 'FB_Gate';
    const out = '#Run', pressure = '"DB_Line".Pressure';
    const bool = name => ({ name, type: 'Bool' });
    for (const portalVersion of ['16', '20']) {
      const documents = (requirePermit, startValue) => [
        { name: 'FB_Gate.xml', xml: createBlockXml({ name: entry, type: 'FB', portalVersion,
          interface: { Input: [bool('Start'), bool('Permit')], Output: [bool('Run')] },
          networks: [{ dsl: (requirePermit ? 'NO(#Permit) & ' : '') + 'NO(#Start) => COIL(#Run)' }],
        }).xml },
        { name: 'DB_Line.xml', xml: createDbXml({ name: 'DB_Line', portalVersion,
          members: [{ name: 'Pressure', type: 'Int', startValue }] }) },
      ];
      for (const document of documents(true, 99)) fs.writeFileSync(path.join(dir, document.name), document.xml);
      // The only assertion is after the button has already been released.
      const cases = Array.from({ length: 6 }, (_, index) => ({
        name: 'pulse ' + (index + 1), scanMs: 20, watch: [out, pressure],
        steps: [{ set: { '#Start': false, '#Permit': false }, run: index },
          { set: { '#Start': true }, run: 1 }, { set: { '#Start': false }, run: 1, expect: { [out]: false } }],
      }));
      function run(compareTolerance, permit, value) {
        return runProject(file, { manifest: { entry, strictSymbols: true, cases, compareTolerance },
          baselineBlockDir: '.', candidate: { documents: documents(permit, value) } });
      }
      for (const tolerance of [1, 10]) {
        const report = run(tolerance, false, 100);
        assert(report.cases.every(c => c.status === 'passed'));
        for (const [i, c] of report.comparison.cases.entries()) {
          if (c.status === 'matched') { missed++; continue; }
          assert.equal(c.status, 'different');
          assert.deepEqual(c.firstDifference, { kind: 'scan', scan: i+1, time: (i+1)*20,
            key: out, baseline: 0, candidate: 1 });
          detected++;
        }
        if (!report.ok) {
          assert.equal(summarizeReport(report).comparison.failures.length, 6);
          assert.match(formatReport(report, 'text'), /scan 6 @120ms #Run/);
          assert.match(formatReport(report, 'junit'), /scan 6 @120ms #Run/);
          assert.match(formatReport(report, 'html'), /#Run/);
        }
        assert.equal(run(tolerance, true, 100).ok, true);
        assert.equal(run(tolerance, true, 100 + tolerance).comparison.cases[0].firstDifference.key, pressure);
        controls += 2;
      }
      assert.equal(run(0, false, 99).comparison.cases[0].firstDifference.key, out);
    }
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  if (require.main === module) console.log({ missed, detected, controls });
  assert.deepEqual({ missed, detected, controls }, { missed: 0, detected: 24, controls: 8 });
}
if (require.main === module) check(process.argv[2] && path.resolve(process.argv[2]));
module.exports = check;
