'use strict';
const assert = require('node:assert/strict');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { callEntryFromInterface } = require('../server/ladder/learn');
const { runProject } = require('../server/ladder/project');

function test() {
  const flag = { name: 'Flag', type: 'Bool' };
  for (const portalVersion of ['16', '20']) for (const type of ['FC', 'FB']) {
    const toggle = createBlockXml({ name: 'Toggle', type, portalVersion,
      interface: { InOut: [flag] }, networks: [{ dsl: 'NC(#Flag) => COIL(#Flag)' }],
    }).xml;
    const callCatalog = { Toggle: callEntryFromInterface(type, readBlock(toggle).interface) };
    const call = { dsl: 'CALL("Toggle", ' + (type === 'FB' ? 'inst=#Unit, ' : '') + 'Flag=#Value)' };
    const caller = createBlockXml({ name: 'Pair', type: 'FB', portalVersion,
      interface: { Output: ['Value', 'Between'].map(name => ({ name, type: 'Bool' })) },
      networks: [call, { dsl: 'NO(#Value) => COIL(#Between)' }, call],
    }, { callCatalog }).xml;
    const run = xml => runProject('suite.json', {
      candidate: { documents: [{ name: 'Pair.xml', xml }, { name: 'Toggle.xml', xml: toggle }] },
      manifest: { entry: 'Pair', strictSymbols: true, cases: [{ name: 'two writes',
        steps: [false, true].map(value => ({ run: 1, set: { '#Value': value },
          expect: { '#Between': !value, '#Value': value } })),
      }] },
    });
    assert.equal(run(caller).ok, true);
    const index = caller.lastIndexOf('Section="InOut"');
    assert.ok(index > 0);
    for (const section of ['Input', 'Output', 'Return']) {
      const altered = caller.slice(0, index) + caller.slice(index).replace('Section="InOut"', 'Section="' + section + '"');
      assert.throws(() => run(altered), /Pair NW3: CALL Toggle.Flag declares .*expected InOut/);
    }
  }
}
if (require.main === module) test();
module.exports = test;
