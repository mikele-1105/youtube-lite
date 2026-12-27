const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('the installable userscript keeps its identity and checks the published GitHub file', () => {
  const script = fs.readFileSync('youtube-lite.user.js', 'utf8');
  const header = script.match(/^\/\/ ==UserScript==\n([\s\S]*?)^\/\/ ==\/UserScript==$/m);
  assert.ok(header);
  const url = 'https://raw.githubusercontent.com/mikele-1105/youtube-lite/main/youtube-lite.user.js';
  const expected = {
    name: 'YouTube Lite',
    namespace: 'local.youtube-lite',
    version: require('../package.json').version,
    updateURL: url,
    downloadURL: url
  };
  const fields = [...header[1].matchAll(/^\/\/ @(\w+)[ \t]+(.+)$/gm)];
  for (const [key, value] of Object.entries(expected)) {
    assert.deepEqual(fields.filter(m => m[1] === key).map(m => m[2]), [value], key);
  }
});
