'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

function test(root = path.resolve(__dirname, '..')) {
  const { createBlockXml } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const stats = { signed: 0, unsigned: 0, failed: 0 };
  for (const portalVersion of ['16', '20']) {
    for (const [width, signedType] of [[8, 'SInt'], [16, 'Int'], [32, 'DInt']]) {
      for (const signed of [true, false]) {
        const type = signed ? signedType : 'U' + signedType;
        const sign = 2 ** (width - 1);
        const full = signed ? -1 : 2 ** width - 1;
        const high = signed ? -sign : sign;
        const check = (slice, inputType, rows) => {
          const dsl = inputType === 'Bool' ? 'NO(#Value) => COIL(#Packed.%' + slice + ')' :
            'MOVE(#Value, #Packed.%' + slice + ')';
          const xml = createBlockXml({ name: 'Line', type: 'FB', portalVersion,
            interface: { Input: [{ name: 'Value', type: inputType }], Output: [{ name: 'Packed', type }] },
            networks: [{ dsl }],
          }).xml;
          const result = runProject('suite.json', {
            candidate: { documents: [{ name: 'Line.xml', xml }] },
            manifest: { entry: 'Line', strictSymbols: true,
              cases: rows.map(([initial, value, expected], i) => ({
                name: type + '.' + slice + ' case ' + i,
                steps: [{ run: 1, set: { '#Packed': initial, '#Value': value }, expect: { '#Packed': expected } }],
              })),
            },
          });
          assert.equal(result.cases.length, rows.length);
          for (const [i, c] of result.cases.entries()) {
            if (c.status === 'passed') {
              assert.equal(c.result.final['#Packed'], rows[i][2]);
              stats[signed ? 'signed' : 'unsigned']++;
            } else {
              assert.equal(c.status, 'failed');
              stats.failed++;
              if (require.main === module) console.log(c.name, c.result.final['#Packed']);
            }
          }
          if (!result.ok) assert.ok(result.cases.some(c => c.status === 'failed'));
        };
        check('X' + (width - 1), 'Bool', [[1, true, high + 1], [full, false, sign - 1]]);
        check('X0', 'Bool', [[full, false, full - 1], [high, true, high + 1]]);
        for (const [bits, kind, inputType] of [[8, 'B', 'Byte'], [16, 'W', 'Word'], [32, 'D', 'DWord']]) {
          if (bits > width) continue;
          const remaining = 2 ** (width - bits) - 1;
          check(kind + (width / bits - 1), inputType, [[0, 2 ** (bits - 1), high], [full, 0, remaining]]);
        }
      }
    }
  }
  if (require.main === module) console.log(stats);
  assert.deepEqual(stats, { signed: 48, unsigned: 48, failed: 0 });
}
if (require.main === module) test(process.argv[2] && path.resolve(process.argv[2]));
module.exports = test;
