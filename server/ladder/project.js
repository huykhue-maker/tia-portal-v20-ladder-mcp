'use strict';
const { parseSuiteJson } = require('./suite_json');

const fs = require('fs');
const path = require('path');
const B = require('./block');
const { callEntryFromInterface } = require('./learn');
const A = require('./analyzer');
const D = require('./dsl');
const S = require('./simulator');
const X = require('./xml');
const AST = require('./ast');
const O = require('./operand');
const { checkCallWrites } = require('./call_writes');
const { compareCase, formatDifference } = require('./project_compare');
const { formatHtmlReport } = require('./report_html');
const { createSymbols, membersOf, validateOperand, acceptsValue } = require('./project_symbols');

const MAX_SUITE_SCANS = 500_000;
const MAX_SUMMARY_DETAILS = 10;

function* xmlFiles(directory) {
  for (const name of fs.readdirSync(directory).sort()) {
    const file = path.join(directory, name);
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) yield* xmlFiles(file);
    else if (stat.isFile() && path.extname(name).toLowerCase() === '.xml') yield file;
  }
}

function* xmlDocuments(directory) {
  for (const file of xmlFiles(directory)) yield { name: path.relative(directory, file), file };
}

// Check the raw interface before parsing can discard a second StartValue.
// A UDT default and an override belong to separate Member elements.
function validateStarts(object) {
  const sections = X.path(object, 'AttributeList/Interface/Sections');
  if (!sections) return;
  for (const member of X.descendants(sections, 'Member')) {
    const starts = X.kids(member, 'StartValue');
    if (!starts.length) continue;
    if (starts.length > 1) throw new Error('multiple StartValue elements for ' + member.attrs.Name);
    if (/^(Bool|U?[SDL]?Int|Byte|[DL]?Word)$/i.test(member.attrs.Datatype)) {
      try { S.startValue({ type: member.attrs.Datatype, startValue: X.textOf(starts[0]) }); }
      catch (err) { throw new Error(err.message + ' for ' + member.attrs.Name); }
    }
  }
}

function loadBlocks({ directory, documents = xmlDocuments(directory), tags = [], label = directory }) {
  const reads = new Map();
  const dependencies = new Map();
  const symbols = createSymbols();
  const sourceFiles = new Map();
  symbols.addTagRows(tags);
  for (const document of documents) {
    const { name: sourceName } = document;
    try {
      const src = document.xml ?? fs.readFileSync(document.file, 'utf8');
      const root = X.parse(src);
      const tables = X.kids(root, 'SW.Tags.PlcTagTable');
      for (const table of tables) symbols.addTags(table);
      const objects = (root?.children || []).filter(node => /^SW\.(Blocks\.|Types\.PlcStruct$)/.test(node.name));
      if (!objects.length && tables.length) continue;
      if (objects.length > 1) throw new Error('Expected one block or UDT per XML document');
      const kind = objects[0]?.name;
      if (kind) validateStarts(objects[0]);
      if (['SW.Blocks.GlobalDB', 'SW.Types.PlcStruct', 'SW.Blocks.InstanceDB'].includes(kind)) {
        const data = B.parseBlock(src, root);
        if (kind === 'SW.Types.PlcStruct') symbols.addUdt(data.name, data.interface);
        else if (kind === 'SW.Blocks.GlobalDB') symbols.addDb(data.name, data.interface);
        continue;
      }
      const block = B.readBlock(src, { root, simulationOnly: true });
      const name = block.block.name;
      if (!name || !['OB', 'FB', 'FC'].includes(block.block.type)) throw new Error('Expected a named OB, FB or FC');
      if (!block.networks.length) throw new Error(name + ': no LAD networks to simulate');
      if (reads.has(name)) throw new Error('Duplicate block: ' + name);
      const refs = [];
      for (const net of block.networks) {
        if (!net.complete) throw new Error(name + ' NW' + net.index + ': ' + (net.notes.join('; ') || 'incomplete LAD decoding'));
        for (const call of S.calls(net.flows)) refs.push({ call, nw: net.index });
      }
      // Keep the decoded networks and interface; release the source XML and syntax tree.
      const { doc, ...decoded } = block;
      reads.set(name, decoded);
      sourceFiles.set(name, sourceName);
      dependencies.set(name, refs);
    } catch (error) {
      throw new Error(sourceName + ': ' + error.message);
    }
  }
  if (!reads.size) throw new Error('No LAD block XML in ' + label);
  const checked = new Set();
  const active = new Set();
  function visit(name) {
    if (checked.has(name)) return;
    if (active.has(name)) throw new Error('Recursive CALL: ' + [...active, name].join(' -> '));
    active.add(name);
    for (const { call, nw } of dependencies.get(name)) {
      const target = call.name;
      const callee = reads.get(target);
      const where = name + ' NW' + nw + ': ';
      if (!callee) throw new Error(where + 'missing CALL target ' + target);
      if (callee.block.type !== call.blockType) throw new Error(where + 'CALL expects ' + call.blockType + ' but ' + target + ' is ' + callee.block.type);
      // Check declarations even when a pin is left unwired.
      const pins = new Map();
      for (const member of callEntryFromInterface(callee.block.type, callee.interface).params) {
        const key = member.name.toLowerCase();
        if (pins.has(key)) throw new Error(where + 'ambiguous parameter ' + target + '.' + member.name);
        pins.set(key, member.section);
      }
      for (const pin of call.params) {
        const expected = pins.get(pin.name.toLowerCase());
        if (!expected) throw new Error(where + 'unknown parameter ' + target + '.' + pin.name);
        if (expected !== pin.section) {
          throw new Error(where + 'CALL ' + target + '.' + pin.name + ' declares ' + pin.section + ', expected ' + expected);
        }
      }
      const writes = [];
      for (const [pin, value] of Object.entries(call.args)) {
        if (value.v === 'op' && pins.get(pin.toLowerCase()) !== 'Input') writes.push({ pin, op: value.op });
      }
      checkCallWrites(target, writes, where);
      visit(target);
    }
    active.delete(name);
    checked.add(name);
  }
  for (const name of reads.keys()) visit(name);
  return { reads, symbols, sourceFiles };
}

function validateScenario(test, entry, resolve) {
  const booleanSignals = new Set();
  if (!Array.isArray(test.steps) || !test.steps.length) throw new Error('Expected non-empty steps');
  for (const field of Object.keys(test)) {
    if (!['name', 'entry', 'scanMs', 'watch', 'init', 'steps', 'requirementIds', 'requireOutputs'].includes(field)) throw new Error('Unknown case field ' + field);
  }
  if (test.init !== undefined && (!test.init || typeof test.init !== 'object' || Array.isArray(test.init))) throw new Error('init must be a variable map');
  if (test.watch !== undefined && !Array.isArray(test.watch)) throw new Error('watch must be an array of variables');
  const locals = new Set(Object.values(entry.interface).flat().map(member => member.name));
  function checkKeys(values, where, isWatch = false, eachScan = false) {
    const entries = isWatch ? values.map(key => [key]) : Object.entries(values);
    for (const [key, value] of entries) {
      if (typeof key !== 'string') throw new Error(where + ': expected a variable name');
      let op;
      try { op = D.parseOperandString(key); }
      catch (error) { throw new Error(where + ': ' + key + ': ' + error.message); }
      if (op.k === 'lit' || op.k === 'raw') throw new Error(where + ': expected a variable name: ' + key);
      if (!resolve && op.k === 'local' && !locals.has(op.path[0])) throw new Error('Unknown local ' + key + ' in ' + entry.block.name);
      if (resolve) {
        const type = validateOperand(op, resolve, where);
        // Watch samples use canonical keys and normalize Bool to 0/1.
        // Assertions keep the spelling used by the suite.
        if (/^bool$/i.test(type)) booleanSignals.add(isWatch ? O.text(op) : key);
        if (eachScan && (!/^bool$/i.test(type) || typeof value !== 'boolean' || op.slice || op.idx)) {
          throw new Error(where + ': expected a non-indexed Bool and true/false for ' + key);
        }
        if (!isWatch && !acceptsValue(type, value, S.parseTime)) throw new Error(where + ': invalid ' + type + ' value for ' + key);
      }
    }
  }
  checkKeys(test.init || {}, 'init');
  checkKeys(test.watch || [], 'watch', true);
  for (const [i, step] of test.steps.entries()) {
    const label = 'step ' + (i + 1);
    if (!step || typeof step !== 'object' || Array.isArray(step)) throw new Error(label + ': expected an object');
    for (const field of Object.keys(step)) {
      if (!['run', 'set', 'expect', 'expectEachScan', 'until', 'timeout', 'tolerance'].includes(field)) throw new Error(label + ': unknown field ' + field);
    }
    if (step.expectEachScan !== undefined) {
      if (!resolve) throw new Error(label + ': expectEachScan requires strictSymbols: true');
      if (!Number.isSafeInteger(step.run) || step.run <= 0 || step.until !== undefined) {
        throw new Error(label + ': expectEachScan requires a positive integer run without until');
      }
    }
    for (const field of ['set', 'expect', 'until', 'expectEachScan']) {
      const values = step[field];
      if (values === undefined) continue;
      if (!values || typeof values !== 'object' || Array.isArray(values)) throw new Error(label + ': expected a variable map');
      const eachScan = field === 'expectEachScan';
      if (eachScan && !Object.keys(values).length) throw new Error(label + ': empty expectEachScan');
      checkKeys(values, label + ' ' + field, false, eachScan);
    }
  }
  return booleanSignals;
}

function rejectScanChecks(manifest, operation) {
  if (manifest.cases.some(test => test?.requireOutputs !== undefined)) {
    throw new Error(operation + ' cannot verify requireOutputs. Use an offline project suite.');
  }
  if (manifest.cases.some(test => Array.isArray(test?.steps) && test.steps.some(step => step?.expectEachScan !== undefined))) {
    throw new Error(operation + ' cannot verify expectEachScan. Use an offline project suite.');
  }
}

function readManifest(manifestPath) {
  return parseManifest(fs.readFileSync(manifestPath, 'utf8'));
}

function parseManifest(text) {
  const manifest = parseSuiteJson(text);
  if (!manifest || !Array.isArray(manifest.cases) || !manifest.cases.length) throw new Error('Expected non-empty cases in project manifest');
  if (manifest.strictSymbols !== undefined && typeof manifest.strictSymbols !== 'boolean') throw new Error('strictSymbols must be a boolean');
  if ('expectEachScan' in manifest) throw new Error('expectEachScan belongs inside a case step');
  const fields = ['$schema', 'entry', 'blockDir', 'baselineBlockDir', 'compareTolerance', 'strictSymbols', 'requirements', 'cases'];
  for (const key of Object.keys(manifest)) {
    if (!fields.includes(key)) throw new Error('Unknown project manifest field ' + key);
  }
  validateRequirements(manifest);
  return manifest;
}

function validateRequirements(manifest) {
  if (manifest.requirements !== undefined && !Array.isArray(manifest.requirements)) {
    throw new Error('requirements must be an array of {id, description}');
  }
  const known = new Set();
  for (const requirement of manifest.requirements || []) {
    const { id, description } = requirement || {};
    if (typeof id !== 'string' || !id || id !== id.trim() || typeof description !== 'string' || !description.trim()) {
      throw new Error('Each requirement needs a non-empty id and description');
    }
    if (known.has(id)) throw new Error('Duplicate requirement ID: ' + id);
    known.add(id);
  }
  for (const test of manifest.cases) {
    if (test?.requirementIds === undefined) continue;
    const ids = test.requirementIds;
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length) {
      throw new Error('Case ' + JSON.stringify(test.name) + ': requirementIds must be an array of distinct requirement IDs');
    }
    for (const id of ids) {
      if (!known.has(id)) throw new Error('Case ' + JSON.stringify(test.name) + ': unknown requirement ID ' + JSON.stringify(id));
    }
  }
}

function evaluateRequirements(requirements, cases) {
  const casesById = new Map(requirements.map(({ id }) => [id, []]));
  for (const test of cases) {
    const status = test.status === 'passed' && !test.result.checkedBlockCount ? 'unverified' : test.status;
    for (const id of test.requirementIds || []) casesById.get(id).push({ name: test.name, status });
  }
  const counts = { passed: 0, failed: 0, unverified: 0, untested: 0, total: requirements.length };
  const items = requirements.map(({ id, description }) => {
    const tests = casesById.get(id);
    let status = 'passed';
    if (!tests.length) status = 'untested';
    else if (tests.some(test => test.status === 'failed')) status = 'failed';
    else if (tests.some(test => test.status !== 'passed')) status = 'unverified';
    counts[status]++;
    return { id, description, status, cases: tests };
  });
  return { counts, items };
}

function runProject(manifestPath, { manifest = readManifest(manifestPath), baselineBlockDir, candidate, trace = true, targetBlock, targetSymbol, scope = 'full' } = {}) {
  const baseDir = path.dirname(path.resolve(manifestPath));
  const baselineDir = baselineBlockDir === undefined ? manifest.baselineBlockDir : baselineBlockDir;
  const tolerance = manifest.compareTolerance ?? 0;
  if (manifest.compareTolerance !== undefined && (!Number.isFinite(manifest.compareTolerance) || tolerance < 0)) {
    throw new Error('compareTolerance must be a finite non-negative number');
  }
  const compare = baselineDir !== undefined;
  if (!['full', 'affected'].includes(scope)) throw new Error('Expected suite scope full or affected');
  if (scope === 'affected' && ![targetBlock, targetSymbol].some(value => typeof value === 'string' && value.trim())) {
    throw new Error('Affected scope needs targetBlock or targetSymbol');
  }
  if (scope === 'affected' && compare) throw new Error('Baseline comparison requires full suite scope');
  if (compare) {
    if (typeof baselineDir !== 'string' || !baselineDir.trim()) throw new Error('baselineBlockDir must be a non-empty path');
    for (const test of manifest.cases) {
      if (!Array.isArray(test?.watch) || !test.watch.length) throw new Error('Baseline comparison requires a non-empty watch list in case ' + JSON.stringify(test?.name));
    }
  }

  const options = { scope, compare, trace: trace || compare, scanBudget: { remaining: MAX_SUITE_SCANS }, targetBlock, targetSymbol };
  const source = candidate || { directory: path.resolve(baseDir, manifest.blockDir || 'blocks') };
  const report = runCaseSet(source, manifest, options);
  if (compare) {
    let baseline;
    try {
      baseline = runCaseSet({ directory: path.resolve(baseDir, baselineDir) }, manifest, options);
    } catch (error) {
      throw new Error('Could not load baseline ' + baselineDir + ': ' + error.message, { cause: error });
    }
    const cases = report.cases.map((candidate, i) => {
      const original = baseline.cases[i];
      const verdict = compareCase(original, candidate, tolerance);
      if (original.status === 'failed') verdict.baselineMessage = caseDetails(original);
      return verdict;
    });
    const ok = baseline.ok && cases.every(test => test.status === 'matched');
    report.comparison = {
      ok, baselineBlockDir: baselineDir, tolerance,
      baseline: { ok: baseline.ok, blocks: baseline.blocks, analysis: baseline.analysis },
      cases,
    };
    report.ok = report.ok && ok;
  }
  return report;
}

function runCaseSet(source, manifest, { scope, compare, trace, scanBudget, targetBlock, targetSymbol }) {
  const { reads, symbols, sourceFiles } = loadBlocks(source);
  const blocks = [...reads.values()];
  const resolvers = new Map();
  if (manifest.strictSymbols) {
    for (const block of blocks) {
      const name = block.block.name;
      const locals = membersOf(block.interface);
      const returnValue = B.fcReturnBinding({ kind: block.block.type, name, interface: block.interface });
      if (returnValue) locals.set(name, locals.get(returnValue.member.name));
      const resolve = op => symbols.resolve(op, locals);
      resolvers.set(name, resolve);
      for (const net of block.networks) {
        AST.walkFlows(net.flows, (op, mode) => {
          if (mode !== 'inst' && (op.k === 'local' || op.k === 'global')) {
            validateOperand(op, resolve, sourceFiles.get(name) + ': ' + name + ' NW' + net.index);
          }
        });
      }
    }
  }
  const analysis = A.analyze(blocks, { targetBlock, targetSymbol, cases: manifest.cases, entry: manifest.entry });
  const selected = scope === 'affected' ? new Set(analysis.impact?.suggestedCases) : null;
  const program = S.buildProgram(blocks, manifest.entry);
  program.resolveGlobal = op => symbols.resolve(op);
  for (const [name, resolve] of resolvers) {
    const block = program.blocks[name];
    // A callee's locals can have different bounds from the same name in its caller.
    block.resolveType = op => resolve(op).type;
    block.validateIndex = (resolved, where) => validateOperand(resolved, resolve, where);
    for (const call of S.calls(block.flows)) {
      const target = program.blocks[call.name];
      const pins = [...target.inputs, ...target.inouts, ...target.outputs];
      for (const arg of Object.keys(call.args)) {
        const pin = pins.find(p => p.toLowerCase() === arg.toLowerCase());
        // CALL transfers a single value per binding, never an entire array/UDT.
        validateOperand(O.local(pin.split('.')), resolvers.get(target.name), name + ' CALL ' + target.name);
      }
    }
  }
  const cases = [];
  const names = new Set();
  for (const test of manifest.cases) {
    if (!test || typeof test.name !== 'string' || !test.name.trim() || names.has(test.name)) throw new Error('Each case needs a distinct non-empty name');
    names.add(test.name);
    const entry = test.entry === undefined ? manifest.entry : test.entry;
    const details = { name: test.name, entry, ...(test.requirementIds?.length && { requirementIds: test.requirementIds }) };
    if (selected && !selected.has(test.name)) {
      cases.push({ ...details, status: 'skipped' });
      continue;
    }
    try {
      if (!reads.has(entry)) throw new Error('Unknown entry block: ' + entry);
      const booleanSignals = validateScenario(test, reads.get(entry), resolvers.get(entry));
      const result = S.runScenario({ ...program, entry }, test, undefined, { traceFromInit: compare, trace, scanBudget, strictProject: manifest.strictSymbols });
      if (compare && booleanSignals.size) result.booleanSignals = [...booleanSignals];
      if (!result.expects.length) throw new Error('Case needs at least one expect or until assertion');
      if (manifest.strictSymbols && !compare) {
        for (const check of result.expects) {
          if (check.t !== 0 || check.note) continue; // a timeout already fails on its own
          const op = D.parseOperandString(check.key);
          if (op.k === 'local' && program.blocks[entry].outputs.includes(op.path[0])) {
            throw new Error('step ' + check.step + ': output ' + check.key + ' needs at least one scan before expect');
          }
        }
      }
      if (!result.checkedBlockCount) result.warnings.push('No post-scan observation. Initial data alone cannot verify execution.');
      const unsupported = result.warnings.find(warning => warning.startsWith('cannot simulate '));
      if (unsupported) throw new Error(unsupported);
      if (compare && result.timelineTruncated) throw new Error('Timeline limit reached. Narrow the watch list or split the case before comparing.');
      const missing = result.outputEvidence?.filter(row => !row.witness);
      const status = !result.ok ? 'failed' : missing?.length ? 'error' : 'passed';
      if (missing?.length) {
        result.ok = false;
        details.message = 'Missing post-write assertion for ' + missing.map(row => row.key + '=' + row.value).join(', ');
      }
      cases.push({ ...details, status, result });
    } catch (error) {
      cases.push({ ...details, status: 'error', message: error.message });
    }
  }
  const coverage = manifest.requirements?.length ? evaluateRequirements(manifest.requirements, cases) : undefined;
  const executed = cases.filter(test => test.status !== 'skipped');
  const executedOk = !analysis.summary.error && executed.length > 0 && executed.every(test => test.status === 'passed');
  const ok = scope === 'full' && executedOk && (!coverage || coverage.counts.passed === coverage.counts.total);
  const blocksRead = [...reads.keys()];
  const entered = new Set();
  const checked = new Set();
  for (const { result } of executed) {
    if (!result) continue;
    result.executedBlocks.forEach((name, i) => {
      entered.add(name);
      if (i < result.checkedBlockCount) checked.add(name);
    });
  }
  const execution = {
    unexecutedBlocks: blocksRead.filter(name => !entered.has(name)),
    blocksWithoutSubsequentCheck: blocksRead.filter(name => entered.has(name) && !checked.has(name)),
    casesWithoutPostScanCheck: executed.filter(test => !test.result?.checkedBlockCount).map(test => test.name),
  };
  return {
    ok, blocks: blocksRead, execution, analysis, cases, ...(coverage && { coverage }),
    ...(selected && { selection: { scope, selectedOk: executed.length ? executedOk : null, executed: executed.length, skipped: cases.length - executed.length } }),
  };
}

function caseDetails(c) {
  if (!c.result) return c.message;
  const lines = c.result.expects.filter(e => !e.ok || e.kind === 'eachScan').map(e =>
    'step ' + e.step + ' @' + e.t + 'ms: ' + e.key + ' expected ' + e.expected + ', got ' + e.actual + (e.kind === 'eachScan' ? ' (' + e.note + ')' : ''));
  if (c.message) lines.push(c.message);
  for (const { key, value, witness } of c.result.outputEvidence || []) {
    if (!witness) continue;
    const { scan, lastWrite } = witness;
    lines.push('Checked ' + key + '=' + value + ' at scan ' + scan +
      ', last write ' + lastWrite.block + ' NW' + lastWrite.network + ' scan ' + lastWrite.scan);
  }
  return lines.concat(c.result.warnings).join('\n');
}

function comparisonDetails(test) {
  return [
    test.firstDifference && formatDifference(test.firstDifference),
    test.baselineMessage && 'Baseline: ' + test.baselineMessage,
    test.candidateMessage && 'Candidate: ' + test.candidateMessage,
  ].filter(Boolean).join('\n');
}

function summarizeReport(report, failureOffset = 0) {
  const cases = report.cases.filter(test => test.status === 'failed' || test.status === 'error');
  const summary = {
    ok: report.ok,
    ...(report.source && { source: report.source }),
    blocks: report.blocks.length,
    passed: report.cases.filter(test => test.status === 'passed').length,
    total: report.cases.length,
    analysis: report.analysis.summary,
    ...(report.selection && { selection: report.selection }),
    ...(report.snapshot && { snapshot: report.snapshot }),
  };
  if (report.execution) {
    summary.executedBlockCount = report.blocks.length - report.execution.unexecutedBlocks.length;
    for (const [field, names] of Object.entries(report.execution)) {
      if (names.length) summary[field] = { count: names.length, examples: names.slice(0, MAX_SUMMARY_DETAILS) };
    }
  }
  let scanSamples = 0;
  for (const test of report.cases) {
    for (const check of test.result?.expects || []) {
      if (check.kind === 'eachScan') scanSamples += check.samples;
    }
  }
  if (scanSamples) summary.eachScanSignalSamples = scanSamples;
  const findings = report.analysis.findings;
  if (report.analysis.summary.error || report.analysis.summary.warning) {
    summary.findings = findings.filter(finding => finding.level === 'error')
      .concat(findings.filter(finding => finding.level === 'warning')).slice(0, MAX_SUMMARY_DETAILS);
  }
  const warned = report.cases.filter(test => test.result?.warnings.length);
  if (warned.length) summary.runtimeWarnings = warned.slice(0, MAX_SUMMARY_DETAILS).map(test => ({
    name: test.name, entry: test.entry, warnings: test.result.warnings.slice(0, MAX_SUMMARY_DETAILS),
  }));
  if (cases.length) {
    const end = failureOffset + MAX_SUMMARY_DETAILS;
    if (cases.length > end) summary.omittedFailures = cases.length - end;
    summary.failures = cases.slice(failureOffset, end).map(test => {
      const failed = test.result?.expects.filter(assertion => !assertion.ok) || [];
      return { name: test.name, entry: test.entry, status: test.status, error: test.message,
        ...(test.requirementIds && { requirementIds: test.requirementIds }),
        firstFailure: failed.reduce((first, e) => !first || e.t < first.t ? e : first, undefined), failedAssertions: failed.length };
    });
  }
  if (report.analysis.impact) {
    const { affectedBlocks, suggestedCases, networks } = report.analysis.impact;
    summary.impact = {
      affectedBlocks: affectedBlocks.slice(0, MAX_SUMMARY_DETAILS),
      suggestedCases: suggestedCases.slice(0, MAX_SUMMARY_DETAILS),
      networks: networks.slice(0, MAX_SUMMARY_DETAILS),
      networkCount: networks.length,
    };
  }
  if (report.comparison) {
    const { ok, cases, baseline } = report.comparison;
    summary.comparison = {
      ok,
      baselineAnalysis: baseline.analysis.summary,
      matched: cases.filter(test => test.status === 'matched').length,
      total: cases.length,
      failures: cases.filter(test => test.status !== 'matched' || test.baselineStatus !== 'passed').slice(0, MAX_SUMMARY_DETAILS),
    };
  }
  if (report.coverage) {
    const { counts, items } = report.coverage;
    const ids = { passed: [], failed: [], unverified: [], untested: [] };
    for (const item of items) ids[item.status].push(item.id);
    summary.coverage = { counts, ids };
  }
  return summary;
}

function formatReport(report, format = 'text', options) {
  if (format === 'json') return JSON.stringify(report, null, 2);
  if (format === 'html') return formatHtmlReport(report, options);
  if (format === 'junit') {
    if (report.selection) throw new Error('JUnit requires full suite scope');
    const tests = [{ name: 'Static analysis', status: report.analysis.summary.error ? 'failed' : 'passed', details: A.formatAnalysis(report.analysis) },
      ...report.cases.map(c => ({ name: c.name, status: c.status, details: caseDetails(c) }))];
    for (const requirement of report.coverage?.items || []) {
      const { id, description, status, cases } = requirement;
      tests.push({
        name: 'Requirement ' + id,
        status: status === 'passed' || status === 'failed' ? status : 'error',
        details: description + '\n' + status + (cases.length ? '\n' + cases.map(test => test.name + ': ' + test.status).join('\n') : ''),
      });
    }
    if (report.comparison) {
      const baseline = report.comparison.baseline.analysis;
      tests.push({ name: 'Baseline static analysis', status: baseline.summary.error ? 'failed' : 'passed', details: A.formatAnalysis(baseline) });
      for (const test of report.comparison.cases) {
        const status = test.status === 'error' ? 'error' :
          test.status === 'different' || test.baselineStatus === 'failed' ? 'failed' : 'passed';
        tests.push({ name: 'Compare: ' + test.name, status, details: comparisonDetails(test) });
      }
    }
    const count = status => tests.filter(t => t.status === status).length;
    return '<testsuite name="LAD offline" tests="' + tests.length + '" failures="' + count('failed') + '" errors="' + count('error') + '">\n' +
      tests.map(t => {
        const tag = t.status === 'error' ? 'error' : t.status === 'failed' ? 'failure' : 'system-out';
        return '  <testcase name="' + X.escAttr(t.name) + '">' + (t.details ? '<' + tag + '>' + X.esc(t.details) + '</' + tag + '>' : '') + '</testcase>';
      }).join('\n') + '\n</testsuite>';
  }
  if (format !== 'text') throw new Error('Expected report format text, json, junit or html');
  const lines = [(report.selection ? 'AFFECTED ONLY' : report.ok ? 'PASS' : 'FAIL') + ' | ' + report.blocks.length + ' blocks | ' + report.cases.filter(c => c.status === 'passed').length + '/' + report.cases.length + ' cases passed', A.formatAnalysis(report.analysis)];
  for (const [field, names] of Object.entries(report.execution || {})) {
    if (names.length) lines.push(field + ' = ' + names.join(', '));
  }
  if (report.source) lines.splice(1, 0, 'SOURCE: ' + report.source);
  if (report.coverage) {
    const { counts, items } = report.coverage;
    lines.push('REQUIREMENTS: ' + counts.passed + '/' + counts.total + ' passed, ' + counts.failed + ' failed, ' +
      counts.unverified + ' unverified, ' + counts.untested + ' untested');
    for (const { id, status, description } of items) lines.push('  ' + status.toUpperCase() + ' ' + id + ': ' + description);
  }
  for (const c of report.cases) {
    lines.push(c.status.toUpperCase() + ' ' + c.name + ' (' + c.entry + ')' + (c.result ? ' - ' + c.result.scans + ' scans, ' + c.result.time + ' ms' : ''));
    const details = caseDetails(c);
    if (details) lines.push(details);
  }
  if (report.comparison) {
    const comparison = report.comparison;
    lines.push('BASELINE ' + (comparison.ok ? 'PASS' : 'FAIL') + ' | ' + comparison.baselineBlockDir +
      ' | ' + comparison.cases.filter(c => c.status === 'matched').length + '/' + comparison.cases.length + ' cases matched');
    if (comparison.baseline.analysis.summary.error) lines.push(A.formatAnalysis(comparison.baseline.analysis));
    for (const test of comparison.cases) {
      const details = comparisonDetails(test);
      if (details) lines.push(test.name + ': ' + details);
    }
  }
  return lines.join('\n');
}

module.exports = { xmlFiles, rejectScanChecks, readManifest, parseManifest, runProject, formatReport, summarizeReport };
