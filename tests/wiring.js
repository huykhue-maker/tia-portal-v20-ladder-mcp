'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { inspect, format } = require('../server/check-xml');
const { lesson, examples } = require('../examples/inspection/wiring');
const { runProject } = require('../server/ladder/project');

function test() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wiring-test-'));
  const file = path.join(dir, 'sample.xml');
  const check = xml => {
    fs.writeFileSync(file, xml);
    const report = inspect(file, { wiring: true });
    const net = report.files[0].networks[0];
    const { wires, ...rest } = net;
    assert.deepEqual(rest, inspect(file).files[0].networks[0]);
    assert.equal(fs.readFileSync(file, 'utf8'), xml);
    return { report, wires };
  };
  try {
    for (const version of ['16','20']) {
      const { original, altered } = examples(version);
      const { report, wires } = check(original);
      assert(report.readable);
      assert.equal(wires.length, 5);
      const inputs = wires.find(w => w.ends.length === 3);
      assert.deepEqual(inputs.ends.map(e => [e.part, e.pin]), [['Contact','out'],['Coil','in'],['Coil','in']]);
      const [first, second] = inputs.ends.slice(1).map(e => e.id);
      const series = check(altered);
      assert(!series.report.readable);
      const link = series.wires.find(w => w.id === '400');
      assert.deepEqual(link.ends.map(e => [e.id, e.pin]), [[first,'out'],[second,'in']]);
      assert.match(format(series.report, 'text'), /Wire #400 .*Coil#\d+\.out.*Coil#\d+\.in/);
      assert.throws(() => runProject('suite.json', { candidate: { documents: [{ name: 'sample.xml', xml: altered }] },
        manifest: { entry: 'FB_B', cases: [{ name: 'pulse', steps: [{ run: 1, expect: { '#Lamp': false } }] }] } }),
        /unsupported series/);
      const cmd = path.resolve(__dirname, '../server/check-xml.js');
      const call = (...args) => spawnSync(process.execPath, [cmd, file, ...args], { encoding: 'utf8' });
      const json = call('--wiring','--format','json');
      assert.equal(json.status, 1);
      assert.deepEqual(JSON.parse(json.stdout), series.report);
      assert.equal(call('--wiring','--wiring').status, 2);
      assert.equal(check(original.replaceAll('>LAD<','>FBD<')).wires, undefined);
      assert.equal(check(original.replace('</FlgNet>', '</FlgNet><FlgNet/>')).wires, undefined);
      const changed = check(original.replaceAll('Name="Lamp"', 'Name="&lt;img&gt;"'));
      const html = format(changed.report,'html');
      assert(!html.includes('<img>') && html.includes('&lt;img&gt;'));
      const broken = check(original.replace('</Parts>', '<Part Name="Coil" UId="' + first + '"/></Parts>'));
      assert(!broken.report.readable);
      const repeated = broken.wires.flatMap(w => w.ends).filter(e => e.id === first);
      assert(repeated.length && repeated.every(e => e.unresolved));
    }
    const page = lesson();
    assert.match(page, /Xem lời giải/);
    assert.equal(page.match(/class="wire"/g).length, 11);
    assert(!page.includes('<script'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

if (require.main === module) test();
module.exports = test;
