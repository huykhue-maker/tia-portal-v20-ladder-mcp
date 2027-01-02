'use strict';
// Scan-cycle simulator for the Ladder AST (dry-run in RAM, no PLC needed).
// Supports IEC 61131-3 contacts/coils, OR/AND RLO, edge triggers, IEC timers/counters,
// dynamic array indexing, math/trig/analog scaling (NORM_X/SCALE_X/CONV/LIMIT),
// FC/FB calls, and S7-1200/1500 TO_PositioningAxis Motion Control (MC_Power/Reset/Home/Move*/Halt)!

const D = require('./dsl');
const { OutputEvidence } = require('./output_evidence');
const O = require('./operand');
const { checkCallWrites } = require('./call_writes');
const C = require('./catalog');

const RANGES = {
  SInt: [-128, 127], Int: [-32768, 32767], DInt: [-2147483648, 2147483647], USInt: [0, 255], UInt: [0, 65535], UDInt: [0, 4294967295],
  Byte: [0, 255], Word: [0, 65535], DWord: [0, 4294967295],
};
// JavaScript shifts wrap modulo 32. Never redirect a high slice to low bits.
function simulationSlice(op) {
  const slice = O.parseSlice(op.slice);
  if (!slice || (slice.index + 1) * { X: 1, B: 8, W: 16, D: 32 }[slice.kind] > 32) {
    throw new Error('Outside simulator 32-bit slice range: ' + O.text(op));
  }
  return slice;
}

const INTEGER = new Set(Object.keys(RANGES));
const MAX_SCANS = 100_000;
const MAX_TIMELINE_EVENTS = 10_000;

function roundToEven(value) {
  const lower = Math.floor(value);
  if (value - lower === 0.5) return lower % 2 === 0 ? lower : lower + 1;
  return Math.round(value);
}

// Use integer nanoseconds for scan scheduling. A floating-point conversion of
// 2.007s to 2007.0000000000002ms would add an entire scan at a 3ms period.
function durationNs(s) {
  if (typeof s !== 'string') return null;
  const m = /^(?:(?:L?(?:TIME|T)|S5TIME|S5T)#)?(-?[\d._]+(?:ms|us|ns|d|h|m|s)(?:[\d._]+(?:ms|us|ns|d|h|m|s))*)$/i.exec(String(s).trim());
  if (!m) return null;
  let total = 0n; const re = /([\d._]+)(ms|us|ns|d|h|m|s)/gi; let t;
  const mult = { d: 86400000000000n, h: 3600000000000n, m: 60000000000n,
    s: 1000000000n, ms: 1000000n, us: 1000n, ns: 1n };
  while ((t = re.exec(m[1]))) {
    const digits = t[1].replace(/_/g, '');
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(digits)) return null;
    const [whole, fraction = ''] = digits.split('.');
    const decimals = fraction.replace(/0+$/, '');
    if (whole.length > 24 || decimals.length > 16) return null;
    const numerator = BigInt(whole + decimals || '0') * mult[t[2].toLowerCase()];
    const scale = 10n ** BigInt(decimals.length);
    if (numerator % scale) return null; // no sub-nanosecond samples
    total += numerator / scale;
  }
  return m[1].startsWith('-') ? -total : total;
}
function parseTime(s) {
  if (typeof s === 'number') return s;
  const ns = durationNs(s);
  return ns === null ? null : Number(ns) / 1e6;
}
function durationLiteralType(text) {
  const prefix = /^(S5|L)?(?:TIME|T)#/i.exec(text);
  return prefix && (prefix[1] || '').toUpperCase() + 'Time';
}
function validDuration(type, ms) {
  if (type === 'Time') return Number.isInteger(ms) && ms >= -2147483648 && ms <= 2147483647;
  return type === 'LTime' && Number.isFinite(ms) && Math.abs(ms) * 1e6 <= Number.MAX_SAFE_INTEGER &&
    Math.round(ms * 1e6) / 1e6 === ms;
}
function validS5Time(type, ms) {
  // Keep milliseconds in memory, but require an exact three-digit tick count.
  return type === 'S5Time' && Number.isInteger(ms) && ms >= 0 &&
    [10, 100, 1000, 10000].some(tick => ms % tick === 0 && ms / tick <= 999);
}
function durationValidator(type) {
  return type === 'S5Time' ? validS5Time : validDuration;
}
function timeoutScans(value, scanMs) {
  // Numeric timeouts are milliseconds, unlike numeric run counts.
  return typeof value === 'number' ? Math.floor(value / scanMs)
    : Number(durationNs(value) / (BigInt(scanMs) * 1000000n));
}
function litValue(op) {
  const v = op.value;
  if (op.type === 'Bool' || /^(TRUE|FALSE)$/i.test(v)) return /^(TRUE|1)$/i.test(v);
  if (/^(?:L?Time|S5Time)$/i.test(op.type) || /^(?:L?(?:TIME|T)|S5TIME|S5T)#/i.test(v)) {
    const duration = parseTime(v);
    if (duration === null) throw new Error('Invalid time literal ' + v);
    return duration;
  }
  const h = /^(\d+)#([0-9A-Fa-f_]+)$/.exec(v);
  if (h) {
    const digits = h[2].replace(/_/g, '');
    const radix = Number(h[1]);
    // parseInt on its own accepts valid prefixes, e.g. 2#102 becomes 2.
    if (![2, 8, 10, 16].includes(radix) || !digits || [...digits].some(d => parseInt(d, 16) >= radix)) {
      throw new Error('Invalid integer literal ' + v);
    }
    return parseInt(digits, radix);
  }
  const n = Number(v); return Number.isNaN(n) ? v : n;
}
const textKind = type => /^(W?String|W?Char)(?:\[|$)/i.exec(type)?.[1].toLowerCase();
const isText = type => textKind(type) !== undefined;
function stringCapacity(type) {
  const bound = /^String\[\s*(\d+)\s*\]$/i.exec(type);
  return bound ? Number(bound[1]) : Infinity;
}

// Count Unicode code points only when the UTF-16 length cannot prove a fit.
// This simulator rule does not model PLC byte encoding.
function checkStringCapacity(value, capacity, pin) {
  if (value.length <= capacity) return;
  let count = 0;
  for (const _ of value) {
    if (++count > capacity) throw new Error('invalid ' + pin + ': String capacity exceeded (' + capacity + ')');
  }
}

function boolStart(value) {
  const token = /^(?:BOOL#)?(TRUE|FALSE|1|0)$/i.exec(value);
  return token ? /^(TRUE|1)$/i.test(token[1]) : undefined;
}

// Start values must round-trip through Number. Keep these limits separate
// from the arithmetic ranges used by the scan engine.
const START_RANGES = {
  ...RANGES,
  LInt: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  ULInt: [0, Number.MAX_SAFE_INTEGER],
  LWord: [0, Number.MAX_SAFE_INTEGER],
};
function arithmeticType(type) {
  // Keep canonical types on the fast path for repeated scans.
  if (!type || Object.hasOwn(START_RANGES, type) || type === 'Real' || type === 'LReal') return type;
  return C.dataType(type) || type;
}
function wordLogic(fn, type, values) {
  // Signed operands stay sign-extended. Recover bit 31 for unsigned outputs.
  // For 64-bit types, avoid JavaScript's implicit truncation to 32 bits.
  const wide = type === 'LWord' || type === 'ULInt' || type === 'LInt';
  const inputs = wide ? values.map(BigInt) : values;
  let result;
  switch (fn) {
    case 'W_AND': result = inputs.reduce((a, b) => a & b); break;
    case 'W_OR': result = inputs.reduce((a, b) => a | b); break;
    case 'W_XOR': result = inputs.reduce((a, b) => a ^ b); break;
    default: throw new Error('unsupported word logic ' + fn);
  }
  if (type === 'DWord' || type === 'UDInt') return result >>> 0;
  if (!Number.isSafeInteger(Number(result))) throw new Error('unsafe ' + type + ' logic result in ' + fn);
  return Number(result);
}

function wideShift(fn, type, input, count) {
  const signed = type === 'LInt';
  // Arithmetic right shift repeats the sign bit, even after 64 positions.
  if (count >= 64) return fn === 'SHR' && input < 0 ? -1 : 0;
  const x = BigInt(input), n = BigInt(count);
  const narrow = signed ? BigInt.asIntN : BigInt.asUintN;
  const result = Number(fn === 'SHL' ? narrow(64, x << n) : x >> n);
  if (!Number.isSafeInteger(result)) throw new Error('unsafe ' + type + ' shift result');
  return result;
}

function wideMath(fn, type, values) {
  const check = n => {
    if (!Number.isSafeInteger(n) || (type !== 'LInt' && n < 0)) {
      throw new Error('unsafe ' + type + ' result or operand in ' + fn);
    }
    return n;
  };
  // Check intermediate results too. Later terms can hide a loss of precision.
  values.forEach(check);
  switch (fn) {
    case 'ADD': return values.reduce((a, b) => check(a + b));
    case 'MUL': return values.reduce((a, b) => check(a * b));
    case 'SUB': return check(values[0] - values[1]);
    case 'DIV': return Number(BigInt(values[0]) / BigInt(values[1]));
    case 'MOD': return Number(BigInt(values[0]) % BigInt(values[1]));
    default: throw new Error('unsupported wide arithmetic ' + fn);
  }
}

const INTEGER_PREFIXES = { B: 'Byte', W: 'Word', DW: 'DWord', LW: 'LWord' };
function integerLiteralType(text) {
  const prefix = /^([A-Z]+)#/i.exec(text)?.[1].toUpperCase();
  return prefix && (INTEGER_PREFIXES[prefix] || C.dataType(prefix));
}

function integerStart(type, value) {
  const token = /^(?:([A-Z]+)#)?([+-]?\d(?:_?\d)*|(?:2|8|10|16)#[A-F0-9](?:_?[A-F0-9])*)$/i.exec(value);
  if (!token) return undefined;
  const prefix = token[1]?.toUpperCase();
  if (prefix && prefix !== type.toUpperCase() && INTEGER_PREFIXES[prefix] !== type) return undefined;
  const [min, max] = START_RANGES[type];
  let n;
  try { n = litValue(O.lit(type, token[2].replace(/_/g, ''))); }
  catch { return undefined; } // Invalid digit for the specified radix.
  return Number.isInteger(n) && n >= min && n <= max ? n : undefined;
}

function realLiteral(op) {
  // Number alone accepts empty text, hexadecimal and other non-decimal forms.
  const text = String(op.value).replace(/(?<=\d)_(?=\d)/g, '');
  const token = /^(?:(L?REAL)#)?([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?)$/i.exec(text);
  if (!token || (token[1] && op.type !== 'auto' && token[1].toUpperCase() !== op.type.toUpperCase())) return undefined;
  return Number(token[2]);
}

function startValue(member) {
  const type = C.dataType(member.type) || member.type;
  const value = String(member.startValue);
  if (/^Bool$/i.test(type)) {
    const initial = boolStart(value);
    if (initial === undefined) throw new Error('invalid Bool StartValue');
    return initial;
  }
  if (Object.hasOwn(START_RANGES, type)) {
    const initial = integerStart(type, value);
    if (initial === undefined) throw new Error('invalid ' + type + ' StartValue');
    return initial;
  }
  if (isText(type)) {
    const text = /^(?:[A-Z]+#)?(['"])(.*)\1$/is.exec(value);
    return text ? text[2].replaceAll(text[1] + text[1], text[1]) : value;
  }
  const literal = value.replace(/^(?:[A-Z][A-Z0-9_]*#)(?=-?\d)/i, '');
  return litValue(O.lit(type, /^(Time|LTime|S5Time)$/i.test(type) ? value : literal.replace(/(?<=\d)_(?=\d)/g, '')));
}
const num = v => (typeof v === 'boolean' ? (v ? 1 : 0) : (typeof v === 'number' ? v : (Number(v) || 0)));

class Frame { constructor() { this.locals = new Map(); this.timers = new Map(); this.counters = new Map(); this.inst = new Map(); } }

class Simulator {
  constructor(program, opts) {
    opts = opts || {};
    this.program = program; this.entry = opts.entry;
    this.scanMs = opts.scanMs === undefined ? 10 : opts.scanMs;
    if (!Number.isSafeInteger(this.scanMs) || this.scanMs <= 0) throw new Error('scanMs must be a positive integer.');
    this.time = 0; this.scans = 0;
    this.executedBlocks = new Set();
    this.globals = new Map(); this.gTimers = new Map(); this.gCounters = new Map(); this.gInst = new Map();
    this.axes = new Map(); // axisKey -> { pos, vel, enabled, homed, error, activeMove }
    this.mcInst = new Map(); // mcInstKey -> { execPrev, busy, done, aborted, error, target, speed }
    this.root = this.createFrame(this.program.blocks[this.entry]);
    this.warnings = new Set(); this.types = opts.types || (() => null);
    this.operands = new Map();
    this.bindings = new WeakMap();
    this.callPlans = new WeakMap();
    this.prev = new Map(); this.timeline = [];
    this.trace = opts.trace !== false;
    this.strictProject = opts.strictProject === true;
    this.timelineTruncated = false;
  }
  createFrame(block) {
    const frame = new Frame();
    frame.validateIndex = block?.validateIndex;
    frame.name = block?.name;
    for (const member of (block?.initialMembers || [])) frame.locals.set(O.text(O.local(member.name.split('.'))), startValue(member));
    return frame;
  }

  // Resolve dynamic array indices e.g. #Arr[#i] -> #Arr[2]
  resolveOperand(op, f) {
    if (!op.idx || !Object.keys(op.idx).length) return op;
    const resolvedIdx = {};
    const where = this.currentNetwork
      ? this.currentNetwork.block + ' NW' + this.currentNetwork.network + ' scan ' + (this.scans + 1)
      : f.name + ' @' + this.time + 'ms';
    for (const [compIdx, dims] of Object.entries(op.idx)) {
      resolvedIdx[compIdx] = dims.map(d => {
        const value = d.k === 'lit' && (f.validateIndex || /^(DInt|UDInt|LInt)$/.test(d.type)) ? O.indexLiteral(d) : this.read(d, f, !!f.validateIndex);
        if (f.validateIndex && !Number.isSafeInteger(value)) {
          throw new Error(where + ': expected an initialized integer index ' + O.text(d) + ' in ' + O.text(op));
        }
        return O.lit('auto', String(Math.trunc(num(value))));
      });
    }
    const resolved = op.k === 'local' ? O.local(op.path, resolvedIdx, op.slice) : O.global(op.path, resolvedIdx, op.slice);
    f.validateIndex?.(resolved, where);
    return resolved;
  }
  bindOperand(op, resolved) {
    const symbol = resolved.k === 'global' ? this.program.resolveGlobal?.(resolved) : null;
    const binding = {
      key: O.text(symbol?.op || resolved),
      defaultValue: symbol?.start === undefined ? undefined : startValue({ type: symbol.type, startValue: symbol.start }),
    };
    if (op.path?.length >= 2 && !op.idx) {
      binding.instanceKey = O.text({ k: op.k, path: op.path.slice(0, -1) });
      binding.field = op.path.at(-1);
    }
    return binding;
  }

  operandBinding(op, frame) {
    const resolved = this.resolveOperand(op, frame);
    // An indexed operand can point at another address after every write or scan.
    if (resolved !== op) return this.bindOperand(op, resolved);
    let binding = this.bindings.get(op);
    if (!binding) {
      binding = this.bindOperand(op, op);
      this.bindings.set(op, binding);
    }
    return binding;
  }

  resolveKey(op, frame) {
    return this.operandBinding(op, frame).key;
  }

  getAxis(axisName) {
    if (!this.axes.has(axisName)) {
      this.axes.set(axisName, { pos: 0.0, vel: 0.0, enabled: false, homed: false, error: false, owner: null, target: 0.0, speed: 0.0 });
    }
    return this.axes.get(axisName);
  }
  syncAxisToGlobals(axisName, ax) {
    const q = '"' + axisName + '"';
    this.globals.set(q + '.ActualPosition', ax.pos);
    this.globals.set(q + '.Position', ax.pos);
    this.globals.set(q + '.ActualVelocity', ax.vel);
    this.globals.set(q + '.Velocity', ax.vel);
    this.globals.set(q + '.StatusBits.Enable', ax.enabled);
    this.globals.set(q + '.StatusBits.HomingDone', ax.homed);
    this.globals.set(q + '.StatusBits.Error', ax.error);
    this.globals.set(q + '.StatusBits.Standstill', Math.abs(ax.vel) < 1e-9);
  }

  mapOf(op, f) { return op.k === 'local' ? f.locals : this.globals; }
  storeOf(op, f) { return op.k === 'local' ? { timers: f.timers, counters: f.counters } : { timers: this.gTimers, counters: this.gCounters }; }
  read(op, f, requireIntegerSlice = false) {
    if (op.k === 'lit') {
      if (/^(?:U?LInt|LWord)$/i.test(op.type)) {
        const value = integerStart(C.dataType(op.type), String(op.value));
        if (value === undefined) throw new Error('invalid ' + op.type + ' integer literal');
        return value;
      }
      return litValue(op);
    }
    if (op.slice) {
      const s = simulationSlice(op);
      if (s) {
        const base = op.k === 'local' ? O.local(op.path, op.idx) : O.global(op.path, op.idx);
        const value = this.read(base, f);
        // Do not turn missing slice data into zero for indices or strict Boolean pins.
        if (requireIntegerSlice && !Number.isSafeInteger(value)) return undefined;
        const raw = Math.trunc(num(value)) >>> 0;
        if (s.kind === 'X') return ((raw >>> s.index) & 1) !== 0;
        if (s.kind === 'B') return (raw >>> (s.index * 8)) & 0xFF;
        if (s.kind === 'W') return (raw >>> (s.index * 16)) & 0xFFFF;
        if (s.kind === 'D') return s.index === 0 ? raw : 0;
      }
    }
    const binding = this.operandBinding(op, f);
    if (binding.instanceKey !== undefined) {
      const key = binding.instanceKey;
      const field = binding.field;
      const timers = op.k === 'local' ? f.timers : this.gTimers;
      const t = timers.get(key);
      if (t) return ({ ET: t.et, Q: t.q, PT: t.pt, IN: t.inp })[field];
      const counters = op.k === 'local' ? f.counters : this.gCounters;
      const c = counters.get(key);
      if (c && field === 'Q' && c.kind !== 'CTUD') return c.kind === 'CTD' ? c.qd : c.qu;
      if (c) return ({ CV: c.cv, QU: c.qu, QD: c.qd, PV: c.pv })[field];
      const mc = this.mcInst.get(key);
      if (mc && field in mc.pins) return mc.pins[field];
    }
    const store = this.mapOf(op, f);
    if (binding.defaultValue === undefined) return store.get(binding.key);
    return store.has(binding.key) ? store.get(binding.key) : binding.defaultValue;
  }
  write(op, v, f) {
    if (op.k === 'lit') return;
    if (op.slice) {
      const s = simulationSlice(op);
      if (s) {
        const base = op.k === 'local' ? O.local(op.path, op.idx) : O.global(op.path, op.idx);
        let cur = (Math.trunc(num(this.read(base, f))) >>> 0);
        const iv = typeof v === 'boolean' ? (v ? 1 : 0) : (Math.trunc(num(v)) >>> 0);
        if (s.kind === 'X') cur = iv ? (cur | (1 << s.index)) >>> 0 : (cur & ~(1 << s.index)) >>> 0;
        else if (s.kind === 'B') { const sh = s.index * 8; cur = ((cur & ~(0xFF << sh)) | ((iv & 0xFF) << sh)) >>> 0; }
        else if (s.kind === 'W') { const sh = s.index * 16; cur = ((cur & ~(0xFFFF << sh)) | ((iv & 0xFFFF) << sh)) >>> 0; }
        else if (s.kind === 'D' && s.index === 0) cur = iv >>> 0;
        // Reinterpret the whole word in its declared width after merging bits.
        // Use the active block: a caller can have a different type under the same name.
        if (this.strictProject) {
          const type = this.program.blocks[f.name].resolveType(base);
          switch (type?.toUpperCase()) {
            case 'SINT': cur = (cur << 24) >> 24; break;
            case 'INT': cur = (cur << 16) >> 16; break;
            case 'DINT': cur |= 0; break;
          }
        }
        this.write(base, cur, f);
        return;
      }
    }
    this.storeValue(op, v, f, this.resolveKey(op, f));
  }
  storeValue(op, v, f, key) {
    if (typeof v === 'number' && this.types(op) === 'Bool') v = v !== 0;
    this.mapOf(op, f).set(key, v);
    this.recordWrite(op, f, key);
  }
  recordWrite(op, frame, key) {
    if (this.outputEvidence && frame === this.root) this.outputEvidence.write(key, this.currentNetwork, this.scans + 1);
    if (!this.scanWrites || !this.currentNetwork) return;
    if (op.k === 'local' && frame !== this.root) return;
    this.scanWrites.set(key, this.currentNetwork);
  }
  textType(op) {
    if (!this.strictProject) return;
    const type = this.program.blocks[this.entry].resolveType?.(op);
    if (isText(type)) return type;
  }
  setInput(key, value) {
    const op = D.parseOperandString(key);
    let v = value;
    if (typeof v === 'string' && !this.textType(op)) {
      if (/^(?:L?(?:TIME|T)|S5TIME|S5T)#/i.test(v)) v = parseTime(v);
      else if (/^(true|false)$/i.test(v)) v = /^true$/i.test(v);
      else if (!Number.isNaN(Number(v))) v = Number(v);
    }
    this.write(op, v, this.root);
  }
  get(key) {
    let op = this.operands.get(key);
    if (!op) {
      op = D.parseOperandString(key);
      this.operands.set(key, op);
    }
    return this.read(op, this.root);
  }

  // ---------------------------------------------------------------- conditions
  cond(n, rlo, f, strictPin = false) {
    switch (n.t) {
      case 'true': return rlo;
      case 'contact': {
        // Keep the enclosing pin diagnostic when a contact feeds a strict gate.
        const pin = strictPin || (this.strictProject && (n.neg ? 'NC contact' : 'NO contact'));
        const v = this.conditionBit(n.op, f, pin, !strictPin);
        return rlo && (n.neg ? !v : v);
      }
      case 'not': return !rlo;
      case 'rtrig': case 'ftrig': {
        // Edge memory is a BOOL operand. Honor DB/UDT starts and update the
        // actual backing word when the bit is a slice, like an edge contact.
        const old = this.edgeMemory(n.mem, f, strictPin, n.t === 'rtrig' ? 'RTRIG' : 'FTRIG');
        this.write(n.mem, rlo, f);
        return n.t === 'rtrig' ? (rlo && !old) : (!rlo && old);
      }
      case 'edgeContact': {
        const fn = n.rising ? 'PCONTACT' : 'NCONTACT';
        const pin = strictPin || (this.strictProject && fn + ' signal');
        const on = this.conditionBit(n.op, f, pin, !strictPin);
        const previous = this.edgeMemory(n.mem, f, strictPin, fn);
        this.write(n.mem, on, f);
        return rlo && (n.rising ? on && !previous : !on && previous);
      }
      case 'range': {
        if (!rlo) return false;
        const type = arithmeticType(n.type);
        // Check every pin before a false lower bound can short-circuit the upper bound.
        const [min, value, max] = Object.hasOwn(START_RANGES, type)
          ? n.inputs.map(op => this.integerInput(op, f, type, n.fn, 'comparison'))
          : n.inputs.map(op => num(this.read(op, f)));
        return n.fn === 'IN_RANGE' ? min <= value && value <= max : value < min || value > max;
      }
      case 'cmp': {
        if (!rlo) return false;
        const type = arithmeticType(n.type);
        const integer = Object.hasOwn(START_RANGES, type);
        const left = integer ? this.integerInput(n.a, f, type, n.rel, 'comparison') : this.read(n.a, f);
        const right = integer ? this.integerInput(n.b, f, type, n.rel, 'comparison') : this.read(n.b, f);
        if (this.strictProject && (isText(n.type) || typeof left === 'string' || typeof right === 'string')) {
          if (typeof left !== 'string' || typeof right !== 'string' || !['EQ', 'NE'].includes(n.rel)) {
            throw new Error('Text comparison requires EQ or NE with two initialized text operands');
          }
          // Each variable has its own declared capacity, independent of the
          // comparison template or the type of the other operand.
          const block = this.program.blocks[f.name];
          const leftType = n.a.k === 'lit' ? n.a.type : block.resolveType(n.a);
          const rightType = n.b.k === 'lit' ? n.b.type : block.resolveType(n.b);
          checkStringCapacity(left, stringCapacity(leftType), n.rel + ' IN1');
          checkStringCapacity(right, stringCapacity(rightType), n.rel + ' IN2');
          return n.rel === 'EQ' ? left === right : left !== right;
        }
        const a = num(left), b = num(right);
        return ({ EQ: a === b, NE: a !== b, GT: a > b, LT: a < b, GE: a >= b, LE: a <= b })[n.rel];
      }
      case 'and': { let r = rlo; for (const it of n.items) r = this.cond(it, r, f, strictPin); return r; }
      case 'or': { let any = false; for (const it of n.items) any = this.cond(it, rlo, f, strictPin) || any; return any; }
      default: this.warnings.add('cannot simulate condition ' + n.t); return false;
    }
  }
  paramBool(P, f, pin) {
    // Propagate the diagnostic name through one evaluation, including edge memory.
    const strictPin = this.strictProject && pin;
    return P.v === 'op' ? this.conditionBit(P.op, f, strictPin)
      : this.cond(P.cond, true, f, strictPin);
  }
  paramVal(P, f) { return P.v === 'op' ? this.read(P.op, f) : this.cond(P.cond, true, f); }

  edgeMemory(op, f, strictPin, fn) {
    const pin = strictPin || (this.strictProject && fn + ' memory');
    // Writes to literals are ignored, which would replay the same edge every scan.
    if (pin && op.k === 'lit') throw new Error('invalid ' + pin + ': expected writable edge memory');
    return this.conditionBit(op, f, pin, !strictPin);
  }

  conditionBit(op, f, strictPin, allowDefaultFalse = false) {
    if (!strictPin) return !!num(this.read(op, f));
    if (op.k === 'lit') {
      // litValue would silently turn malformed Bool literals into false.
      const value = boolStart(op.value);
      if (/^(Bool|auto)$/i.test(op.type) && value !== undefined) return value;
    } else if (/^Bool$/i.test(this.program.blocks[f.name].resolveType(op))) {
      const value = this.read(op, f, true);
      // Contacts and edge memory can read an unset Bool as false on the first scan
      // (e.g. a feedback coil). Strict pins and bit slices need actual data.
      if (allowDefaultFalse && !op.slice && value === undefined) return false;
      if (typeof value === 'boolean' || value === 0 || value === 1) return !!value;
    }
    throw new Error('invalid ' + strictPin + ': expected an initialized Bool');
  }

  checkBitDestination(op, f, pin, readCurrent) {
    if (op.k === 'lit') throw new Error('invalid ' + pin + ': expected writable Bool');
    // A retained bit needs a value. Writing a slice also reads its backing
    // word, but the first whole Bool write can initialize the destination.
    if (readCurrent) this.conditionBit(op, f, pin);
    else if (!/^Bool$/i.test(this.program.blocks[f.name].resolveType(op))) {
      throw new Error('invalid ' + pin + ': expected writable Bool');
    }
  }

  textTransfer(op, f, type, inputPin, destinations, outputPin) {
    // Preserve exact text. Neither an uninitialized variable nor a numeric
    // literal can stand in for an empty string or a product code.
    if (op.k === 'lit') throw new Error('invalid ' + inputPin + ': expected a text variable');
    const block = this.program.blocks[f.name];
    const source = block.resolveType(op);
    const kind = textKind(type);
    const value = textKind(source) === kind ? this.read(op, f) : undefined;
    if (typeof value !== 'string') throw new Error('invalid ' + inputPin + ': expected initialized ' + type);

    // The tightest bound covers the selected variable and all outputs in one pass.
    const inputCapacity = stringCapacity(source);
    let capacity = inputCapacity;
    for (const dst of destinations) {
      const target = dst.k === 'lit' ? undefined : block.resolveType(dst);
      if (!target || textKind(target) !== kind) {
        throw new Error('invalid ' + outputPin + ': expected writable ' + type);
      }
      capacity = Math.min(capacity, stringCapacity(target));
    }
    checkStringCapacity(value, capacity, capacity === inputCapacity ? inputPin : outputPin);
    return value;
  }

  checkRealDestination(dst, f, pin) {
    if (dst.k === 'lit' || !/^L?Real$/i.test(this.program.blocks[f.name].resolveType(dst))) {
      throw new Error('invalid ' + pin + ': expected writable Real or LReal');
    }
  }

  checkDurationDestination(dst, f, pin, type, value) {
    const target = dst.k !== 'lit' && C.dataType(this.program.blocks[f.name].resolveType(dst));
    const valid = durationValidator(type);
    if (!valid(target, value)) {
      const expected = type === 'S5Time' ? type : 'Time or LTime';
      throw new Error('invalid ' + pin + ': expected writable ' + expected + ' in range');
    }
  }

  checkIntegerDestination(dst, f, pin, value) {
    const target = dst && dst.k !== 'lit' && C.dataType(this.program.blocks[f.name].resolveType(dst));
    const range = Object.hasOwn(START_RANGES, target) && START_RANGES[target];
    if (!range || !Number.isSafeInteger(value) || value < range[0] || value > range[1]) {
      throw new Error('invalid ' + pin + ': expected writable integer in range at ' +
        this.currentNetwork.block + ' NW' + this.currentNetwork.network);
    }
    // A slice write merges with the previous word. Never invent the other bits.
    if (dst.slice && this.read(dst, f, true) === undefined) {
      throw new Error('invalid ' + pin + ': expected initialized slice backing value');
    }
  }

  writeBoxBit(a, pin, value, f) {
    const output = a.params[pin];
    if (!output) return;
    const dst = output.op;
    if (this.strictProject) this.checkBitDestination(dst, f, a.name + ' ' + pin, dst.slice);
    this.write(dst, value, f);
  }

  // ---------------------------------------------------------------- execution
  flow(fl, inSig, f) {
    const rlo = fl.cond ? this.cond(fl.cond, inSig, f) : inSig;
    for (const a of fl.then) this.action(a, rlo, f);
  }
  next(a, sig, f) { for (const fl of (a.next || [])) this.flow(fl, sig, f); }
  storeNumber(dst, r, type, fnLabel, f) {
    if (!Number.isFinite(r)) return false;
    if (INTEGER.has(type)) r = Math.trunc(r);
    const rg = RANGES[type];
    if (rg && (r < rg[0] || r > rg[1])) {
      this.warnings.add('overflow in ' + fnLabel + ' -> ' + O.text(dst) + ' (' + type + '); ENO=0, result not stored');
      return false;
    }
    this.write(dst, r, f);
    return true;
  }

  // Do not let num() turn a Bool into 0/1 or bit operators narrow invalid inputs.
  integerInput(op, f, type, fn, kind) {
    if (!Object.hasOwn(START_RANGES, type)) throw new Error('unsupported ' + kind + ' input type ' + type);
    let input;
    if (op.k === 'lit') {
      const sourceType = op.type === 'auto' ? type : C.dataType(op.type);
      if (Object.hasOwn(START_RANGES, sourceType)) input = integerStart(sourceType, String(op.value));
    } else {
      // An enabled MOVE must not synthesize zero from a missing slice base.
      input = this.read(op, f, fn === 'MOVE');
    }
    const [min, max] = START_RANGES[type];
    if (!Number.isSafeInteger(input) || input < min || input > max) {
      const expected = fn === 'MOVE' && op.k === 'lit' ? type + ' integer literal' : type;
      throw new Error('invalid ' + fn + ' ' + kind + ' input: expected ' + expected + ' in simulator range');
    }
    return input;
  }

  conversionInput(op, f, type, fn) {
    return Object.hasOwn(START_RANGES, type)
      ? this.integerInput(op, f, type, fn, 'conversion')
      : num(this.read(op, f));
  }

  action(a, rlo, f) {
    switch (a.t) {
      case 'coil': {
        const k = a.kind;
        if (this.strictProject) {
          // An idle SET/RESET still needs a Bool destination, but doesn't
          // touch the backing word of a slice until a write actually occurs.
          const writing = k === 'COIL' || k === 'NCOIL' || rlo;
          this.checkBitDestination(a.op, f, k + ' destination', writing && a.op.slice);
        }
        if (k === 'COIL') this.write(a.op, rlo, f);
        else if (k === 'NCOIL') this.write(a.op, !rlo, f);
        else if (k === 'SET') { if (rlo) this.write(a.op, true, f); }
        else if (k === 'RESET') { if (rlo) this.write(a.op, false, f); }
        return;
      }
      case 'move': {
        if (rlo) {
          const src = a.src;
          const type = this.strictProject &&
            (src.k === 'lit' ? src.type : this.program.blocks[f.name].resolveType(src));
          const auto = src.k === 'lit' && type === 'auto';
          const integer = auto ? integerLiteralType(src.value) : arithmeticType(type);
          const duration = auto ? durationLiteralType(src.value) : type;
          // Validate all destinations before the first write, including slices.
          let value;
          if (/^Bool$/i.test(type) || (auto && /^(BOOL#|TRUE$|FALSE$)/i.test(src.value))) {
            value = this.conditionBit(src, f, 'MOVE input');
            for (const d of a.dst) this.checkBitDestination(d, f, 'MOVE destination', d.slice);
          } else if (Object.hasOwn(START_RANGES, integer)) {
            value = this.integerInput(src, f, integer, 'MOVE', 'integer');
            for (const d of a.dst) this.checkIntegerDestination(d, f, 'MOVE destination', value);
          } else if (/^L?Real$/i.test(type) || (auto && /^L?REAL#/i.test(src.value))) {
            value = src.k === 'lit' ? realLiteral(src) : this.read(src, f);
            if (!Number.isFinite(value)) throw new Error('invalid MOVE real input: expected an initialized finite number');
            for (const d of a.dst) this.checkRealDestination(d, f, 'MOVE destination');
          } else if (/^(?:L|S5)?Time$/i.test(duration)) {
            const source = C.dataType(duration);
            value = this.durationInput(src, f, source, durationValidator(source));
            if (value === undefined) {
              throw new Error('invalid MOVE duration input: expected an initialized duration in ' + source + ' range');
            }
            for (const d of a.dst) this.checkDurationDestination(d, f, 'MOVE destination', source, value);
          } else if (isText(type) || (auto && /^W?(?:STRING|CHAR)#/i.test(src.value))) {
            value = this.textTransfer(src, f, type, 'MOVE text input', a.dst, 'MOVE destination');
          } else {
            value = this.read(src, f);
          }
          for (const d of a.dst) this.write(d, value === undefined ? 0 : value, f);
        }
        return this.next(a, rlo, f);
      }
      case 'select': {
        if (rlo) {
          const index = this.paramBool(a.gate, f, 'SEL gate G') ? 1 : 0;
          const selected = a.inputs[index];
          const type = arithmeticType(a.type);
          if (this.strictProject && type === 'Bool') {
            const bit = this.conditionBit(selected, f, 'SEL IN' + index);
            this.checkBitDestination(a.dst, f, 'SEL destination', a.dst.slice);
            this.write(a.dst, bit, f);
          } else if (Object.hasOwn(START_RANGES, type)) {
            const value = this.integerInput(selected, f, type, 'SEL', 'selection');
            if (this.strictProject) this.checkIntegerDestination(a.dst, f, 'SEL destination', value);
            this.write(a.dst, value, f);
          } else if (this.strictProject && (type === 'Real' || type === 'LReal')) {
            const resolve = this.program.blocks[f.name].resolveType;
            const source = arithmeticType(selected.k === 'lit' ? selected.type : resolve(selected));
            const numeric = (selected.k === 'lit' && source === 'auto') ||
              source === 'Real' || source === 'LReal' || Object.hasOwn(START_RANGES, source);
            // A duration also reads as a number. Check the type before copying.
            const value = numeric ? this.read(selected, f, true) : undefined;
            if (!Number.isFinite(value)) {
              throw new Error('invalid SEL IN' + index + ': expected an initialized finite number');
            }
            this.checkRealDestination(a.dst, f, 'SEL destination');
            this.write(a.dst, value, f);
          } else if (this.strictProject && (type === 'Time' || type === 'LTime' || type === 'S5Time')) {
            const valid = durationValidator(type);
            const value = this.durationInput(selected, f, type, valid);
            if (value === undefined) {
              throw new Error('invalid SEL IN' + index + ': expected an initialized duration in ' + type + ' range');
            }
            this.checkDurationDestination(a.dst, f, 'SEL destination', type, value);
            this.write(a.dst, value, f);
          } else if (this.strictProject && isText(type)) {
            const value = this.textTransfer(selected, f, type, 'SEL IN' + index, [a.dst], 'SEL destination');
            this.write(a.dst, value, f);
          } else {
            const value = this.read(selected, f);
            this.write(a.dst, value === undefined ? 0 : value, f);
          }
        }
        return this.next(a, rlo, f);
      }
      case 'latch': {
        // R1/S1 still acts when the main pin is off.
        const secondary = a.secondary ? this.paramBool(a.secondary, f, a.fn + ' ' + C.LATCHES[a.fn].secondary) : false;
        const writeBit = secondary || rlo;
        if (this.strictProject) {
          this.checkBitDestination(a.op, f, a.fn + ' memory', !writeBit || a.op.slice);
          // A wired Q is written on every scan, even when memory is retained.
          if (a.out) this.checkBitDestination(a.out, f, a.fn + ' Q', a.out.slice);
        }
        if (writeBit) this.write(a.op, a.fn === 'SR' ? !secondary : secondary, f);
        const q = !!num(this.read(a.op, f));
        if (a.out) this.write(a.out, q, f);
        return this.next(a, q, f);
      }
      case 'math': {
        let eno = rlo;
        if (rlo) {
          const inputs = C.mathInputs(a);
          if (a.fn === 'W_AND' || a.fn === 'W_OR' || a.fn === 'W_XOR') {
            const type = arithmeticType(a.type || this.types(a.dst) || 'Word');
            const values = inputs.map(op => this.integerInput(op, f, type, a.fn, 'logic'));
            const r = wordLogic(a.fn, type, values);
            return this.next(a, this.storeNumber(a.dst, r, type, a.fn, f), f);
          }
          const declared = arithmeticType(a.type || this.types(a.dst));
          const values = Object.hasOwn(START_RANGES, declared)
            ? inputs.map(op => this.integerInput(op, f, declared, a.fn, 'arithmetic'))
            : inputs.map(op => num(this.read(op, f)));
          const [x, y] = values;
          const type = declared || (values.every(Number.isInteger) ? 'Int' : 'Real');
          let r;
          if ((type === 'LInt' || type === 'ULInt' || type === 'LWord') && /^(ADD|SUB|MUL|DIV|MOD)$/.test(a.fn)) {
            if ((a.fn === 'DIV' || a.fn === 'MOD') && y === 0) eno = false;
            else r = wideMath(a.fn, type, values);
          } else switch (a.fn) {
            case 'ADD': r = values.reduce((sum, v) => sum + v); break;
            case 'SUB': r = x - y; break;
            case 'MUL': r = values.reduce((product, v) => product * v); break;
            case 'DIV': if (y === 0) { eno = false; break; } r = INTEGER.has(type) ? Math.trunc(x / y) : x / y; break;
            case 'MOD': if (y === 0) { eno = false; break; } r = x % y; break;
            case 'MIN': r = values.reduce((min, v) => Math.min(min, v)); break;
            case 'MAX': r = values.reduce((max, v) => Math.max(max, v)); break;
            default:
          }
          if (eno) eno = this.storeNumber(a.dst, r, type, a.fn, f);
        }
        return this.next(a, eno, f);
      }
      case 'shift': {
        let eno = rlo;
        if (rlo) {
          const type = arithmeticType(a.type || this.types(a.dst) || 'Word');
          const input = this.integerInput(a.src, f, type, a.fn, 'shift');
          // gen.js binds N as UInt. Check it before JS can coerce a Bool,
          // truncate a fraction or use zero for a missing operand.
          const n = a.count.k === 'lit' && /^UInt$/i.test(a.count.type)
            ? integerStart('UInt', String(a.count.value)) : this.read(a.count, f);
          if (!Number.isInteger(n) || n < 0 || n > RANGES.UInt[1]) {
            throw new Error('invalid ' + a.fn + ' shift count: expected UInt');
          }
          if (type === 'LWord' || type === 'ULInt' || type === 'LInt') {
            const result = wideShift(a.fn, type, input, n);
            return this.next(a, this.storeNumber(a.dst, result, type, a.fn, f), f);
          }
          const x = input >>> 0;
          const width = (type === 'Byte' || type === 'USInt' || type === 'SInt') ? 8 : ((type === 'Word' || type === 'UInt' || type === 'Int') ? 16 : 32);
          if (type === 'SInt' || type === 'Int' || type === 'DInt') {
            // Restore the sign after narrowing. Cap SHR so JS never wraps
            // a count of 32 back to zero.
            const pad = 32 - width;
            const signed = (x << pad) >> pad;
            const result = a.fn === 'SHR' ? signed >> Math.min(n, width - 1)
              : n >= width ? 0 : ((x << n) << pad) >> pad;
            return this.next(a, this.storeNumber(a.dst, result, type, a.fn, f), f);
          }
          const mask = width === 8 ? 0xFF : (width === 16 ? 0xFFFF : 0xFFFFFFFF);
          const r = n >= width ? 0 : (a.fn === 'SHL' ? (((x << n) & mask) >>> 0) : (((x & mask) >>> n) >>> 0));
          eno = this.storeNumber(a.dst, r, type, a.fn, f);
        }
        return this.next(a, eno, f);
      }
      case 'unary': {
        let eno = rlo;
        if (rlo) {
          const type = arithmeticType(a.type || this.types(a.dst) || 'Real');
          const integerUnary = Object.hasOwn(START_RANGES, type);
          const x = integerUnary
            ? this.integerInput(a.src, f, type, a.fn, 'arithmetic')
            : num(this.read(a.src, f));
          let r;
          switch (a.fn) {
            case 'SIN': r = Math.sin(x); break;
            case 'COS': r = Math.cos(x); break;
            case 'TAN': r = Math.tan(x); break;
            case 'ASIN': if (x < -1 || x > 1) eno = false; else r = Math.asin(x); break;
            case 'ACOS': if (x < -1 || x > 1) eno = false; else r = Math.acos(x); break;
            case 'ATAN': r = Math.atan(x); break;
            case 'SQRT':
              if (x < 0) { eno = false; break; }
              r = Math.sqrt(x);
              // A floating root just below an integer may round up to it.
              if (integerUnary && Number.isInteger(r) && r * r > x) r--;
              break;
            case 'SQR': r = x * x; break;
            case 'ABS': r = Math.abs(x); break;
            case 'EXP': r = Math.exp(x); break;
            case 'LN': if (x <= 0) eno = false; else r = Math.log(x); break;
            default: eno = false;
          }
          if (eno && integerUnary && !INTEGER.has(type)) {
            // Match storeNumber's truncation for narrow integers, then guard the wide result.
            r = Math.trunc(r);
            if (!Number.isSafeInteger(r) || (type !== 'LInt' && r < 0)) {
              throw new Error('unsafe ' + type + ' result in ' + a.fn);
            }
          }
          if (eno) eno = this.storeNumber(a.dst, r, type, a.fn, f);
        }
        return this.next(a, eno, f);
      }
      case 'conv': {
        let eno = rlo;
        if (rlo) {
          const info = C.CONV_OPS[a.fn];
          const declared = a.destType || this.types(a.out) ||
            (info && info.dualType ? info.defDest : (a.srcType || (info && info.defSrc) || 'Real'));
          const destType = arithmeticType(declared);
          const integerDest = Object.hasOwn(START_RANGES, destType);
          const srcType = arithmeticType(a.srcType);
          let r;
          if (a.fn === 'CONV') {
            r = this.conversionInput(a.ins[0], f, srcType, a.fn);
            if (integerDest) r = Math.round(r);
          } else if (a.fn === 'TRUNC') {
            r = Math.trunc(this.conversionInput(a.ins[0], f, srcType, a.fn));
          } else if (a.fn === 'ROUND') {
            r = roundToEven(this.conversionInput(a.ins[0], f, srcType, a.fn));
          } else if (a.fn === 'CEIL') {
            r = Math.ceil(this.conversionInput(a.ins[0], f, srcType, a.fn));
          } else if (a.fn === 'FLOOR') {
            r = Math.floor(this.conversionInput(a.ins[0], f, srcType, a.fn));
          } else if (a.fn === 'NORM_X') {
            // Normalize binds all three inputs to SrcType, even for a zero-width range.
            const [mn, val, mx] = a.ins.map(op => this.conversionInput(op, f, srcType, a.fn));
            if (mx === mn) eno = false; else r = (val - mn) / (mx - mn);
          } else if (a.fn === 'SCALE_X') {
            // VALUE follows SrcType. Only MIN and MAX share DestType.
            const mn = this.conversionInput(a.ins[0], f, destType, a.fn);
            const val = this.conversionInput(a.ins[1], f, srcType, a.fn);
            const mx = this.conversionInput(a.ins[2], f, destType, a.fn);
            // Two safe LInt bounds can have a span that loses a low bit.
            const span = mx - mn;
            r = destType === 'LInt' && !Number.isSafeInteger(span)
              ? (1 - val) * mn + val * mx : val * span + mn;
            if (integerDest) r = Math.round(r);
          } else if (a.fn === 'LIMIT') {
            // LIMIT has one type for all three pins, independent of the output symbol.
            const type = C.dataType(a.srcType || destType);
            const [mn, val, mx] = Object.hasOwn(START_RANGES, type)
              ? a.ins.map(op => this.integerInput(op, f, type, a.fn, 'arithmetic'))
              : a.ins.map(op => num(this.read(op, f)));
            if (mn > mx) eno = false; else r = Math.min(Math.max(val, mn), mx);
          }
          // Narrow integer overflows use storeNumber's ENO path. Wide results
          // must be representable without losing integer precision.
          if (eno && integerDest && !INTEGER.has(destType) &&
              (!Number.isSafeInteger(r) || (destType !== 'LInt' && r < 0))) {
            throw new Error('unsafe ' + destType + ' result in ' + a.fn);
          }
          if (eno) eno = this.storeNumber(a.out, r, destType, a.fn, f);
        }
        return this.next(a, eno, f);
      }
      case 'box': return this.box(a, rlo, f);
      case 'call': return this.call(a, rlo, f);
      default: this.warnings.add('cannot simulate action ' + a.t);
    }
  }
  motionBox(a, rlo, f, B) {
    const instKey = this.resolveKey(a.inst, f);
    let mc = this.mcInst.get(instKey);
    if (!mc) {
      mc = { execPrev: false, pins: { Status: false, Done: false, Busy: false, Error: false, CommandAborted: false, InVelocity: false, ErrorID: 0, ErrorInfo: 0 } };
      this.mcInst.set(instKey, mc);
    }
    if (!rlo) return this.next(a, false, f);
    const axisOp = a.params.Axis && a.params.Axis.op;
    const axisName = axisOp ? axisOp.path[0] : 'Axis';
    const ax = this.getAxis(axisName);
    const dtSec = this.scanMs / 1000.0;

    if (a.name === 'MC_POWER') {
      const en = a.params.Enable ? this.paramBool(a.params.Enable, f) : false;
      ax.enabled = en && !ax.error;
      if (!ax.enabled && ax.owner) { ax.vel = 0; ax.owner = null; }
      mc.pins.Status = ax.enabled;
      mc.pins.Busy = en;
      mc.pins.Error = ax.error;
    } else if (a.name === 'MC_RESET') {
      const ex = a.params.Execute ? this.paramBool(a.params.Execute, f) : false;
      if (ex && !mc.execPrev) { ax.error = false; mc.pins.Done = true; mc.pins.Error = false; }
      else if (!ex) { mc.pins.Done = false; mc.pins.Busy = false; }
      mc.execPrev = ex;
    } else if (a.name === 'MC_HOME') {
      const ex = a.params.Execute ? this.paramBool(a.params.Execute, f) : false;
      const pos = a.params.Position ? num(this.paramVal(a.params.Position, f)) : 0.0;
      if (ex && !mc.execPrev) {
        if (!ax.enabled) { mc.pins.Error = true; mc.pins.Done = false; }
        else { ax.pos = pos; ax.vel = 0; ax.homed = true; ax.owner = null; mc.pins.Done = true; mc.pins.Error = false; }
      } else if (!ex) { mc.pins.Done = false; mc.pins.Error = false; }
      mc.execPrev = ex;
    } else if (a.name === 'MC_MOVEABSOLUTE' || a.name === 'MC_MOVERELATIVE') {
      const ex = a.params.Execute ? this.paramBool(a.params.Execute, f) : false;
      const vel = Math.abs(a.params.Velocity ? num(this.paramVal(a.params.Velocity, f)) : 10.0) || 10.0;
      if (ex && !mc.execPrev) {
        if (!ax.enabled || (a.name === 'MC_MOVEABSOLUTE' && !ax.homed)) {
          mc.pins.Error = true; mc.pins.Busy = false; mc.pins.Done = false;
        } else {
          const distOrPos = a.name === 'MC_MOVEABSOLUTE'
            ? (a.params.Position ? num(this.paramVal(a.params.Position, f)) : 0.0)
            : ax.pos + (a.params.Distance ? num(this.paramVal(a.params.Distance, f)) : 0.0);
          ax.owner = instKey; ax.target = distOrPos; ax.speed = vel;
          mc.pins.Busy = true; mc.pins.Done = false; mc.pins.CommandAborted = false; mc.pins.Error = false;
        }
      }
      if (mc.pins.Busy) {
        if (ax.owner !== instKey || !ax.enabled) {
          mc.pins.Busy = false; mc.pins.CommandAborted = true;
        } else {
          const diff = ax.target - ax.pos;
          const step = ax.speed * dtSec;
          if (Math.abs(diff) <= step + 1e-9) {
            ax.pos = ax.target; ax.vel = 0; ax.owner = null;
            mc.pins.Busy = false; mc.pins.Done = true;
          } else {
            ax.pos += Math.sign(diff) * step;
            ax.vel = Math.sign(diff) * ax.speed;
          }
        }
      } else if (!ex) {
        mc.pins.Done = false; mc.pins.CommandAborted = false; mc.pins.Error = false;
      }
      mc.execPrev = ex;
    } else if (a.name === 'MC_MOVEVELOCITY' || a.name === 'MC_MOVEJOG') {
      const vel = a.params.Velocity ? num(this.paramVal(a.params.Velocity, f)) : 10.0;
      let active = false, dir = 1;
      if (a.name === 'MC_MOVEJOG') {
        const jf = a.params.JogForward ? this.paramBool(a.params.JogForward, f) : false;
        const jb = a.params.JogBackward ? this.paramBool(a.params.JogBackward, f) : false;
        if (jf && !jb) { active = true; dir = 1; } else if (jb && !jf) { active = true; dir = -1; }
      } else {
        active = a.params.Execute ? this.paramBool(a.params.Execute, f) : false;
      }
      if (active && ax.enabled) {
        ax.owner = instKey; ax.vel = dir * vel; ax.pos += ax.vel * dtSec;
        mc.pins.Busy = true; mc.pins.InVelocity = true;
      } else {
        if (ax.owner === instKey) { ax.vel = 0; ax.owner = null; }
        mc.pins.Busy = false; mc.pins.InVelocity = false;
      }
    } else if (a.name === 'MC_HALT') {
      const ex = a.params.Execute ? this.paramBool(a.params.Execute, f) : false;
      if (ex && !mc.execPrev) { ax.vel = 0; ax.owner = null; mc.pins.Done = true; }
      else if (!ex) mc.pins.Done = false;
      mc.execPrev = ex;
    }

    this.syncAxisToGlobals(axisName, ax);
    for (const k of [...B.valOut, ...B.boolOut]) {
      if (a.params[k] && a.params[k].v === 'op') this.write(a.params[k].op, mc.pins[k], f);
    }
    return this.next(a, true, f);
  }

  durationInput(op, f, type, valid = validDuration) {
    let source, value;
    if (op && op.k === 'lit') {
      // XML constants may carry the time type only in the literal prefix.
      const inferred = durationLiteralType(op.value);
      source = op.type === 'auto' ? inferred : C.dataType(op.type);
      if (!op.value.includes('#') || inferred === source) {
        const ns = durationNs(op.value);
        if (ns !== null && Number.isSafeInteger(Number(ns))) {
          const ms = Number(ns) / 1e6;
          if (Math.round(ms * 1e6) === Number(ns)) value = ms;
        }
      }
    } else if (op) {
      source = C.dataType(this.program.blocks[f.name].resolveType(op));
      value = this.read(op, f);
    }
    return valid(source, value) && (source === type || valid(type, value)) ? value : undefined;
  }
  timerPreset(a, f) {
    const pin = a.params.PT;
    if (!this.strictProject) return num(pin && this.paramVal(pin, f));
    const op = pin?.v === 'op' && pin.op;
    const pt = this.durationInput(op, f, C.dataType(a.type));
    if (!(pt > 0)) {
      throw new Error('invalid ' + a.name + ' PT: expected an initialized positive Time or LTime in ' +
        a.type + ' range at ' + this.currentNetwork.block + ' NW' + this.currentNetwork.network);
    }
    return pt;
  }
  counterPreset(a, f, type) {
    const pin = a.params.PV;
    if (!this.strictProject) return pin && this.paramVal(pin, f);
    const op = pin?.v === 'op' && pin.op;
    if (op) {
      // A floating-point or time operand can also produce a whole number.
      const literal = op.k === 'lit';
      const source = literal ? (op.type === 'auto' ? type : C.dataType(op.type))
        : C.dataType(this.program.blocks[f.name].resolveType(op));
      if (Object.hasOwn(START_RANGES, source)) {
        if (literal) {
          const value = integerStart(source, String(op.value));
          if (value === undefined) throw new Error('invalid ' + a.name + ' PV: invalid integer literal');
          return value;
        }
        // Never default an unset slice to zero.
        const value = this.read(op, f, true);
        const [min, max] = START_RANGES[source];
        if (Number.isSafeInteger(value) && value >= min && value <= max) return value;
      }
    }
    throw new Error('invalid ' + a.name + ' PV: expected an initialized integer operand');
  }
  box(a, rlo, f) {
    const B = C.BOXES[a.name];
    if (B.kind === 'motion') {
      this.warnings.add('Motion is approximate: no physical axis dynamics or hardware timing.');
      return this.motionBox(a, rlo, f, B);
    }
    const st = this.storeOf(a.inst, f), key = this.resolveKey(a.inst, f);
    if (B.kind === 'timer') {
      let t = st.timers.get(key);
      if (!t) { t = { kind: a.name, inp: false, q: false, et: 0, pt: 0, start: 0, running: false, acc: 0 }; st.timers.set(key, t); }
      const now = this.time, IN = rlo;
      // Sample the preset on an input edge, not on every scan during timing.
      if (a.name !== 'TONR' && IN !== t.inp && !(a.name === 'TP' && t.running)) {
        t.pt = this.timerPreset(a, f);
      }
      if (a.name === 'TON') {
        if (IN) { if (!t.inp) t.start = now; t.et = Math.min(now - t.start, t.pt); t.q = t.et >= t.pt; } else { t.et = 0; t.q = false; }
      } else if (a.name === 'TOF') {
        if (IN) { t.q = true; t.et = 0; t.running = false; }
        else {
          if (t.inp) { t.running = true; t.start = now; }
          if (t.running) { t.et = Math.min(now - t.start, t.pt); if (t.et >= t.pt) { t.q = false; t.running = false; } }
          else if (!t.q) t.et = 0;
        }
      } else if (a.name === 'TP') {
        if (IN && !t.inp && !t.running) { t.running = true; t.start = now; t.q = true; }
        if (t.running) { t.et = Math.min(now - t.start, t.pt); if (t.et >= t.pt) { t.running = false; t.q = false; } }
        else if (!IN) t.et = 0;
      } else { // TONR
        const R = a.params.R ? this.paramBool(a.params.R, f, 'TONR R') : false;
        if (R) {
          t.acc = 0; t.et = 0; t.q = false; t.running = false;
        } else if (!t.q && (IN || t.running)) {
          // Count the elapsed interval up to a falling edge. Reset discards
          // the old start time even if IN remains high throughout reset.
          if (!t.running) {
            t.start = now;
            t.pt = this.timerPreset(a, f);
          }
          t.et = Math.min(t.acc + (now - t.start), t.pt);
          t.q = t.et >= t.pt;
          t.running = IN && !t.q;
          if (!t.running) t.acc = t.et;
        }
      }
      t.inp = IN;
      if (a.params.ET) {
        const dst = a.params.ET.op;
        if (this.strictProject) {
          // ET writes zero even on an idle scan. A shorter destination must
          // also represent the actual elapsed duration without truncation.
          const type = dst && dst.k !== 'lit' && C.dataType(this.program.blocks[f.name].resolveType(dst));
          if (t.et < 0 || !validDuration(type, t.et)) {
            throw new Error('invalid ' + a.name + ' ET: expected writable Time or LTime in range at ' +
              this.currentNetwork.block + ' NW' + this.currentNetwork.network);
          }
        }
        this.write(dst, t.et, f);
      }
      this.writeBoxBit(a, 'Q', t.q, f);
      return this.next(a, t.q, f);
    }
    let c = st.counters.get(key);
    if (!c) { c = { kind: a.name, cv: 0, qu: false, qd: false, pv: 0, cuPrev: false, cdPrev: false }; st.counters.set(key, c); }
    const type = C.dataType(a.type);
    const pv = this.counterPreset(a, f, type);
    const rg = RANGES[type] || RANGES.Int;
    if (this.strictProject && (!/^U?(?:S|D)?Int$/.test(type) || !Number.isInteger(pv) || pv < rg[0] || pv > rg[1])) {
      throw new Error(this.currentNetwork.block + ' NW' + this.currentNetwork.network + ': ' + a.name +
        ' requires initialized PV and supported integer width (8/16/32 bit), got ' + pv + ' for ' + a.type);
    }
    c.pv = num(pv);
    const R = a.params.R ? this.paramBool(a.params.R, f, a.name + ' R') : false;
    const LD = a.params.LD ? this.paramBool(a.params.LD, f, a.name + ' LD') : false;
    let CU = false, CD = false;
    if (a.name === 'CTU' || a.name === 'CTUD') CU = rlo;
    if (a.name === 'CTD') CD = rlo;
    if (a.name === 'CTUD') CD = a.params.CD ? this.paramBool(a.params.CD, f, 'CTUD CD') : false;
    const up = CU && !c.cuPrev, down = CD && !c.cdPrev;
    if (a.name === 'CTU') { if (R) c.cv = 0; else if (up && c.cv < rg[1]) c.cv++; }
    else if (a.name === 'CTD') { if (LD) c.cv = c.pv; else if (down && c.cv > rg[0]) c.cv--; }
    else if (R) c.cv = 0;
    else if (LD) c.cv = c.pv;
    else if (up !== down) { // simultaneous edges cancel, including at saturation
      if (up && c.cv < rg[1]) c.cv++;
      if (down && c.cv > rg[0]) c.cv--;
    }
    c.cuPrev = CU; c.cdPrev = CD; c.qu = c.cv >= c.pv; c.qd = c.cv <= 0;
    if (a.params.CV) {
      const dst = a.params.CV.op;
      if (this.strictProject) this.checkIntegerDestination(dst, f, a.name + ' CV', c.cv);
      this.write(dst, c.cv, f);
    }
    this.writeBoxBit(a, 'QU', c.qu, f);
    this.writeBoxBit(a, 'QD', c.qd, f);
    return this.next(a, a.name === 'CTD' ? c.qd : c.qu, f);
  }
  // The decoded interface stays fixed for this simulator. Never cache values,
  // frames or the resolved addresses of indexed operands across scans.
  callPlan(action, callee, caller) {
    let plan = this.callPlans.get(action);
    if (plan) return plan;
    const byName = names => new Map(names.map(name => [name.toLowerCase(), name]));
    const inputs = byName([...(callee.inputs || []), ...(callee.inouts || [])]);
    const outputs = byName([...(callee.outputs || []), ...(callee.inouts || [])]);
    plan = { reads: [], writes: [], boundedWrites: [], indexed: false, checked: false };
    for (const [name, arg] of Object.entries(action.args)) {
      const key = name.toLowerCase();
      const pin = outputs.get(key);
      const input = inputs.get(key);
      const formal = O.local([pin || input || name]);
      const localKey = O.text(formal);
      let capacity = Infinity;
      let integerType, sourceType, boolPin, realPin;
      if (this.strictProject) {
        // InOut shares the same two declarations on entry and return.
        const actual = arg.v !== 'op' ? 'Bool' : arg.op.k === 'lit' ? arg.op.type : caller.resolveType(arg.op);
        const declared = callee.resolveType(formal);
        // The plan is built only on an enabled call. Match MOVE's text kinds
        // even when neither side has an explicit capacity.
        const differentTextKinds = textKind(actual) !== textKind(declared);
        const unwritableText = pin && isText(declared) && (arg.v !== 'op' || arg.op.k === 'lit');
        if (unwritableText || ((pin || input) && differentTextKinds)) {
          // Preserve InOut diagnostics: text formals report the write side,
          // non-text formals report the incompatible incoming text.
          const writable = pin && (!input || isText(declared));
          throw new Error('invalid CALL ' + action.name + '.' + (pin || input) +
            ': expected ' + (writable ? 'writable ' : '') + declared);
        }
        capacity = Math.min(stringCapacity(actual), stringCapacity(declared));
        if ((pin || input) && /^Bool$/i.test(declared)) {
          boolPin = 'CALL ' + action.name + '.' + (pin || input);
          if (pin && arg.v !== 'op') throw new Error('invalid ' + boolPin + ': expected writable Bool');
        }
        const type = arithmeticType(declared);
        if (pin && (type === 'Real' || type === 'LReal')) {
          realPin = 'CALL ' + action.name + '.' + pin;
          if (arg.v !== 'op') throw new Error('invalid ' + realPin + ': expected writable Real or LReal');
        }
        if (Object.hasOwn(START_RANGES, type)) {
          integerType = type;
          if (input) sourceType = actual === 'auto' && arg.op?.k === 'lit'
            ? integerLiteralType(arg.op.value) || type : arithmeticType(actual);
        }
      }
      if (!pin || input) {
        plan.reads.push({ key: localKey, arg, input: input || name, capacity, integerType, sourceType, boolPin });
      }
      if (pin && arg.v === 'op') {
        // Store positions so checks use this scan's resolved destinations.
        const integer = !!integerType;
        if (integer || boolPin || realPin || Number.isFinite(capacity)) plan.boundedWrites.push(plan.writes.length);
        plan.writes.push({ pin, key: localKey, op: arg.op, integer, boolPin, realPin, capacity });
        if (arg.op.idx) plan.indexed = true;
      }
    }
    this.callPlans.set(action, plan);
    return plan;
  }
  call(a, rlo, f) {
    if (!rlo) return this.next(a, false, f);
    const callee = this.program.blocks[a.name];
    if (!callee) throw new Error('missing CALL target ' + a.name);
    const plan = this.callPlan(a, callee, this.program.blocks[f.name]);
    // Snapshot all inputs before allocating or mutating the callee's frame.
    const values = plan.reads.map(({ arg, input, capacity, integerType, sourceType, boolPin }) => {
      if (boolPin) return this.paramBool(arg, f, boolPin + ' at ' + this.currentNetwork.block + ' NW' + this.currentNetwork.network);
      if (integerType) {
        const range = Object.hasOwn(START_RANGES, sourceType) && START_RANGES[sourceType];
        const [min, max] = START_RANGES[integerType];
        const value = range && (arg.op.k === 'lit'
          ? integerStart(sourceType, String(arg.op.value)) : this.read(arg.op, f, true));
        if (!range || !Number.isSafeInteger(value) || value < range[0] || value > range[1] || value < min || value > max) {
          throw new Error('invalid CALL ' + a.name + '.' + input + ': expected ' + integerType + ' in range at ' +
            this.currentNetwork.block + ' NW' + this.currentNetwork.network);
        }
        return value;
      }
      const value = this.paramVal(arg, f);
      if (typeof value === 'string' && Number.isFinite(capacity)) {
        checkStringCapacity(value, capacity, 'CALL ' + a.name + '.' + input);
      }
      return value;
    });
    let child;
    if (callee.type === 'FB' && a.inst) {
      const st = a.inst.k === 'local' ? f.inst : this.gInst; const k = this.resolveKey(a.inst, f);
      if (!st.has(k)) st.set(k, this.createFrame(callee));
      child = st.get(k);
    } else child = this.createFrame(callee);
    this.executedBlocks.add(callee.name);
    this.resetTemps(callee, child);
    for (let i = 0; i < values.length; i++) child.locals.set(plan.reads[i].key, values[i]);
    this.runFlows(callee.flows, child);
    // Snapshot all destinations before a sibling output can change an index.
    const writes = plan.indexed
      ? plan.writes.map(w => ({ ...w, op: this.resolveOperand(w.op, f) }))
      : plan.writes;
    if (plan.indexed || !plan.checked) {
      const site = this.currentNetwork;
      checkCallWrites(a.name, writes, site ? site.block + ' NW' + site.network + ' scan ' + (this.scans + 1) + ': ' : '');
      plan.checked = true;
    }
    // Check each new result before copying back any sibling output.
    for (const index of plan.boundedWrites) {
      const { key, pin, op, integer, boolPin, realPin, capacity } = writes[index];
      const value = child.locals.get(key);
      if (boolPin) {
        const site = boolPin + ' at ' + this.currentNetwork.block + ' NW' + this.currentNetwork.network;
        this.checkBitDestination(op, f, site, op.slice);
        if (typeof value !== 'boolean' && value !== 0 && value !== 1) {
          throw new Error('invalid ' + site + ': expected an initialized Bool result');
        }
      } else if (realPin) {
        const site = realPin + ' at ' + this.currentNetwork.block + ' NW' + this.currentNetwork.network;
        this.checkRealDestination(op, f, site);
        if (!Number.isFinite(value)) throw new Error('invalid ' + site + ': expected an initialized finite number');
      } else if (integer) this.checkIntegerDestination(op, f, 'CALL ' + a.name + '.' + pin, value);
      else if (typeof value === 'string') checkStringCapacity(value, capacity, 'CALL ' + a.name + '.' + pin);
    }
    for (const { key, op } of writes) {
      const value = child.locals.get(key);
      // Indexed destinations were already resolved and bounds-checked above.
      // Slices still need the normal read-modify-write path.
      if (op.idx && !op.slice) this.storeValue(op, value, f, this.bindOperand(op, op).key);
      else this.write(op, value, f);
    }
    return this.next(a, true, f);
  }
  runFlows(flows, f) {
    // Nested CALLs restore the caller's site before copying output pins back.
    const caller = this.currentNetwork;
    for (const fl of flows) {
      this.currentNetwork = fl.site;
      this.flow(fl, true, f);
    }
    this.currentNetwork = caller;
  }
  resetTemps(block, frame) {
    for (const m of (block.temps || [])) frame.locals.set('#' + m.name, /^Bool$/i.test(m.type) ? false : 0);
  }
  scan() {
    const entry = this.program.blocks[this.entry];
    if (!entry) throw new Error('entry block "' + this.entry + '" not found');
    this.executedBlocks.add(entry.name);
    this.scanWrites?.clear();
    this.resetTemps(entry, this.root);
    if (entry.type === 'OB' && entry.inputs.includes('Initial_Call')) this.root.locals.set('#Initial_Call', this.scans === 0);
    this.runFlows(entry.flows, this.root);
    // Keep index and String checks active even without a stored timeline.
    if (this.trace && !this.timelineTruncated) this.sample();
    if (!this.trace || this.timelineTruncated) {
      for (const key of this.checkedWatches || []) this.watchValue(key);
    }
    this.time += this.scanMs; this.scans++;
  }
  watchValue(key) {
    const value = this.get(key);
    if (typeof value === 'string' && this.watchLimits?.has(key)) {
      checkStringCapacity(value, this.watchLimits.get(key), 'watch ' + key);
    }
    return value;
  }
  watchKeys(extra) {
    const keys = new Set(extra || []);
    if (!extra || !extra.length) {
      for (const k of this.root.locals.keys()) keys.add(k);
      for (const k of this.globals.keys()) keys.add(k);
      for (const [k, t] of this.root.timers) { keys.add(k + '.Q'); void t; }
      for (const k of this.gTimers.keys()) keys.add(k + '.Q');
      for (const k of this.root.counters.keys()) { keys.add(k + '.CV'); keys.add(k + '.QU'); }
      for (const k of this.gCounters.keys()) { keys.add(k + '.CV'); keys.add(k + '.QU'); }
    }
    return keys;
  }
  sample() {
    for (const k of (this.watch && this.watch.length ? this.watch : this.watchKeys())) {
      let v;
      try { v = this.watchValue(k); } catch (e) {
        if (this.root.validateIndex && this.watch?.length) throw e;
        continue;
      }
      const previous = this.prev.get(k);
      const old = previous === undefined ? 0 : previous;
      const value = traceValue(v);
      if (old !== value) {
        if (this.timeline.length === MAX_TIMELINE_EVENTS) {
          this.timelineTruncated = true;
          return;
        }
        this.timeline.push({ t: this.time, key: k, from: old, to: value });
      }
      this.prev.set(k, value);
    }
  }
}

function* calls(flows) {
  for (const flow of flows) for (const action of flow.then) {
    if (action.t === 'call') yield action;
    if (action.next) yield* calls(action.next);
  }
}

function buildProgram(blockReads, entry) {
  const names = new Set(blockReads.map(r => r.block.name));
  if (names.size !== blockReads.length) throw new Error('Duplicate block name in simulation');
  const blocks = Object.create(null);
  for (const r of blockReads) {
    const flows = []; const skipped = [];
    for (const n of r.networks) {
      if (!n.flows || n.dsl === null || n.complete === false) { skipped.push(n.index); continue; }
      for (const call of calls(n.flows)) {
        if (!names.has(call.name)) throw new Error(r.block.name + ' NW' + n.index + ': missing CALL target ' + call.name);
      }
      const site = { block: r.block.name, network: n.index };
      for (const flow of n.flows) flows.push({ ...flow, site });
    }
    blocks[r.block.name] = {
      name: r.block.name, type: r.block.type, flows, skipped,
      outputs: [...(r.interface.Output || []), ...(r.interface.Return || [])].map(m => m.name),
      inouts: (r.interface.InOut || []).map(m => m.name),
      inputs: (r.interface.Input || []).map(m => m.name),
      temps: (r.interface.Temp || []).map(m => ({ name: m.name, type: m.type })),
      initialMembers: [...(r.interface.Static || []), ...(r.interface.Constant || [])].filter(m => m.startValue !== undefined),
    };
  }
  return { blocks, entry };
}

function approxEq(a, b, tol) {
  if (typeof a === 'number' && typeof b === 'number' && (!Number.isInteger(a) || !Number.isInteger(b))) {
    return Math.abs(a - b) <= (tol === undefined ? 1e-3 : tol);
  }
  return a === b;
}

function expectedValue(value) {
  return norm(typeof value === 'string' && /^(?:L?(?:TIME|T)|S5TIME|S5T)#/i.test(value) ? parseTime(value) : value);
}

function runScans(value, scanMs, where) {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return value;
  const duration = typeof value === 'string' ? durationNs(value) : null;
  if (duration === null || duration < 0) {
    throw new Error(where + ': invalid run. Use a non-negative integer or duration string.');
  }
  const period = BigInt(scanMs) * 1000000n;
  return Number((duration + period - 1n) / period);
}

function runScenario(program, scenario, types, { traceFromInit = false, trace = true, scanBudget, strictProject = false } = {}) {
  if (!Object.hasOwn(program.blocks, program.entry)) throw new Error('entry block "' + program.entry + '" not found');
  if (scenario.init !== undefined && (!scenario.init || typeof scenario.init !== 'object' || Array.isArray(scenario.init))) {
    throw new Error('init must be a variable map');
  }
  if (scenario.watch !== undefined && (!Array.isArray(scenario.watch) || scenario.watch.some(key => typeof key !== 'string'))) {
    throw new Error('watch must be an array of variable names');
  }
  if (scenario.steps !== undefined && !Array.isArray(scenario.steps)) throw new Error('steps must be an array');
  const sim = new Simulator(program, { entry: program.entry, scanMs: scenario.scanMs, types, trace, strictProject });
  if (scenario.requireOutputs !== undefined) {
    if (!strictProject) throw new Error('requireOutputs needs an offline project with strictSymbols: true');
    sim.outputEvidence = new OutputEvidence(scenario.requireOutputs, program.blocks[program.entry]);
  }
  sim.watchLimits = new Map();
  sim.checkedWatches = new Set();
  sim.watch = (scenario.watch || []).map(k => {
    const op = D.parseOperandString(k);
    const key = O.text(op);
    if (strictProject) {
      const limit = stringCapacity(sim.textType(op));
      if (Number.isFinite(limit)) sim.watchLimits.set(key, limit);
      if (op.idx || Number.isFinite(limit)) sim.checkedWatches.add(key);
    }
    return key;
  });
  const results = { expects: [], ok: true, scans: 0, scanMs: sim.scanMs };
  for (const [k, v] of Object.entries(scenario.init || {})) sim.setInput(k, v);
  if (traceFromInit) {
    results.initial = Object.fromEntries(sim.watch.map(key => [key, traceValue(sim.watchValue(key))]));
    sim.prev = new Map(Object.entries(results.initial));
  }
  // A product code such as "001" is data. Only normalize numeric/time assertions.
  function matcher(key, expected, tolerance, kind) {
    const type = typeof expected === 'string' && sim.textType(D.parseOperandString(key));
    if (type) {
      // Validate the target once, even if until never advances a scan.
      const capacity = stringCapacity(type);
      const pin = 'step ' + stepNo + ' ' + kind + ' ' + key;
      checkStringCapacity(expected, capacity, pin);
      // Check each compared sample before a later scan can overwrite it.
      const samplePin = pin + ' actual';
      return actual => {
        if (typeof actual === 'string') checkStringCapacity(actual, capacity, samplePin);
        return actual === expected;
      };
    }
    const target = expectedValue(expected);
    return actual => approxEq(norm(actual), target, tolerance);
  }
  let stepNo = 0;
  let pendingScan = true;
  let checkedBlockCount = 0;
  function advance(count, checks) {
    const where = 'step ' + stepNo;
    if (count > MAX_SCANS - sim.scans) throw new Error(where + ': simulation exceeds ' + MAX_SCANS + ' scans per scenario');
    if (scanBudget && count > scanBudget.remaining) throw new Error(where + ': project suite scan budget exhausted');
    if (!Number.isSafeInteger(sim.time + count * sim.scanMs)) throw new Error(where + ': simulated time exceeds safe integer range');
    for (let i = 0; i < count; i++) {
      if (scanBudget) scanBudget.remaining--;
      sim.scan();
      pendingScan = false;
      if (checks) {
        // Independent of watch, tracing, and the timeline storage limit.
        for (const check of checks) {
          const value = sim.get(check.key);
          if (typeof value !== 'boolean' && value !== 0 && value !== 1) {
            throw new Error(where + ': no Bool sample for ' + check.key + ' at scan ' + sim.scans);
          }
          const actual = Boolean(value);
          if (actual !== check.expected) check.violations++;
          if (check.ok) {
            check.ok = actual === check.expected;
            check.actual = actual;
            check.scan = sim.scans;
            check.t = sim.time;
            if (!check.ok) {
              const key = sim.resolveKey(sim.operands.get(check.key), sim.root);
              check.lastWrite = sim.scanWrites.get(key) ?? null;
            }
          }
        }
      }
    }
  }
  for (const st of (scenario.steps || [])) {
    stepNo++;
    const beforeStep = results.expects.length;
    const where = 'step ' + stepNo;
    if (!st || typeof st !== 'object' || Array.isArray(st)) throw new Error(where + ': expected an object');
    for (const key of ['set', 'expect']) {
      const values = st[key];
      if (values !== undefined && (!values || typeof values !== 'object' || Array.isArray(values))) {
        throw new Error(where + ': ' + key + ' must be a variable map');
      }
    }
    if (st.tolerance !== undefined && (!Number.isFinite(st.tolerance) || st.tolerance < 0)) throw new Error(where + ': invalid tolerance');
    if (st.timeout !== undefined && st.until === undefined) throw new Error(where + ': timeout requires until');
    if (st.expectEachScan !== undefined && !strictProject) {
      throw new Error(where + ': expectEachScan requires a strict tia_test_ladder_project suite');
    }
    if (st.set && Object.keys(st.set).length) pendingScan = true;
    if (st.set) for (const [k, v] of Object.entries(st.set)) sim.setInput(k, v);
    if (st.run !== undefined) {
      const count = runScans(st.run, sim.scanMs, where);
      // validateScenario checks types, non-empty maps and positive run lengths.
      const checks = st.expectEachScan && Object.entries(st.expectEachScan).map(([key, expected]) => ({
        kind: 'eachScan', step: stepNo, key, expected, ok: true, samples: count, violations: 0,
      }));
      if (checks) sim.scanWrites = new Map();
      advance(count, checks);
      if (checks) {
        sim.scanWrites = undefined;
        for (const check of checks) {
          check.note = 'each scan: ' + check.violations + '/' + count + ' violations, ' +
            (check.ok ? 'last' : 'first failing') + ' scan ' + check.scan;
          if (!check.ok) {
            results.ok = false;
            check.note += check.lastWrite
              ? ', last write ' + check.lastWrite.block + ' NW' + check.lastWrite.network
              : ', no direct write observed in this scan';
          }
          results.expects.push(check);
        }
      }
    } else if (st.set && !st.until) advance(1);
    if (st.until !== undefined) {
      if (!st.until || typeof st.until !== 'object' || Array.isArray(st.until) || Object.keys(st.until).length !== 1) {
        throw new Error('step ' + stepNo + ': until requires exactly one variable and target value.');
      }
      const [k, v] = Object.entries(st.until)[0];
      const timeout = st.timeout === undefined ? '10s' : st.timeout;
      const limit = parseTime(timeout);
      if (!Number.isFinite(limit) || limit < 0) throw new Error('step ' + stepNo + ': invalid timeout ' + st.timeout);
      const t0 = sim.time;
      const maxScans = timeoutScans(timeout, sim.scanMs);
      const match = matcher(k, v, st.tolerance, 'until');
      const matches = () => match(sim.get(k));
      // Do not treat the previous output image as a response to newly set inputs.
      let hit = !(strictProject && pendingScan) && matches();
      for (let i = 0; !hit && i < maxScans; i++) {
        advance(1);
        hit = matches();
      }
      results.expects.push({ step: stepNo, key: k, expected: v, actual: sim.get(k), ok: hit, t: sim.time, note: hit ? 'reached after ' + (sim.time - t0) + ' ms' : 'timeout after ' + limit + ' ms' });
      if (!hit) results.ok = false;
    }
    if (st.expect) {
      if (strictProject && pendingScan && sim.scans > 0 && Object.keys(st.expect).length) {
        throw new Error(where + ': expect requires a scan after changing inputs');
      }
      for (const [k, v] of Object.entries(st.expect)) {
        const actual = sim.get(k);
        const ok = matcher(k, v, st.tolerance, 'expect')(actual);
        results.expects.push({ step: stepNo, key: k, expected: v, actual: actual === undefined ? 0 : actual, ok, t: sim.time });
        if (!ok) results.ok = false;
      }
    }
    if (sim.outputEvidence && !pendingScan) {
      // All successful checks in a step describe its final scan. An each-scan
      // check cannot share the step with an until that advances beyond it.
      for (let i = beforeStep; i < results.expects.length; i++) {
        const check = results.expects[i];
        if (check.ok) sim.outputEvidence.observe(O.text(sim.operands.get(check.key)), sim.get(check.key), stepNo, sim.scans);
      }
    }
    // Set iteration preserves first execution order. A CALL made after the
    // last observation is not covered by that earlier observation.
    if (!pendingScan && results.expects.length > beforeStep) checkedBlockCount = sim.executedBlocks.size;
  }
  if (sim.outputEvidence) results.outputEvidence = sim.outputEvidence.finish();
  results.executedBlocks = [...sim.executedBlocks];
  results.checkedBlockCount = checkedBlockCount;
  results.scans = sim.scans; results.time = sim.time;
  results.warnings = [...sim.warnings];
  results.skipped = Object.values(program.blocks).filter(b => b.skipped.length).map(b => b.name + ': NW' + b.skipped.join(',NW') + ' skipped (non-LAD or incomplete LAD)');
  // A final set with run: 0 changes the image without generating a scan.
  if (!trace && pendingScan) {
    for (const key of sim.watchLimits.keys()) sim.watchValue(key);
  }
  if (trace) {
    results.timeline = sim.timeline;
    if (sim.timelineTruncated) results.timelineTruncated = true;
    results.final = Object.fromEntries([...sim.watchKeys(sim.watch)].map(key => [key, traceValue(sim.watchValue(key))]));
  }
  return results;
}
const traceValue = value => typeof value === 'boolean' ? Number(value) : value === undefined ? 0 : value;
const norm = x => (typeof x === 'boolean' ? (x ? 1 : 0) : x === undefined ? 0 : (typeof x === 'string' && !Number.isNaN(Number(x)) ? Number(x) : x));

function formatResults(r) {
  const out = [];
  const label = { no_assertions: 'NO ASSERTIONS', incomplete: 'INCOMPLETE' }[r.status] || (r.ok ? 'PASS' : 'FAIL');
  out.push(label + ' - ' + r.scans + ' scans, simulated ' + r.time + ' ms');
  for (const e of r.expects) out.push((e.ok ? '  ok   ' : '  FAIL ') + 'step ' + e.step + ' @' + e.t + 'ms  ' + e.key + ' expected ' + e.expected + ', got ' + e.actual + (e.note ? ' (' + e.note + ')' : ''));
  if (r.timeline?.length) {
    out.push('TIMELINE (changes):');
    const byT = new Map();
    for (const c of r.timeline) { if (!byT.has(c.t)) byT.set(c.t, []); byT.get(c.t).push(c.key + ' ' + c.from + '->' + c.to); }
    let n = 0;
    for (const [t, list] of byT) { if (n++ >= 200) { out.push('  ... (' + (byT.size - 200) + ' more)'); break; } out.push('  ' + String(t).padStart(6) + ' ms  ' + list.join('   ')); }
  }
  if (r.timelineTruncated) out.push('! Timeline limited to ' + MAX_TIMELINE_EVENTS + ' transitions.');
  if (r.final) out.push('FINAL: ' + Object.entries(r.final).map(([k, v]) => k + '=' + v).join('  '));
  for (const w of r.warnings) out.push('! ' + w);
  for (const w of r.skipped) out.push('! ' + w);
  return out.join('\n');
}

module.exports = { startValue, boolStart, Simulator, calls, buildProgram, runScenario, formatResults, parseTime, runScans, timeoutScans };
