'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

// Error reports omit final values. Inspect the caller after the failed scan.
function checkNoPartialWrite(caller, child) {
  const blocks = [readBlock(caller), readBlock(child)];
  const program = buildProgram(blocks, 'Line');
  const symbols = createSymbols();
  for (const block of blocks) {
    const locals = membersOf(block.interface);
    program.blocks[block.block.name].resolveType = op => symbols.resolve(op, locals).type;
  }
  const sim = new Simulator(program, { entry: 'Line', strictProject: true });
  sim.setInput('#En', true);
  sim.setInput('#A', 'AB');
  sim.setInput('#Dest', 'Z');
  sim.setInput('#Q', false);
  assert.throws(() => sim.scan(), /invalid CALL (FC|FB)_Copy\.B: String capacity exceeded/);
  assert.equal(sim.get('#Q'), false);
  assert.equal(sim.get('#Dest'), 'Z');
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const frameChecks = [];
  const mixed = Array.from('😀Áe\u0301 010');
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    for (const section of ['Output', 'InOut']) {
      const name = type + '_Copy';
      const pins = { Input: [{ name: 'A', type: 'String[8]' }], Output: [{ name: 'Q', type: 'Bool' }] };
      (pins[section] ??= []).push({ name: 'B', type: 'String[8]' });
      const xml = createBlockXml({ name, type, portalVersion, interface: pins,
        networks: [{ dsl: 'TRUE => MOVE(#A, #B)' }, { dsl: 'TRUE => COIL(#Q)' }],
      }).xml;
      const callCatalog = { [name]: callEntryFromInterface(type, readBlock(xml).interface) };
      const instance = type === 'FB' ? 'inst=#Unit, ' : '';
      function check(limit, indexed, strictSymbols = true) {
        const dest = indexed ? '#Dest[#I]' : '#Dest';
        const target = indexed ? '#Dest[1]' : '#Dest';
        const element = Number.isFinite(limit) ? 'String[' + limit + ']' : 'String';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: {
            Input: [...pins.Input, { name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }],
            Output: [{ name: 'Q', type: 'Bool' }, { name: 'Dest', type: (indexed ? 'Array[0..1] of ' : '') + element }],
          },
          networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'A=#A, Q=#Q, B=' + dest + ')' }],
        }, { callCatalog }).xml;
        if (strictSymbols && limit === 1 && !indexed) frameChecks.push([caller, xml]);
        const cases = [];
        for (let length = 0; length <= 8; length++) {
          for (const value of ['A'.repeat(length), mixed.slice(0, length).join('')]) {
            for (const enabled of [true, false]) {
              const invalid = strictSymbols && enabled && length > limit;
              // A failing transfer must be caught even if only Q is observed.
              const expect = { '#Q': enabled };
              if (!invalid) {
                expect[target] = enabled ? value : 'Z';
                if (indexed) expect['#Dest[0]'] = 'Z';
              }
              cases.push({ name: (invalid ? 'error/' : 'passed/') + cases.length, steps: [
                { run: 1, set: { '#En': true, '#A': 'Z', '#I': 0, [target]: 'Z' }, expect: { '#Q': true } },
                { run: 1, set: { '#En': enabled, '#A': value, '#Q': false, '#I': 1 }, expect },
              ] });
            }
          }
        }
        const rows = runProject('suite.json', {
          candidate: { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] },
          manifest: { strictSymbols, entry: 'Line', cases },
        }).cases;
        assert.equal(rows.length, cases.length);
        for (const row of rows) {
          if (row.name.startsWith('error/')) {
            if (row.status === 'passed') stats.missed++;
            else {
              assert.equal(row.status, 'error', row.message);
              assert.ok(row.message.includes('invalid CALL ' + name + '.B: String capacity exceeded (' + limit + ')'), row.message);
              stats.rejected++;
            }
          } else {
            assert.equal(row.status, 'passed', JSON.stringify(row));
            stats.controls++;
          }
        }
      }
      for (const indexed of [false, true]) {
        for (let n = 1; n <= 8; n++) check(n, indexed);
        check(Infinity, indexed);
        check(1, indexed, false);
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 896, missed: 0, controls: 4864 });
  assert.equal(frameChecks.length, 8);
  for (const [caller, xml] of frameChecks) checkNoPartialWrite(caller, xml);
}
if (require.main === module) test();
module.exports = test;
