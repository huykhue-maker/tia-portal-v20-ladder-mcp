'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { runProject, formatReport } = require('./ladder/project');

const usage = 'Usage: node server/test-project.js <suite.json> [--baseline <xml-dir>] [--format text|json|junit|html] [--out <file>]';
const args = process.argv.slice(2);

if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        format: { type: 'string', default: 'text' },
        baseline: { type: 'string' },
        out: { type: 'string' },
      },
      tokens: true,
    });
    const { positionals, values, tokens } = parsed;
    const options = tokens.filter(token => token.kind === 'option');
    if (positionals.length !== 1 || !['text', 'json', 'junit', 'html'].includes(values.format) ||
        new Set(options.map(token => token.name)).size !== options.length) {
      throw new Error('Expected one suite file, optional baseline/out, and format text|json|junit|html');
    }
  } catch (error) {
    console.error(error.message + '\n' + usage);
    process.exitCode = 2;
  }
  if (!process.exitCode) {
    try {
      const suitePath = parsed.positionals[0];
      const report = runProject(suitePath, { baselineBlockDir: parsed.values.baseline });
      const formatted = formatReport(report, parsed.values.format, {
        title: 'FAT Verification Report — ' + path.basename(path.dirname(path.resolve(suitePath))) + '/' + path.basename(suitePath),
      });
      if (parsed.values.out) {
        const outPath = path.resolve(parsed.values.out);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, formatted, 'utf8');
        console.log((report.ok ? 'PASS' : 'FAIL') + ' | wrote ' + parsed.values.format.toUpperCase() + ' report to ' + outPath);
      } else {
        console.log(formatted);
      }
      process.exitCode = report.ok ? 0 : 1;
    } catch (error) {
      console.error('Could not run project: ' + error.message);
      process.exitCode = 2;
    }
  }
}
