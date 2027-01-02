// Reproduce a mixed export assessment using only a generated training block.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createBlockXml } = require('../../server/ladder/block');
const { inspect, format } = require('../../server/check-xml');

function demo() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xml-review-'));
  try {
    const xml = createBlockXml({ name: 'FB_Permit', type: 'FB', portalVersion: '20',
      interface: { Input: [{ name: 'Start', type: 'Bool' }], Output: [{ name: 'Ready', type: 'Bool' }] },
      networks: [{ dsl: 'NO(#Start) => COIL(#Ready)' }],
    }).xml;
    const add = (name, text) => fs.writeFileSync(path.join(tmp, name + '.xml'), text.replaceAll('FB_Permit', name));
    add('FB_Permit', xml);
    add('FB_MissingSource', xml.replace(/<NetworkSource>[\s\S]*?<\/NetworkSource>/, '<NetworkSource/>'));
    add('FB_OtherLanguage', xml.replaceAll('>LAD<', '>FBD<'));
    add('FB_UnknownPart', xml.replace('Name="Coil"', 'Name="UnknownAction"'));
    return { ...inspect(tmp), synthetic: true };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3 || !process.argv[2].endsWith('.html')) {
      throw Error('Usage: node examples/inspection/xml-review.js <new-report.html>');
    }
    fs.writeFileSync(process.argv[2], format(demo(), 'html'), { flag: 'wx' });
    console.log('Synthetic V20 exercise only. Three deliberately altered copies require review.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
module.exports = demo;
