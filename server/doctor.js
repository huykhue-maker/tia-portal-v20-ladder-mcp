'use strict';
// Environment Doctor & 1-Click MCP Client Config Generator for tia-portal-v20-ladder-mcp.
// Zero external dependencies.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const { buildInfo } = require('./build_info');
const { capabilities } = require('./tia_profile');

const ROOT = path.resolve(__dirname, '..');
const SUPPORTED_VERSIONS = ['20', '16'];
const SCAN_VERSIONS = ['21', '20', '19', '18', '17', '16'];

function checkOpennessGroup() {
  if (process.platform !== 'win32') return { checked: false, inGroup: false, user: os.userInfo().username };
  const res = spawnSync('whoami', ['/groups'], { encoding: 'utf8', timeout: 4000, windowsHide: true });
  const text = (res.stdout || '') + '\n' + (res.stderr || '');
  const inGroup = /Siemens TIA Openness/i.test(text);
  const who = spawnSync('whoami', [], { encoding: 'utf8', timeout: 4000, windowsHide: true });
  return { checked: res.status === 0, inGroup, user: (who.stdout || os.userInfo().username).trim() };
}

function detectInstallations() {
  const found = [];
  if (process.platform !== 'win32') return found;
  const base = 'C:\\Program Files\\Siemens\\Automation';
  for (const v of SCAN_VERSIONS) {
    const dir = path.join(base, 'Portal V' + v, 'PublicAPI', 'V' + v);
    const dll = path.join(dir, 'Siemens.Engineering.dll');
    if (fs.existsSync(dll)) {
      found.push({
        version: v,
        apiDir: dir,
        dll,
        supported: SUPPORTED_VERSIONS.includes(v),
      });
    }
  }
  if (process.env.TIA_PUBLIC_API_DIR) {
    const customDir = process.env.TIA_PUBLIC_API_DIR;
    const dll = path.join(customDir, 'Siemens.Engineering.dll');
    if (fs.existsSync(dll) && !found.some(f => f.apiDir.toLowerCase() === customDir.toLowerCase())) {
      const m = /V(\d+)/i.exec(customDir);
      const v = m ? m[1] : (process.env.TIA_PORTAL_VERSION || '20');
      found.unshift({ version: v, apiDir: customDir, dll, supported: SUPPORTED_VERSIONS.includes(v), custom: true });
    }
  }
  return found;
}

function collectDiagnostics() {
  const isWin = process.platform === 'win32';
  const cscPath = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe';
  const cscFound = isWin && fs.existsSync(cscPath);
  const group = checkOpennessGroup();
  const portals = detectInstallations();
  const bridgeV20 = path.join(ROOT, 'bridge', 'TiaBridge.exe');
  const bridgeV16 = path.join(ROOT, 'bridge', 'TiaBridge.V16.exe');
  const simDir = process.env.TIA_PLCSIM_RUNTIME_DIR || 'C:\\Program Files\\Siemens\\Automation\\PLCSIM_V20\\resources\\bin\\wwwroot\\assets\\lib\\runtime';
  const simDll = path.join(simDir, 'Siemens.Simatic.Simulation.Runtime.Api.x64.dll');
  const plcsimDllFound = isWin && fs.existsSync(simDll);
  const build = buildInfo();

  const actions = [];
  if (isWin && !group.inGroup) {
    const shortUser = group.user.split('\\').pop();
    actions.push('Run in Administrator PowerShell: net localgroup "Siemens TIA Openness" "' + shortUser + '" /add  (then sign out and sign in once)');
  }
  if (isWin && portals.some(p => p.version === '20') && !fs.existsSync(bridgeV20)) {
    actions.push('Build V20 bridge: powershell -ExecutionPolicy Bypass -File .\\build.ps1');
  }
  if (isWin && portals.some(p => p.version === '16') && !fs.existsSync(bridgeV16)) {
    actions.push('Build V16 bridge: powershell -ExecutionPolicy Bypass -File .\\build.ps1 -PortalVersion 16');
  }
  if (isWin && !portals.length) {
    actions.push('No Siemens TIA Portal Openness DLL found in default folder. Offline simulation works with Node.js only; for live TIA, set TIA_PUBLIC_API_DIR.');
  }

  return {
    server: build,
    platform: { os: process.platform, arch: process.arch, node: process.version, root: ROOT },
    offlineReady: true,
    liveReady: isWin && cscFound && group.inGroup && portals.some(p => p.supported) && (fs.existsSync(bridgeV20) || fs.existsSync(bridgeV16)),
    checks: {
      csc: { ok: cscFound, path: cscPath },
      opennessGroup: group,
      portals,
      bridges: {
        v20: { built: fs.existsSync(bridgeV20), path: bridgeV20, tools: capabilities('20').toolCount },
        v16: { built: fs.existsSync(bridgeV16), path: bridgeV16, tools: capabilities('16').toolCount },
      },
      plcsimAdvancedApi: { found: plcsimDllFound, path: simDll },
    },
    actions,
  };
}

function buildMcpConfig(diag, requestedVersion) {
  const version = requestedVersion || (diag.checks.portals.find(p => p.version === '20') ? '20'
    : diag.checks.portals.find(p => p.version === '16') ? '16' : '20');
  const detected = diag.checks.portals.find(p => p.version === version);
  const apiDir = detected ? detected.apiDir : ('C:\\Program Files\\Siemens\\Automation\\Portal V' + version + '\\PublicAPI\\V' + version);
  const key = version === '16' ? 'tia-portal-v16' : 'tia-portal-v20';
  const env = { TIA_PUBLIC_API_DIR: apiDir };
  if (version === '16') env.TIA_PORTAL_VERSION = '16';
  return {
    serverKey: key,
    config: {
      mcpServers: {
        [key]: {
          command: 'node',
          args: [path.join(ROOT, 'server', 'index.js')],
          cwd: ROOT,
          env,
        },
      },
    },
  };
}

function mergeConfigFile(targetPath, entryKey, entryObj) {
  const resolved = path.resolve(targetPath);
  let existing = {};
  if (fs.existsSync(resolved)) {
    const raw = fs.readFileSync(resolved, 'utf8');
    fs.writeFileSync(resolved + '.bak', raw, 'utf8');
    existing = JSON.parse(raw.replace(/^\uFEFF/, ''));
  }
  if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
    throw new Error('Existing config file is not a JSON object: ' + resolved);
  }
  existing.mcpServers = existing.mcpServers && typeof existing.mcpServers === 'object' ? existing.mcpServers : {};
  existing.mcpServers[entryKey] = entryObj;
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, JSON.stringify(existing, null, 2) + '\n', 'utf8');
  return resolved;
}

function formatDoctorText(diag, version) {
  const lines = [];
  const badge = ok => ok ? '[PASS]' : '[WARN]';
  lines.push('=== TIA Portal MCP Environment Doctor (v' + diag.server.version + ') ===');
  lines.push('[PASS] Node.js: ' + diag.platform.node + ' (' + diag.platform.os + '/' + diag.platform.arch + ')');
  lines.push('[PASS] Repo root: ' + diag.platform.root);
  lines.push('[PASS] Offline LAD Engine & Simulator: READY (zero external npm dependencies)');
  if (process.platform === 'win32') {
    lines.push(badge(diag.checks.csc.ok) + ' .NET Framework 4.8 csc.exe: ' + (diag.checks.csc.ok ? 'found' : 'missing at ' + diag.checks.csc.path));
    lines.push(badge(diag.checks.opennessGroup.inGroup) + ' Windows user "' + diag.checks.opennessGroup.user + '" in "Siemens TIA Openness": ' + diag.checks.opennessGroup.inGroup);
    if (diag.checks.portals.length) {
      for (const p of diag.checks.portals) {
        lines.push((p.supported ? '[PASS]' : '[INFO]') + ' Detected TIA Portal V' + p.version + ' Openness: ' + p.apiDir + (p.supported ? ' (supported)' : ' (detected; not yet in V16/V20 profile)'));
      }
    } else {
      lines.push('[WARN] Detected TIA Portal Openness: none found in default Siemens folder');
    }
    lines.push(badge(diag.checks.bridges.v20.built) + ' V20 Bridge (TiaBridge.exe, ' + diag.checks.bridges.v20.tools + ' tools): ' + (diag.checks.bridges.v20.built ? 'built' : 'not built'));
    lines.push((diag.checks.bridges.v16.built ? '[PASS]' : '[INFO]') + ' V16 Bridge (TiaBridge.V16.exe, ' + diag.checks.bridges.v16.tools + ' tools): ' + (diag.checks.bridges.v16.built ? 'built' : 'not built'));
    lines.push('[INFO] S7-PLCSIM Advanced Runtime API DLL: ' + (diag.checks.plcsimAdvancedApi.found ? 'found' : 'not found (standard PLCSIM GUI uses SIM Table CSV)'));
  } else {
    lines.push('[INFO] Non-Windows OS detected: live TIA Portal Openness requires Windows x64; offline LAD DSL & simulation run natively.');
  }
  lines.push('SUMMARY: Offline=' + (diag.offlineReady ? 'READY' : 'ERROR') + ' | Live TIA=' + (diag.liveReady ? 'READY' : 'NEEDS SETUP'));
  if (diag.actions.length) {
    lines.push('');
    lines.push('Recommended next steps:');
    for (const a of diag.actions) lines.push('  - ' + a);
  }
  const { config } = buildMcpConfig(diag, version);
  lines.push('');
  lines.push('Ready-to-paste MCP client config (run with --write-config <path> to auto-merge):');
  lines.push(JSON.stringify(config, null, 2));
  return lines.join('\n');
}

if (require.main === module) {
  const usage = 'Usage: node server/doctor.js [--json] [--print-config] [--write-config <json-path>] [--version 16|20]';
  try {
    const { values } = parseArgs({
      args: process.argv.slice(2),
      options: {
        json: { type: 'boolean', default: false },
        'print-config': { type: 'boolean', default: false },
        'write-config': { type: 'string' },
        version: { type: 'string' },
        help: { type: 'boolean', default: false },
      },
    });
    if (values.help) {
      console.log(usage);
    } else {
      if (values.version && !SUPPORTED_VERSIONS.includes(values.version)) {
        throw new Error('--version must be 16 or 20');
      }
      const diag = collectDiagnostics();
      if (values['write-config']) {
        const { serverKey, config } = buildMcpConfig(diag, values.version);
        const written = mergeConfigFile(values['write-config'], serverKey, config.mcpServers[serverKey]);
        console.log('Merged MCP server "' + serverKey + '" into ' + written);
      } else if (values['print-config']) {
        console.log(JSON.stringify(buildMcpConfig(diag, values.version).config, null, 2));
      } else if (values.json) {
        console.log(JSON.stringify(diag, null, 2));
      } else {
        console.log(formatDoctorText(diag, values.version));
      }
    }
  } catch (err) {
    console.error(err.message + '\n' + usage);
    process.exitCode = 2;
  }
}

module.exports = { collectDiagnostics, buildMcpConfig, mergeConfigFile, formatDoctorText };
