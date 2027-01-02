'use strict';
// SimaticML FlgNet XML -> Ladder AST (+ canonical DSL).  Handles TIA V20 <Part Name="O"> OR gates,
// array subscript <Access>, unary/trig math, conversions/scaling, and Motion Control technology boxes.

const X = require('./xml');
const C = require('./catalog');
const O = require('./operand');
const D = require('./dsl');

function readComponents(comps, notes, fcReturn) {
  const path = [];
  const idx = {};
  let slice = null;
  comps.forEach((c, i) => {
    path.push(c.attrs.Name);
    const accs = X.kids(c, 'Access');
    if (accs.length) idx[i] = accs.map(a => readOperand(a, notes, fcReturn));
    if (Object.hasOwn(c.attrs, 'SliceAccessModifier')) {
      const parsed = O.parseSlice(c.attrs.SliceAccessModifier);
      if (!parsed) notes.push('invalid slice modifier on ' + c.attrs.Name);
      if (i !== comps.length - 1) notes.push('slice on non-final component ' + c.attrs.Name);
      else slice = parsed?.text;
    }
  });
  return { path, idx, slice };
}

function readOperand(el, notes, fcReturn) {
  const scope = el.attrs.Scope;
  const sym = X.kid(el, 'Symbol');
  if (sym) {
    const comps = X.kids(sym, 'Component');
    if (comps.length) {
      const { path, idx, slice } = readComponents(comps, notes, fcReturn);
      if (scope === 'LocalVariable' && fcReturn && path.length === 1 &&
          (path[0]?.toLowerCase() === fcReturn.blockName.toLowerCase() || /^Ret_Val$/i.test(path[0]))) path[0] = fcReturn.member.name;
      if (X.kids(sym, 'Address').length || X.kids(sym, 'AbsoluteOffset').length) notes.push('mixed symbolic/absolute access');
      return (scope === 'LocalVariable' || scope === 'LocalConstant') ? O.local(path, idx, slice) : O.global(path, idx, slice);
    }
  }
  const addr = X.kid(el, 'Address');
  if (addr) {
    if (addr.attrs.Area === 'DB' || addr.attrs.Area === 'DI') { notes.push('absolute DB access'); return { k: 'raw', value: '%' + addr.attrs.Area + addr.attrs.BlockNumber + '.' + addr.attrs.BitOffset }; }
    return O.abs(addr.attrs.Area, addr.attrs.Type || 'Bool', parseInt(addr.attrs.BitOffset || '0', 10));
  }
  const con = X.kid(el, 'Constant');
  if (con) {
    const type = X.textOf(X.kid(con, 'ConstantType')), value = X.textOf(X.kid(con, 'ConstantValue'));
    if (scope === 'LocalConstant' && con.attrs.Name) return O.local([con.attrs.Name]);
    if (!value && con.attrs.Name) return O.global([con.attrs.Name]);
    return O.lit(type || 'auto', value);
  }
  notes.push('unsupported access scope ' + scope);
  return { k: 'raw', value: '<' + scope + '>' };
}
function instOperand(inst, notes) {
  const comps = X.kids(inst, 'Component');
  if (!comps.length) return { k: 'raw', value: '<instance>' };
  const { path, idx, slice } = readComponents(comps, notes || []);
  if (slice) notes.push('unsupported slice on instance ' + path.join('.'));
  return inst.attrs.Scope === 'LocalVariable' ? O.local(path, idx) : O.global(path, idx);
}

const andItems = n => (n.t === 'and' ? n.items : n.t === 'true' ? [] : [n]);
function mkAnd(list) {
  const out = [];
  for (const it of list) { if (it.t === 'and') out.push(...it.items); else if (it.t !== 'true') out.push(it); }
  if (!out.length) return { t: 'true' };
  return out.length === 1 ? out[0] : { t: 'and', items: out };
}
function mkOrFactored(list) {
  const flat = [];
  for (const it of list) { if (it.t === 'or') flat.push(...it.items); else flat.push(it); }
  const uniq = flat.filter((x, i) => flat.indexOf(x) === i);
  if (uniq.length === 1) return uniq[0];
  const branches = uniq.map(andItems);
  let p = 0;
  for (;;) {
    const first = branches[0][p];
    if (!first || !branches.every(b => b[p] === first)) break;
    p++;
  }
  if (p > 0) {
    const rests = branches.map(b => mkAnd(b.slice(p)));
    const inner = rests.some(r => r.t === 'true') ? { t: 'true' } : mkOrFactored(rests);
    return mkAnd([...branches[0].slice(0, p), inner]);
  }
  return { t: 'or', items: uniq };
}
function containsRef(n) {
  if (!n) return false;
  if (n.t === 'ref') return true;
  if (n.t === 'and' || n.t === 'or') return n.items.some(containsRef);
  return false;
}

function readFlgNet(flg, opts) {
  opts = opts || {};
  const notes = [];
  const adaptations = [];
  // The DSL infers the type of numeric subscripts. A text-only comparison
  // cannot tell when regenerating XML would silently change a literal type.
  function checkIndexTypes(op) {
    for (const dims of Object.values(op.idx || {})) for (const d of dims) {
      if (d.k === 'lit' && d.type.toLowerCase() !== O.indexType(O.indexLiteral(d)).toLowerCase()) {
        adaptations.push('preserve array index type ' + d.type + ' in XML');
      }
      if (d.idx) checkIndexTypes(d);
    }
  }
  const parts = new Map();
  for (const group of ['Parts', 'Wires']) {
    if (X.kids(flg, group).length !== 1) notes.push('expected one ' + group + ' in FlgNet');
  }
  const partsEl = X.kid(flg, 'Parts');
  for (const el of (partsEl ? partsEl.children : [])) {
    const uid = el.attrs.UId;
    if (!uid) notes.push('missing UId on ' + el.name);
    if (parts.has(uid)) notes.push('duplicate UId ' + uid + ' in Parts');
    if (el.name === 'Access') {
      const op = readOperand(el, notes, opts.fcReturn);
      if (op.idx) checkIndexTypes(op);
      parts.set(uid, { uid, kind: 'access', op });
    }
    else if (el.name === 'Part') {
      const inst = X.kid(el, 'Instance');
      const negated = new Set(X.kids(el, 'Negated').map(n => n.attrs.Name));
      for (const pin of negated) {
        if (pin !== 'operand' || !['Contact', 'Coil'].includes(el.attrs.Name)) {
          notes.push('unsupported negation on ' + el.attrs.Name + '#' + uid + '.' + pin);
        }
      }
      parts.set(uid, {
        uid, kind: 'part', name: el.attrs.Name, version: el.attrs.Version,
        templates: X.kids(el, 'TemplateValue').map(t => ({ name: t.attrs.Name, type: t.attrs.Type, value: X.textOf(t) })),
        negated,
        inst: inst ? instOperand(inst, notes) : null,
      });
    } else if (el.name === 'Call') {
      if (X.kids(el, 'CallInfo').length !== 1) notes.push('expected one CallInfo at Call#' + uid);
      const ci = X.kid(el, 'CallInfo');
      const instances = ci ? X.kids(ci, 'Instance') : [];
      if (instances.length > 1) notes.push('multiple Instance elements at Call#' + uid);
      const inst = instances.length === 1 ? instances[0] : null;
      const params = ci ? X.kids(ci, 'Parameter').map(p => ({ name: p.attrs.Name, section: p.attrs.Section, type: p.attrs.Type })) : [];
      const callPins = C.callPins(params, (ci?.attrs.Name || '?') + '#' + uid, note => notes.push(note));
      parts.set(uid, {
        uid, kind: 'call', name: ci ? ci.attrs.Name : '?', blockType: ci ? ci.attrs.BlockType : 'FC', inst: inst ? instOperand(inst, notes) : null,
        callPins, params: params.filter(p => p.name),
      });
    } else notes.push('unsupported Parts element ' + el.name);
  }
  const isOut = (part, pin) => {
    if (!part) return false;
    if (part.kind === 'call') {
      const section = part.callPins.get(pin.toLowerCase());
      return section === 'Output' || section === 'Return';
    }
    return C.isOutputPin(pin, part.name);
  };
  const nets = []; const pinNet = new Map();
  const wiresEl = X.kid(flg, 'Wires');
  const wireIds = new Set();
  for (const w of wiresEl?.children || []) {
    if (w.name !== 'Wire') { notes.push('unsupported Wires element ' + w.name); continue; }
    if (!w.attrs.UId) notes.push('missing Wire UId');
    if (wireIds.has(w.attrs.UId)) notes.push('duplicate Wire UId ' + w.attrs.UId);
    wireIds.add(w.attrs.UId);
    const net = { members: [] };
    for (const m of w.children) {
      if (m.name === 'Powerrail') net.members.push({ k: 'pwr' });
      else if (m.name === 'NameCon' && !m.attrs.Name) notes.push('missing NameCon pin on Wire ' + w.attrs.UId);
      else if (m.name === 'NameCon') net.members.push({ k: 'name', uid: m.attrs.UId, pin: m.attrs.Name });
      else if (m.name === 'IdentCon') net.members.push({ k: 'ident', uid: m.attrs.UId });
      else if (m.name === 'OpenCon') net.members.push({ k: 'open' });
      else { net.members.push({ k: 'open' }); notes.push('unknown wire connection ' + m.name); }
    }
    // A bare pin is not an explicit open. A branch with an OpenCon
    // plus another destination cannot be represented in the replay AST.
    if (net.members.length < 2) notes.push('incomplete Wire ' + w.attrs.UId);
    // A rail can feed multiple inputs. Never silently OR an output
    // with TRUE or ignore an extra supply next to an operand.
    const rails = net.members.filter(m => m.k === 'pwr').length;
    if (rails && (rails !== 1 || net.members.some(m =>
      m.k === 'ident' || (m.k === 'name' && isOut(parts.get(m.uid), m.pin))))) {
      notes.push('ambiguous Powerrail on Wire ' + w.attrs.UId);
    }
    const opens = net.members.filter(m => m.k === 'open').length;
    if (opens && (opens !== 1 || net.members.length !== 2 || !net.members.some(m => m.k === 'name'))) {
      notes.push('ambiguous OpenCon on Wire ' + w.attrs.UId);
    }
    if (net.members.filter(m => m.k === 'ident').length > 1) notes.push('ambiguous IdentCon on Wire ' + w.attrs.UId);
    const idx = nets.push(net) - 1;
    for (const m of net.members) {
      const part = parts.get(m.uid);
      if (m.k === 'ident' && part?.kind !== 'access') notes.push('unresolved IdentCon ' + m.uid);
      if (m.k !== 'name') continue;
      if (!m.pin || !part || part.kind === 'access') {
        notes.push('unresolved NameCon ' + m.uid + '.' + m.pin);
        continue;
      }
      // Only the internal graph is normalized. Keep the source document
      // intact for --wiring and prohibit a DSL round trip to another pin.
      const spec = part.kind === 'part' && C.BOXES[part.name];
      if (spec?.kind === 'counter' || spec?.kind === 'timer') {
        if (spec.kind === 'counter' && /^q$/i.test(m.pin) && part.name !== 'CTUD') {
          adaptations.push('read-only ' + part.name + '#' + m.uid + '.Q mapped to ' + spec.flowOut + ' in offline model');
          m.pin = spec.flowOut;
        }
        const valid = [spec.main, ...spec.flowIn, ...spec.valIn, ...spec.valOut, ...spec.boolOut];
        if (!valid.some(pin => pin.toLowerCase() === m.pin.toLowerCase())) {
          notes.push('unsupported ' + spec.kind + ' pin ' + part.name + '#' + m.uid + '.' + m.pin);
        }
      }
      const pin = m.pin.toLowerCase();
      if (part.kind === 'part' && ['Contact', 'Coil', 'SCoil', 'RCoil'].includes(part.name)
          && !['in', 'out', 'operand'].includes(pin)) {
        notes.push('unsupported pin ' + part.name + '#' + m.uid + '.' + m.pin);
      }
      if (part.kind === 'call' && !part.callPins.has(pin)) {
        notes.push('unsupported CALL pin ' + part.name + '#' + m.uid + '.' + m.pin);
      }
      const key = m.uid + ':' + pin;
      if (pinNet.has(key)) notes.push('duplicate pin ' + key);
      pinNet.set(key, idx);
      if (part.kind === 'part') (part.pins ??= []).push(pin);
      if (part.kind === 'part' && part.name === 'O' && pin !== 'out') {
        part.inputCount = (part.inputCount || 0) + 1;
      }
    }
  }
  const netOf = (uid, pin) => pinNet.get(uid + ':' + pin.toLowerCase());

  const condCache = new Map();
  function dataOperand(uid, pin) {
    const ni = netOf(uid, pin);
    if (ni === undefined) return null;
    const net = nets[ni];
    const id = net.members.find(m => m.k === 'ident');
    if (id) { const a = parts.get(id.uid); return a && a.kind === 'access' ? a.op : { k: 'raw', value: '?' }; }
    const src = net.members.find(m => m.k === 'name' && isOut(parts.get(m.uid), m.pin) && !(m.uid === uid && m.pin.toLowerCase() === pin.toLowerCase()));
    if (src) {
      const sp = parts.get(src.uid);
      if (sp && sp.inst) return sp.inst.k === 'raw' ? sp.inst : { k: sp.inst.k, path: [...sp.inst.path, src.pin], idx: sp.inst.idx };
      notes.push('value wired directly between boxes (' + (sp ? sp.name : '?') + '#' + src.uid + '.' + src.pin + ')');
      return { k: 'raw', value: '<' + (sp ? sp.name : '?') + '#' + src.uid + '.' + src.pin + '>' };
    }
    return null;
  }
  const operand = (uid, pin) => dataOperand(uid, pin) || { k: 'raw', value: '?' };
  function tpl(part, name) { const t = part.templates.find(x => x.name === name); return t ? t.value : null; }
  function condNode(part) {
    if (condCache.has(part.uid)) return condCache.get(part.uid);
    let n;
    switch (part.name) {
      case 'Contact': n = { t: 'contact', op: dataOperand(part.uid, 'operand') || { k: 'raw', value: '?' }, neg: part.negated.has('operand') }; break;
      case 'PBox': n = { t: 'rtrig', mem: dataOperand(part.uid, 'bit') || { k: 'raw', value: '?' } }; break;
      case 'NBox': n = { t: 'ftrig', mem: dataOperand(part.uid, 'bit') || { k: 'raw', value: '?' } }; break;
      case 'PContact': case 'NContact':
        n = { t: 'edgeContact', rising: part.name === 'PContact', op: operand(part.uid, 'operand'), mem: operand(part.uid, 'bit') };
        break;
      case 'InRange': case 'OutRange':
        n = { t: 'range', fn: C.RANGE_FROM_PART[part.name], inputs: C.RANGE_PINS.map(pin => operand(part.uid, pin)), type: tpl(part, 'SrcType') };
        break;
      case 'Not': n = { t: 'not' }; break;
      default: {
        const rel = C.REL_FROM_PART[part.name];
        n = { t: 'cmp', rel, a: dataOperand(part.uid, 'in1') || { k: 'raw', value: '?' }, b: dataOperand(part.uid, 'in2') || { k: 'raw', value: '?' }, type: tpl(part, 'SrcType') };
      }
    }
    n.id = part.uid; condCache.set(part.uid, n); return n;
  }
  const sigMemo = new Map(), outMemo = new Map(), visiting = new Set();
  function outSignal(uid, pin) {
    pin = pin.toLowerCase();
    const key = uid + ':' + pin;
    if (outMemo.has(key)) return outMemo.get(key);
    const part = parts.get(uid);
    let res;
    if (part && part.kind === 'part' && part.name === 'O' && pin === 'out') {
      const branches = [];
      // Iterate over actual wiring, never over an unchecked XML Card value.
      // A gap, open input or dropped branch cannot be treated as logic FALSE.
      const count = part.inputCount || 0;
      const card = tpl(part, 'Card');
      for (let i = 1; i <= count; i++) {
        const fin = netOf(uid, 'in' + i);
        if (fin === undefined) continue;
        const bSig = netSignal(fin);
        if (bSig.t !== 'open') branches.push(bSig);
      }
      if (count < 2 || branches.length !== count || (card !== null && Number(card) !== count)) {
        notes.push('incomplete OR inputs at O#' + uid + ': wired ' + branches.length + ', Card ' + (card ?? 'unspecified'));
      }
      res = branches.length === 0 ? { t: 'open' } : mkOrFactored(branches);
    } else if (part && part.kind === 'part' && C.PART_KIND[part.name] === 'cond' && pin === 'out') {
      const fin = netOf(uid, C.COND_FLOW_IN[part.name]);
      const inExpr = fin === undefined ? { t: 'open' } : netSignal(fin);
      res = mkAnd([inExpr, condNode(part)]);
    } else res = { t: 'ref', id: uid, pin };
    outMemo.set(key, res); return res;
  }
  function netSignal(ni) {
    if (sigMemo.has(ni)) return sigMemo.get(ni);
    if (visiting.has(ni)) { notes.push('feedback loop in network'); return { t: 'open' }; }
    visiting.add(ni);
    const net = nets[ni]; const srcs = [];
    if (net.members.some(m => m.k === 'pwr')) srcs.push({ t: 'true' });
    for (const m of net.members) if (m.k === 'name' && isOut(parts.get(m.uid), m.pin)) srcs.push(outSignal(m.uid, m.pin));
    const res = srcs.length === 0 ? { t: 'open' } : srcs.length === 1 ? srcs[0] : mkOrFactored(srcs);
    visiting.delete(ni); sigMemo.set(ni, res); return res;
  }

  // ---------------------------------------------------------------- actions
  function paramFrom(uid, pin, kind) {
    const ni = netOf(uid, pin);
    if (ni === undefined) return null;
    const net = nets[ni];
    const id = net.members.find(m => m.k === 'ident');
    if (id && parts.get(id.uid)?.kind !== 'access') return null;
    if (kind === 'out') return id ? { v: 'op', op: parts.get(id.uid).op } : null;
    if (id && !net.members.some(m => m.k === 'pwr' || (m.k === 'name' && isOut(parts.get(m.uid), m.pin)))) return { v: 'op', op: parts.get(id.uid).op };
    if (kind === 'flow' || kind === 'any') {
      const s = netSignal(ni);
      if (s.t === 'open') return null;
      if (containsRef(s)) notes.push('box input ' + pin + ' fed by another box output');
      return { v: 'cond', cond: s };
    }
    const op = dataOperand(uid, pin); return op ? { v: 'op', op } : null;
  }
  function actionPartKind(part) {
    if (part.kind === 'call') return 'call';
    if (part.kind !== 'part') return null;
    return C.PART_KIND[part.name] === 'action' || !C.PART_KIND[part.name] ? part.name : null;
  }
  function mainFlow(part) {
    if (part.kind === 'call') return 'en';
    const bk = C.BOX_FROM_PART[part.name];
    if (bk) return C.BOXES[bk].main;
    if (C.ACTION_FLOW_IN[part.name]) return C.ACTION_FLOW_IN[part.name];
    return ['in', 'en', 'IN', 'pre'].find(p => netOf(part.uid, p) !== undefined) || 'in';
  }
  function flowOutPin(part) {
    if (part.kind === 'call') return 'eno';
    const bk = C.BOX_FROM_PART[part.name];
    if (bk) return C.BOXES[bk].flowOut;
    if (C.LATCH_FROM_PART[part.name]) return 'q';
    if (part.name === 'Move' || /^sel$/i.test(part.name) || C.MATH_FROM_PART[part.name] || C.SHIFT_FROM_PART[part.name] || C.UNARY_FROM_PART[part.name] || C.CONV_FROM_PART[part.name]) return 'eno';
    return null;
  }
  // Count physical pins first. Neither a Card nor a suffix from XML may
  // determine the loop bound. Missing Card is allowed for older exports.
  function checkNumbered(part, prefix, fixed, count) {
    const label = part.name + '#' + part.uid;
    const pins = (part.pins || []).filter(pin => !fixed.includes(pin));
    const accepted = new Set(Array.from({ length: count }, (_, i) => prefix + (i + 1)));
    for (const pin of pins) {
      if (!accepted.delete(pin)) notes.push(label + ' unexpected pin ' + pin);
    }
    for (const pin of accepted) notes.push(label + ' missing pin ' + pin);
    const cards = part.templates.filter(t => t.name === 'Card');
    if (cards.length > 1 || (cards.length && (!/^\d+$/.test(cards[0].value) || Number(cards[0].value) !== count))) {
      notes.push(label + ' expected one Card matching ' + count + ' connected ' + prefix + ' pins');
    }
  }
  function buildAction(part) {
    const u = part.uid;
    if (part.kind === 'call') {
      const args = {};
      for (const p of part.params) {
        const P = paramFrom(u, p.name, p.section === 'Input' ? 'flow' : 'out') || (p.section === 'InOut' ? paramFrom(u, p.name, 'val') : null);
        if (P) args[p.name] = P;
      }
      return { t: 'call', name: part.name, inst: part.inst, args, blockType: part.blockType, params: part.params };
    }
    switch (part.name) {
      case 'Coil': return { t: 'coil', kind: part.negated.has('operand') ? 'NCOIL' : 'COIL', op: dataOperand(u, 'operand') || { k: 'raw', value: '?' } };
      case 'SCoil': return { t: 'coil', kind: 'SET', op: dataOperand(u, 'operand') || { k: 'raw', value: '?' } };
      case 'RCoil': return { t: 'coil', kind: 'RESET', op: dataOperand(u, 'operand') || { k: 'raw', value: '?' } };
      case 'Sr': case 'Rs': {
        const fn = C.LATCH_FROM_PART[part.name];
        return { t: 'latch', fn, op: operand(u, 'operand'), secondary: paramFrom(u, C.LATCHES[fn].secondary, 'flow'), out: paramFrom(u, 'Q', 'out')?.op || null };
      }
      case 'Sel': case 'SEL': return { t: 'select', gate: paramFrom(u, 'g', 'flow') || { v: 'op', op: { k: 'raw', value: '?' } },
        inputs: ['in0', 'in1'].map(pin => operand(u, pin)), dst: operand(u, 'out'), type: tpl(part, 'value_type') || tpl(part, 'SrcType') };
      case 'Move': {
        const dst = [];
        let connected = 0;
        while (netOf(u, 'out' + (connected + 1)) !== undefined) {
          const pin = 'out' + (++connected);
          const target = nets[netOf(u, pin)].members;
          const id = target.find(m => m.k === 'ident');
          if (target.length !== 2 || !id || parts.get(id.uid)?.kind !== 'access') {
            notes.push('MOVE#' + u + ' unresolved destination ' + pin);
          } else dst.push(parts.get(id.uid).op);
        }
        checkNumbered(part, 'out', ['en', 'eno', 'in'], connected);
        if (!dst.length) notes.push('MOVE without destination');
        return { t: 'move', src: dataOperand(u, 'in') || { k: 'raw', value: '?' }, dst };
      }
      default:
    }
    if (C.MATH_FROM_PART[part.name]) {
      const fn = C.MATH_FROM_PART[part.name];
      const inputs = [operand(u, 'in1'), operand(u, 'in2')];
      if (C.VARIADIC_MATH.has(fn)) {
        for (let i = 3; netOf(u, 'in' + i) !== undefined; i++) inputs.push(operand(u, 'in' + i));
      }
      checkNumbered(part, 'in', ['en', 'eno', 'out'], inputs.length);
      const operands = inputs.length === 2 ? { a: inputs[0], b: inputs[1] } : { inputs };
      return { t: 'math', fn, ...operands, dst: operand(u, 'out'), type: tpl(part, 'value_type') || tpl(part, 'SrcType') };
    }
    if (C.SHIFT_FROM_PART[part.name]) {
      return { t: 'shift', fn: C.SHIFT_FROM_PART[part.name], src: operand(u, 'in'), count: operand(u, 'n'), dst: operand(u, 'out'), type: tpl(part, 'SrcType') };
    }
    if (C.UNARY_FROM_PART[part.name]) {
      return { t: 'unary', fn: C.UNARY_FROM_PART[part.name], src: dataOperand(u, 'in') || { k: 'raw', value: '?' }, dst: dataOperand(u, 'out') || { k: 'raw', value: '?' }, type: tpl(part, 'SrcType') };
    }
    if (C.CONV_FROM_PART[part.name]) {
      const fn = C.CONV_FROM_PART[part.name];
      const info = C.CONV_OPS[fn];
      const ins = info.ins.map(pin => dataOperand(u, pin) || { k: 'raw', value: '?' });
      const out = dataOperand(u, 'out') || { k: 'raw', value: '?' };
      return { t: 'conv', fn, ins, out, srcType: tpl(part, 'value_type') || tpl(part, 'SrcType'), destType: tpl(part, 'DestType') };
    }
    const bk = C.BOX_FROM_PART[part.name];
    if (bk) {
      const B = C.BOXES[bk];
      const params = {};
      for (const k of [...B.valIn, ...(B.optIn || [])]) { const P = paramFrom(u, k, 'val'); if (P) params[k] = P; }
      if (B.kind === 'timer' && !params.PT) notes.push('missing PT on ' + bk + '#' + u);
      if (B.kind === 'counter' && !params.PV) notes.push('missing PV on ' + bk + '#' + u);
      for (const k of B.flowIn) { const P = paramFrom(u, k, 'flow'); if (P) params[k] = P; }
      for (const k of [...B.valOut, ...B.boolOut]) {
        const P = paramFrom(u, k, 'out') || (k === 'ErrorID' ? paramFrom(u, 'ErrorId', 'out') : null);
        if (P) params[k] = P;
      }
      return { t: 'box', name: bk, inst: part.inst || { k: 'raw', value: '?' }, params, type: tpl(part, 'value_type') || tpl(part, 'time_type') || (B.kind === 'timer' ? 'Time' : (B.kind === 'motion' ? 'Void' : 'Int')) };
    }
    notes.push('unsupported instruction ' + part.name);
    return { t: 'raw', label: part.name + '#' + u };
  }

  const act = new Map();
  for (const part of parts.values()) {
    if (part.kind === 'access' || !actionPartKind(part)) continue;
    const node = buildAction(part);
    const mp = mainFlow(part);
    const ni = netOf(part.uid, mp);
    const Ex = ni === undefined ? { t: 'open' } : netSignal(ni);
    const items = Ex.t === 'and' ? Ex.items : [Ex];
    let parent = null, rest = Ex;
    if (items[0].t === 'ref') {
      const pp = parts.get(items[0].id);
      if (pp && flowOutPin(pp)?.toLowerCase() === items[0].pin && actionPartKind(pp)) { parent = items[0].id; rest = mkAnd(items.slice(1)); }
    }
    if (!parent && containsRef(Ex)) {
      const sink = (part.name || '?') + '#' + part.uid;
      const src = items[0].t === 'ref' && parts.get(items[0].id);
      if (src && /^(?:S|R)?Coil$/.test(src.name) && items[0].pin === 'out') {
        notes.push('unsupported series connection from ' + src.name + '#' + src.uid + ' to ' + sink);
      } else {
        notes.push('unsupported box output or joined power flow at ' + sink);
      }
    }
    if (rest.t === 'open') notes.push('unconnected input on ' + (part.name || '?') + '#' + part.uid);
    act.set(part.uid, { uid: part.uid, node, parent, rest, ni });
  }
  const groupsMap = new Map();
  for (const a of act.values()) {
    const key = (a.parent || 'root') + '|' + a.ni;
    if (!groupsMap.has(key)) groupsMap.set(key, { parent: a.parent, rest: a.rest, list: [], min: +a.uid });
    const g = groupsMap.get(key); g.list.push(a); g.min = Math.min(g.min, +a.uid);
  }
  const mkFlow = g => {
    g.list.sort((x, y) => x.uid - y.uid);
    return { cond: g.rest.t === 'true' ? null : g.rest, then: g.list.map(x => x.node), min: g.min };
  };
  const rungs = [];
  for (const g of [...groupsMap.values()].sort((x, y) => x.min - y.min)) {
    const f = mkFlow(g);
    if (g.parent) {
      const pa = act.get(g.parent);
      if (pa) { (pa.node.next = pa.node.next || []).push(f); continue; }
    }
    rungs.push(f);
  }
  // An ENO -> EN cycle can be detached from all roots while a valid
  // neighbouring rung still executes. Account for every parsed action.
  const remaining = new Set([...act.values()].map(a => a.node));
  const strip = f => {
    delete f.min;
    for (const a of f.then) {
      remaining.delete(a);
      for (const n of (a.next || [])) strip(n);
    }
  };
  rungs.forEach(strip);
  for (const a of act.values()) {
    if (remaining.has(a.node)) notes.push('unreachable action ' + parts.get(a.uid).name + '#' + a.uid);
  }
  if (!rungs.length) notes.push('no executable LAD action');
  for (const part of parts.values()) {
    if (part.kind === 'part' && C.PART_KIND[part.name] === 'cond' && !outMemo.has(part.uid + ':out')) {
      notes.push('disconnected ' + part.name + '#' + part.uid);
    }
  }
  const uniqNotes = [...new Set(notes)];
  const hasRaw = JSON.stringify(rungs).includes('"k":"raw"') || JSON.stringify(rungs).includes('"t":"raw"') || JSON.stringify(rungs).includes('"t":"open"') || JSON.stringify(rungs).includes('"t":"ref"');
  return { flows: rungs, notes: uniqNotes.concat(adaptations), readOnly: adaptations.length > 0,
    complete: uniqNotes.length === 0 && !hasRaw, dsl: D.printNetwork(rungs) };
}

module.exports = { readFlgNet, readOperand, instOperand };
