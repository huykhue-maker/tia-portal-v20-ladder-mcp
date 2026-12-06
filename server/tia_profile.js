'use strict';

const fs = require('node:fs');
const path = require('node:path');

function portalVersion(value = '20') {
  if (value !== '16' && value !== '20') throw new Error('Expected TIA Portal version 16 or 20, got ' + JSON.stringify(value));
  return value;
}

const V16_UNAVAILABLE_TOOLS = new Set([
  'tia_cross_reference', 'tia_plcsim_runtime',
]);

function toolsForVersion(version) {
  const { TOOLS } = require('./tools');
  return version === '16' ? TOOLS.filter(tool => !V16_UNAVAILABLE_TOOLS.has(tool.name)) : TOOLS;
}

function capabilities(version) {
  const available = toolsForVersion(version);
  const names = new Set(available.map(tool => tool.name));
  return { toolCount: available.length, unavailableTools: toolsForVersion('20').filter(tool => !names.has(tool.name)).map(tool => tool.name) };
}

module.exports = { portalVersion, toolsForVersion, capabilities };

if (require.main === module) {
  const { toolCount: v16Count, unavailableTools: v16Missing } = capabilities('16');
  const { toolCount: v20Count, unavailableTools: v20Missing } = capabilities('20');
  const formatMissing = names => names.length ? names.map(name => '\x60' + name + '\x60').join(', ') : '—';
  const table = [
    '| MCP Profile | V16 | V20 |',
    '|---|---|---|',
    '| Exposed tools | ' + v16Count + ' | ' + v20Count + ' |',
    '| Unavailable tools | ' + formatMissing(v16Missing) + ' | ' + formatMissing(v20Missing) + ' |',
  ].join('\n');
  if (process.argv[2] === '--check-readme') {
    const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8').replace(/\r\n/g, '\n');
    if (!readme.includes('<!-- tia-profile:start -->\n' + table + '\n<!-- tia-profile:end -->')) {
      console.error('README capability table differs from server profile:\n' + table);
      process.exitCode = 1;
    }
  } else {
    console.log(table);
  }
}
