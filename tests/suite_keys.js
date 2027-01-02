'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function check(root = path.resolve(__dirname, '..')) {
  const { parseManifest, runProject } = require(path.join(root, 'server/ladder/project'));
  const file = path.join(root, 'examples/inspection/outputs.json');
  const source = fs.readFileSync(file, 'utf8');
  const mutations = [
    ['"cases":', '"cases": [], "cases":'],
    ['"requireOutputs":', '"requireOutputs":{"#Missing":[true]}, "requireOutputs":'],
    ['"#Ready": [false', '"#Ready": [], "#Ready": [false'],
    ['"run": 4', '"run": 0, "run": 4'],
    ['"expect":', '"expect": {"#Ready":false}, "expect":'],
    ['"#Ready": true', '"#Ready":false, "#Ready": true'],
    ['"#Ready": true', '"#Rea\\u0064y":false, "#Ready": true'],
    ['"set":', '"set": {"#Missing":1}, "set":'],
  ];
  const valid = JSON.parse(source);
  valid.cases[0].name = 'quotes "\\ and }{, "run": 9 and 😃';
  assert.deepEqual(parseManifest('\uFEFF' + JSON.stringify(valid)), valid);
  assert.equal(runProject(file, { manifest: valid }).ok, true);
  let accepted = 0, rejected = 0;
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-duplicate-'));
  try {
    const test = path.join(temp, 'suite.json');
    for (const [from, to] of mutations) {
      const raw = source.replace(from, to);
      assert.notEqual(raw, source);
      // The standard parser keeps only the last key, dropping a contradictory test.
      assert.deepEqual(JSON.parse(raw), JSON.parse(source));
      let suite;
      try { suite = parseManifest(raw); }
      catch (err) {
        assert.match(err.message, /Duplicate JSON key .*line [0-9]+/);
        rejected++;
        fs.writeFileSync(test, raw);
        const res = spawnSync(process.execPath, [path.join(root, 'server/test-project.js'), test], { encoding: 'utf8' });
        assert.equal(res.status, 2);
        assert.match(res.stderr, /Duplicate JSON key/);
        continue;
      }
      if (runProject(file, { manifest: suite }).ok) accepted++;
    }
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
  if (require.main === module) console.log({ accepted, rejected });
  assert.deepEqual({ accepted, rejected }, { accepted: 0, rejected: mutations.length });
}
if (require.main === module) check(process.argv[2] && path.resolve(process.argv[2]));
module.exports = check;
