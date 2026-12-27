const { chromium, firefox } = require('playwright');
const assert = require('node:assert/strict');

function fixture(url) {
  const path = url.pathname;
  const entries = Array.from({length:32},(_,i) => ({ videoRenderer:{
    videoId:'example'+i, title:{simpleText:path+' '+i+' } </a> <img onerror="alert(1)">'}
  }}));
  const contents = {twoColumnBrowseResultsRenderer:{tabs:[
    {tabRenderer:{selected:true,content:{richGridRenderer:{contents:entries}}}}
  ]}};
  return '<!doctype html><html><head><script>ytcfg.set({"INNERTUBE_CONTEXT":{}});</script></head>' +
    '<body>Native<script>var ytInitialData = ' + JSON.stringify({contents}) + ';</script></body></html>';
}

async function run(engine) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({viewport:{width:1100,height:720}});
    page.setDefaultTimeout(5500);
    const errors = [], calls = [];
    page.on('pageerror', error=>errors.push(error.name));
    await page.route('**/*',route=>{
      const req=route.request();
      const url=new URL(req.url());
      calls.push([req.method(),url.origin,url.pathname]);
      const fail=url.pathname==='/watch' || url.searchParams.has('ytlite') || url.pathname==='/account';
      return route.fulfill({status:200,contentType:'text/html',
        headers:{'Content-Security-Policy':"require-trusted-types-for 'script'"},
        body: fail ? '<!doctype html><body>Native</body>' : fixture(url)});
    });
    await page.addInitScript({path:'youtube-lite.user.js'});
    const base='https://www.youtube.com';
    await page.goto(base+'/',{waitUntil:'commit'});
    await page.waitForSelector('.card');
    assert.equal(await page.locator('.card').count(),24);
    assert.equal(await page.locator('img[onerror]').count(),0);
    await page.getByRole('button',{name:'Tải thêm'}).click();
    assert.equal(await page.locator('.card').count(),32);
    await page.evaluate(()=>scrollTo(0,500));
    await page.getByRole('searchbox').fill('test & {demo}');
    await page.getByRole('searchbox').press('Enter');
    await page.waitForSelector('.card');
    assert.equal(new URL(page.url()).searchParams.get('search_query'),'test & {demo}');
    await page.goBack({waitUntil:'commit'});
    await page.waitForFunction(()=>document.querySelectorAll('.card').length===32);
    assert.ok(await page.evaluate(()=>scrollY > 0));
    await page.getByText('Kênh đăng ký',{exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('h3')?.textContent.startsWith('/feed/subscriptions'));
    await page.getByRole('button',{name:'Cài đặt'}).click();
    await page.selectOption('[name=theme]','dark');
    await page.selectOption('[name=quality]','480');
    await page.getByText('Áp dụng',{exact:true}).click();
    await page.waitForSelector('body[data-theme=dark]');
    await page.reload({waitUntil:'commit'});
    await page.waitForSelector('body[data-theme=dark] .card');
    await page.setViewportSize({width:400,height:740});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.goto(base+'/watch?v=cK_knsoyT3A',{waitUntil:'commit'});
    await page.waitForURL(/ytlite=compat/,{waitUntil:'commit'});
    assert.equal(await page.locator('#yl').count(),0);
    await page.getByText('YouTube gốc').click();
    await page.waitForURL(/ytlite=off/);
    assert.equal(await page.locator('body').innerText(),'Native');
    await page.goto(base+'/account');
    assert.equal(await page.locator('body').innerText(),'Native');
    assert.deepEqual(errors,[]);
    assert.ok(calls.every(([method,origin])=>method==='GET' && origin===base));
    console.log(engine.name(),'OK');
  } finally {await browser.close()}
}
(async()=>{await run(chromium);await run(firefox)})().catch(error=>{console.error(error);process.exitCode=1});
