'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');
const { Simulator, buildProgram } = require('../server/ladder/simulator');
const { createSymbols, membersOf } = require('../server/ladder/project_symbols');

function run(caller, name, xml, cases, strictSymbols = true) {
  return runProject('suite.json', {
    candidate: { documents: [{ name: 'Line.xml', xml: caller }, { name: name + '.xml', xml }] },
    manifest: { entry: 'Line', strictSymbols, cases },
  });
}

// An Int or unset Bool must fail without allocating a frame or copying back Q.
function checkFrame(caller, callee, source, diagnostic, compatible) {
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
  if (!compatible) sim.setInput(source, 1);
  sim.scan();
  sim.setInput('#En', true);
  assert.throws(() => sim.scan(), { message: diagnostic });
  assert.equal(sim.executedBlocks.has(callee.block.name), false);
  assert.equal(sim.root.inst.size, 0);
  assert.equal(sim.get('#Q'), false);
  assert.equal(sim.get(source), compatible ? undefined : 1);
  if (!compatible) return;
  sim.setInput(source, false);
  sim.scan();
  assert.equal(sim.get('#Q'), true);
  if (callee.block.type === 'FB') {
    const child = sim.root.inst.get('#Unit');
    sim.setInput('#First', 9);
    sim.setInput('#Q', false);
    if (source === '#A') sim.setInput(source, 2);
    else sim.setInput('#I', 0); // The new element is unset.
    assert.throws(() => sim.scan(), { message: diagnostic });
    assert.equal(sim.get('#Q'), false);
    assert.equal(child.locals.get('#First'), 7);
    assert.equal(child.locals.get('#A'), false);
  }
}

function checkOperands() {
  const pins = { Input: [{ name: 'A', type: 'Bool' }], Output: [{ name: 'Q', type: 'Bool' }] };
  const callCatalog = { Read: callEntryFromInterface('FC', pins) };
  const xml = createBlockXml({ name: 'Read', type: 'FC', interface: pins, networks: [{ dsl: 'NO(#A) => COIL(#Q)' }] }).xml;
  for (const [operand, type, value, expected] of [
    ['TRUE', 'Bool', false, true], ['FALSE', 'Bool', true, false], ['2', 'Int', 0, undefined],
    ['#A', 'Time', 1, undefined], ['#A', 'Real', 0, undefined],
    ['#A.%X2', 'Word', undefined, undefined], ['#A.%X2', 'Word', 4, true], ['#A.%X2', 'Word', 2, false],
    ['NO(#A)', 'Bool', true, true], ['NO(#A)', 'Int', 1, undefined],
  ]) {
    const caller = createBlockXml({ name: 'Line', type: 'FB',
      interface: { Input: [{ name: 'A', type }], Output: pins.Output },
      networks: [{ dsl: 'CALL("Read", A=' + operand + ', Q=#Q)' }],
    }, { callCatalog }).xml;
    const set = value === undefined ? {} : { '#A': value };
    const [row] = run(caller, 'Read', xml, [{ name: operand, steps: [{ run: 1, set, expect: { '#Q': expected ?? true } }] }]).cases;
    assert.equal(row.status, expected === undefined ? 'error' : 'passed', JSON.stringify(row));
    if (expected === undefined) assert.equal(row.message, 'invalid CALL Read.A at Line NW1: expected an initialized Bool');
  }
}

function test() {
  const stats = { rejected: 0, missed: 0, controls: 0 };
  const frames = [];
  const ints = Array.from({ length: 21 }, (_, i) => i - 10);
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    const name = type + '_Copy';
    const instance = type === 'FB' ? 'inst=#Unit, ' : '';
    const diagnostic = 'invalid CALL ' + name + '.A at Line NW1: expected an initialized Bool';
    for (const section of ['Input', 'InOut']) {
      const pins = { Input: [{ name: 'First', type: 'Int' }], Output: [{ name: 'Q', type: 'Bool' }] };
      (pins[section] ??= []).push({ name: 'A', type: 'Bool' });
      // Never read A in the callee. Only the binding can reject the argument.
      const xml = createBlockXml({ name, type, portalVersion, interface: pins, networks: [{ dsl: 'TRUE => COIL(#Q)' }] }).xml;
      const callee = readBlock(xml);
      const callCatalog = { [name]: callEntryFromInterface(type, callee.interface) };
      for (const indexed of [false, true]) for (const actual of ['Int', 'Bool']) {
        const operand = indexed ? '#A[#I]' : '#A';
        const source = indexed ? '#A[1]' : '#A';
        const caller = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: { Input: [{ name: 'First', type: 'Int' }, { name: 'A', type: (indexed ? 'Array[0..1] of ' : '') + actual },
            { name: 'En', type: 'Bool' }, { name: 'I', type: 'Int' }], Output: pins.Output },
          networks: [{ dsl: 'NO(#En) => CALL("' + name + '", ' + instance + 'First=#First, A=' + operand + ', Q=#Q)' }],
        }, { callCatalog }).xml;
        const compatible = actual === 'Bool';
        const cases = [];
        for (const value of compatible ? [false, true] : ints) for (const enabled of [true, false]) {
          const set = { '#En': enabled, '#First': 7, '#I': 1, '#Q': false, [source]: value };
          const expect = { '#Q': enabled };
          if (compatible || !enabled) expect[source] = value;
          cases.push({ name: (enabled && !compatible ? 'error/' : 'ok/') + value + '/' + enabled, steps: [{ run: 1, set, expect }] });
        }
        const rows = run(caller, name, xml, cases).cases;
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
        frames.push([caller, callee, source, diagnostic, compatible]);
        if (!compatible) {
          assert.ok(run(caller, name, xml, [cases[0]], false).ok);
          stats.controls++;
        }
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { rejected: 336, missed: 0, controls: 416 });
  assert.equal(frames.length, 32);
  for (const frame of frames) checkFrame(...frame);
  checkOperands();
}
if (require.main === module) test();
module.exports = test;
