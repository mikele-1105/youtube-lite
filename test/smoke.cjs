const { chromium, firefox } = require('playwright');
const assert = require('node:assert/strict');

function fixture(url, entries, client = {}, loggedIn = false) {
  const path = url.pathname;
  entries ??= Array.from({length:32},(_,i) => ({ videoRenderer:{
    videoId:'example'+i, title:{simpleText:path+' '+i+' } </a> <img onerror="alert(1)">'}
  }}));
  const contents = {twoColumnBrowseResultsRenderer:{tabs:[
    {tabRenderer:{selected:true,content:{richGridRenderer:{contents:entries}}}}
  ]}};
  const config = {INNERTUBE_CONTEXT:{client},LOGGED_IN:loggedIn};
  return '<!doctype html><html><head><script>ytcfg.set(' + JSON.stringify(config) + ');</script></head>' +
    '<body>Native<script>var ytInitialData = ' + JSON.stringify({contents}) + ';</script></body></html>';
}

async function homePagination(page, base) {
  const video = videoId => ({richItemRenderer:{content:{videoRenderer:{videoId,title:videoId}}}});
  const cursor = token => ({continuationItemRenderer:{continuationEndpoint:{continuationCommand:{token}}}});
  const append = (...continuationItems) => ({appendContinuationItemsAction:{continuationItems}});
  const requests = [];
  let homeReads = 0;
  await page.route(base+'/',route=>{
    if (route.request().isNavigationRequest()) return route.fallback();
    const refreshed = ++homeReads > 2;
    const entries = refreshed ? [video('one'),video('two'),cursor('second')] : [video('one'),cursor('first')];
    return route.fulfill({contentType:'text/html',body:fixture(new URL(base),entries,{page:refreshed ? 2 : 1})});
  });
  const replies = [
    {onResponseReceivedActions:[append(video('one'),cursor('first'))]},
    {onResponseReceivedActions:[append(video('one'))]},
    {onResponseReceivedActions:[append(cursor('skip'))]},
    {onResponseReceivedActions:[append(cursor('resume'))]},
    {onResponseReceivedActions:[append(video('two'),cursor('third'))]},
    {onResponseReceivedActions:[],onResponseReceivedCommands:[append(video('three'),cursor('last'))]},
    null,
    {onResponseReceivedActions:[append(video('four'))]}
  ];
  await page.route(base+'/youtubei/v1/browse?prettyPrint=false',route=>{
    const {continuation,context} = route.request().postDataJSON();
    requests.push([route.request().method(),continuation,context.client.page]);
    const json = replies.shift();
    return route.fulfill(json ? {json} : {status:503});
  });
  await page.goto(base+'/',{waitUntil:'commit'});
  const more = page.locator('button.more');
  const load = async (titles,state = 'more') => {
    await more.click();
    await page.waitForSelector('button.more:enabled',{state:'attached'});
    assert.deepEqual(await page.locator('.card h3').allTextContents(),titles);
    assert.equal(await more.isVisible(),state !== 'end');
    const retry = state === 'retry';
    assert.equal(await more.textContent(),retry ? 'Thử tải lại' : 'Tải thêm');
    assert.equal(await page.locator('.recovery').count(),Number(retry));
  };
  await load(['one'],'retry');
  await load(['one','two']);
  await page.getByRole('searchbox').fill('test');
  await page.getByRole('searchbox').press('Enter');
  await page.waitForSelector('nav strong');
  await page.goBack({waitUntil:'commit'});
  await load(['one','two'],'retry');
  await load(['one','two','three']);
  await load(['one','two','three'],'retry');
  await load(['one','two','three','four'],'end');
  assert.equal(homeReads,3);
  assert.deepEqual(requests,[['POST','first',1],['POST','first',1],['POST','second',2],
    ['POST','skip',2],['POST','resume',2],['POST','third',2],['POST','last',2],['POST','last',2]]);

  // A signed-in Home can receive an HTTP 200 continuation for a guest.
  const batches = [['one'],['one','two'],['two','three']];
  await page.route(base+'/',route=>{
    if (route.request().isNavigationRequest()) return route.fallback();
    const entries = [...batches.shift().map(video),cursor('signed')];
    return route.fulfill({contentType:'text/html',body:fixture(new URL(base),entries,{},true)});
  });
  requests.length = 0;
  replies.push({responseContext:{mainAppWebResponseContext:{loggedOut:true}},
    onResponseReceivedActions:[append()]});
  await page.reload({waitUntil:'commit'});
  await load(['one','two']);
  await load(['one','two','three']);
  assert.deepEqual(requests,[['POST','signed',undefined]]);
  assert.equal(batches.length,0);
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
    assert.ok(calls.every(([method,origin])=>method==='GET' && origin===base));
    await homePagination(page,base);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),'OK');
  } finally {await browser.close()}
}
(async()=>{await run(chromium);await run(firefox)})().catch(error=>{console.error(error);process.exitCode=1});
