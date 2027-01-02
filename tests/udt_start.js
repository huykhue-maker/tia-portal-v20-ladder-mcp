'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, createDbXml } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const stats = { controls: 0, blocked: 0, accepted: 0 };
  for (const portalVersion of ['16', '20']) {
    const fields = (enabled, reset, limit) => [
      { name: 'Enabled', type: 'Bool', startValue: enabled },
      { name: 'Reset', type: 'Bool', startValue: reset },
      { name: 'Limit', type: 'Int', startValue: limit },
    ];
    const udt = createDbXml({ kind: 'UDT', name: 'Channel', portalVersion, members: fields(true, false, 17) });
    const db = createDbXml({ kind: 'GlobalDB', name: 'Config', portalVersion, members: [
      { name: 'Base', type: '"Channel"' },
      { name: 'Custom', type: '"Channel"', members: fields(false, true, 0) },
    ] });
    const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
      interface: { Output: [{ name: 'OK', type: 'Bool' }, { name: 'Count', type: 'Int' }] },
      networks: [
        { dsl: 'NO("Config".Base.Enabled) & NC("Config".Base.Reset) & NC("Config".Custom.Enabled) & NO("Config".Custom.Reset) => COIL(#OK)' },
        { dsl: 'MOVE("Config".Custom.Limit, #Count)' },
      ],
    }).xml;
    const defaults = { '"Config".Base.Enabled': true, '"Config".Base.Reset': false, '"Config".Base.Limit': 17,
      '"Config".Custom.Enabled': false, '"Config".Custom.Reset': true, '"Config".Custom.Limit': 0 };
    const init = { '"config".Base.Enabled': false, '"config".Base.Reset': true, '"config".Base.Limit': 0,
      '"config".Custom.Enabled': true, '"config".Custom.Reset': false, '"config".Custom.Limit': -4 };
    const cases = [
      { name: 'override', init, steps: [{ run: 1, expect: { ...init, '#OK': false, '#Count': -4 } }] },
      { name: 'defaults', steps: [{ run: 1, expect: { ...defaults, '#OK': true, '#Count': 0 } }] },
    ];
    for (const trace of [true, false]) {
      const run = source => runProject('suite.json', { trace,
        candidate: { documents: [{ name: 'Line.xml', xml }, { name: 'Config.xml', xml: db },
          { name: 'Channel.xml', xml: source }] },
        manifest: { entry: 'Line', strictSymbols: true, cases },
      });
      const result = run(udt);
      assert.equal(result.ok, true, result.cases.map(c => c.message).join(' '));
      stats.controls += result.cases.length;
      for (const [first, second] of [['TRUE', 'TRUE'], ['TRUE', 'FALSE'], ['FALSE', 'TRUE'], ['17', '0']]) {
        const original = '<StartValue>' + first + '</StartValue>';
        const changed = udt.replace(original, original + '<StartValue>' + second + '</StartValue>');
        assert.notEqual(changed, udt);
        try { assert.equal(run(changed).ok, true); stats.accepted++; }
        catch (err) { assert.match(err.message, /multiple StartValue/); stats.blocked++; }
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 8, blocked: 16, accepted: 0 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
