'use strict';

// Seeded mutations of generated FlgNet. Each damaged network must be
// diagnosed even when this particular input would mask the missing logic.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

function verifyXml(root = path.resolve(__dirname, '..')) {
  const { createBlockXml, readBlock } = require(path.join(root, 'server/ladder/block'));
  const { runProject } = require(path.join(root, 'server/ladder/project'));
  const { buildProgram } = require(path.join(root, 'server/ladder/simulator'));
  const entry = 'FB_Reject';
  const bool = name => ({ name, type: 'Bool' });
  let seed = 314159;
  const pick = n => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * n);
  };
  const exercise = (xml, steps) => runProject('test.json', {
    manifest: { entry, strictSymbols: true, cases: [{ name: 'routing', steps }] },
    candidate: { documents: [{ name: 'fixture.xml', xml }] },
  });
  let valid = 0, damaged = 0, falsePasses = 0;
  const missed = new Set();
  for (const portalVersion of ['16', '20']) {
    function validXml(dsl, pins, steps) {
      const xml = createBlockXml({
        type: 'FB', name: entry, portalVersion,
        interface: { Input: pins.map(bool), Output: [bool('Q')] },
        networks: [{ dsl }],
      }).xml;
      assert.equal(exercise(xml, steps).ok, true, dsl);
      valid++;
      return xml;
    }
    function reject(xml, label, steps, reason) {
      damaged++;
      const block = readBlock(xml, { simulationOnly: true });
      if (block.networks[0].complete) {
        missed.add(label);
        if (exercise(xml, steps).ok) falsePasses++;
        return;
      }
      assert.match(block.networks[0].notes.join(' '), reason, label);
      assert.deepEqual(buildProgram([block], entry).blocks[entry].skipped, [1]);
      assert.throws(() => exercise(xml, steps), /fixture\.xml: FB_Reject NW1:/, label);
    }
    for (let width = 2; width <= 7; width++) {
      const pins = Array.from({ length: width }, (_, i) => 'In' + i);
      // Independent truth table for the all-low and each one-hot pattern.
      const steps = [-1, ...pins.keys()].map(active => ({
        set: Object.fromEntries(pins.map((p, i) => ['#' + p, active === i])),
        expect: { '#Q': active !== -1 },
      }));
      const xml = validXml(pins.map(p => 'NO(#' + p + ')').join(' | ') + ' => COIL(#Q)', pins, steps);
      const gate = xml.match(/<Part Name="O"[^>]*UId="(\d+)"/)[1];
      const branch = '<NameCon UId="' + gate + '" Name="in' + (1 + pick(width)) + '" />';
      const wire = xml.match(/<Wire\b[^>]*>[\s\S]*?<\/Wire>/g).find(w => w.includes(branch));
      assert(wire);
      const low = steps.slice(0, 1);
      reject(xml.replace(wire, ''), 'lost branch', low, /OR input/);
      reject(xml.replace(branch, branch.replace('Name="in', 'Name="pin')), 'unknown pin', low, /OR input/);
      reject(xml.replace(branch, branch + branch), 'duplicate pin', low, /duplicate pin/);
      reject(xml.replace(branch, branch.replace(gate, '999999')), 'dangling connector', low, /NameCon/);
      reject(xml.replace('Type="Cardinality">' + width, 'Type="Cardinality">' + (width + 1)), 'wrong Card', low, /OR input/);
    }
    const low = [{ set: { '#Start': false }, expect: { '#Q': false } }];
    const xml = validXml('NO(#Start) => COIL(#Q)', ['Start'], low);
    const contact = xml.match(/<Part Name="Contact"[^>]*\/>/)[0];
    reject(xml.replace(contact, contact + contact), 'duplicate part', low, /duplicate UId/);
    reject(xml.replace(contact, contact.replace('/>', '><Negated Name="in" /></Part>')), 'unsupported negation', low, /negation/);
    const empty = xml.replace(/<Parts>[\s\S]*?<\/Parts>/, '<Parts/>').replace(/<Wires>[\s\S]*?<\/Wires>/, '<Wires/>');
    reject(empty, 'empty diagram', low, /no executable/);
    reject(xml.replace('</Parts>', '</Parts><Parts/>'), 'extra parts', low, /Parts/);
    reject(xml.replace('</Wires>', '</Wires><Wires/>'), 'extra wires', low, /Wires/);
    reject(xml.replace('</FlgNet>', '</FlgNet><FlgNet/>'), 'extra diagram', low, /NetworkSource/);
    reject(xml.replace(/<IdentCon [^>]+\/>/, m => m + m), 'ambiguous operand', low, /IdentCon/);
    reject(xml.replace('</Parts>', '<Other UId="777" /></Parts>'), 'unknown part', low, /unsupported/);
    reject(xml.replace('</Parts>', '<Part Name="Contact" UId="777" /></Parts>'), 'unused contact', low, /disconnected/);
    const firstWire = xml.match(/<Wire UId="(\d+)"/)[1];
    reject(xml.replace(/<Wire UId="\d+"(?![\s\S]*<Wire UId=)/, '<Wire UId="' + firstWire + '"'), 'duplicate wire', low, /duplicate Wire/);
    for (const [box, pin, preset] of [['TON', 'PT', 'T#1s'], ['CTU', 'PV', '3']]) {
      const original = validXml('NO(#Start) => ' + box + '(#Inst, ' + pin + '=' + preset + ') => COIL(#Q)', ['Start'], low);
      const wire = original.match(/<Wire\b[^>]*>[\s\S]*?<\/Wire>/g).find(w => w.includes('Name="' + pin + '"'));
      assert(wire);
      reject(original.replace(wire, ''), 'missing ' + pin,
        [{ set: { '#Start': true }, expect: { '#Q': true } }], new RegExp('missing ' + pin));
    }
  }
  const summary = { seed: 314159, valid, damaged, falsePasses, missed: [...missed] };
  if (require.main === module) console.log(JSON.stringify(summary));
  assert.deepEqual([...missed], [], 'Incomplete LAD accepted: ' + JSON.stringify(summary));
  // Bound the test process even if a parser regression stops cursor progress.
  const target = path.join(root, 'server/ladder/xml.js');
  const probe = spawnSync(process.execPath, ['-e', `
    const { parse } = require(process.argv[1]);
    for (const text of ['<Doc><!', '<Doc></Doc', '<Doc Name="A" Name="B"/>', '<Doc/><Doc/>', '<Doc Name="A" Name=bad/>', '<Doc A="a"B="b"/>']) {
      require('node:assert/strict').throws(() => parse(text), /XML:/);
    }
  `, target], { timeout: 3000, encoding: 'utf8' });
  assert.equal(probe.status, 0, probe.error?.message || probe.stderr);
}

if (require.main === module) verifyXml(process.argv[2] && path.resolve(process.argv[2]));
module.exports = verifyXml;
