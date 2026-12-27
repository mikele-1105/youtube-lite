const { chromium } = require('playwright');
const fs = require('node:fs');
const script = fs.readFileSync('youtube-lite.user.js','utf8');
const sha256 = require('node:crypto').createHash('sha256').update(script).digest('hex');
const url = 'https://www.youtube.com/watch?v=cK_knsoyT3A';
async function sample(browser,lite) {
  const context = await browser.newContext({viewport:{width:1360,height:900}});
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
    if (lite) await page.addInitScript({content:script});
    await page.goto(url,{waitUntil:'commit',timeout:20000});
    const ready = await page.waitForFunction(() => {
      const p=document.querySelector('#movie_player');
      if (!p?.playVideo || !p.getPlayerState || p.classList.contains('ad-showing')) return false;
      if (p.getPlayerState() === 1) window.firstPlaying ??= performance.now();
      if (!window.requestedPlay) {
        window.requestedPlay=true;
        p.setPlaybackQualityRange?.('hd720','hd720');
      }
      if (p.getPlayerState() !== 1 && (!window.lastAttempt || performance.now()-window.lastAttempt>1500)) {
        p.playVideo();
        window.lastAttempt = performance.now();
      }
      return window.firstPlaying && p.getPlayerState()===1;
    }, null,{timeout:25000}).catch(async error=>{
      const state = await page.evaluate(()=>{
        const p=document.querySelector('#movie_player'),v=p?.querySelector('video');
        return {mode:document.body?.id==='yl'?'lite':'native',compat:location.search.includes('ytlite=compat'),
          ad:p?.classList.contains('ad-showing'),playerState:p?.getPlayerState?.(), error:v?.error?.code,
          ready:v?.readyState,paused:v?.paused,hasVideo:!!v,hasPlayer:!!p,attempted:!!window.requestedPlay,
          time:Math.floor(v?.currentTime||0),visibility:document.visibilityState};
      });
      error.state=state;
      throw error;
    });
    await ready.dispose();
    await page.waitForTimeout(5500);
    const info = await page.evaluate(()=>{
      const p=document.querySelector('#movie_player'),v=p.querySelector('video');
      const result={lite:document.body.id==='yl',ms:Math.round(window.firstPlaying),
        quality:p.getPlaybackQualityLabel?.(),height:v.videoHeight,time:Math.round(v.currentTime),
        dom:document.querySelectorAll('*').length,ad:p.classList.contains('ad-showing')};
      p.pauseVideo();
      return result;
    });
    if (lite!==info.lite || info.ad || !info.time || info.height!==720 || info.quality!=='720p60') throw Object.assign(Error('Invalid playback sample'),{state:info});
    const load = await metrics();
    await page.screenshot({path:'test-results/benchmark-' + (lite ? 'lite' : 'native') + '.png',timeout:5000});
    await page.waitForTimeout(2000);
    const before=await metrics();
    await page.waitForTimeout(5000);
    const after=await metrics();
    return {...info,heapMiB:+(load.JSHeapUsedSize/1048576).toFixed(1),
      scriptMs:Math.round(load.ScriptDuration*1000),
      idleMainMsPerSec:Math.round((after.TaskDuration-before.TaskDuration)*1000/(after.Timestamp-before.Timestamp))};
  } finally {await context.close()}
}
(async()=>{
  const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  try {
    fs.mkdirSync('test-results',{recursive:true});
    const results=[], failures=[];
    for(let i=0;i<Number(process.env.PAIRS||3);i++) {
      for(const lite of (i%2?[true,false]:[false,true])) {
        try {
          const sampleData=await sample(browser,lite);
          console.log(sampleData);
          results.push(sampleData);
        } catch(error) {failures.push({lite,reason:error.name,state:error.state});console.error(lite?'Lite':'Native',error.name,error.message.split('\n')[0].slice(0,100));process.exitCode=1}
        fs.writeFileSync('test-results/metrics.json',JSON.stringify({browser:browser.version(),url,sha256,results,failures},null,2));
      }
    }
  } finally {await browser.close()}
})();
