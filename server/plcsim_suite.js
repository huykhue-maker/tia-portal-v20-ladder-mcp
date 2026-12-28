'use strict';

const P = require('./ladder/project');
const S = require('./ladder/simulator');

function mappedSignals(values, map, where) {
  return Object.fromEntries(Object.entries(values || {}).map(([key, value]) => {
    const signal = Object.hasOwn(map, key) && map[key];
    if (!signal) throw new Error(where + ': missing PLCSIM binding for ' + key);
    return [signal, value];
  }));
}

function validateBindings(map, field, pattern) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) throw new Error(field + ' must be a signal map');
  const signals = Object.values(map);
  if (!signals.every(signal => typeof signal === 'string' && signal === signal.trim() && signal && (!pattern || pattern.test(signal))) ||
      new Set(signals.map(signal => signal.toLowerCase())).size !== signals.length) {
    throw new Error(field + ' must map to distinct ' + (pattern ? 'PLCSIM input addresses (%I)' : 'PLCSIM signals'));
  }
  return map;
}

// The bridge addresses bits, bytes, words and double words in the same area.
// X is optional and a type suffix changes interpretation, not storage.
function rejectOverlappingAddresses(inputs, outputs) {
  const ranges = [];
  for (const map of [inputs, outputs]) {
    for (const [key, signal] of Object.entries(map)) {
      if (!/^%[IQM]/i.test(signal)) continue; // Symbolic tag addresses are unknown offline.
      const match = /^%([IQM])(X|B|W|D)?(\d+)(?:\.([0-7]))?(?::\w+)?$/i.exec(signal);
      const width = match?.[2]?.toUpperCase() || 'X';
      if (!match || (width === 'X') !== (match[4] !== undefined)) {
        throw new Error('Invalid raw PLCSIM address ' + signal);
      }
      const start = Number(match[3]) * 8 + Number(match[4] || 0);
      const end = start + { X: 1, B: 8, W: 16, D: 32 }[width];
      if (end > 2 ** 32 * 8) throw new Error('PLCSIM address exceeds UInt32 byte range: ' + signal);
      ranges.push({ area: match[1].toUpperCase(), start, end, key, signal });
    }
  }
  ranges.sort((a, b) => a.area.localeCompare(b.area) || a.start - b.start);
  for (let i = 1; i < ranges.length; i++) {
    const a = ranges[i - 1], b = ranges[i];
    if (a.area !== b.area || a.end <= b.start) continue;
    // A suite may check its own input after writing it.
    if (a.key === b.key && a.start === b.start && a.end === b.end) continue;
    throw new Error('Overlapping PLCSIM bindings: ' + a.key + ' (' + a.signal + ') and ' + b.key + ' (' + b.signal + ')');
  }
}

function mappedInputs(values, inputs, where) {
  return Object.fromEntries(Object.entries(mappedSignals(values, inputs, where)).map(([signal, value]) => {
    if (typeof value === 'string' && /^(?:L?(?:TIME|T)|S5TIME|S5T)#/i.test(value)) value = S.parseTime(value);
    if (typeof value !== 'boolean' && !Number.isFinite(value)) throw new Error(where + ': invalid raw input value for ' + signal);
    return [signal, value];
  }));
}

function buildSequence(manifest, model, args, timeoutMs) {
  const inputAddress = /^%I(?:X?\d+\.[0-7]|B\d+|W\d+(?::(?:Int|UInt|Word))?|D\d+(?::(?:DInt|UDInt|DWord|Real))?)$/i;
  const inputs = validateBindings(args.inputBindings, 'inputBindings', inputAddress);
  const outputs = validateBindings(args.outputBindings, 'outputBindings');
  rejectOverlappingAddresses(inputs, outputs);
  if (!Array.isArray(args.resetSteps) || !args.resetSteps.length) {
    throw new Error('resetSteps must describe a virtual PLC reset before each suite case');
  }
  const reset = args.resetSteps.map((step, i) => {
    if (!step || !Number.isSafeInteger(step.waitMs) || step.waitMs < 1 || !step.write ||
        typeof step.write !== 'object' || Array.isArray(step.write)) {
      throw new Error('resetSteps[' + i + '] requires write and a positive waitMs');
    }
    return { write: mappedInputs(step.write, inputs, 'resetSteps[' + i + ']'), waitMs: step.waitMs };
  });
  const resetSignals = new Set(reset.flatMap(step => Object.keys(step.write)));
  for (const signal of Object.values(inputs)) {
    if (!resetSignals.has(signal)) throw new Error('resetSteps needs a starting value for ' + signal);
  }
  const steps = [];
  const checkpoints = [];
  let maxDuration = 0;
  const resetDuration = reset.reduce((total, step) => total + step.waitMs, 0);
  for (const [i, test] of manifest.cases.entries()) {
    steps.push(...reset);
    maxDuration += resetDuration;
    const scanMs = test.scanMs ?? 10;
    let cursor = 0;
    let pending = true;
    const expected = model.cases[i].result.expects;
    for (const [index, step] of test.steps.entries()) {
      const where = test.name + ' step ' + (index + 1);
      const write = mappedInputs(index === 0 ? { ...test.init, ...step.set } : step.set, inputs, where);
      const waitMs = step.run === undefined ? (step.set && !step.until ? scanMs : 0) :
        S.runScans(step.run, scanMs, where) * scanMs;
      // Wall-clock polling can otherwise match stale outputs before a virtual scan.
      if (Object.keys(write).length) pending = true;
      if (waitMs > 0) pending = false;
      if (pending && (step.until !== undefined || Object.keys(step.expect || {}).length)) {
        throw new Error(where + ': PLCSIM needs a positive run after initialization or writes before until/expect');
      }
      const runtimeStep = { write, waitMs, tolerance: step.tolerance ?? 0.001 };
      if (step.until !== undefined) {
        runtimeStep.until = mappedSignals(step.until, outputs, where);
        runtimeStep.untilTimeoutMs = S.timeoutScans(step.timeout ?? '10s', scanMs) * scanMs;
      }
      runtimeStep.expect = mappedSignals(step.expect, outputs, where);
      maxDuration += waitMs + (runtimeStep.untilTimeoutMs || 0);
      if (!Number.isSafeInteger(maxDuration) || maxDuration >= timeoutMs) {
        throw new Error('PLCSIM reset, waits and until limits must fit inside timeoutMs');
      }
      steps.push(runtimeStep);
      for (const [kind, signals] of [['until', runtimeStep.until], ['expect', runtimeStep.expect]]) {
        for (const signal of Object.keys(signals || {})) {
          const assertion = expected[cursor++];
          if (!assertion || assertion.step !== index + 1 || outputs[assertion.key] !== signal) {
            throw new Error(where + ': could not align simulator assertions with PLCSIM');
          }
          checkpoints.push({ caseIndex: i, step: steps.length, kind, signal, key: assertion.key,
            caseStep: assertion.step, model: assertion.actual, tolerance: runtimeStep.tolerance });
        }
      }
    }
  }
  return { steps, checkpoints };
}

function comparable(value) {
  if (typeof value === 'boolean') return Number(value);
  if (typeof value === 'string' && /^(?:L?(?:TIME|T)|S5TIME|S5T)#/i.test(value)) return S.parseTime(value);
  return value;
}

function matches(a, b, tolerance) {
  a = comparable(a);
  b = comparable(b);
  if (typeof a === 'number' && typeof b === 'number' && (!Number.isInteger(a) || !Number.isInteger(b))) {
    return Math.abs(a - b) <= tolerance;
  }
  return a === b;
}

async function verifyPlcsimSuite(bridge, args, candidate, manifest = P.readManifest(args.manifestPath)) {
  if (typeof args.instanceName !== 'string' || !args.instanceName.trim()) throw new Error('verify_suite requires an explicit instanceName');
  const timeoutMs = args.timeoutMs ?? 120000;
  const sampleIntervalMs = args.sampleIntervalMs ?? 10;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 240000 ||
      !Number.isSafeInteger(sampleIntervalMs) || sampleIntervalMs < 10 || sampleIntervalMs > 1000) {
    throw new Error('verify_suite needs timeoutMs 1000–240000 and sampleIntervalMs 10–1000');
  }
  P.rejectScanChecks(manifest, 'PLCSIM wall-clock checkpoints');
  if (!manifest.strictSymbols) throw new Error('verify_suite requires strictSymbols: true');
  const model = P.runProject(args.manifestPath, { manifest, candidate, trace: false });
  const summary = P.summarizeReport(model);
  if (!model.ok) return { ok: false, status: 'model_failed', model: summary };
  const { steps, checkpoints } = buildSequence(manifest, model, args, timeoutMs);
  const status = await bridge.call('plcsim_runtime', { action: 'status' });
  if (!status.runtimeAvailable) return { ok: false, status: 'runtime_unavailable', reason: status.runtimeNote, model: summary };
  const instance = status.instances?.find(item => item.name === args.instanceName);
  if (!instance || instance.id === undefined || !/^run$/i.test(instance.operatingState)) {
    return { ok: false, status: 'instance_not_ready', instanceName: args.instanceName, model: summary };
  }
  const result = await bridge.call('plcsim_runtime', {
    action: 'run_sequence', instanceName: args.instanceName, expectedInstanceId: instance.id,
    requireRun: true, sampleIntervalMs, timeoutMs, steps,
  }, 300000);
  const cases = manifest.cases.map(test => ({ name: test.name, ...(test.requirementIds && { requirementIds: test.requirementIds }),
    matched: 0, total: 0 }));
  const assertions = result.assertions || [];
  const assertionKey = ({ step, kind, signal }) => JSON.stringify([step, kind, signal]);
  const byCheckpoint = new Map(assertions.map(assertion => [assertionKey(assertion), assertion]));
  if (byCheckpoint.size !== checkpoints.length || assertions.length !== checkpoints.length) {
    return { ok: false, status: 'incomplete_runtime_report', expected: checkpoints.length, received: assertions.length, model: summary };
  }
  for (const check of checkpoints) {
    const actual = byCheckpoint.get(assertionKey(check));
    if (!actual) return { ok: false, status: 'incomplete_runtime_report', missing: { step: check.caseStep, key: check.key }, model: summary };
    const row = cases[check.caseIndex];
    row.total++;
    if (actual.ok === true && matches(check.model, actual.actual, check.tolerance)) {
      row.matched++;
    } else if (!row.firstDifference) {
      row.firstDifference = { step: check.caseStep, kind: check.kind, key: check.key, signal: check.signal,
        model: check.model, plcsim: actual.actual, expectationPassed: actual.ok, atMs: actual.tMs };
    }
  }
  const ok = result.passed === true && cases.every(test => test.matched === test.total);
  return { ok, status: ok ? 'matched' : 'mismatch', instanceName: result.instanceName, mode: 'wall_clock_checkpoints',
    elapsedMs: result.elapsedMs, model: summary, cases };
}

module.exports = { verifyPlcsimSuite };
