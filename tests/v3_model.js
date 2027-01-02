'use strict';
// In-memory XML from the same schema for both profiles. The oracle is the
// two-bit truth table (previous RLO, current RLO), independent of the engine.
const assert = require('node:assert/strict');
const path = require('node:path');
const root = require.main === module && process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '..');
const { createBlockXml, createDbXml } = require(path.join(root, 'server/ladder/block'));
const { callEntryFromInterface } = require(path.join(root, 'server/ladder/learn'));
const { runProject } = require(path.join(root, 'server/ladder/project'));

const bool = name => ({ name, type: 'Bool' });
const word = name => ({ name, type: 'Word' });
const networks = (...rows) => rows.map(dsl => ({ dsl }));
const entry = 'FB_Line';

function fixture(portalVersion) {
  const channel = {
    Input: [bool('Signal')],
    Output: [bool('Pulse'), word('Copy')],
    Static: [{ ...word('Packed'), startValue: 0xA558 }],
  };
  const child = createBlockXml({
    type: 'FB', name: 'FB_Channel', portalVersion, interface: channel,
    networks: networks('NO(#Signal) & RTRIG(#Packed.%X3) => COIL(#Pulse)', 'MOVE(#Packed, #Copy)'),
  }).xml;
  const parent = createBlockXml({
    type: 'FB', name: entry, portalVersion,
    interface: {
      Input: [bool('A'), bool('B')],
      Output: ['Rise', 'Fall', 'PulseA', 'PulseB'].map(bool).concat(word('WordA'), word('WordB')),
    },
    networks: networks(
      'NO(#A) & RTRIG("DB_Edges".Rising) => COIL(#Rise)',
      'NO(#B) & FTRIG("DB_Edges".Sensor.Falling) => COIL(#Fall)',
      'CALL("FB_Channel", inst=#First, Signal=#A, Pulse=#PulseA, Copy=#WordA)',
      'CALL("FB_Channel", inst=#Second, Signal=#B, Pulse=#PulseB, Copy=#WordB)',
    ),
  }, { callCatalog: { FB_Channel: callEntryFromInterface('FB', channel) } }).xml;
  const udt = createDbXml({ kind: 'UDT', name: 'UDT_Sensor', portalVersion,
    members: [{ ...bool('Falling'), startValue: true }] });
  const db = createDbXml({ kind: 'GlobalDB', name: 'DB_Edges', portalVersion,
    members: [{ ...bool('Rising'), startValue: true }, { name: 'Sensor', type: '"UDT_Sensor"' }] });
  return { documents: Object.entries({ parent, child, db, udt }).map(([key, xml]) => ({ name: key + '.xml', xml })) };
}

function edgeCase(pattern, override) {
  // Two independent channels start with bit 3 set. The two DB edge memories
  // default to TRUE as well, but scenario initialization may override them.
  const rising = '"db_edges".Rising', falling = '"DB_Edges".Sensor.Falling';
  const init = override ? { [rising]: false, [falling]: false } : {};
  let prevA = true, prevB = true;
  const steps = [...pattern].map((digit, i) => {
    const a = Boolean(digit & 1), b = Boolean(digit & 2);
    const expect = {
      '#Rise': a && !(i === 0 && override ? false : prevA),
      '#Fall': !b && (i === 0 && override ? false : prevB),
      [rising]: a, [falling]: b,
      '#PulseA': a && !prevA, '#PulseB': b && !prevB,
      '#WordA': a ? 0xA558 : 0xA550, '#WordB': b ? 0xA558 : 0xA550,
    };
    prevA = a;
    prevB = b;
    return { set: { '#A': a, '#B': b }, run: 1, expect };
  });
  return { name: pattern + (override ? '-override' : '-defaults'), init, steps };
}

function testEdges() {
  // All ordered pairs of two-channel input states, including stable levels.
  const cases = [];
  for (let i = 0; i < 16; i++) {
    const pattern = i.toString(4).padStart(2, '0');
    cases.push(edgeCase(pattern, false), edgeCase(pattern, true));
  }
  const failures = [];
  for (const version of ['16', '20']) {
    const report = runProject('suite.json', {
      manifest: { strictSymbols: true, entry, cases }, candidate: fixture(version), trace: false,
    });
    assert.equal(report.analysis.summary.error, 0);
    assert.equal(report.cases.length, 32);
    for (const test of report.cases) {
      assert(test.result, test.message);
      assert.equal(test.result.expects.length, 16);
      assert.deepEqual(test.result.warnings, []);
      assert.deepEqual(test.result.skipped, []);
      for (const check of test.result.expects) {
        if (!check.ok) failures.push({ version, name: test.name, ...check });
      }
    }
  }
  const counts = {};
  for (const { key } of failures) counts[key] = (counts[key] || 0) + 1;
  assert.equal(failures.length, 0, 'RLO memory failures: ' + JSON.stringify(counts) + ', first: ' + JSON.stringify(failures[0]));
}

if (require.main === module) {
  testEdges();
  console.log('RLO memory: 64 synthetic cases, 128 scans, 1024 assertions passed (V16 + V20 XML).');
}
module.exports = testEdges;
