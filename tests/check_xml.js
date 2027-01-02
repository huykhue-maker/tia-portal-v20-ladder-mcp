'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { inspect, format } = require('../server/check-xml');
const { createBlockXml, readBlock } = require('../server/ladder/block');
const { runProject } = require('../server/ladder/project');

function test() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-xml-'));
  const cli = path.resolve(__dirname, '../server/check-xml.js');
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
  const write = (file, data) => {
    const target = path.join(tmp, file);
    fs.writeFileSync(target, data);
    return target;
  };
  try {
    assert.equal(run(tmp).status, 2);
    const demo = require('../examples/inspection/xml-review')();
    assert.deepEqual(demo.counts, { decoded: 1, otherLanguage: 1, incomplete: 1, missingSource: 1, total: 4 });
    assert.match(format(demo, 'html'), /VÍ DỤ TỰ TẠO/);
    const fixtures = path.resolve(__dirname, '../examples/inspection/blocks');
    assert.equal(run(fixtures).status, 0);
    const result = inspect(fixtures);
    assert.equal(result.files.length, 3);
    assert.equal(result.counts.decoded, 4);
    assert.equal(result.files[2].file, 'functions/FC_Eligible.xml');
    const data = write('tags.xml', '<Document><Engineering version="V20"/><SW.Tags.PlcTagTable/></Document>');
    assert.equal(inspect(data).readable, false);
    const entry = 'FB_Check';
    for (const portalVersion of ['16', '20']) {
      const parallel = createBlockXml({ name: entry, type: 'FB', portalVersion,
        interface: { Input: [{ name: 'X', type: 'Bool' }], Output: ['Q','Y'].map(name => ({ name, type: 'Bool' })) },
        networks: [{ dsl: 'NO(#X) => COIL(#Q), COIL(#Y)' }] }).xml;
      assert(readBlock(parallel, { simulationOnly: true }).networks[0].complete);
      const [first, second] = [...parallel.matchAll(/<Part Name="Coil" UId="(\d+)"/g)].map(m => m[1]);
      const series = parallel.replace('<NameCon UId="' + second + '" Name="in" />',
        '</Wire><Wire UId="400"><NameCon UId="' + first + '" Name="out" /><NameCon UId="' + second + '" Name="in" />');
      const net = readBlock(series, { simulationOnly: true }).networks[0];
      assert(!net.complete);
      assert.match(net.notes.join(' '), /unsupported series connection/);
      const xml = createBlockXml({ name: entry, type: 'FB', portalVersion,
        interface: { Input: [{ name: 'X', type: 'Bool' }], Output: [{ name: 'Q', type: 'Bool' }] },
        networks: [{ dsl: 'NO(#X) => COIL(#Q)' }, { dsl: 'NO(#X) => COIL(#Q)' }] }).xml;
      const file = write('block.XML', xml);
      const report = inspect(tmp);
      assert.equal(report.readable, true);
      assert.equal(report.counts.decoded, 2);
      const change = (from, to) => write('block.XML', xml.replace(from, to));
      change(/<NetworkSource>[\s\S]*?<\/NetworkSource>/, '<NetworkSource/>');
      const gap = inspect(file);
      assert.deepEqual(gap.files[0].networks.map(n => n.status), ['missingSource', 'decoded']);
      assert.match(format(gap,'text'), /NW1.*Thiếu FlgNet/);
      change('Name="Coil"', 'Name="VendorSpecific"');
      assert.equal(inspect(file).counts.incomplete, 1);
      change('version="V' + portalVersion + '"', 'version="V21"');
      assert.equal(inspect(file).readable, false);
      const mislabeled = xml.replaceAll('>LAD<', '>FBD<');
      write('block.XML', mislabeled);
      assert.equal(inspect(file).counts.otherLanguage, 2);
      assert(readBlock(mislabeled).networks.every(n => !n.editable && n.dsl === null));
      assert.throws(() => runProject('suite.json', {
        candidate: { documents: [{ name: 'm.xml', xml: mislabeled }] },
        manifest: { entry, cases: [{ name: 'bad', steps: [{ run: 1, expect: { '#Q': false } }] }] },
      }), /NW1.*FBD/);
      write('block.XML', mislabeled.replace(/<ProgrammingLanguage>FBD<\/ProgrammingLanguage>/g,
        (s, i) => i === mislabeled.indexOf(s) ? s : ''));
      assert.equal(inspect(file).counts.otherLanguage, 2);
      write('block.XML', xml);
    }
    const original = fs.readFileSync(path.join(tmp, 'block.XML'), 'utf8');
    write('copy.xml', original);
    const duplicate = inspect(tmp);
    assert.equal(duplicate.review, 2);
    assert.equal(duplicate.readable, false);
    write('01-bad.xml','<Document><SW.Blocks.FB></Document>');
    write('02-other.xml',original.replace('<Name>FB_Check</Name>', '<Name>&lt;img&gt;</Name>'));
    const mixed = run(tmp, '--format', 'json');
    assert.equal(mixed.status, 1);
    const report = JSON.parse(mixed.stdout);
    assert.equal(report.files.length, 5);
    assert.equal(report.files[0].kind, 'unreadable');
    assert.equal(report.counts.decoded, 6);
    const html = format(report, 'html');
    assert(!html.includes('<img>') && html.includes('&lt;img&gt;'));
    assert(!html.includes(tmp));
    const archive = path.join(tmp, 'report.html');
    const start = run(tmp, '--format', 'html', '--out', archive);
    assert.equal(start.status, 1);
    assert.equal(run(fixtures, '--format', 'html', '--out', archive).status, 2);
    assert.equal(fs.readFileSync(archive, 'utf8'), html);
    assert.equal(fs.readFileSync(path.join(tmp, 'block.XML'), 'utf8'), original);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

if (require.main === module) test();
module.exports = test;
