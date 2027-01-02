'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

// Q precedes the bad destination in CALL. Neither may change on failure.
function checkFrame(caller, callee, target) {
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
  sim.setInput('#A', '001');
  sim.setInput('#Q', false);
  sim.setInput(target, 42);
  assert.throws(() => sim.scan(), /invalid CALL (FC|FB)_Copy\.B: expected writable String/);
  assert.equal(sim.get('#Q'), false);
  assert.equal(sim.get(target), 42);
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const frames = [];
  const targets = { Bool: false, Int: 42, Time: 10, Char: 'Z', WChar: 'Z', WString: 'Z', String: 'Z', 'String[8]': 'Z' };
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    for (const section of ['Output', 'InOut']) for (const text of ['String[8]', 'String']) {
      const name = type + '_Copy';
      const pins = { Input: [{ name: 'A', type: text }], Output: [{ name: 'Q', type: 'Bool' }] };
      (pins[section] ??= []).push({ name: 'B', type: text });
      const xml = createBlockXml({ name, type, portalVersion, interface: pins,
        networks: [{ dsl: 'TRUE => MOVE(#A, #B)' }, { dsl: 'TRUE => COIL(#Q)' }],
      }).xml;
      const callee = readBlock(xml);
      const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
      const instance = type === 'FB' ? 'inst=#Unit, ' : '';
      for (const indexed of [false, true]) for (const [element, initial] of Object.entries(targets)) {
        const dest = indexed ? '#Dest[#I]' : '#Dest';
        const target = indexed ? '#Dest[1]' : '#Dest';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: {
            Input: [...pins.Input, { name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }],
            Output: [{ name: 'Q', type: 'Bool' }, { name: 'Dest', type: (indexed ? 'Array[0..1] of ' : '') + element }],
          },
          networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'A=#A, Q=#Q, B=' + dest + ')' }],
        }, { callCatalog }).xml;
        if (element === 'Int') frames.push([caller, callee, target]);
        const candidate = { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] };
        const compatible = element === 'String' || element === 'String[8]';
        const cases = [];
        for (let n = 0; n <= 8; n++) for (const enabled of [true, false]) {
          const value = 'A'.repeat(n);
          const set = { '#En': enabled, '#I': 1, '#A': value, '#Q': false, [target]: initial };
          const expect = { '#Q': enabled };
          // Observe only Q on bad calls so a later assertion cannot mask a missed error.
          if (!enabled || compatible) expect[target] = enabled ? value : initial;
          cases.push({ name: (enabled && !compatible ? 'error/' : 'ok/') + n + enabled, steps: [{ run: 1, set, expect }] });
        }
        const rows = runProject('suite.json', { candidate, manifest: { entry: 'Line', strictSymbols: true, cases } }).cases;
        assert.equal(rows.length, cases.length);
        for (const row of rows) {
          if (row.name.startsWith('error/')) {
            if (row.status === 'passed') stats.missed++;
            else {
              assert.equal(row.status, 'error', row.message);
              assert.ok(row.message.includes('invalid CALL ' + name + '.B: expected writable String'), row.message);
              stats.rejected++;
            }
          } else {
            assert.equal(row.status, 'passed', JSON.stringify(row));
            stats.controls++;
          }
        }
        const loose = [{ name: 'loose', steps: [{ run: 1, set: { '#En': true, '#I': 1, '#A': 'ABC' },
          expect: { '#Q': true, [target]: 'ABC' } }] }];
        assert.ok(runProject('suite.json', { candidate, manifest: { entry: 'Line', strictSymbols: false, cases: loose } }).ok);
        stats.controls++;
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 1728, missed: 0, controls: 3136 });
  assert.equal(frames.length, 32);
  for (const frame of frames) checkFrame(...frame);
}
if (require.main === module) test();
module.exports = test;
