'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

// A bad second pin must neither allocate a new instance nor change a retained one.
function checkFrame(caller, callee, source, diagnostic) {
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
  sim.setInput('#First', 7);
  sim.setInput(source, 128);
  sim.scan();
  sim.setInput('#En', true);
  assert.throws(() => sim.scan(), { message: diagnostic });
  assert.equal(sim.executedBlocks.has(callee.block.name), false);
  assert.equal(sim.root.inst.size, 0);
  assert.equal(sim.get('#Q'), false);
  assert.equal(sim.get(source), 128);
  sim.setInput(source, 127);
  sim.scan();
  assert.equal(sim.get('#Q'), true);
  if (callee.block.type === 'FB') {
    const child = sim.root.inst.get('#Unit');
    assert.equal(child.locals.get('#First'), 7);
    assert.equal(child.locals.get('#A'), 127);
    sim.setInput('#First', 9);
    sim.setInput(source, -129);
    sim.setInput('#Q', false);
    assert.throws(() => sim.scan(), { message: diagnostic });
    assert.equal(sim.get('#Q'), false);
    assert.equal(child.locals.get('#First'), 7);
    assert.equal(child.locals.get('#A'), 127);
  }
}

function checkOperands() {
  const pins = { Input: [{ name: 'A', type: 'SInt' }], Output: [{ name: 'Q', type: 'Bool' }] };
  const callCatalog = { Read: callEntryFromInterface('FC', pins) };
  const xml = createBlockXml({ name: 'Read', type: 'FC', interface: pins, networks: [{ dsl: 'TRUE => COIL(#Q)' }] }).xml;
  for (const [operand, type, value, valid] of [
    ['#A', 'Int', undefined, false], ['#A', 'Time', 1, false], ['#A', 'Real', 1, false],
    ['#A.%B1', 'Word', undefined, false], ['#A.%B1', 'Word', 0x7f00, true], ['#A.%B1', 'Word', 0x8000, false],
    ['16#7F', 'Int', 0, true], ['128', 'Int', 0, false], ['0.5', 'Int', 0, false],
  ]) {
    const caller = createBlockXml({ name: 'Line', type: 'FB',
      interface: { Input: [{ name: 'A', type }], Output: pins.Output },
      networks: [{ dsl: 'CALL("Read", A=' + operand + ', Q=#Q)' }],
    }, { callCatalog }).xml;
    const set = value === undefined ? {} : { '#A': value };
    const cases = [{ name: operand, steps: [{ run: 1, set, expect: { '#Q': true } }] }];
    const [row] = runProject('suite.json', {
      candidate: { documents: [{ name: 'Line.xml', xml: caller }, { name: 'Read.xml', xml }] },
      manifest: { entry: 'Line', strictSymbols: true, cases },
    }).cases;
    assert.equal(row.status, valid ? 'passed' : 'error', JSON.stringify(row));
    if (!valid) assert.equal(row.message, 'invalid CALL Read.A: expected SInt in range at Line NW1');
  }
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const frames = [];
  const boundaries = [-137, -128, 119, 128].flatMap(start => Array.from({ length: 9 }, (_, i) => start + i));
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    const name = type + '_Copy';
    const instance = type === 'FB' ? 'inst=#Unit, ' : '';
    const diagnostic = 'invalid CALL ' + name + '.A: expected SInt in range at Line NW1';
    for (const section of ['Input', 'InOut']) {
      const pins = { Input: [{ name: 'First', type: 'Int' }], Output: [{ name: 'Q', type: 'Bool' }] };
      (pins[section] ??= []).push({ name: 'A', type: 'SInt' });
      const xml = createBlockXml({ name, type, portalVersion, interface: pins,
        // Nothing in the callee reads A. Only the binding can reject it.
        networks: [{ dsl: 'TRUE => COIL(#Q)' }],
      }).xml;
      const callee = readBlock(xml);
      const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
      for (const indexed of [false, true]) {
        const operand = indexed ? '#A[#I]' : '#A';
        const source = indexed ? '#A[1]' : '#A';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: { Input: [{ name: 'First', type: 'Int' }, { name: 'A', type: indexed ? 'Array[0..1] of Int' : 'Int' },
            { name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }], Output: pins.Output },
          networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'First=#First, A=' + operand + ', Q=#Q)' }],
        }, { callCatalog }).xml;
        frames.push([caller, callee, source, diagnostic]);
        const candidate = { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] };
        const run = (strictSymbols, cases) => runProject('suite.json', { candidate, manifest: { entry: 'Line', strictSymbols, cases } });
        const cases = [];
        for (const value of boundaries) for (const enabled of [true, false]) {
          const invalid = enabled && (value < -128 || value > 127);
          const expect = { '#Q': enabled };
          if (!invalid) expect[source] = value;
          cases.push({ name: (invalid ? 'error/' : 'ok/') + value + '/' + enabled, steps: [
            { run: 1, set: { '#En': true, '#I': 0, '#First': 7, [indexed ? '#A[0]' : '#A']: 0 }, expect: { '#Q': true } },
            { run: 1, set: { '#En': enabled, '#I': 1, [source]: value, '#Q': false }, expect },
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
        assert.ok(run(false, [{ name: 'loose', steps: [{ run: 1, set: { '#En': true, '#I': 1, '#First': 7, [source]: 128 },
          expect: { '#Q': true, [source]: 128 } }] }]).ok);
        stats.controls++;
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 288, missed: 0, controls: 880 });
  assert.equal(frames.length, 16);
  for (const frame of frames) checkFrame(...frame);
  checkOperands();
}
if (require.main === module) test();
module.exports = test;
