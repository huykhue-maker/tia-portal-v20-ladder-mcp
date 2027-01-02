'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

function project(portalVersion, type, real, destination, operand, section = 'Output', assign = true) {
  const name = type + '_Copy';
  const iface = { Input: [{ name: 'A', type: real }], Output: [{ name: 'Q', type: 'Bool' }] };
  (iface[section] ||= []).push({ name: 'B', type: real });
  const networks = [{ dsl: 'TRUE => COIL(#Q)' }];
  if (assign) networks.push({ dsl: 'TRUE => MOVE(#A, #B)' });
  const xml = createBlockXml({ name, type, portalVersion, interface: iface, networks }).xml;
  const callee = readBlock(xml);
  const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
  const instance = type === 'FB' ? 'inst=#Unit, ' : '';
  const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
    interface: { Input: [{ name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }, { name: 'A', type: real }],
      Output: [{ name: 'Q', type: 'Bool' }, { name: 'Dest', type: destination }] },
    networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'A=#A, Q=#Q, B=' + operand + ')' }],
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
  return { run, simulator, diagnostic: 'invalid CALL ' + name + '.B at Line NW1: expected writable Real or LReal' };
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const ints = Array.from({ length: 21 }, (_, i) => i - 10);
  const frames = [];
  for (const version of ['16', '20']) for (const type of ['FC', 'FB']) for (const real of ['Real', 'LReal']) {
    for (const indexed of [false, true]) for (const kind of ['Int', 'Real', 'LReal']) {
      const target = indexed ? '#Dest[1]' : '#Dest';
      const { run, simulator, diagnostic } = project(version, type, real, (indexed ? 'Array[0..1] of ' : '') + kind,
        indexed ? '#Dest[#I]' : '#Dest');
      const cases = [];
      for (const value of kind === 'Int' ? ints : [0, 2.75, undefined]) for (const enabled of [true, false]) {
        const set = { '#En': enabled, '#A': 1.5, '#I': 1, '#Q': false };
        if (value !== undefined) set[target] = value;
        const invalid = enabled && kind === 'Int';
        const expect = { '#Q': enabled };
        if (!invalid && (enabled || value !== undefined)) expect[target] = enabled ? 1.5 : value;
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
          assert.equal(row.message, diagnostic);
          stats.rejected++;
        }
      }
      if (kind === 'Int') {
        assert.equal(run([cases[0]], false)[0].status, 'passed');
        stats.controls++;
        frames.push(() => {
          // Even a whole result cannot be written to an Int. Q must not leak through first.
          const sim = simulator();
          sim.setInput('#I', 1);
          sim.setInput('#A', 1);
          sim.setInput(target, 42);
          sim.setInput('#Q', false);
          sim.setInput('#En', true);
          assert.throws(() => sim.scan(), { message: diagnostic });
          assert.equal(sim.get('#Q'), false);
          assert.equal(sim.get(target), 42);
        });
      }
    }
    for (const [kind, operand, section] of [['Int', '#Dest', 'InOut'], [real, '0', 'Output'], [real, 'TRUE', 'Output']]) {
      const { run, diagnostic } = project(version, type, real, kind, operand, section);
      const [row] = run([{ name: operand, steps: [{ set: { '#En': true, '#A': 1.5, '#Dest': 0 },
        run: 1, expect: { '#Q': true } }] }]);
      assert.equal(row.status, 'error');
      assert.equal(row.message, diagnostic);
    }
    const valid = project(version, type, real, real, '#Dest', 'InOut');
    const [row] = valid.run([{ name: 'InOut', steps: [{ set: { '#En': true, '#A': 1.5, '#Dest': 0 },
      run: 1, expect: { '#Q': true, '#Dest': 1.5 } }] }]);
    assert.equal(row.status, 'passed', row.message);
    frames.push(() => {
      const { simulator } = project(version, type, real, real, '#Dest', 'Output', false);
      const sim = simulator();
      sim.setInput('#A', 1.5);
      sim.setInput('#En', true);
      sim.setInput('#Q', false);
      sim.setInput('#Dest', 4.5);
      assert.throws(() => sim.scan(), /expected an initialized finite number/);
      assert.equal(sim.get('#Q'), false);
      assert.equal(sim.get('#Dest'), 4.5);
    });
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 336, missed: 0, controls: 544 });
  assert.equal(frames.length, 24);
  for (const check of frames) check();
}
if (require.main === module) test();
module.exports = test;
