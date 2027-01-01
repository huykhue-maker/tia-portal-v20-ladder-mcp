'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function checkTraceEdges() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-watch-'));
  try {
    const { xml } = createBlockXml({ name: 'Flip', type: 'FB', portalVersion: '20',
      interface: { Input: [{ name: 'A', type: 'String[1]' }], Output: [{ name: 'Q', type: 'Bool' }] },
      networks: [{ dsl: 'NC(#Q) => COIL(#Q)' }],
    });
    fs.writeFileSync(path.join(dir, 'Flip.xml'), xml);
    const file = path.join(dir, 'suite.json');
    const watch = ['#Q', '#A'];
    const run = (cases, compare = false) => runProject(file, {
      manifest: { blockDir: '.', entry: 'Flip', strictSymbols: true, cases },
      baselineBlockDir: compare ? '.' : undefined,
    }).cases;
    const cases = ['XY', 'X'].map(value => ({ name: value, watch, steps: [
      { run: 10002 }, { set: { '#A': value }, run: 1 }, { set: { '#A': 'Z' }, run: 1, expect: { '#Q': false } },
    ] }));
    const [over, fits] = run(cases);
    assert.match(over.message, /invalid watch #A: String capacity exceeded/);
    assert.equal(fits.status, 'passed');
    assert.equal(fits.result.timelineTruncated, true);
    // The baseline comparison also observes the initial image, before the first scan.
    const initial = [{ name: 'initial', watch, init: { '#A': 'XY' },
      steps: [{ set: { '#A': 'Z' }, run: 1, expect: { '#Q': true } }] }];
    assert.equal(run(initial)[0].status, 'passed');
    assert.match(run(initial, true)[0].message, /invalid watch #A: String capacity exceeded/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const mixed = Array.from('😀Áe\u0301 010');
  for (const portalVersion of ['16', '20']) {
    function check(n, strictSymbols = true) {
      const type = n === Infinity ? 'String' : 'String[' + n + ']';
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'A', type }],
          Output: [{ name: 'Active', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#En) => COIL(#Active)' }],
      });
      const cases = [];
      const start = { '#En': true };
      const scan = { run: 1, expect: { '#Active': true } };
      const end = { ...scan, set: { '#A': 'Z' } };
      function add(invalid, watch, steps, init = start) {
        cases.push({ name: (invalid ? 'error' : 'passed') + '/' + cases.length, init, watch, steps });
      }
      for (let length = 0; length <= 8; length++) {
        const invalid = strictSymbols && length > n;
        for (const value of ['A'.repeat(length), mixed.slice(0, length).join('')]) {
          const input = { '#A': value };
          const first = { ...scan, set: input };
          add(invalid, ['#A'], [first, end]);
          add(invalid, ['#Active', '#A'], [scan, first]);
          add(invalid, ['#A'], [scan, { set: input, run: 0 }]);
        }
      }
      // Automatic reporting and unrelated explicit watches must leave unused inputs alone.
      const unused = { ...start, '#A': 'longer than eight' };
      for (const watch of [undefined, [], ['#Active']]) add(false, watch, [scan, end], unused);
      // The unsampled initial value is overwritten before the first scan.
      add(false, ['#A'], [end], unused);
      for (const trace of [true, false]) {
        const rows = runProject('suite.json', { trace, candidate: { documents: [{ name: 'Line.xml', xml }] },
          manifest: { strictSymbols, entry: 'Line', cases } }).cases;
        assert.equal(rows.length, cases.length);
        for (const row of rows) {
          if (row.name.startsWith('error/')) {
            if (row.status !== 'error') stats.missed++;
            else {
              assert.match(row.message, /invalid watch #A: String capacity exceeded/);
              stats.rejected++;
            }
          } else {
            assert.equal(row.status, 'passed', JSON.stringify(row));
            stats.controls++;
          }
        }
      }
    }
    for (let n = 1; n <= 8; n++) check(n);
    check(Infinity);
    check(1, false);
  }
  checkTraceEdges();
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 672, missed: 0, controls: 1648 });
}
if (require.main === module) test();
module.exports = test;
