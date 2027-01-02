'use strict';
const assert = require('node:assert/strict');
const { createBlockXml } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  let accepted = 0, unchecked = 0, wrong = 0, invalid = 0, controls = 0;
  const step = (x, q, en = true) => ({ run: 1, set: { '#X': x, '#En': en }, expect: { '#Q': q } });
  for (const portalVersion of ['16', '20']) {
    function run(type, call, steps, outputType = type, spelling = type) {
      const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
        interface: { Input: [{ name: 'X', type: 'Real' }, { name: 'En', type: 'Bool' }],
          Output: [{ name: 'Q', type: outputType }] },
        networks: [{ dsl: 'NO(#En) => ' + call + ', #Q, ' + type + ')' }],
      }).xml.replace('>' + type + '</TemplateValue>', '>' + spelling + '</TemplateValue>');
      return runProject('suite.json', { candidate: { documents: [{ name: 'Line.xml', xml }] },
        manifest: { strictSymbols: true, entry: 'Line', cases: [{ name: call, steps }] },
      }).cases[0];
    }
    function reject(...args) {
      invalid++;
      const result = run(...args);
      if (result.status === 'passed') accepted++;
      else if (result.status !== 'error') unchecked++;
      else assert.match(result.message, /invalid (ABS|LIMIT) arithmetic input|integer literal/);
    }
    function valid(...args) {
      controls++;
      if (run(...args).status !== 'passed') wrong++;
    }
    for (const [bits, names] of [[8, ['Byte', 'USInt', 'SInt']], [16, ['Word', 'UInt', 'Int']],
      [32, ['DWord', 'UDInt', 'DInt']], [64, ['LWord', 'ULInt', 'LInt']]]) {
      for (const type of names) {
        const signed = type === names.at(-1);
        const max = bits === 64 ? Number.MAX_SAFE_INTEGER : 2 ** (bits - Number(signed)) - 1;
        const min = signed ? (bits === 64 ? -max : -max - 1) : 0;
        // A valid scan must not exempt subsequent values or unused bounds.
        reject(type, 'ABS(#X', [step(1, 1), step(1.5, 1)]);
        reject(type, 'ABS(TRUE', [step(0, 1)]);
        reject(type, 'ABS(#X', [step(max + 1, 0)]);
        reject(type, 'LIMIT(0, #X, 3', [step(1, 1), step(1.5, 1)]);
        reject(type, 'LIMIT(#X, 2, 3', [step(1, 2), step(1.5, 2)]);
        reject(type, 'LIMIT(0, 1, #X', [step(1, 1), step(1.5, 1)]);
        reject(type, 'LIMIT(0, #X, 3', [step(max + 1, 3)]);
        reject(type, 'LIMIT(0, #X, 3', [step(min - 1, 0)]);
        reject(type, 'LIMIT(0, 2, T#3ms', [step(0, 2)]);
        valid(type, 'ABS(#X', [step(signed ? -max : max, max), step(1.5, max, false)]);
        valid(type, 'LIMIT(1, #X, 3', [step(min, 1), step(2, 2), step(max, 3), step(0.5, 3, false)]);
        valid(type, 'LIMIT(3, #X, 2', [step(2, 0)]);
        valid(type, 'LIMIT(2, #X, 2', [step(3, 2)]);
      }
    }
    // The instruction's explicit type controls operands even with a wider destination.
    reject('Int', 'LIMIT(0, #X, 1', [step(1.5, 1)], 'Real');
    reject('Int', 'ABS(#X', [step(1.5, 1.5)], 'Real', 'INT');
    reject('Int', 'LIMIT(0, #X, 3', [step(1.5, 1.5)], 'Real', 'int');
    for (const type of ['Real', 'LReal']) {
      valid(type, 'ABS(#X', [step(-1.5, 1.5)]);
      valid(type, 'LIMIT(0.0, #X, 3.0', [step(1.5, 1.5)]);
    }
  }
  assert.deepEqual({ invalid, controls, accepted, unchecked, wrong },
    { invalid: 222, controls: 104, accepted: 0, unchecked: 0, wrong: 0 });
}
if (require.main === module) test();
module.exports = test;
