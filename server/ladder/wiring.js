// Observations from one FlgNet. Never feed these labels to the simulator.
// Preserve XML order, even on unsupported networks and reversed connectors.
'use strict';
const X = require('./xml');
const O = require('./operand');
const { readOperand } = require('./reader');

function wiring(flg) {
  const parts = new Map();
  for (const group of X.kids(flg, 'Parts')) {
    for (const part of group.children) {
      const id = part.attrs.UId;
      if (id) parts.set(id, parts.has(id) ? null : part);
    }
  }

  function endpoint(el) {
    const id = el.attrs.UId;
    const item = { kind: el.name, id: id || null };
    if (el.name === 'NameCon') item.pin = el.attrs.Name || null;
    if (!['NameCon','IdentCon'].includes(el.name)) return item;
    const part = parts.get(id);
    if (!part) return { ...item, unresolved: true };
    if (el.name === 'IdentCon') {
      // Only label unambiguous, plain symbolic accesses. Print the raw
      // reference alone for constants, indices, slices and absolute offsets.
      if (part.name !== 'Access') return { ...item, unresolved: true };
      const symbol = X.kid(part, 'Symbol');
      if (['LocalVariable','GlobalVariable'].includes(part.attrs.Scope) &&
          part.children.length === 1 && symbol?.children.length &&
          symbol.children.every(c => c.name === 'Component' && c.attrs.Name &&
            !c.children.length && !c.attrs.SliceAccessModifier)) {
        item.symbol = O.text(readOperand(part, []));
      }
      return item;
    }
    if (part.name === 'Call') item.part = 'Call';
    else if (part.name === 'Part' && part.attrs.Name) item.part = part.attrs.Name;
    else item.unresolved = true;
    return item;
  }

  return X.kids(flg, 'Wires').flatMap(group => X.kids(group, 'Wire').map(wire => ({
    id: wire.attrs.UId || null, ends: wire.children.map(endpoint),
  })));
}

function label(end) {
  const id = end.id || '?';
  if (end.kind === 'NameCon') return (end.part || '?') + '#' + id + '.' + (end.pin || '?');
  if (end.kind === 'IdentCon') return (end.symbol ? end.symbol + ' · ' : '') +
    'IdentCon#' + id + (end.unresolved ? ' (?)' : '');
  return end.kind + (end.id ? '#' + end.id : '');
}

const caption = 'Mỗi dòng là một Wire. Các đầu nối cùng dòng dùng chung dây. Thứ tự trong XML không xác nhận chiều tín hiệu hoặc thứ tự ghi.';
function title(n) {
  return 'NW' + n.index + ' · ' + n.wires.length + ' dây · ' + (n.status === 'decoded' ? 'đã đọc' : 'cần kiểm tra');
}

function wireText(n) {
  return [title(n), ...n.wires.map(w => 'Wire #' + (w.id || '?') + '  ' + (w.ends.map(label).join('  —  ') || '∅'))];
}

function wireHtml(n, expanded) {
  const rows = n.wires.map(w => '<div class="wire"><code>Wire #' + X.esc(w.id || '?') + '</code><div>' +
    (w.ends.map(e => '<span>' + X.esc(label(e)) + '</span>').join(' ') || '∅') + '</div></div>').join('');
  return '<details' + (expanded || n.status !== 'decoded' ? ' open' : '') + '><summary>' + title(n) + '</summary>' +
    rows + '</details>';
}

module.exports = { wiring, wireText, wireHtml, caption };
