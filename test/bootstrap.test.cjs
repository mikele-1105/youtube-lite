const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const helpers = {};
const source = ['main','watch'].map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n');
// Skip page initialization using the same guard as an out-of-scope route.
const location = new URL('https://www.youtube.com/account');
vm.runInNewContext('(()=>{Object.assign(helpers,{readObject,playerAsset,watchHTML});'+source+'\n})()',{
  location,URL,helpers,top:1,self:1,TextDecoder,
  el:()=>({}),document:{head:{append:node=>helpers.preloads.push(node.href)}}
});

test('extracts JSON with quotes and nested objects without running surrounding code',()=>{
  const data={string:'{"}\\{',title:'Tìm kiếm',rows:[{deep:true}]};
  const html='<script>var ytInitialData = '+JSON.stringify(data)+'; throw Error();</script>';
  const found=helpers.readObject(html,/ytInitialData\s*=\s*\{/);
  assert.equal(JSON.stringify(found),JSON.stringify(data));
  assert.equal(helpers.readObject('<script>ytInitialData = {</script>',/ytInitialData/),undefined);
});

test('only accepts assets inside the original player directory',()=>{
  for (const bad of ['//example.com/s/player/v/base.js','/s/player/../other/base.js','/s/player/v/other.js']) {
    assert.throws(()=>helpers.playerAsset(bad,'/base.js'));
  }
  assert.equal(helpers.playerAsset('/s/player/v/base.js','/base.js'),'https://www.youtube.com/s/player/v/base.js');
});

test('watch stream preserves split UTF-8 data and preloads once across chunks',async()=>{
  helpers.preloads=[];
  const html=' '.repeat(32760)+'"/s/player/abc/player_ias/en/base.js"'+'ế'.repeat(30000);
  const bytes=new TextEncoder().encode(html);
  const response=new Response(new ReadableStream({start(controller){
    for(let i=0;i<bytes.length;i+=32768) controller.enqueue(bytes.slice(i,i+32768));
    controller.close();
  }}));
  assert.equal(await helpers.watchHTML(response),html);
  assert.deepEqual(helpers.preloads,['https://www.youtube.com/s/player/abc/player_ias/en/base.js']);
});
