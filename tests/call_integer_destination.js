'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

// A failed project case has no final snapshot. Inspect the caller directly:
// Q appears before B, and neither output should have been copied back.
function checkFrame(caller, callee, target, diagnostic) {
  const blocks = [readBlock(caller), callee];
  const program = buildProgram(blocks, 'Line');
  const symbols = createSymbols();
  for (const block of blocks) {
    const locals = membersOf(block.interface);
    program.blocks[block.block.name].resolveType = op => symbols.resolve(op, locals).type;
  }
  const sim = new Simulator(program, { entry: 'Line', strictProject: true });
  sim.setInput('#En', true);
  sim.setInput('#I', 1);
  sim.setInput('#A', 127);
  sim.setInput(target, 0);
  sim.scan();
  assert.equal(sim.get(target), 127);
  sim.setInput('#Q', false);
  sim.setInput('#A', 128);
  assert.throws(() => sim.scan(), { message: diagnostic });
  assert.equal(sim.get('#Q'), false);
  assert.equal(sim.get(target), 127);
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const frames = [];
  const boundaries = [-137, -128, 119, 128].flatMap(start => Array.from({ length: 9 }, (_, i) => start + i));
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    const name = type + '_Copy';
    const instance = type === 'FB' ? 'inst=#Unit, ' : '';
    const diagnostic = 'invalid CALL ' + name + '.B: expected writable integer in range at Line NW1';
    for (const section of ['Output', 'InOut']) {
      const pins = { Input: [{ name: 'A', type: 'Int' }], Output: [{ name: 'Q', type: 'Bool' }] };
      (pins[section] ??= []).push({ name: 'B', type: 'Int' });
      const xml = createBlockXml({ name, type, portalVersion, interface: pins,
        networks: [{ dsl: 'TRUE => MOVE(#A, #B)' }, { dsl: 'TRUE => COIL(#Q)' }],
      }).xml;
      const callee = readBlock(xml);
      const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
      for (const indexed of [false, true]) {
        const dest = indexed ? '#Dest[#I]' : '#Dest';
        const target = indexed ? '#Dest[1]' : '#Dest';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: {
            Input: [...pins.Input, { name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }],
            Output: [{ name: 'Q', type: 'Bool' }, { name: 'Dest', type: indexed ? 'Array[0..1] of SInt' : 'SInt' }],
          },
          networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'A=#A, Q=#Q, B=' + dest + ')' }],
        }, { callCatalog }).xml;
        frames.push([caller, callee, target, diagnostic]);
        const candidate = { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] };
        const run = (strictSymbols, cases) => runProject('suite.json', { candidate, manifest: { entry: 'Line', strictSymbols, cases } });
        const cases = [];
        for (const value of boundaries) for (const enabled of [true, false]) {
          const invalid = enabled && (value < -128 || value > 127);
          const expect = { '#Q': enabled };
          if (!invalid) {
            expect[target] = enabled ? value : 7;
            if (indexed) expect['#Dest[0]'] = 7;
          }
          // Reuse a successful plan, then vary the value and array index.
          // InOut reads element 0 before writing it on the first scan.
          const initial = { '#En': true, '#I': 0, '#A': 7, [target]: 7 };
          if (indexed) initial['#Dest[0]'] = 0;
          cases.push({ name: (invalid ? 'error/' : 'ok/') + value + '/' + enabled, steps: [
            { run: 1, set: initial, expect: { '#Q': true } },
            { run: 1, set: { '#En': enabled, '#I': 1, '#A': value, '#Q': false }, expect },
          ] });
        }
        const rows = run(true, cases).cases;
        assert.equal(rows.length, cases.length);
        for (const row of rows) {
          if (!row.name.startsWith('error/')) {
            assert.equal(row.status, 'passed', JSON.stringify(row));
            stats.controls++;
          } else if (row.status === 'passed') stats.missed++;
          else {
            assert.equal(row.status, 'error', row.message);
            assert.equal(row.message, diagnostic);
            stats.rejected++;
          }
        }
        assert.ok(run(false, [{ name: 'loose', steps: [{ run: 1, set: { '#En': true, '#I': 1, '#A': 128 },
          expect: { '#Q': true, [target]: 128 } }] }]).ok);
        stats.controls++;
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 288, missed: 0, controls: 880 });
  assert.equal(frames.length, 16);
  for (const frame of frames) checkFrame(...frame);
}
if (require.main === module) test();
module.exports = test;
