'use strict';
// Presets outside the supported contract must not behave like a plausible
// zero delay, a zero threshold, or a fallback 16-bit counter.
const path = require('node:path');
const assert = require('node:assert/strict');
function testPresets(root = path.resolve(__dirname, '..')) {
  const { createBlockXml } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const entry = 'FB_TestPreset';
  let controls = 0, invalid = 0, falsePasses = 0;
  const missed = [];
  for (const portalVersion of ['16', '20']) {
    function generate(dsl) {
      return createBlockXml({ name: entry, type: 'FB', portalVersion,
        interface: {
          Input: [{ name: 'In', type: 'Bool' }, { name: 'Delay', type: 'Time' }, { name: 'Limit', type: 'Int' }],
          Output: [{ name: 'Q', type: 'Bool' }],
        }, networks: [{ dsl: 'NO(#In) => ' + dsl + ' => COIL(#Q)' }] }).xml;
    }
    function check(xml, set, q, error) {
      const steps = [{ set: { '#In': true, ...set }, run: 1, expect: { '#Q': q } }];
      const report = runProject('suite.json', { manifest: { entry, strictSymbols: true, cases: [{ name: 'preset', steps }] },
        candidate: { documents: [{ name: 'fixture.xml', xml }] }, trace: false });
      const result = report.cases[0];
      if (!error) {
        controls++;
        assert.equal(report.ok, true, result.message || JSON.stringify(result.result.expects));
      } else {
        invalid++;
        if (report.ok) falsePasses++;
        if (result.status !== 'error' || !error.test(result.message)) missed.push(result.message || result.status);
      }
    }
    const pt = /TON.*PT|time literal/i;
    const timer = generate('TON(#T, PT=#Delay)');
    check(timer, { '#Delay': 1 }, false);
    check(timer, { '#Delay': 2147483647 }, false);
    check(timer, {}, true, pt);
    for (const delay of [0, -1, 0.5, 2147483648]) check(timer, { '#Delay': delay }, delay <= 0, pt);
    const sample = generate('TON(#T, PT=T#1s)');
    for (const literal of ['T#broken', 'T#0ms', 'T#-1s']) check(sample.replace('T#1s', literal), {}, true, pt);
    for (const kind of ['TP', 'TOF', 'TONR']) {
      const xml = generate(kind + '(#T, PT=#Delay)');
      check(xml, { '#Delay': 20 }, kind !== 'TONR');
      check(xml, { '#Delay': 0 }, kind !== 'TP', new RegExp(kind + '.*PT'));
    }
    const counter = generate('CTU(#C, PV=2)');
    check(counter, {}, false);
    check(counter.replace('>2</ConstantValue>', '>1</ConstantValue>'), {}, true);
    check(counter.replace('>2</ConstantValue>', '>2#10</ConstantValue>'), {}, false);
    check(counter.replace('>2</ConstantValue>', '>2#102</ConstantValue>'), {}, false, /integer literal/i);
    check(generate('CTU(#C, PV=#Limit)'), {}, true, /CTU.*PV/);
    check(counter.replace('>Int</TemplateValue>', '>LInt</TemplateValue>'), {}, false, /CTU.*LInt/);
    for (const value of ['32768', '-32769', '1.5', 'bad']) {
      check(counter.replace('>2</ConstantValue>', '>' + value + '</ConstantValue>'), {},
        value === '-32769' || value === 'bad', /CTU.*PV/);
    }
  }
  if (require.main === module) console.log({ controls, invalid, falsePasses, missed: missed.length });
  assert.deepEqual(missed, []);
}
if (require.main === module) testPresets(process.argv[2] && path.resolve(process.argv[2]));
module.exports = testPresets;
