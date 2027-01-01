// Exercise the installed CRA/Jest CLI rather than only its shell invocation.
// --showConfig performs a real CLI parse without executing or filtering app tests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const shell = fs.readFileSync(path.join(__dirname, 'validate-publication.sh'), 'utf8');
const command = shell.split(/\r?\n/).find(line => line.startsWith('npm test -- '));
assert.ok(command, 'Publication React command must exist');
const args = command.slice('npm test -- '.length).trim().split(/\s+/);
assert.deepEqual(args, ['--watchAll=false', '--runInBand', '--bail']);
const result = spawnSync(process.execPath, [
  require.resolve('react-scripts/scripts/test.js'), ...args, '--showConfig'
], {encoding:'utf8', env:{...process.env, CI:'true'}, cwd:path.resolve(__dirname,'..')});
assert.equal(result.status, 0, result.stderr || result.stdout);
const config = JSON.parse(result.stdout);
assert.equal(config.globalConfig.bail, 1, 'Installed Jest must stop at the first failed suite');
console.log('CRA/Jest publication CLI: bail=' + config.globalConfig.bail);
