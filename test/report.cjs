const fs = require('node:fs');
const file = process.argv[2] || 'test-results/metrics.json';
const {results, failures, browser} = JSON.parse(fs.readFileSync(file,'utf8'));
const native = results.filter(r=>!r.lite);
const lite = results.filter(r=>r.lite);
function median(rows,key){
  const sorted=rows.map(r=>r[key]).sort((a,b)=>a-b);
  return (sorted[Math.floor((rows.length-1)/2)]+sorted[Math.floor(rows.length/2)])/2;
}
console.log('Chromium',browser,'native',native.length,'Lite',lite.length,'failed',failures?.length??'unknown');
if (!native.length || !lite.length) throw Error('Missing comparison');
for (const key of ['dom','scriptMs','heapMiB','idleMainMsPerSec','ms']){
  const n=median(native,key),l=median(lite,key);
  console.log(key,n,l,((l/n-1)*100).toFixed(1)+'%');
}
