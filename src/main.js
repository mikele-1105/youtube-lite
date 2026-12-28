const routes = { '/': 'home', '/feed/subscriptions': 'subscriptions', '/results': 'search', '/watch': 'watch' };
const startUrl = new URL(location.href);
const mode = startUrl.searchParams.get('ytlite');
const kind = routes[startUrl.pathname];
if (top !== self || location.origin !== 'https://www.youtube.com' || !kind || mode === 'off' ||
    (kind === 'watch' && !startUrl.searchParams.get('v'))) return;

const settingsKey = 'yt-lite-settings-v1';
const defaults = { theme:'system', size:'medium', density:'normal', quality:'720', fps:'60', autoReduce:false };
let prefs = { ...defaults };
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey));
  for (const key of Object.keys(defaults)) {
    if (typeof saved?.[key] === typeof defaults[key]) prefs[key] = saved[key];
  }
} catch {}
let cfg, main, searchBox, avatar, active, resetQuality, cleanupPlayer;
const views = new Map();

function variant(value, url = location.href) {
  const target = new URL(url, location.href);
  if (value) target.searchParams.set('ytlite', value);
  else target.searchParams.delete('ytlite');
  return target.href;
}

function fallback() {
  location.replace(variant('compat'));
}

// If injection arrived after bootstrap, leave the running application intact.
if (mode === 'compat' || document.readyState !== 'loading' || document.querySelector('ytd-app, #movie_player') ||
    window.ytInitialData || window.yt?.player) {
  compatible();
} else {
  boot().catch(fallback);
}

function compatible() {
  const init = () => {
    const style = el('style');
    style.textContent = '#cinematics, ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts], ytd-merch-shelf-renderer, ytd-video-preview {display:none!important} ytd-app * {transition:none!important;animation:none!important}';
    const exit = link('YouTube gốc', variant('off'));
    exit.style.cssText = 'position:fixed;bottom:8px;left:8px;z-index:2100;background:#23262a;color:white;font:13px system-ui;padding:7px;border-radius:6px';
    exit.title = 'Lite đang ở chế độ tương thích';
    document.head.append(style);
    document.body.append(exit);
    const sync = () => {
      cleanupPlayer?.();
      exit.href = variant('off');
      const player = document.querySelector('#movie_player');
      if (location.pathname !== '/watch' || !player) return;
      const notice = el('div');
      notice.style.cssText = 'position:fixed;bottom:44px;left:8px;z-index:2100;background:#222;color:white;padding:10px;font:14px system-ui';
      notice.hidden = true;
      document.body.append(notice);
      const stop = monitorPlayer(player, prefs, notice);
      cleanupPlayer = () => { stop(); notice.remove(); };
    };
    sync();
    if (kind === "watch" && mode === "compat") focusAction();
    document.addEventListener('yt-navigate-finish', sync);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
}

// Parse just the JSON object. Page scripts and HTML are never evaluated or inserted.
function readObject(html, pattern) {
  const match = pattern.exec(html);
  if (!match) return;
  const start = html.indexOf('{', match.index);
  const end = html.indexOf('</script>', start);
  if (start < 0 || end < 0) return;
  let depth = 0, quoted = false;
  for (let i = start; i < end; i++) {
    const ch = html[i];
    if (quoted && ch === '\\') i++;
    else if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === '{') depth++;
    else if (!quoted && ch === '}' && --depth === 0) return JSON.parse(html.slice(start, i + 1));
  }
}

async function request(url, options = {}, signal) {
  const target = new URL(url, location.href);
  if (target.origin !== location.origin) throw Error('Unexpected origin');
  const timeout = AbortSignal.timeout(15000);
  const response = await fetch(target, { ...options, credentials:'same-origin', mode:'same-origin',
    signal:signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (!response.ok || new URL(response.url).origin !== location.origin) throw Error('YouTube response unavailable');
  return response;
}

async function initial(url, signal, cache = 'default') {
  const response = await request(url, { cache }, signal);
  if (new URL(response.url).pathname !== new URL(url, location.href).pathname) throw Error('Redirect');
  const html = kind === 'watch' && response.body ? await watchHTML(response) : await response.text();
  const data = readObject(html, /ytInitialData\s*=\s*\{/);
  const config = readObject(html, /ytcfg\.set\(\s*\{/);
  if (!config || !data?.contents) throw Error('Unknown page');
  return { data, config, raw:readObject(html, /ytInitialPlayerResponse\s*=\s*\{/) };
}

async function api(path, body, signal, context = cfg.INNERTUBE_CONTEXT) {
  if (!['next','search','browse','get_transcript','get_panel'].includes(path)) throw Error('Unknown API');
  const response = await request('/youtubei/v1/' + path + '?prettyPrint=false', {
    method:'POST',
    headers:{ 'Content-Type':'application/json', 'X-Youtube-Client-Name':String(cfg.INNERTUBE_CONTEXT_CLIENT_NAME || 1),
      'X-Youtube-Client-Version':context?.client?.clientVersion || cfg.INNERTUBE_CLIENT_VERSION },
    body:JSON.stringify({ ...body, context })
  }, signal);
  return response.json();
}

async function loadMore(view, type, signal) {
  const path = type === 'search' ? 'search' : type === 'related' ? 'next' : 'browse';
  const seen = new Set(view.items.map(item => item.url));
  const first = view.continuation;
  for (let attempt = 0; !view.refreshHome && attempt < 2; attempt++) {
    const continuation = view.continuation;
    const data = await api(path, { continuation }, signal, view.context);
    signal?.throwIfAborted();
    // A guest continuation cannot extend the signed-in feed. Remember this only for this view.
    if (type === 'home' && view.loggedIn && data.responseContext?.mainAppWebResponseContext?.loggedOut) {
      view.refreshHome = true;
      break;
    }
    const next = parseFeed(data,type);
    const fresh = next.items.filter(item => !seen.has(item.url));
    const cursor = next.continuation === first || next.continuation === continuation ? '' : next.continuation;
    if (fresh.length || type !== 'home') {
      view.items.push(...fresh);
      view.continuation = cursor;
      return;
    }
    // Skip one batch of duplicates or filtered items, never follow cursors indefinitely.
    if (!cursor) break;
    view.continuation = cursor;
    if (attempt === 1) throw Error('No new recommendations');
  }

  // Home can return an empty continuation even though a fresh feed has new videos.
  const page = await initial('/',signal,'no-store');
  signal.throwIfAborted();
  if (view.loggedIn && !page.config.LOGGED_IN) throw Error('Home session changed');
  const home = parseFeed(page.data,'home');
  const added = home.items.filter(item => !seen.has(item.url));
  if (home.continuation || added.length) {
    view.context = page.config.INNERTUBE_CONTEXT;
    view.continuation = home.continuation;
  }
  if (!added.length) throw Error('No new recommendations');
  view.items.push(...added);
}

async function boot() {
  // An early window.stop() can suppress Chromium's first paint indefinitely.
  const shell = '<!doctype html><html lang="vi"><head><title>YouTube Lite</title></head><body></body></html>';
  const trusted = window.trustedTypes ? trustedTypes.createPolicy('youtube-lite-shell', {
    createHTML:() => shell
  }).createHTML('') : shell;
  document.open();
  document.write(trusted);
  document.close();
  const style = el('style');
  style.textContent = css;
  const meta = el('meta');
  meta.name = 'viewport';
  meta.content = 'width=device-width, initial-scale=1';
  document.head.append(meta, style);
  document.body.id = 'yl';
  applyPrefs();
  header();
  main = el('main');
  main.append(el('p','Đang tải YouTube…'));
  document.body.append(main);
  const page = await initial(location.href);
  cfg = page.config;
  account(page.data);
  if (kind === 'watch') {
    await watch(page.data, page.raw);
  } else {
    history.scrollRestoration = 'manual';
    await navigate(startUrl, 'replace', page.data);
    window.addEventListener('popstate', () => navigate(new URL(location.href), 'back'));
  }
}

function remember() {
  const view = views.get(location.href);
  if (view) view.scroll = scrollY;
  history.replaceState({ y:scrollY }, '', location.href);
}

async function navigate(url, action, data) {
  const type = routes[url.pathname];
  if (action === 'push') {
    remember();
    history.pushState({ y:0 }, '', url);
  }
  active?.abort();
  const controller = active = new AbortController();
  const signal = controller.signal;
  const cached = views.get(url.href);
  const y = action === 'push' ? 0 : history.state?.y ?? cached?.scroll ?? 0;
  searchBox.value = url.searchParams.get('search_query') || '';
  document.title = (searchBox.value || (type === 'subscriptions' ? 'Kênh đăng ký' : 'Trang chủ')) + ' · YouTube Lite';
  main.replaceChildren(el('p', 'Đang tải…'));
  try {
    let view = cached;
    if (!view) {
      if (!data) {
        const page = await initial(url, signal);
        if (signal.aborted) return;
        cfg = page.config;
        data = page.data;
        account(data);
      }
      view = parseFeed(data, type);
      view.context = cfg.INNERTUBE_CONTEXT;
      view.loggedIn = cfg.LOGGED_IN;
      views.set(url.href, view);
      if (views.size > 3) views.delete(views.keys().next().value);
    }
    renderFeed(type, view, signal);
    scrollTo(0,y);
  } catch {
    if (!signal.aborted) fallback();
  }
}
