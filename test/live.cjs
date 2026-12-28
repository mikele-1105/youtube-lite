const assert = require('node:assert/strict');
const {chromium,firefox} = require('playwright');
const fs = require('node:fs');

async function run(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({viewport:{width:1360,height:900}});
    page.setDefaultTimeout(15000);
    await page.addInitScript({path:'youtube-lite.user.js'});
    const measure = async name => {
      const info = await page.evaluate(()=>({
        lite:document.body.id==='yl',cards:document.querySelectorAll('.card').length,
        filters:document.querySelectorAll('.filters a').length,
        nodes:document.querySelectorAll('*').length, time:document.querySelector('video')?.currentTime,
        quality:document.querySelector('#movie_player')?.getPlaybackQualityLabel?.(),
        fits:document.documentElement.scrollWidth<=innerWidth
      }));
      console.log(engine.name(),name,info);
      assert.ok(info.lite && info.fits);
      await page.screenshot({path:'test-results/'+engine.name()+'-'+name+'.png'});
      return info;
    };
    const visit = async route => {
      await page.goto('https://www.youtube.com'+route,{waitUntil:'commit'});
      await page.waitForSelector('#yl h1,#yl nav');
    };
    await visit('/watch?v=cK_knsoyT3A');
    await page.waitForFunction(()=>!!document.querySelector('#movie_player')?.playVideo);
    await page.evaluate(()=>document.querySelector('#movie_player').playVideo());
    await page.waitForFunction(()=>document.querySelector('video')?.currentTime>3);
    const watch=await measure('watch');
    assert.equal(watch.cards,12);
    const offers60 = await page.evaluate(()=>document.querySelector('#movie_player').getAvailableQualityData?.()
      ?.some(q=>q.quality==='hd720' && q.isPlayable!==false && (q.fps===60 || q.qualityLabel==='720p60')));
    if (offers60) assert.equal(watch.quality,'720p60');
    else assert.match(watch.quality,/^720p(60)?$/);
    assert.equal(await page.locator('.yl-body article,.yl-body iframe').count(),0);
    await page.getByText('Bình luận',{exact:true}).click();
    await page.waitForSelector('.yl-body article');
    await page.getByText('Bản chép lời',{exact:true}).click();
    await page.waitForFunction(()=>document.querySelectorAll('.yl-body')[1]?.innerText.length>200);
    console.log('comments',await page.locator('.yl-panel article').count(),'transcript chars',
      await page.locator('.yl-body').nth(1).evaluate(n=>n.innerText.length));
    await page.getByRole('searchbox').fill('nasa');
    await page.getByRole('searchbox').press('Enter');
    await page.waitForSelector('#yl nav .pill');
    await page.waitForSelector('.filters');
    const search=await measure('results');
    assert.ok(search.cards && search.filters);
    await page.locator('.more').click();
    await page.waitForFunction(n=>document.querySelectorAll('.card').length>n,search.cards);
    console.log('after pagination',await page.locator('.card').count());
    await page.locator('.logo').click();
    await page.waitForSelector('nav a:first-child[aria-current]');
    await page.waitForTimeout(500);
    const home = await measure('home');
    if (await page.locator('.more').isVisible()) {
      await page.locator('.more').click();
      await page.waitForFunction(n=>document.querySelectorAll('.card').length>n,home.cards);
      const links = await page.locator('.card').evaluateAll(cards=>cards.map(card=>card.href));
      assert.equal(new Set(links).size,links.length);
      console.log('home after pagination',links.length);
    }
  } finally {await browser.close()}
}
fs.mkdirSync('test-results',{recursive:true});
(async()=>{
  for(const engine of [chromium,firefox]){
    try {await run(engine)}
    catch(error){console.error(engine.name(),error.message.slice(0,260));process.exitCode=1}
  }
})();
