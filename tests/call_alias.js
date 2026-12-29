'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, readBlock } = require(path.join(root, 'server/ladder/block'));
  const { callEntryFromInterface } = require(path.join(root, 'server/ladder/learn'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const stats = { controls: 0, blocked: 0, accepted: 0, matchedLeft: 0, matchedRight: 0, unknown: 0 };
  const bool = name => ({ name, type: 'Bool' });
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    for (const n of [0, 1, 2]) {
      const pins = ['Left', 'Right'].map(bool);
      const split = createBlockXml({ name: 'Split', type, portalVersion,
        interface: { Input: [bool('Sense')], Output: pins.slice(n), InOut: pins.slice(0, n) },
        networks: [{ dsl: 'NO(#Sense) => COIL(#Left)' }, { dsl: 'NC(#Sense) => COIL(#Right)' }],
      }).xml;
      const callCatalog = { Split: callEntryFromInterface(type, readBlock(split).interface) };
      const build = (right, input = 'Start', copies = 1) => {
        const dsl = 'CALL("Split", ' + (type === 'FB' ? 'inst=#Unit, ' : '') +
          'Sense=#' + input + ', Left=#Lamp, Right=#' + right + ')';
        return createBlockXml({ name: 'Line', type: 'FB', portalVersion,
          interface: { Input: [bool('Start')], Output: ['Lamp', 'Other'].map(bool) },
          networks: Array(copies).fill({ dsl }),
        }, { callCatalog }).xml;
      };
      for (const strictSymbols of [true, false]) {
        const run = (xml, winner) => runProject('suite.json', {
          candidate: { documents: [{ name: 'Line.xml', xml }, { name: 'Split.xml', xml: split }] },
          manifest: { entry: 'Line', strictSymbols, cases: [{ name: 'opposite outputs',
            steps: [true, false].map(v => ({ run: 1, set: { '#Start': v, '#Lamp': v, '#Other': v },
              expect: winner ? { '#Lamp': winner === 'Left' ? v : !v } : { '#Lamp': v, '#Other': !v } })),
          }] },
        });
        for (const xml of [build('Other'), build('Other', 'Lamp'), build('Other', 'Start', 2)]) {
          assert.equal(run(xml).ok, true);
          stats.controls++;
        }
        for (const target of ['Lamp', 'lAmP']) {
          const xml = build('Other').replace('<Component Name="Other"', '<Component Name="' + target + '"');
          const [a, b] = xml.match(/<Parameter Name="(?:Left|Right)"[^>]*\/>/g);
          const reversed = xml.replace(a, '@SWAP@').replace(b, a).replace('@SWAP@', b);
          assert.notEqual(xml, reversed);
          for (const source of [xml, reversed]) {
            try {
              const left = run(source, 'Left').ok;
              const right = run(source, 'Right').ok;
              assert.ok(!(left && right));
              if (left) stats.matchedLeft++;
              else if (right) stats.matchedRight++;
              stats.accepted++;
            } catch (err) {
              if (/Unknown local #lAmP/.test(err.message)) { stats.unknown++; continue; }
              assert.match(err.message, /overlapping CALL writes/);
              stats.blocked++;
            }
          }
        }
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { controls: 72, blocked: 96, accepted: 0, matchedLeft: 0, matchedRight: 0, unknown: 0 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
