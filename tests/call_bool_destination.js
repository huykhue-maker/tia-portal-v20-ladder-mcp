'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

function project(portalVersion, type, destination, operand, assign = true) {
  const name = type + '_Copy';
  const networks = [{ dsl: 'TRUE => COIL(#Q)' }];
  if (assign) networks.push({ dsl: 'TRUE => COIL(#B)' });
  const xml = createBlockXml({ name, type, portalVersion,
    interface: { Output: [{ name: 'Q', type: 'Bool' }, { name: 'B', type: 'Bool' }] }, networks }).xml;
  const callee = readBlock(xml);
  const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
  const instance = type === 'FB' ? 'inst=#Unit, ' : '';
  const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
    interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }],
      Output: [{ name: 'Q', type: 'Bool' }, { name: 'Dest', type: destination }] },
    networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'Q=#Q, B=' + operand + ')' }],
  }, { callCatalog }).xml;
  const candidate = { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] };
  const run = (cases, strictSymbols = true) => runProject('suite.json', {
    candidate, manifest: { entry: 'Line', strictSymbols, cases },
  }).cases;
  function simulator() {
    const blocks = [readBlock(caller), callee];
    const program = buildProgram(blocks, 'Line');
    const symbols = createSymbols();
    for (const block of blocks) {
      const locals = membersOf(block.interface);
      program.blocks[block.block.name].resolveType = op => symbols.resolve(op, locals).type;
    }
    return new Simulator(program, { entry: 'Line', strictProject: true });
  }
  return { run, simulator, diagnostic: 'invalid CALL ' + name + '.B at Line NW1: expected ' };
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const ints = Array.from({ length: 21 }, (_, i) => i - 10);
  const frames = [];
  for (const version of ['16', '20']) for (const type of ['FC', 'FB']) {
    for (const indexed of [false, true]) for (const kind of ['Int', 'Bool']) {
      const target = indexed ? '#Dest[1]' : '#Dest';
      const { run, simulator, diagnostic } = project(version, type, (indexed ? 'Array[0..1] of ' : '') + kind,
        indexed ? '#Dest[#I]' : '#Dest');
      const cases = [];
      for (const value of kind === 'Int' ? ints : [false, true, undefined]) for (const enabled of [true, false]) {
        const set = { '#En': enabled, '#I': 1, '#Q': false };
        if (value !== undefined) set[target] = value;
        const invalid = enabled && kind === 'Int';
        const expect = { '#Q': enabled };
        if (!invalid && (enabled || value !== undefined)) expect[target] = enabled ? true : value;
        cases.push({ name: (invalid ? 'error/' : 'ok/') + value + '/' + enabled, steps: [{ run: 1, set, expect }] });
      }
      const rows = run(cases);
      assert.equal(rows.length, cases.length);
      for (const row of rows) {
        if (!row.name.startsWith('error/')) {
          assert.equal(row.status, 'passed', JSON.stringify(row));
          stats.controls++;
        } else if (row.status === 'passed') stats.missed++;
        else {
          assert.equal(row.status, 'error', row.message);
          assert.equal(row.message, diagnostic + 'writable Bool');
          stats.rejected++;
        }
      }
      if (kind === 'Int') {
        assert.equal(run([cases[0]], false)[0].status, 'passed');
        stats.controls++;
        frames.push(() => {
          const sim = simulator();
          sim.setInput('#I', 1);
          sim.setInput(target, 42);
          sim.setInput('#Q', false);
          sim.setInput('#En', true);
          assert.throws(() => sim.scan(), { message: diagnostic + 'writable Bool' });
          assert.equal(sim.get('#Q'), false);
          assert.equal(sim.get(target), 42);
        });
      }
    }
    for (const literal of ['TRUE', 'FALSE', '0']) {
      const { run, diagnostic } = project(version, type, 'Bool', literal);
      const [row] = run([{ name: literal, steps: [{ run: 1, set: { '#En': true }, expect: { '#Q': true } }] }]);
      assert.equal(row.status, 'error');
      assert.equal(row.message, diagnostic + 'writable Bool');
    }
    frames.push(() => {
      // A cached CALL must check the backing word for each selected element.
      const { simulator, diagnostic } = project(version, type, 'Array[0..1] of Word', '#Dest[#I].%X2');
      const sim = simulator();
      sim.setInput('#En', true);
      sim.setInput('#I', 0);
      sim.setInput('#Dest[0]', 3);
      sim.scan();
      assert.equal(sim.get('#Dest[0]'), 7);
      sim.setInput('#I', 1);
      sim.setInput('#Q', false);
      assert.throws(() => sim.scan(), { message: diagnostic + 'an initialized Bool' });
      assert.equal(sim.get('#Q'), false);
      assert.equal(sim.get('#Dest[1]'), undefined);
      sim.setInput('#Dest[1]', 8);
      sim.scan();
      assert.equal(sim.get('#Dest[1]'), 12);
      assert.equal(sim.get('#Q'), true);
    });
    frames.push(() => {
      const { simulator, diagnostic } = project(version, type, 'Bool', '#Dest', false);
      const sim = simulator();
      sim.setInput('#En', true);
      sim.setInput('#Dest', true);
      sim.setInput('#Q', false);
      assert.throws(() => sim.scan(), { message: diagnostic + 'an initialized Bool result' });
      assert.equal(sim.get('#Q'), false);
      assert.equal(sim.get('#Dest'), true);
    });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 168, missed: 0, controls: 224 });
  assert.equal(frames.length, 16);
  for (const check of frames) check();
}
if (require.main === module) test();
module.exports = test;
