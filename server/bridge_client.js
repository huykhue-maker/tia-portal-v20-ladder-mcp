'use strict';
// Persistent client for TiaBridge.exe + workspace helpers (backups, exports, learned catalog, SIM table CSV).

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { performance } = require('node:perf_hooks');
const L = require('./ladder/learn');
const { portalVersion } = require('./tia_profile');

const ROOT = path.resolve(__dirname, '..');
const BACKUPS_DIR = path.join(ROOT, 'backups');
const EXPORTS_DIR = path.join(ROOT, 'exports');
const READ_ONLY = new Set([
  'status', 'suite_snapshot', 'download_snapshot', 'list_devices', 'list_blocks', 'list_tags', 'list_types',
  'list_tech_objects', 'list_connections', 'existing_object', 'export_block', 'export_type',
  'cross_reference', 'sim_codec_self_test',
]);
const LONG_RUNNING = new Set([
  'open_project', 'create_project', 'save_project', 'compile', 'suite_snapshot', 'download_snapshot', 'prepare_download', 'download', 'station_upload', 'connect',
]);

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}
ensureDir(BACKUPS_DIR);
ensureDir(EXPORTS_DIR);

function safeName(s) {
  return String(s || 'unnamed').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
}

function timestamp() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}

function transportError(code, message, command, outcome) {
  return Object.assign(new Error(message), { code, command, outcome });
}

class BridgeClient {
  constructor({ version = process.env.TIA_PORTAL_VERSION, executable, executableArgs = [] } = {}) {
    this.portalVersion = portalVersion(version);
    const binaryName = this.portalVersion === '16' ? 'TiaBridge.V16.exe' : 'TiaBridge.exe';
    this.executable = executable ?? path.join(ROOT, 'bridge', binaryName);
    this.executableArgs = executableArgs;
    this.proc = null;
    this.nextId = 1;
    this.pending = new Map();
    this.recentCommands = [];
    this.lastUncertain = null;
    this.learnedFile = path.join(EXPORTS_DIR, this.portalVersion === '16' ? 'learned_catalog_v16.json' : 'learned_catalog.json');
    this.learned = this.loadLearned();
    this.projectPath = '';
    this.scopeKey = '';
    this.scopes = new Map();
    this.defaultPlcs = new Map();
    this.setScope('', '');
  }

  loadLearned() {
    try {
      if (fs.existsSync(this.learnedFile)) {
        const saved = JSON.parse(fs.readFileSync(this.learnedFile, 'utf8'));
        return { ...saved, calls: {} };
      }
    } catch { }
    return L.emptyLearned();
  }

  saveLearned() {
    try {
      ensureDir(EXPORTS_DIR);
      const { calls, ...globalOnly } = this.learned;
      fs.writeFileSync(this.learnedFile, JSON.stringify(globalOnly, null, 2), 'utf8');
    } catch { }
  }

  setScope(projectPath, plcName) {
    if (projectPath !== undefined) this.projectPath = projectPath || '';
    const projectKey = this.projectPath.toLowerCase();
    if (plcName && !this.defaultPlcs.has(projectKey)) this.defaultPlcs.set(projectKey, plcName);
    const resolvedPlc = plcName || this.defaultPlcs.get(projectKey) || '';
    const key = JSON.stringify([projectKey, String(resolvedPlc).toLowerCase()]);
    if (!this.scopes.has(key)) this.scopes.set(key, { tags: {}, dbs: {}, udts: {}, calls: {} });
    this.scopeKey = key;
    this.learned.calls = this.scopes.get(key).calls;
  }

  resolveDefaultPlc(plcName) {
    if (!plcName) return;
    const emptyKey = JSON.stringify([this.projectPath.toLowerCase(), '']);
    const resolvedKey = JSON.stringify([this.projectPath.toLowerCase(), plcName.toLowerCase()]);
    if (this.scopes.has(emptyKey) && !this.scopes.has(resolvedKey)) this.scopes.set(resolvedKey, this.scopes.get(emptyKey));
    this.defaultPlcs.set(this.projectPath.toLowerCase(), plcName);
    this.setScope(undefined, plcName);
  }

  invalidateObject(name) {
    for (const [key, cache] of this.scopes) {
      if (key !== this.scopeKey) continue;
      for (const map of [cache.dbs, cache.udts, cache.calls]) for (const entry of Object.keys(map)) if (entry.toLowerCase() === name.toLowerCase()) delete map[entry];
    }
  }

  clearProjectScope() {
    this.projectPath = '';
    this.scopes.clear();
    this.defaultPlcs.clear();
    this.setScope('', '');
  }

  get tagsCache() { return this.scopes.get(this.scopeKey).tags; }
  set tagsCache(value) { this.scopes.get(this.scopeKey).tags = value; }
  get dbsCache() { return this.scopes.get(this.scopeKey).dbs; }
  set dbsCache(value) { this.scopes.get(this.scopeKey).dbs = value; }
  get udtsCache() { return this.scopes.get(this.scopeKey).udts; }
  set udtsCache(value) { this.scopes.get(this.scopeKey).udts = value; }

  diagnostics() {
    const waiting = [...this.pending.values()].find(waiter => waiter.abandoned);
    return {
      draining: waiting ? { command: waiting.command, elapsedMs: Math.round(performance.now() - waiting.started) } : null,
      lastUncertain: this.lastUncertain,
      recentCommands: [...this.recentCommands],
    };
  }

  recordCommand(waiter, outcome) {
    const elapsedMs = Math.round(performance.now() - waiter.started);
    this.recentCommands.push({ command: waiter.command, elapsedMs, outcome });
    if (this.recentCommands.length > 12) this.recentCommands.shift();
  }

  abandon(waiter, code, message, sent = true) {
    if (waiter.abandoned) return;
    waiter.abandoned = true;
    clearTimeout(waiter.timer);
    const unknown = sent && waiter.mutates;
    if (unknown) this.lastUncertain = { command: waiter.command, requestId: waiter.id, resolution: 'pending' };
    const outcome = unknown ? 'unknown' : 'failed';
    this.recordCommand(waiter, outcome);
    if (unknown) message += '. The operation may already have changed state. Inspect the target before retrying.';
    waiter.reject(transportError(code, message, waiter.command, outcome));
  }

  ensureStarted() {
    if (this.proc) return; // The close handler owns cleanup, including any final stdout replies.
    if (!fs.existsSync(this.executable)) {
      throw new Error(path.basename(this.executable) + ' not found at ' + this.executable + '. Run build.ps1 -PortalVersion ' + this.portalVersion + ' first.');
    }
    const proc = spawn(this.executable, this.executableArgs, {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    this.proc = proc;
    let stdout = '';
    let stderr = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', chunk => {
      if (this.proc !== proc) return;
      stdout += chunk;
      let idx;
      while ((idx = stdout.indexOf('\n')) >= 0) {
        const line = stdout.slice(0, idx).trim();
        stdout = stdout.slice(idx + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        const waiter = this.pending.get(msg.id);
        if (!waiter) continue;
        this.pending.delete(msg.id);
        clearTimeout(waiter.timer);
        if (waiter.abandoned) {
          if (this.lastUncertain?.requestId === waiter.id) {
            this.lastUncertain.resolution = msg.ok ? 'bridge_replied' : 'bridge_replied_error';
            if (typeof msg.data?.state === 'string') this.lastUncertain.reportedState = msg.data.state;
          }
          continue;
        }
        this.recordCommand(waiter, msg.ok ? 'success' : 'error');
        if (msg.ok) waiter.resolve(msg.data);
        else waiter.reject(new Error(msg.error || 'Bridge error'));
      }
    });
    proc.stderr.setEncoding('utf8');
    proc.stderr.on('data', chunk => {
      stderr = (stderr + chunk).slice(-2048);
    });
    function rememberStreamError(error) { stderr = (stderr + '\n' + error.message).slice(-2048); }
    proc.stdin.on('error', rememberStreamError);
    proc.on('error', rememberStreamError);
    proc.on('close', (code, signal) => {
      if (this.proc !== proc) return;
      const suffix = stderr.trim() ? ' | stderr: ' + stderr.trim() : '';
      for (const waiter of this.pending.values()) {
        this.abandon(waiter, 'BRIDGE_EXIT', path.basename(this.executable) + ' exited (' + (signal || code) + ')' + suffix, !!proc.pid);
        if (this.lastUncertain?.requestId === waiter.id) this.lastUncertain.resolution = 'bridge_disconnected';
      }
      this.pending.clear();
      this.proc = null;
      this.clearProjectScope();
    });
  }

  call(cmd, args, timeoutMs) {
    const draining = [...this.pending.values()].find(waiter => waiter.abandoned);
    if (draining) {
      throw transportError('BRIDGE_BUSY', 'Wait for the previous bridge operation (' + draining.command + ') to finish. Check tia_status.', cmd, 'not_started');
    }
    this.ensureStarted();
    const proc = this.proc;
    const id = this.nextId++;
    const timeout = timeoutMs || (LONG_RUNNING.has(cmd) ? 180000 : 60000);
    return new Promise((resolve, reject) => {
      const waiter = { id, command: cmd, resolve, reject, started: performance.now(), mutates: !READ_ONLY.has(cmd) };
      waiter.timer = setTimeout(() => this.abandon(waiter, 'BRIDGE_TIMEOUT', 'Bridge command "' + cmd + '" timed out after ' + timeout + ' ms'), timeout);
      this.pending.set(id, waiter);
      let payload;
      try {
        payload = JSON.stringify({ id, cmd, args: args || {} }) + '\n';
      } catch (err) {
        this.pending.delete(id);
        this.abandon(waiter, 'BRIDGE_REQUEST', err.message, false);
        return;
      }
      proc.stdin.write(payload, 'utf8', error => {
        if (error && this.pending.has(id)) this.abandon(waiter, 'BRIDGE_WRITE', error.message, !!proc.pid);
      });
    });
  }

  shutdown() {
    if (this.proc?.stdin.writable) this.proc.stdin.end();
  }

  // -------------------- Backup & Export helpers --------------------
  exportFilePath(name, ext) {
    ensureDir(EXPORTS_DIR);
    return path.join(EXPORTS_DIR, safeName(name) + (ext || '.xml'));
  }

  uniqueExportPath(name, ext) {
    ensureDir(EXPORTS_DIR);
    return path.join(EXPORTS_DIR, safeName(name) + '__' + crypto.randomBytes(8).toString('hex') + (ext || '.xml'));
  }

  saveBackup(blockName, xmlContent) {
    ensureDir(BACKUPS_DIR);
    const fname = safeName(blockName) + '__' + timestamp() + '_' + crypto.randomBytes(6).toString('hex') + '.xml';
    const full = path.join(BACKUPS_DIR, fname);
    fs.writeFileSync(full, xmlContent, { encoding: 'utf8', flag: 'wx' });
    return full;
  }

  listBackups(blockName) {
    ensureDir(BACKUPS_DIR);
    const prefix = blockName ? safeName(blockName) + '__' : '';
    return fs.readdirSync(BACKUPS_DIR)
      .filter(f => f.endsWith('.xml') && (!prefix || f.startsWith(prefix)))
      .sort()
      .reverse()
      .map(f => {
        const full = path.join(BACKUPS_DIR, f);
        const st = fs.statSync(full);
        return { file: f, path: full, size: st.size, mtime: st.mtime.toISOString() };
      }).sort((a, b) => b.mtime.localeCompare(a.mtime));
  }

  offlineBackupLabel(xmlPath) {
    const real = fs.realpathSync.native(xmlPath);
    const key = process.platform === 'win32' ? real.toLowerCase() : real;
    return path.parse(real).name + '__' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 24);
  }

  writeSimTableCsv(name, rows) {
    ensureDir(EXPORTS_DIR);
    const full = path.join(EXPORTS_DIR, safeName(name || 'sim_table') + '_SIMTable.csv');
    const header = 'Name,Address,DataType,DisplayFormat,ModifyValue,Comment';
    const escCsv = v => {
      const s = String(v === undefined || v === null ? '' : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [header];
    for (const r of rows) {
      const fmt = r.type === 'Bool' ? 'Bool' : (/Real/i.test(r.type) ? 'Floating-point' : 'DEC');
      lines.push([r.name, r.address || '', r.type || 'Bool', fmt, r.modifyValue !== undefined ? r.modifyValue : '', r.comment || ''].map(escCsv).join(','));
    }
    fs.writeFileSync(full, '\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');
    return full;
  }
}

module.exports = { BridgeClient, ROOT, BACKUPS_DIR, EXPORTS_DIR, ensureDir, safeName };
