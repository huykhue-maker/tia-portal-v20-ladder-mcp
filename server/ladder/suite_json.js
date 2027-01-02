'use strict';

// RFC 8259 §4 permits parsers to disagree on duplicate keys. Reject them in
// suites, before an omitted assertion or a second cases array can go unnoticed.
function parseSuiteJson(source) {
  const text = source.replace(/^\uFEFF/, '');
  const value = JSON.parse(text);
  // Syntax has already been checked. Skip whole strings including escaped quotes,
  // and inspect a string only when a colon follows it. Arrays introduce no keys.
  const objects = [];
  const tokens = /[{}]|"(?:[^"\\]|\\.)*"/g;
  for (const { 0: token, index } of text.matchAll(tokens)) {
    if (token === '{') { objects.push(new Set()); continue; }
    if (token === '}') { objects.pop(); continue; }
    let end = index + token.length;
    while (/\s/.test(text[end])) end++;
    if (text[end] !== ':') continue;
    const name = JSON.parse(token);
    const keys = objects.at(-1);
    if (keys.has(name)) {
      const line = text.slice(0, index).split(/\r\n?|\n/).length;
      throw new Error('Duplicate JSON key ' + JSON.stringify(name) + ' on line ' + line);
    }
    keys.add(name);
  }
  return value;
}

module.exports = { parseSuiteJson };
