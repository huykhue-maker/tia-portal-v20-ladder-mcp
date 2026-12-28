'use strict';

// Read-only intake for training exports. No bridge, compilation, or simulation.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const X = require('./ladder/xml');
const { readBlock } = require('./ladder/block');
const { wiring, wireText, wireHtml, caption } = require('./ladder/wiring');
const { xmlFiles } = require('./ladder/project');

const scope = 'Chỉ kiểm khả năng đọc LAD. Chưa xác minh tham số CALL, kiểu dữ liệu, trình tự quét hoặc biên dịch Siemens.';
const auxiliary = new Set(['SW.Blocks.GlobalDB', 'SW.Blocks.InstanceDB', 'SW.Types.PlcStruct', 'SW.Tags.PlcTagTable']);

function inspectDocument(src, file, options) {
  const root = X.parse(src);
  if (root?.name !== 'Document') throw Error('Expected a SimaticML Document');
  const objects = root.children.filter(el => /^SW\./.test(el.name));
  const version = X.kid(root, 'Engineering')?.attrs.version || '?';
  const row = { file, version, issues: [], networks: [] };
  if (objects.length && objects.every(el => auxiliary.has(el.name))) return { ...row, kind: 'data' };
  if (objects.length !== 1 || !/^SW\.Blocks\.(OB|FB|FC)$/.test(objects[0].name)) {
    throw Error('Expected one OB, FB or FC per file, or supporting data');
  }
  if (!/^V(16|20)$/.test(version)) row.issues.push('Phiên bản chưa đối chứng. Ưu tiên bản xuất V16 hoặc V20.');
  const { block, networks, doc } = readBlock(src, { root, simulationOnly: true });
  row.kind = block.type;
  row.block = block.name;
  if (!block.name) row.issues.push('Thiếu tên khối.');
  if (!networks.length) row.issues.push('Không có network để kiểm.');
  row.networks = networks.map(n => {
    const status = n.complete ? 'decoded' : n.language !== 'LAD' ? 'otherLanguage'
      : n.dsl === null ? 'missingSource' : 'incomplete';
    const notes = n.notes?.length ? n.notes : status === 'decoded' ? [] : ['Unresolved operand or power flow'];
    const out = { index: n.index, language: n.language, status, notes };
    const source = doc.networks[n.index - 1];
    if (options.wiring && n.language === 'LAD' && source.flg &&
        source.nsEl.children.length === 1 && X.kids(X.kid(source.el, 'AttributeList'), 'NetworkSource').length === 1) {
      out.wires = wiring(source.flg);
    }
    return out;
  });
  return row;
}

function inspect(input, options = {}) {
  const stat = fs.lstatSync(input);
  const dir = stat.isDirectory() ? input : path.dirname(input);
  if (!stat.isDirectory() && !(stat.isFile() && /\.xml$/i.test(input))) throw Error('Choose a folder or a regular .xml file');
  const files = [];
  const names = new Map();
  const counts = { decoded: 0, missingSource: 0, otherLanguage: 0, incomplete: 0, total: 0 };
  for (const item of stat.isDirectory() ? xmlFiles(input) : [input]) {
    const file = path.relative(dir, item).split(path.sep).join('/');
    let row;
    try { row = inspectDocument(fs.readFileSync(item, 'utf8'), file, options); }
    catch (error) {
      row = { file, kind: 'unreadable', issues: [error.code || error.message], networks: [] };
    }
    if (row.block) {
      const key = row.block.toLowerCase();
      const other = names.get(key);
      if (other) {
        other.issues.push('Trùng tên khối với ' + file);
        row.issues.push('Trùng tên khối với ' + other.file);
      } else names.set(key, row);
    }
    for (const n of row.networks) { counts[n.status]++; counts.total++; }
    files.push(row);
  }
  if (!files.length) throw Error('No XML files found');
  const review = files.filter(row => row.issues.length || row.networks.some(n => n.status !== 'decoded')).length;
  return { scope: scope + (options.wiring ? ' ' + caption : ''), readable: counts.total > 0 && review === 0, review, counts, files };
}

const advice = {
  missingSource: 'Thiếu FlgNet. Kiểm tra network trống và tùy chọn xuất XML.',
  otherLanguage: 'Đọc bằng công cụ phù hợp với ngôn ngữ này.',
  incomplete: 'Đối chiếu chân, dây nối và tập lệnh được hỗ trợ.',
};

function details(row) {
  const lines = [...row.issues];
  if (row.kind === 'data') lines.push('Tệp dữ liệu phụ. Chưa kiểm nội dung.');
  for (const n of row.networks) {
    if (n.status === 'decoded') {
      for (const note of n.notes) lines.push('NW' + n.index + ' · ' + note);
      continue;
    }
    const reason = n.status === 'incomplete' ? ' ' + n.notes.join(' / ') : '';
    lines.push('NW' + n.index + ' · ' + n.language + ' · ' + advice[n.status] + reason);
  }
  return lines;
}

function format(report, format, lesson = null) {
  if (format === 'json') return JSON.stringify(report, null, 2);
  const c = report.counts;
  const heading = report.readable ? 'Đã đọc các network LAD' : 'Cần kiểm tra trước khi mô phỏng';
  const stats = [c.decoded + '/' + c.total + ' đã đọc đủ', c.missingSource + ' thiếu FlgNet',
    c.incomplete + ' chưa đọc đủ mạch', c.otherLanguage + ' ngôn ngữ khác'];
  const rows = report.files.map(row => ({
    file: row.file, meta: [row.version, row.kind, row.block, row.networks.length + ' network'].filter(Boolean).join(' · '),
    maps: row.networks.filter(n => n.wires), lines: details(row), issue: !!row.issues.length || row.networks.some(n => n.status !== 'decoded'),
  })).sort((a,b) => Number(b.issue) - Number(a.issue));
  if (format === 'text') return [heading, stats.join(' | '), report.scope, ...rows.flatMap(r =>
    [r.file + ' · ' + r.meta, ...r.lines.concat(r.maps.flatMap(wireText)).map(line => '  ' + line)])].join('\n');
  return `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none'">
<title>${lesson ? X.esc(lesson.title) : 'Kiểm tra XML Ladder'}</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;max-width:940px;padding:28px 16px;background:#f4f5ef;color:#17373c;font:16px/1.55 system-ui,sans-serif}
h1{font-size:clamp(25px,4vw,38px);line-height:1.15;letter-spacing:-.025em}header,small{color:#45626b;font:600 13px/1.5 monospace}
aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}b{background:#154951;color:white;padding:14px;border-radius:9px}
article{border:1px solid #cfd9d7;border-left:5px solid #388478;border-radius:9px;background:white;padding:14px 18px;margin:10px 0;overflow-wrap:anywhere}
article.warn{border-left-color:#bf5c20}strong{display:block}p{margin:8px 0 0}article p{font-size:15px;color:#654421}
details{margin-top:14px;border-top:1px solid #cfd9d7}summary{cursor:pointer;color:#145960;font-weight:650;padding:12px 0}
.wire{display:grid;grid-template-columns:minmax(70px,16%) 1fr;gap:6px;padding:6px 0;border-top:1px solid #e1e7e6;align-items:baseline}
.wire span{display:inline-block;max-width:100%;background:#ecf4f4;color:#14383e;font:14px/1.5 monospace;padding:3px 7px;border-radius:5px;margin:2px 0}
.wire code{color:#556368}.wire span+span{margin-left:2px}
@media print{article{break-inside:avoid}b{color:black;background:white}}
</style><header>LAD / XML · NGOẠI TUYẾN${report.synthetic ? ' · VÍ DỤ TỰ TẠO' : ''}</header>
<h1>${lesson ? X.esc(lesson.title) : heading}</h1>
${lesson ? '<p>' + X.esc(lesson.question) + '</p><details><summary>Xem lời giải</summary>' +
  lesson.answers.map(answer => '<p>' + X.esc(answer) + '</p>').join('') + '</details>' : ''}
<aside>${stats.map(s => '<b>'+s+'</b>').join('')}</aside>
<p>${X.esc(report.scope)}</p><h2>${report.review} / ${rows.length} tệp cần rà soát</h2>
${rows.map(r => '<article class="'+(r.issue?'warn':'ok')+'"><strong>'+X.esc(r.file)+'</strong><small>'+X.esc(r.meta)+'</small>'+
  r.lines.map(line => '<p>'+X.esc(line)+'</p>').join('')+r.maps.map(n => wireHtml(n, !!lesson)).join('')+'</article>').join('\n')}
<p>${c.total ? 'Tiếp theo, kiểm tra các tệp được đánh dấu rồi chạy suite ở chế độ strictSymbols.' : 'Cần thêm ít nhất một khối có network LAD.'}</p>
</html>`;
}

if (require.main === module) {
  try {
    const { values, positionals, tokens } = parseArgs({ allowPositionals: true, tokens: true, options: {
      format: { type: 'string', default: 'text' }, out: { type: 'string' }, wiring: { type: 'boolean' },
    } });
    const opts = tokens.filter(t => t.kind === 'option');
    if (positionals.length !== 1 || !['html', 'json', 'text'].includes(values.format) ||
        new Set(opts.map(o => o.name)).size !== opts.length) {
      throw Error('Usage: node server/check-xml.js <directory|file.xml> [--wiring] [--format text|json|html] [--out new-file]');
    }
    const report = inspect(path.resolve(positionals[0]), values);
    const content = format(report, values.format);
    if (values.out !== undefined) fs.writeFileSync(values.out, content, { flag: 'wx' });
    else console.log(content);
    process.exitCode = report.readable ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

module.exports = { inspect, format };
