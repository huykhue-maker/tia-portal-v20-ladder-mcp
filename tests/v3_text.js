'use strict';

// The oracle is a handwritten table of exact product codes, independent of PLC parsing.
const assert = require('node:assert/strict');
const path = require('node:path');

function testText(root = path.resolve(__dirname, '..')) {
  const load = file => require(path.join(root, 'server/ladder', file));
  const { runProject, formatReport } = load('project');
  const { createBlockXml } = load('block');
  const entry = 'FB_Sort';
  const text = name => ({ name, type: 'String' });
  const flag = name => ({ name, type: 'Bool' });
  const data = [
    ['001', '1', false], ['0', '', false], ['A', 'B', false],
    ['true', 'true', true], ['T#1s', '1000', false], ['A', 'a', false],
    [' 1', '1', false], ['00', '00', true], ['<tag>', '<tag>', true],
  ];
  let wrong = 0, falsePass = 0, incorrectCopy = 0;
  for (const portalVersion of ['16', '20']) {
    const { xml } = createBlockXml({
      name: entry, type: 'FB', portalVersion,
      interface: { Input: [text('Code'), text('Target')], Output: [text('Label'), flag('Match'), flag('Reject')] },
      networks: ['MOVE(#Code, #Label)', 'EQ(#Code, #Target) => COIL(#Match)',
        'NE(#Code, #Target) => COIL(#Reject)'].map(dsl => ({ dsl })),
    });
    const candidate = { documents: [{ name: 'sort.xml', xml }] };
    const run = (cases, trace = true) => runProject('suite.json', { manifest: { entry, strictSymbols: true, cases }, candidate, trace });
    const cases = data.map(([code, target, match], i) => ({
      name: 'sort ' + i, init: { '#Target': target }, watch: ['#Label'],
      steps: [{ set: { '#Code': code }, run: 1, expect: { '#Label': code, '#Match': match, '#Reject': !match } },
        { until: { '#Label': code }, timeout: 0 }],
    }));
    const good = run(cases);
    for (const [i, c] of good.cases.entries()) {
      if (c.status !== 'passed') wrong++;
      if (c.result?.final['#Label'] !== data[i][0]) incorrectCopy++;
    }
    const bad = data.filter(([, , match]) => !match).flatMap(([code, target], i) =>
      ['expect', 'until'].map(kind => ({
        name: kind + i, init: { '#Code': code, '#Target': target },
        steps: [{ run: 1, [kind]: { '#Label': target }, ...(kind === 'until' && { timeout: '10ms' }) }],
      })));
    const negative = run(bad, false);
    falsePass += negative.cases.filter(c => c.status === 'passed').length;
    assert(negative.cases.every(c => c.result), 'Invalid fixture');
    assert.match(formatReport(good, 'html'), /Text signals omitted/);
    assert(!formatReport(good, 'html').includes('<tag>'));
    assert(formatReport(good, 'html').includes('&lt;tag&gt;'));
    assert.equal(run([{ name: 'bad type', init: { '#Code': 1 }, steps: cases[0].steps }]).cases[0].status, 'error');
  }
  if (require.main === module) console.log({ valid: 18, wrong, incorrectCopy, mismatches: 24, falsePass });
  assert.deepEqual({ wrong, incorrectCopy, falsePass }, { wrong: 0, incorrectCopy: 0, falsePass: 0 });
}
if (require.main === module) testText(process.argv[2] && path.resolve(process.argv[2]));
module.exports = testText;
