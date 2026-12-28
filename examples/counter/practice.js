'use strict';
// Build an offline exercise only after verifying the entire answer key on the XML.
const fs = require('node:fs');
const path = require('node:path');
const { runProject } = require('../../server/ladder/project');

function exercises() {
  const file = path.join(__dirname, 'suite.json');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  const base = manifest.cases[0];
  const patterns = [];
  for (let n = 0; n < 64; n++) {
    const bits = n.toString(2).padStart(6, '0');
    if ((bits.match(/1+/g) || []).length >= 2) patterns.push(bits);
  }
  manifest.cases = patterns.map(bits => {
    let value = 0;
    const steps = [...('0' + bits + '0')].map((bit, i, all) => {
      const reset = i === 0 || i === all.length - 1;
      if (reset) value = 0;
      else if (bit === '1' && all[i-1] === '0') value++;
      return { set: { '#Clear': reset, '#Tick': bit === '1' }, run: 1,
        expect: { '#Value': value, '#Batch.Q': value >= 2, '#Done': value >= 2 } };
    });
    return { ...base, name: bits, steps };
  });
  const report = runProject(file, { manifest });
  if (!report.ok || report.cases.length !== patterns.length ||
      report.cases.some(c => c.result.expects.length !== 24 || c.result.expects.some(e => !e.ok))) {
    throw new Error('Counter did not match the complete exercise key');
  }
  return manifest.cases.map(c => c.steps.map(s =>
    [+s.set['#Tick'], +s.set['#Clear'], s.expect['#Value'], +s.expect['#Done']]));
}

function lesson() {
  return fs.readFileSync(path.join(__dirname, 'practice.template.html'), 'utf8')
    .replace('/*VERIFIED_ROWS*/[]', JSON.stringify(exercises()));
}
if (require.main === module) {
  if (process.argv.length !== 3) throw new Error('Usage: node examples/counter/practice.js NEW.html');
  fs.writeFileSync(process.argv[2], lesson(), {flag:'wx'});
}
module.exports = { exercises, lesson };
