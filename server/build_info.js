'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { version } = require('../package.json');

function* sources(directory) {
  for (const name of fs.readdirSync(directory).sort()) {
    const file = path.join(directory, name);
    if (fs.statSync(file).isDirectory()) yield* sources(file);
    else if (name.endsWith('.js')) yield file;
  }
}

function buildInfo() {
  const root = path.resolve(__dirname, '..');
  const git = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd: root, encoding: 'utf8', timeout: 1500, windowsHide: true });
  const hash = createHash('sha256');
  for (const file of [...sources(__dirname), path.join(root, 'package.json')]) {
    hash.update(path.relative(root, file).split(path.sep).join('/')).update('\0');
    hash.update(createHash('sha256').update(fs.readFileSync(file)).digest());
  }
  return {
    version,
    gitHead: git.status === 0 ? git.stdout.trim() : null,
    sourceSha256: hash.digest('hex'),
  };
}

module.exports = { buildInfo };
