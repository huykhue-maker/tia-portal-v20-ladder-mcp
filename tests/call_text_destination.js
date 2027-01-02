'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

// A later bad B must prevent the entire call, including Q and instance creation.
function checkFrame(caller, callee, target, value, diagnostic) {
  const blocks = [readBlock(caller), callee];
  const program = buildProgram(blocks, 'Line');
  const symbols = createSymbols();
  for (const block of blocks) {
    const locals = membersOf(block.interface);
    program.blocks[block.block.name].resolveType = op => symbols.resolve(op, locals).type;
  }
  const sim = new Simulator(program, { entry: 'Line', strictProject: true });
  sim.setInput('#En', false);
  sim.setInput('#I', 1);
  sim.setInput('#A', value);
  sim.setInput('#Q', false);
  sim.setInput(target, 'Z');
  sim.scan();
  sim.setInput('#En', true);
  assert.throws(() => sim.scan(), { message: diagnostic });
  assert.equal(sim.executedBlocks.has(callee.block.name), false);
  assert.equal(sim.root.inst.size, 0);
  assert.equal(sim.get('#Q'), false);
  assert.equal(sim.get(target), 'Z');
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const frames = [];
  const numbers = Array.from({ length: 9 }, (_, i) => i);
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    const name = type + '_Copy';
    const instance = type === 'FB' ? 'inst=#Unit, ' : '';
    for (const section of ['Output', 'InOut']) for (const source of ['Bool', 'Int', 'Time']) {
      const values = source === 'Bool' ? [false, true] : numbers;
      const pins = { Input: [{ name: 'A', type: source }], Output: [{ name: 'Q', type: 'Bool' }] };
      (pins[section] ??= []).push({ name: 'B', type: source });
      const xml = createBlockXml({ name, type, portalVersion, interface: pins,
        networks: [{ dsl: 'TRUE => MOVE(#A, #B)' }, { dsl: 'TRUE => COIL(#Q)' }],
      }).xml;
      const callee = readBlock(xml);
      const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
      const diagnostic = 'invalid CALL ' + name + '.B: expected ' + (section === 'Output' ? 'writable ' : '') + source;
      for (const indexed of [false, true]) for (const element of [source, 'String[8]', 'String', 'WString', 'Char', 'WChar']) {
        const dest = indexed ? '#Dest[#I]' : '#Dest';
        const target = indexed ? '#Dest[1]' : '#Dest';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: {
            Input: [...pins.Input, { name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }],
            Output: [{ name: 'Q', type: 'Bool' }, { name: 'Dest', type: (indexed ? 'Array[0..1] of ' : '') + element }],
          },
          networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'A=#A, Q=#Q, B=' + dest + ')' }],
        }, { callCatalog }).xml;
        if (element === 'String[8]') frames.push([caller, callee, target, values[1], diagnostic]);
        const candidate = { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] };
        const run = (strictSymbols, cases) => runProject('suite.json', { candidate, manifest: { entry: 'Line', strictSymbols, cases } });
        const cases = [];
        for (const value of values) for (const enabled of [true, false]) {
          const initial = element === source ? values[0] : 'Z';
          const set = { '#En': enabled, '#I': 1, '#A': value, '#Q': false, [target]: initial };
          const expect = { '#Q': enabled };
          // Only observe Q on a mismatch. A downstream assertion must not hide a missed error.
          const invalid = enabled && element !== source;
          if (!invalid) expect[target] = enabled ? value : initial;
          cases.push({ name: (invalid ? 'error/' : 'ok/') + cases.length, steps: [{ run: 1, set, expect }] });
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
        const loose = [{ name: 'loose', steps: [{ run: 1, set: { '#En': true, '#I': 1, '#A': values[1] },
          expect: { '#Q': true, [target]: values[1] } }] }];
        assert.ok(run(false, loose).ok);
        stats.controls++;
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 1600, missed: 0, controls: 2528 });
  assert.equal(frames.length, 48);
  for (const frame of frames) checkFrame(...frame);
}
if (require.main === module) test();
module.exports = test;
