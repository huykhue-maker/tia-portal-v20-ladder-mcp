'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

function checkFrame(caller, callee, source) {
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
  sim.setInput('#Q', false);
  sim.setInput(source, '001');
  sim.scan();
  sim.setInput('#En', true);
  assert.throws(() => sim.scan(), /invalid CALL (FC|FB)_Read\.A: expected Int$/);
  assert.equal(sim.executedBlocks.has(callee.block.name), false);
  assert.equal(sim.root.inst.size, 0);
  assert.equal(sim.get('#Q'), false);
  assert.equal(sim.get(source), '001');
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const frames = [];
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    const name = type + '_Read';
    const instance = type === 'FB' ? 'inst=#Unit, ' : '';
    for (const section of ['Input', 'InOut']) for (const target of ['Bool', 'Int', 'Time', 'Char', 'WChar', 'WString', 'String', 'String[8]']) {
      const xml = createBlockXml({ name, type, portalVersion,
        interface: { [section]: [{ name: 'A', type: target }], Output: [{ name: 'Q', type: 'Bool' }] },
        // Never consume A. A bad binding must fail at the CALL itself.
        networks: [{ dsl: 'TRUE => COIL(#Q)' }],
      }).xml;
      const callee = readBlock(xml);
      const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
      for (const indexed of [false, true]) for (const text of ['String', 'String[8]']) {
        const operand = indexed ? '#A[#I]' : '#A';
        const source = indexed ? '#A[1]' : '#A';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: { Input: [{ name: 'A', type: (indexed ? 'Array[0..1] of ' : '') + text },
            { name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }], Output: [{ name: 'Q', type: 'Bool' }] },
          networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'A=' + operand + ', Q=#Q)' }],
        }, { callCatalog }).xml;
        if (target === 'Int') frames.push([caller, callee, source]);
        const candidate = { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] };
        const run = (strictSymbols, cases) => runProject('suite.json', { candidate, manifest: { entry: 'Line', strictSymbols, cases } });
        const compatible = target === 'String' || target === 'String[8]';
        const cases = [];
        for (let n = 0; n <= 8; n++) for (const enabled of [true, false]) {
          const set = { '#En': enabled, '#I': 1, '#Q': false, [source]: 'A'.repeat(n) };
          const expect = { '#Q': enabled };
          if (!enabled || compatible) expect[source] = set[source];
          cases.push({ name: (enabled && !compatible ? 'error/' : 'ok/') + n + enabled, steps: [{ run: 1, set, expect }] });
        }
        const rows = run(true, cases).cases;
        assert.equal(rows.length, cases.length);
        for (const row of rows) {
          if (row.name.startsWith('error/')) {
            if (row.status === 'passed') stats.missed++;
            else {
              assert.equal(row.status, 'error', row.message);
              // Existing InOut text destinations retain their write-back diagnostic.
              const writable = section === 'InOut' && ['Char', 'WChar', 'WString'].includes(target);
              assert.ok(row.message.endsWith('invalid CALL ' + name + '.A: expected ' + (writable ? 'writable ' : '') + target), row.message);
              stats.rejected++;
            }
          } else {
            assert.equal(row.status, 'passed', JSON.stringify(row));
            stats.controls++;
          }
        }
        assert.ok(run(false, [{ name: 'loose', steps: [{ run: 1, set: { '#En': true, '#I': 1, [source]: 'ABC' },
          expect: { '#Q': true } }] }]).ok);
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
