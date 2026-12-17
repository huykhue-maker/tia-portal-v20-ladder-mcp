'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const { once } = require('node:events');
const { performance } = require('node:perf_hooks');
const { createInterface } = require('node:readline');
const { readBlock, formatBlock } = require('../../server/ladder/block');
const { parseManifest, runProject, summarizeReport } = require('../../server/ladder/project');

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const elapsed = start => Math.round((performance.now() - start) * 100) / 100;
const definitionPath = path.join(__dirname, 'benchmark.json');
const measurementKeys = ['wallMs', 'mcpCalls', 'inputTokens', 'outputTokens', 'cachedInputTokens'];

function benchmark() {
  const normalized = text => text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const definitionText = fs.readFileSync(definitionPath, 'utf8');
  const definition = JSON.parse(normalized(definitionText));
  const hash = createHash('sha256').update(normalized(definitionText));
  const ids = new Set();
  const tasks = definition.tasks.map(task => {
    if (!/^[a-z][a-z0-9-]*$/.test(task.id) || ids.has(task.id)) throw new Error('Invalid or duplicate benchmark task ID ' + task.id);
    ids.add(task.id);
    const suitePath = path.join(__dirname, task.suite);
    const suite = fs.readFileSync(suitePath, 'utf8');
    hash.update('\0').update(task.id).update('\0').update(normalized(suite));
    return { ...task, suitePath, suite, manifest: parseManifest(suite) };
  });
  return { id: definition.id, sha256: hash.digest('hex'), tasks };
}

function sumMeasurements(attempts, key) {
  if (!attempts.length || attempts.some(attempt => attempt[key] === undefined)) return null;
  return attempts.reduce((sum, attempt) => sum + attempt[key], 0);
}

function taskResult(id, attempts) {
  const firstPassIndex = attempts.findIndex(attempt => attempt.ok);
  const considered = firstPassIndex < 0 ? attempts : attempts.slice(0, firstPassIndex + 1);
  const passed = firstPassIndex >= 0;
  const usage = Object.fromEntries(measurementKeys.map(key => [key, sumMeasurements(considered, key)]));
  return {
    id, passed, firstPass: firstPassIndex === 0, revisions: Math.max(considered.length - 1, 0),
    attemptsToPass: passed ? considered.length : null,
    timeToPassMs: passed ? usage.wallMs : null, usage, attempts,
  };
}

function report(benchmark, kind, tasks, extra = {}) {
  const timed = tasks.flatMap(task => task.timeToPassMs === null ? [] : [task.timeToPassMs]).sort((a, b) => a - b);
  const middle = timed.length >> 1;
  const firstPass = tasks.filter(task => task.firstPass).length;
  const attempted = tasks.filter(task => task.attempts.length);
  const usage = Object.fromEntries(measurementKeys.map(key => [
    key, sumMeasurements(attempted.map(task => ({ [key]: task.usage[key] ?? undefined })), key),
  ]));
  return {
    kind, benchmark: benchmark.id, benchmarkSha256: benchmark.sha256,
    summary: {
      total: tasks.length,
      attempted: attempted.length,
      passed: tasks.filter(task => task.passed).length,
      firstPass, firstPassRate: firstPass / tasks.length,
      revisions: tasks.reduce((sum, task) => sum + task.revisions, 0),
      timedPasses: timed.length,
      medianTimeToPassMs: timed.length ? Math.round(100 * (timed[middle] + timed[timed.length - 1 - middle]) / 2) / 100 : null,
      usage,
    },
    tasks, ...extra,
  };
}

function codexMeasurements(file) {
  const events = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line));
  const toolIds = new Set();
  const usage = { inputTokens: 0, outputTokens: 0, cachedInputTokens: 0 };
  let turns = 0;
  let failedTurns = 0;
  for (const event of events) {
    if (event.type === 'item.started' || event.type === 'item.completed') {
      if (event.item?.type === 'mcp_tool_call' && typeof event.item.id === 'string') toolIds.add(event.item.id);
    } else if (event.type === 'turn.completed') {
      const { input_tokens, output_tokens, cached_input_tokens } = event.usage || {};
      if (![input_tokens, output_tokens, cached_input_tokens].every(value => Number.isSafeInteger(value) && value >= 0) ||
          cached_input_tokens > input_tokens) throw new Error('Invalid Codex turn usage in ' + file);
      usage.inputTokens += input_tokens;
      usage.outputTokens += output_tokens;
      usage.cachedInputTokens += cached_input_tokens;
      turns++;
    } else if (event.type === 'turn.failed') failedTurns++;
  }
  if (!turns && !failedTurns) throw new Error('Codex trace has no completed or failed turn: ' + file);
  return { mcpCalls: toolIds.size, ...(turns && !failedTurns && usage) };
}

function attemptMeasurements(attempt, recordDir) {
  if (attempt.codexJsonl !== undefined && (typeof attempt.codexJsonl !== 'string' || !attempt.codexJsonl.trim())) {
    throw new Error('codexJsonl must be a path');
  }
  const derived = attempt.codexJsonl ? codexMeasurements(path.resolve(recordDir, attempt.codexJsonl)) : {};
  const values = {};
  for (const key of measurementKeys) {
    const value = attempt[key] ?? derived[key];
    if (value === undefined) continue;
    if (value < 0 || (key === 'wallMs' ? !Number.isFinite(value) : !Number.isSafeInteger(value))) {
      throw new Error('Invalid measurement ' + key);
    }
    if (derived[key] !== undefined && derived[key] !== value) {
      throw new Error('Manual measurement conflicts with Codex trace: ' + key);
    }
    values[key] = value;
  }
  if (values.cachedInputTokens > values.inputTokens) throw new Error('cachedInputTokens exceeds inputTokens');
  return values;
}

function score(benchmark, recordPath) {
  const record = readJson(recordPath);
  if (record.benchmarkSha256 !== benchmark.sha256) throw new Error('Agent record benchmarkSha256 differs from the frozen benchmark');
  if (!record.tasks || typeof record.tasks !== 'object' || Array.isArray(record.tasks)) throw new Error('Expected agent record tasks by ID');
  const taskIds = new Set(benchmark.tasks.map(task => task.id));
  for (const id of Object.keys(record.tasks)) if (!taskIds.has(id)) throw new Error('Unknown benchmark task ' + id);
  const recordDir = path.dirname(path.resolve(recordPath));
  const tasks = benchmark.tasks.map(task => {
    const submitted = Object.hasOwn(record.tasks, task.id) ? record.tasks[task.id] : [];
    if (!Array.isArray(submitted)) throw new Error(task.id + ': expected an array of attempts');
    const attempts = submitted.map((attempt, index) => {
      if (typeof attempt?.blockDir !== 'string' || !attempt.blockDir.trim()) throw new Error(task.id + ': attempt needs blockDir');
      const measurements = attemptMeasurements(attempt, recordDir);
      const directory = path.resolve(recordDir, attempt.blockDir);
      const started = performance.now();
      let verdict;
      try {
        verdict = summarizeReport(runProject(task.suitePath, { manifest: task.manifest, candidate: { directory }, trace: false }));
      } catch (error) {
        verdict = { ok: false, error: error.message };
      }
      return { attempt: index + 1, ...measurements, verificationMs: elapsed(started), ...verdict };
    });
    return taskResult(task.id, attempts);
  });
  return report(benchmark, 'agent-record', tasks);
}

async function withMcp(run) {
  const child = spawn(process.execPath, [path.resolve(__dirname, '../../server/index.js')], {
    stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true, env: { ...process.env, TIA_PORTAL_VERSION: '20' },
  });
  const closed = once(child, 'close');
  const lines = createInterface({ input: child.stdout });
  let id = 0;
  const rpc = (method, params) => new Promise((resolve, reject) => {
    const requestId = ++id;
    const timeout = setTimeout(() => {
      lines.off('line', onLine);
      reject(new Error('MCP timeout for ' + (params?.name || method)));
    }, 15000);
    function onLine(line) {
      const reply = JSON.parse(line);
      if (reply.id !== requestId) return;
      clearTimeout(timeout);
      lines.off('line', onLine);
      if (reply.error) reject(new Error(reply.error.message));
      else resolve(reply.result);
    }
    lines.on('line', onLine);
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: requestId, method, params }) + '\n');
  });
  try {
    const init = await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'lad-benchmark', version: '1' } });
    await run((name, args) => rpc('tools/call', { name, arguments: args }), init.serverInfo);
  } finally {
    child.stdin.end();
    const timeout = setTimeout(() => child.kill(), 5000);
    await closed;
    clearTimeout(timeout);
    lines.close();
  }
}

async function verify(call, task, blocks, directory) {
  const project = path.join(directory, 'blocks');
  fs.mkdirSync(project, { recursive: true });
  const suite = path.join(directory, 'suite.json');
  fs.writeFileSync(suite, task.suite);
  let mcpCalls = 0;
  let responseBytes = 0;
  async function measured(name, args) {
    const result = await call(name, args);
    mcpCalls++;
    responseBytes += Buffer.byteLength(JSON.stringify(result));
    if (result.isError) throw new Error(task.id + ': ' + result.content[0].text);
    return result.structuredContent;
  }
  const started = performance.now();
  for (const block of blocks) {
    if (!/^[A-Za-z_]\w*$/.test(block.name)) throw new Error('Invalid reference block name ' + block.name);
    await measured('tia_create_ladder_block', {
      ...block, networks: block.networks.map(dsl => ({ dsl })),
      importToTia: false, outXmlPath: path.join(project, block.name + '.xml'),
    });
  }
  const verification = performance.now();
  const result = await measured('tia_test_ladder_project', { manifestPath: suite });
  return { ...result, mcpCalls, responseBytes, verificationMs: elapsed(verification), wallMs: elapsed(started) };
}

// Measure only the generated reference blocks, outside the timed MCP calls.
function blockSizes(directory, blocks) {
  return blocks.map(({ name }) => {
    const xml = fs.readFileSync(path.join(directory, 'blocks', name + '.xml'), 'utf8');
    const parsed = readBlock(xml, { format: 'dsl' });
    return {
      name, xmlBytes: Buffer.byteLength(xml), formattedBytes: Buffer.byteLength(formatBlock(parsed)),
      networks: parsed.networks.length,
      editable: parsed.networks.filter(network => network.editable).length,
    };
  });
}

async function replay(benchmark) {
  const root = fs.realpathSync(os.tmpdir());
  const temp = fs.mkdtempSync(path.join(root, 'tia-lad-benchmark-'));
  const references = readJson(path.join(__dirname, 'references.json'));
  const tasks = [];
  const negativeControls = [];
  const sizes = [];
  let server;
  try {
    await withMcp(async (call, serverInfo) => {
      server = serverInfo;
      for (const task of benchmark.tasks) {
        const { blocks, mutant } = references[task.id];
        const directory = path.join(temp, task.id, 'reference');
        const baseline = await verify(call, task, blocks, directory);
        sizes.push(...blockSizes(directory, blocks));
        tasks.push(taskResult(task.id, [baseline]));
        const changed = structuredClone(blocks);
        changed.find(block => block.name === mutant.block).networks[mutant.network - 1] = mutant.dsl;
        const negative = await verify(call, task, changed, path.join(temp, task.id, 'negative'));
        negativeControls.push({ id: task.id, expectedFailure: mutant.detectedBy,
          detected: negative.coverage?.ids.failed.includes(mutant.detectedBy) === true, ...negative });
      }
    });
  } finally {
    const resolved = fs.realpathSync(temp);
    if (path.dirname(resolved) !== root || !path.basename(resolved).startsWith('tia-lad-benchmark-')) {
      throw new Error('Unexpected benchmark temporary directory');
    }
    fs.rmSync(resolved, { recursive: true, force: true });
  }
  const representation = {
    blocks: sizes,
    xmlBytes: sizes.reduce((sum, row) => sum + row.xmlBytes, 0),
    formattedBytes: sizes.reduce((sum, row) => sum + row.formattedBytes, 0),
  };
  return report(benchmark, 'reference-replay', tasks, { server, negativeControls, representation });
}

async function main() {
  const [command = 'reference', file, ...extra] = process.argv.slice(2);
  if (extra.length || !['reference', 'prompts', 'score'].includes(command) || (command === 'score') !== Boolean(file)) {
    throw new Error('Usage: node benchmarks/lad/run.js [reference | prompts | score <agent-run.json>]');
  }
  const frozen = benchmark();
  if (command === 'prompts') {
    console.log(JSON.stringify({
      benchmark: frozen.id, benchmarkSha256: frozen.sha256,
      tasks: frozen.tasks.map(({ id, title, prompt }) => ({ id, title, prompt })),
    }, null, 2));
    return;
  }
  const result = command === 'reference' ? await replay(frozen) : score(frozen, file);
  console.log(JSON.stringify(result, null, 2));
  if (result.summary.passed !== result.summary.total || result.negativeControls?.some(test => !test.detected)) process.exitCode = 1;
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
