'use strict';
// Offline transcription checker. No project, bridge or simulation imports.
const fs = require('node:fs');
const provenance = 'source,date,tia,update,cpu,firmware,plcsimAdvanced,method';
const columns = 'scan,X,Reset,Rise,Fall,CV,Q';
// Hand-derived from the three networks and initial state in README.md.
const expected = [
  [1, 0, 1, 0, 1, 0, 0],
  [2, 1, 0, 1, 0, 1, 0],
  [3, 1, 0, 0, 0, 1, 0],
  [4, 0, 0, 0, 1, 1, 0],
  [5, 1, 0, 1, 0, 2, 1],
  [6, 0, 0, 0, 1, 2, 1],
  [7, 0, 1, 0, 0, 0, 0],
  [8, 1, 0, 1, 0, 1, 0],
];
function template() {
  return [provenance, ',,,,,,,', columns, ...expected.map(([scan]) => scan + ',,,,,,'), ''].join('\r\n');
}
// Plain text for manual review in the V20 Test Case Editor. Never executed here.
function steps() {
  const bool = value => value ? 'TRUE' : 'FALSE';
  return expected.map(([scan, x, reset, rise, fall, cv, q]) => [
    'STEP : "Lab ' + scan + '"',
    ...(scan === 1 ? ['  "DB_Edges".Rising := TRUE;', '  "DB_Edges".Falling := TRUE;'] : []),
    '  "DB_Lab".X := ' + bool(x) + ';',
    '  "DB_Lab".Reset := ' + bool(reset) + ';',
    '  RUN(Cycles := 1);',
    ...Object.entries({ Rise: bool(rise), Fall: bool(fall), CV: cv, Q: bool(q) })
      .map(([key, value]) => '  Assert.Equal("DB_Lab".' + key + ', ' + value + ');'),
    'END_STEP', '',
  ].join('\r\n')).join('\r\n');
}
function check(text) {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r?\n$/, '').split(/\r?\n/);
  if (lines.length !== expected.length + 3 || lines[0] !== provenance || lines[2] !== columns) {
    throw Error('Expected the original two headers, one provenance row and eight scans.');
  }
  const [source, date, tia, update, cpu, fw, runtime, method] = lines[1].split(',');
  if (lines[1].split(',').length !== 8 || !/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw Error('Check provenance fields and date (YYYY-MM-DD).');
  }
  const version = /^\d+(?:\.\d+){1,3}$/;
  if (source === 'synthetic') {
    if ([tia, update, cpu, fw, runtime, method].some(value => value !== 'NA')) throw Error('Synthetic data requires six NA fields.');
  } else if (source !== 'plcsim-advanced' || !/^(16|20)$/.test(tia) || !/^\d+$/.test(update) ||
      !/^15\d\d[A-Z0-9 /-]*$/.test(cpu) || !version.test(fw) || !version.test(runtime) || method !== 'single-cycle') {
    throw Error('Invalid source, version, S7-1500 model or sampling method. See README.md.');
  }
  const differences = [];
  for (const [index, row] of expected.entries()) {
    const fields = lines[index + 3].split(',');
    const scan = row[0];
    if (fields.length !== row.length || fields[0] !== String(scan)) throw Error('Expected unique, ordered scan ' + scan);
    for (let i = 1; i < row.length; i++) {
      const name = columns.split(',')[i];
      const value = fields[i];
      const valid = name === 'CV'
        ? /^(0|-?[1-9]\d{0,4})$/.test(value) && Number(value) >= -32768 && Number(value) <= 32767
        : /^[01]$/.test(value);
      if (!valid) throw Error('Blank or invalid ' + name + ' at scan ' + scan);
      if (Number(value) === row[i]) continue;
      if (i < 3) throw Error('Unexpected input ' + name + ' at scan ' + scan);
      differences.push({ scan, name, expected: row[i], observed: Number(value) });
    }
  }
  return { source, date, tia, update, cpu, firmware: fw, plcsimAdvanced: runtime, method,
    evidence: 'self-reported only', independentlyVerified: false,
    comparison: differences.length ? 'mismatch' : 'match', scans: expected.length, differences };
}

if (require.main === module) {
  try {
    const [mode, file] = process.argv.slice(2);
    if (!file || process.argv.length !== 4 || !['init', 'steps', 'check'].includes(mode)) throw Error('Usage: node lab.js init|check file.csv or node lab.js steps file.txt');
    if (mode === 'steps') {
      fs.writeFileSync(file, steps(), { flag: 'wx' });
      console.log('Draft V20 test steps written for review. No runtime has been contacted.');
    } else if (mode === 'init') {
      fs.writeFileSync(file, template(), { flag: 'wx' });
      console.log('Blank CSV created. No observations collected.');
    } else {
      const report = check(fs.readFileSync(file, 'utf8'));
      console.log(JSON.stringify(report, null, 2));
      process.exitCode = report.differences.length ? 1 : 0;
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
module.exports = { template, check };
