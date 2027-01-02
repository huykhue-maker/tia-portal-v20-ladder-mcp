'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { check, template } = require('../validation/windows/lab');
const { createBlockXml, createDbXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function testLab() {
  // Recompute from input transitions independently of the checker's fixed table.
  let previous = true, cv = 0;
  const steps = [...'01101001'].map((bit, i) => {
    const x = bit === '1', reset = i === 0 || i === 6;
    const rise = !previous && x, fall = previous && !x;
    previous = x;
    cv = reset ? 0 : cv + Number(rise);
    return { set: { '#X': x, '#Reset': reset },
      expect: { '#Rise': rise, '#Fall': fall, '#CV': cv, '#Q': cv >= 2 } };
  });
  const meta = 'synthetic,2026-01-01,NA,NA,NA,NA,NA,NA';
  const csv = template().replace(',,,,,,,', meta).replace(/^(\d),{6}$/gm, (_, n) => {
    const row = steps[n - 1];
    return [n, ...Object.values(row.set), ...Object.values(row.expect)].map(Number).join(',');
  });
  const actual = check(csv);
  assert.equal(actual.comparison, 'match');
  assert.equal(actual.independentlyVerified, false);
  assert.equal(actual.source, 'synthetic');
  // A made-up lab label never confers verified status.
  const fake = csv.replace(meta, 'plcsim-advanced,2026-01-01,20,0,1511-1 PN,3.1,7.0,single-cycle');
  assert.equal(check(fake).independentlyVerified, false);
  assert.equal(check(fake).firmware, '3.1');
  assert.equal(check(csv.replace('5,1,0,1,0,2', '5,1,0,1,0,-1')).differences[0].observed, -1);
  const mismatch = csv.replace('5,1,0,1,0,2,1', '5,1,0,1,0,1,0');
  assert.deepEqual(check(mismatch).differences, [
    { scan: 5, name: 'CV', expected: 2, observed: 1 },
    { scan: 5, name: 'Q', expected: 1, observed: 0 },
  ]);
  for (const bad of [
    template(), template().replace(',,,,,,,', meta), csv.replace('01-01', '02-30'),
    csv.replace('synthetic', 'unknown'), fake.replace('single-cycle', 'watch'),
    fake.replace('1511-1 PN', ''), csv.replace('scan,X', 'scan,Y'),
    csv.replace('2,1,0,1', '1,1,0,1'), csv.replace(/8,.*\r\n/, ''), csv + '9,0,0,0,1,1,0',
    csv.replace('1,0,1,0,1', '1,1,1,0,1'), csv.replace('1,0,1,0,1', '1,0,1,0,2'),
    csv.replace('5,1,0,1,0,2', '5,1,0,1,0,2.0'),
  ]) assert.throws(() => check(bad));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-'));
  const file = path.join(dir, 'lab observations.csv');
  const cli = mode => spawnSync(process.execPath, [require.resolve('../validation/windows/lab'), mode, file]);
  try {
    const draft = path.join(dir, 'draft.txt');
    const run = spawnSync(process.execPath, [require.resolve('../validation/windows/lab'), 'steps', draft]);
    assert.equal(run.status, 0);
    const text = fs.readFileSync(draft, 'utf8');
    assert.equal(text.split('RUN(Cycles := 1);').length - 1, 8);
    assert.equal(text.split('Assert.Equal(').length - 1, 32);
    for (const [i, step] of steps.entries()) {
      const part = text.split('END_STEP')[i];
      for (const [k, v] of Object.entries(step.set)) assert(part.includes('"DB_Lab".' + k.slice(1) + ' := ' + String(v).toUpperCase() + ';'));
      for (const [k, v] of Object.entries(step.expect)) {
        assert(part.includes('Assert.Equal("DB_Lab".' + k.slice(1) + ', ' + String(v).toUpperCase() + ');'));
      }
    }
    assert.equal(cli('init').status, 0);
    assert.equal(cli('check').status, 2);
    fs.writeFileSync(file, csv);
    assert.equal(cli('init').status, 2); // preserve observations
    assert.equal(cli('check').status, 0);
    fs.writeFileSync(file, mismatch);
    assert.equal(cli('check').status, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }

  const bool = name => ({ name, type: 'Bool' });
  for (const portalVersion of ['16', '20']) {
    const entry = 'FB_Lab';
    const xml = createBlockXml({ type: 'FB', name: entry, portalVersion,
      interface: { Input: ['X', 'Reset'].map(bool), Output: ['Rise', 'Fall', 'Q'].map(bool).concat({ name: 'CV', type: 'Int' }) },
      networks: [
        'NO(#X) & RTRIG("DB_Edges".Rising) => COIL(#Rise)',
        'NO(#X) & FTRIG("DB_Edges".Falling) => COIL(#Fall)',
        'NO(#X) => CTU(#C, PV=2, R=NO(#Reset), CV=#CV) => COIL(#Q)',
      ].map(dsl => ({ dsl })),
    }).xml;
    const db = createDbXml({ kind: 'GlobalDB', name: 'DB_Edges', portalVersion,
      members: ['Rising', 'Falling'].map(name => ({ ...bool(name), startValue: true })) });
    const result = runProject('suite.json', {
      candidate: { documents: [{ name: 'block.xml', xml }, { name: 'db.xml', xml: db }] },
      manifest: { strictSymbols: true, entry, cases: [{ name: 'Lab', steps }] },
    });
    assert.equal(result.ok, true, JSON.stringify(result.cases[0].result?.expects.filter(c => !c.ok)));
    assert.equal(result.cases[0].result.expects.length, 32);
  }
}

if (require.main === module) {
  testLab();
  console.log('Synthetic lab checker and V16/V20 XML passed. No Siemens runtime involved.');
}
module.exports = testLab;
