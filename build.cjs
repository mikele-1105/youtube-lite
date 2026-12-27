const fs = require('node:fs');
const read = file => fs.readFileSync('src/' + file, 'utf8').trim();
const parts = ['feeds.js','quality.js','panels.js','ui.js','watch.js','main.js'];
const metadata = read('metadata.txt').replace('{{version}}', require('./package.json').version);
const source = [metadata, "(() => {\n'use strict';", 'const css = ' + JSON.stringify(read('style.css')) + ';', ...parts.map(read), '})();\n'].join('\n\n');
new (require('node:vm').Script)(source);
fs.writeFileSync('youtube-lite.user.js', source);
