'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');
const { Simulator } = require('../server/ladder/simulator');
const O = require('../server/ladder/operand');

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  for (const portalVersion of ['16', '20']) {
    function check(type, values, { enabled = true, strictSymbols = true, first = false } = {}) {
      const { xml } = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'X', type: 'String[8]' }],
          Output: [{ name: 'Echo', type: 'String[8]' }, { name: 'Dest', type }, { name: 'Healthy', type: 'Bool' }] },
        networks: [{ dsl: first ? 'NO(#En) => MOVE(#X, #Dest, #Echo)' : 'NO(#En) => MOVE(#X, #Echo, #Dest)' },
          { dsl: 'NO(#En) => COIL(#Healthy)' }],
      });
      const cases = values.map(([value, overflow], i) => {
        const set = { '#En': enabled, '#X': value, '#Echo': 'E', '#Dest': 'D' };
        const expect = { '#Healthy': enabled };
        if (strictSymbols) {
          if (!first || !overflow) expect['#Echo'] = enabled ? value : 'E';
          if (!overflow) expect['#Dest'] = enabled ? value : 'D';
        }
        return { name: String(i), steps: [{ run: 1, set, expect }] };
      });
      const results = runProject('suite.json', {
        candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols, entry: 'Line', cases },
      }).cases;
      assert.equal(results.length, cases.length);
      for (const result of results) {
        const [value, overflow] = values[Number(result.name)];
        const diagnostic = JSON.stringify({ portalVersion, type, value, result });
        if (!overflow) {
          assert.equal(result.status, 'passed', diagnostic);
          stats.controls++;
        } else if (result.status === 'passed') stats.missed++;
        else {
          assert.equal(result.status, 'error', diagnostic);
          assert.match(result.message, /invalid MOVE destination:.*capacity/, diagnostic);
          stats.rejected++;
        }
      }
    }
    for (const n of [1, 2, 3]) {
      check('String[' + n + ']', Array.from({ length: 9 }, (_, i) => ['A'.repeat(i), i > n]));
    }
    check('STRING[2]', [['00', false], ['  ', false], ['Á😀', false], ['Á😀 ', true], ['001', true]], { first: true });
    check('String[1]', [['AB', false]], { enabled: false });
    check('String[1]', [['AB', false]], { strictSymbols: false });
    check('String', [['12345678', false]]);
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 40, missed: 0, controls: 30 });

  // A failed scan report has no final values. Check the actual frame for partial writes.
  const [src, echo, dest] = ['X', 'Echo', 'Dest'].map(name => O.local([name]));
  const line = { name: 'Line', resolveType: op => op === dest ? 'String[1]' : 'String[8]' };
  const sim = new Simulator({ blocks: { Line: line } }, { entry: 'Line', strictProject: true });
  sim.write(src, 'AB', sim.root);
  sim.write(echo, 'E', sim.root);
  sim.write(dest, 'D', sim.root);
  assert.throws(() => sim.action({ t: 'move', src, dst: [echo, dest] }, true, sim.root), /invalid MOVE destination/);
  assert.equal(sim.read(echo, sim.root), 'E');
  assert.equal(sim.read(dest, sim.root), 'D');
}
if (require.main === module) test();
module.exports = test;
