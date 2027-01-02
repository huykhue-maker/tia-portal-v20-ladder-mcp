'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const missed = [];
  for (const portalVersion of ['16', '20']) {
    for (const type of ['Byte', 'Word', 'DWord', 'LWord', 'SInt', 'Int', 'DInt', 'LInt', 'USInt', 'UInt', 'UDInt', 'ULInt']) {
      for (const fn of ['SHL', 'SHR']) {
        const once = fn === 'SHL' ? 8 : 2;
        const run = (count, steps) => {
          const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
            interface: { Input: [{ name: 'N', type: 'Real' }], Output: [{ name: 'Q', type }] },
            networks: [{ dsl: fn + '(4, ' + count + ', #Q, ' + type + ')' }],
          }).xml;
          return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
            manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: fn, steps }] },
          }).cases[0];
        };
        const step = expected => ({ run: 1, expect: { '#Q': expected } });
        const invalid = (label, result) => {
          if (result.status !== 'error') missed.push([portalVersion, type, fn, label, result.status]);
          else assert.match(result.message, /shift (count|operand)/);
        };
        // Feed the old, silently coerced result as the expectation. It must
        // never turn a malformed shift into a passing test.
        for (const [count, expected] of [[-1, 4], [1.5, once], ['TRUE', once], [65536, 0]]) {
          invalid(count, run(count, [step(expected)]));
        }
        const first = { ...step(once), set: { '#N': 1 } };
        assert.equal(run('#N', [first]).status, 'passed');
        invalid('late', run('#N', [
          first,
          { ...step(once), set: { '#N': 1.5 } },
        ]));
        for (const [count, expected] of [[0, 4], ['16#F_FFF', 0]]) {
          const result = run(count, [step(expected)]);
          assert.equal(result.status, 'passed', result.message);
        }
      }
    }
  }
  assert.equal(missed.length, 0, 'accepted invalid shift counts: ' + missed.length + ', first: ' + missed[0]);
}
if (require.main === module) test();
module.exports = test;
