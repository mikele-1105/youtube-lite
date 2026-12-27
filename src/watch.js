// Start downloading the player while the rest of the watch page is still arriving.
async function watchHTML(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = '', checked = 0, done = false;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) return html + decoder.decode();
    html += decoder.decode(chunk.value,{stream:true});
    if (done) continue;
    const source = html.slice(Math.max(0,checked - 256),262144)
      .match(/"(\/s\/player\/[\w./-]+\/base\.js)"/)?.[1];
    checked = html.length;
    done = !!source || checked >= 262144;
    if (!source) continue;
    const preload = el('link');
    preload.rel = 'preload';
    preload.as = 'script';
    preload.href = playerAsset(source,'/base.js');
    document.head.append(preload);
  }
}

function playerAsset(path, suffix) {
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith('/s/player/') ||
      !url.pathname.endsWith(suffix) || url.username || url.password) throw Error('Unknown player asset');
  return url.href;
}

async function startPlayer(node, raw) {
  const config = cfg.WEB_PLAYER_CONTEXT_CONFIGS?.WEB_PLAYER_CONTEXT_CONFIG_ID_KEVLAR_WATCH;
  const source = playerAsset(cfg.PLAYER_JS_URL, '/base.js');
  const sheet = el('link');
  sheet.rel = 'stylesheet';
  sheet.href = playerAsset(cfg.PLAYER_CSS_URL, '.css');
  document.head.prepend(sheet);
  window.yt = { config_:cfg };
  window.ytcfg = {
    data_:cfg, get:(key,d) => cfg[key] ?? d,
    set:(key,value) => typeof key === 'string' ? cfg[key] = value : Object.assign(cfg,key)
  };
  const script = el('script');
  const loaded = new Promise((resolve,reject) => {
    script.onload = resolve;
    script.onerror = reject;
  });
  script.src = window.trustedTypes ? trustedTypes.createPolicy('youtube-lite-player', {
    createScriptURL:value => playerAsset(value,'/base.js')
  }).createScriptURL(source) : source;
  document.head.append(script);
  await loaded;
  const app = window.yt.player.Application;
  const args = { raw_player_response:raw };
  const time = startUrl.searchParams.get('t') || startUrl.searchParams.get('start') || startUrl.hash.slice(3);
  const match = time && time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (match) args.start = String((+match[1] || 0)*3600 + (+match[2] || 0)*60 + (+match[3] || 0));
  (app.createAlternate || app.create)(node,{args},config);
  for (let i = 0; i < 100; i++) {
    const player = node.querySelector('#movie_player');
    if (player?.querySelector('video') && player.getPlayerState) return player;
    await new Promise(resolve => setTimeout(resolve,100));
  }
  throw Error('Player unavailable');
}

function watchInfo(column, data, raw) {
  const details = raw.videoDetails;
  const micro = raw.microformat?.playerMicroformatRenderer;
  const rows = data.contents.twoColumnWatchNextResults?.results?.results?.contents || [];
  const owner = rows.find(v => v.videoSecondaryInfoRenderer)?.videoSecondaryInfoRenderer.owner?.videoOwnerRenderer;
  const row = el('div',null,'row owner');
  const channel = link(details.author,'/channel/' + encodeURIComponent(details.channelId));
  const src = owner?.thumbnail?.thumbnails?.[0]?.url;
  if (src) channel.prepend(image(src));
  const date = micro?.publishDate?.slice(0,10);
  const views = details.viewCount ? Number(details.viewCount).toLocaleString('vi-VN') + ' lượt xem' : '';
  row.append(channel, el('span',[views,date].filter(Boolean).join(' · '),'muted'));
  const share = button('Chia sẻ',async () => {
    const url = location.origin + '/watch?v=' + details.videoId;
    try {
      await navigator.clipboard.writeText(url);
      share.textContent = 'Đã sao chép';
    } catch { window.prompt('Sao chép liên kết',url); }
  });
  row.append(share);
  const actions = el('details',null,'actions');
  actions.append(el('summary','Tương tác trên YouTube'));
  const links = el('div',null,'row');
  for (const [key,label] of Object.entries({like:'Thích',dislike:'Không thích',subscribe:'Đăng ký',save:'Lưu vào playlist',later:'Xem sau'})) {
    const a = link(label, variant('compat'),'pill');
    const prepare = () => {
      const url = new URL(variant('compat'));
      url.searchParams.set('yl_action',key);
      const time = Math.floor(column.querySelector('video')?.currentTime || 0);
      if (time > 0 && !details.isLive) url.searchParams.set('t',time + 's');
      a.href = url;
    };
    prepare();
    a.addEventListener('click',prepare);
    links.append(a);
  }
  actions.append(el('p','Mở trang video gốc tại thời điểm đang xem. Bạn xác nhận thao tác trên YouTube.','muted'), links);
  const description = el('details');
  description.append(el('summary','Mô tả'), el('p',details.shortDescription || 'Không có mô tả.','description'));
  column.append(el('h1',details.title),row,actions,description);
  watchPanels(column,data,raw,api,variant('off'));
}

function queue(aside, data, type, title) {
  const view = parseFeed(data,type);
  if (!view.items.length) return;
  const section = el('section',null,type);
  section.append(el('h2',title));
  list(section,view,type);
  aside.append(section);
}

async function watch(data, raw) {
  if (!raw?.videoDetails || raw.playabilityStatus?.status !== 'OK' ||
      raw.videoDetails.videoId !== startUrl.searchParams.get('v')) throw Error('Native playback required');
  document.title = raw.videoDetails.title + ' · YouTube Lite';
  const layout = el('div',null,'layout');
  const column = el('section');
  const aside = el('aside');
  const node = el('div');
  node.id = 'player-api';
  const notice = el('div',null,'warning');
  notice.hidden = true;
  column.append(node, notice);
  layout.append(column,aside);
  main.replaceChildren(layout);
  const watchdog = setTimeout(fallback,18000);
  const loading = startPlayer(node,raw);
  watchInfo(column,data,raw);
  if (startUrl.searchParams.has('list')) queue(aside,data,'playlist','Danh sách phát');
  queue(aside,data,'related','Video liên quan');
  const player = await loading;
  clearTimeout(watchdog);
  resetQuality = () => {
    cleanupPlayer?.();
    cleanupPlayer = monitorPlayer(player,prefs,notice);
  };
  resetQuality();
  const video = player.querySelector('video');
  const recovery = el('p', 'Video chưa phát được. ', 'recovery');
  recovery.append(link('Thử trên YouTube gốc',variant('off')));
  function offerRecovery() {
    if (!recovery.isConnected) node.after(recovery);
  }
  let stalled;
  const waitForPlayback = () => {
    clearTimeout(stalled);
    stalled = setTimeout(() => {
      if (video.readyState < 2 || player.getPlayerState?.() === 3) offerRecovery();
    }, 15000);
  };
  waitForPlayback();
  video.addEventListener('waiting',waitForPlayback);
  video.addEventListener('playing', () => {
    clearTimeout(stalled);
    recovery.remove();
  });
  video.addEventListener('error', () => {
    if (video.error && video.error.code !== 1) offerRecovery();
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
        event.target.closest('input,button,select,a,dialog,summary,#movie_player,[contenteditable]')) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'k') video.paused ? video.play().catch(()=>{}) : video.pause();
    else if (key === 'm') video.muted = !video.muted;
    else if (key === 'f') player.querySelector('.ytp-fullscreen-button')?.click();
    else if (key === 'j' || key === 'l') video.currentTime = Math.max(0,video.currentTime + (key === 'j' ? -10 : 10));
    else return;
    event.preventDefault();
  });
}

function focusAction() {
  const action = startUrl.searchParams.get('yl_action');
  const selectors = {
    like:'like-button-view-model button, #segmented-like-button button',
    dislike:'dislike-button-view-model button, #segmented-dislike-button button',
    subscribe:'#subscribe-button button',
    save:'ytd-button-renderer:has(yt-icon) button[aria-label*="Save"], button[aria-label*="Lưu"], #actions ytd-menu-renderer #button-shape > button',
    later:'button[aria-label*="Save"], button[aria-label*="Lưu"], #actions ytd-menu-renderer #button-shape > button'
  };
  if (!Object.hasOwn(selectors,action)) return;
  const timer = setInterval(() => {
    const root = document.querySelector('ytd-watch-metadata');
    const control = root?.querySelector(selectors[action]);
    if (!control) return;
    clearInterval(timer);
    control.focus({preventScroll:true});
    control.scrollIntoView({block:'center'});
    control.style.outline = '3px solid #379afa';
    control.addEventListener('blur',()=>control.style.removeProperty('outline'),{once:true});
  },350);
  setTimeout(()=>clearInterval(timer),10000);
}
