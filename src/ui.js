function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function link(text, url, cls) {
  const node = el('a', text, cls);
  const target = new URL(url, location.href);
  if (target.origin !== location.origin) throw Error('Unexpected link');
  node.href = target;
  return node;
}
function button(text, action, cls) {
  const node = el('button', text, cls);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}
function icon(path) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const p = document.createElementNS(svg.namespaceURI,'path');
  p.setAttribute('d',path);
  p.setAttribute('fill','currentColor');
  svg.append(p);
  return svg;
}
function image(url) {
  const img = el('img');
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  if (/^https:\/\/(?:[\w-]+\.)*(?:ytimg\.com|ggpht\.com|googleusercontent\.com)\//i.test(url)) img.src = url;
  return img;
}
function applyPrefs() {
  for (const key of ['theme','size','density']) document.body.dataset[key] = prefs[key];
}

function settings() {
  const dialog = el('dialog');
  const form = el('form');
  form.method = 'dialog';
  form.append(el('h2','Cài đặt'));
  const fields = {
    theme:['Giao diện', {system:'Hệ thống', dark:'Tối', light:'Sáng'}],
    size:['Ảnh thu nhỏ', {small:'Nhỏ', medium:'Vừa', large:'Lớn'}],
    density:['Mật độ', {normal:'Tiêu chuẩn', compact:'Gọn'}],
    quality:['Độ phân giải', {auto:'Tự động',360:'360p',480:'480p',720:'720p',1080:'1080p',1440:'1440p',2160:'2160p'}],
    fps:['FPS ưu tiên', {auto:'Tự động',30:'30',60:'60'}]
  };
  for (const [key,[label,options]] of Object.entries(fields)) {
    const row = el('label', label);
    const select = el('select');
    select.name = key;
    for (const [value,text] of Object.entries(options)) select.add(new Option(text,value));
    row.append(select);
    form.append(row);
  }
  const check = el('input');
  check.type = 'checkbox';
  const label = el('label','Tự giảm khi rớt khung hình');
  label.append(check);
  form.append(label,el('p','Chất lượng thực tế tùy vào các mức trình phát hỗ trợ.', 'muted'));
  const save = el('button','Áp dụng','primary');
  const actions = el('div',null,'row');
  const original = link('YouTube gốc',variant('off'));
  actions.append(original, button('Hủy',()=>dialog.close()),save);
  form.append(actions);
  form.onsubmit = () => {
    const old = prefs;
    prefs = { ...Object.fromEntries(new FormData(form)), autoReduce:check.checked };
    applyPrefs();
    try { localStorage.setItem(settingsKey,JSON.stringify(prefs)); } catch {}
    if (['quality','fps','autoReduce'].some(key => old[key] !== prefs[key])) resetQuality?.();
  };
  dialog.append(form);
  document.body.append(dialog);
  return () => {
    for (const key of Object.keys(fields)) form.elements.namedItem(key).value = prefs[key];
    check.checked = prefs.autoReduce;
    original.href = variant('off');
    dialog.showModal();
  };
}

function header() {
  const bar = el('header');
  const logo = link('YouTube','/','logo');
  logo.prepend(icon('M22 6Q21 3 18 3H6Q2 3 1.5 7V17Q2 21 6 21H18Q22 21 22.5 17V7ZM10 8L17 12L10 16Z'));
  logo.append(el('span','Lite'));
  const form = el('form');
  form.action = '/results';
  form.setAttribute('role','search');
  searchBox = el('input');
  searchBox.type = 'search';
  searchBox.name = 'search_query';
  searchBox.placeholder = 'Tìm kiếm trên YouTube';
  searchBox.setAttribute('aria-label','Tìm kiếm');
  searchBox.required = true;
  const go = el('button');
  go.setAttribute('aria-label','Tìm');
  go.append(icon('M10 2a8 8 0 1 0 4.9 14.3l5.6 5.6 1.4-1.4-5.6-5.6A8 8 0 0 0 10 2m0 2a6 6 0 1 1 0 12 6 6 0 1 1 0-12'));
  form.append(searchBox, go);
  if (kind !== 'watch') {
    form.onsubmit = event => {
      event.preventDefault();
      const url = new URL('/results',location.href);
      url.searchParams.set('search_query',searchBox.value.trim());
      if (searchBox.value.trim()) navigate(url,'push');
    };
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const a = event.target.closest('a');
      if (!a || a.target || a.origin !== location.origin || !['home','subscriptions','search'].includes(routes[a.pathname])) return;
      const url = new URL(a.href);
      if (url.searchParams.has('ytlite')) return;
      event.preventDefault();
      navigate(url,'push');
    });
    window.addEventListener('pagehide', remember);
  }
  avatar = link('Tài khoản','/account','avatar');
  const options = button('Cài đặt',settings());
  bar.append(logo, form, options, avatar);
  document.body.append(bar);
}

function account(data) {
  const profile = data.topbar?.desktopTopbarRenderer?.topbarButtons?.find(b => b.topbarMenuButtonRenderer?.avatar)?.topbarMenuButtonRenderer;
  const src = profile?.avatar?.thumbnails?.at(-1)?.url;
  avatar.setAttribute('aria-label','Tài khoản YouTube');
  if (src) avatar.replaceChildren(image(src));
  else avatar.textContent = cfg.LOGGED_IN ? 'Tài khoản' : 'Đăng nhập';
}

function card(item) {
  const a = link(null,item.url,'card');
  const thumb = el('div',null,'thumb ' + item.type);
  if (item.thumbnail) thumb.append(image(item.thumbnail));
  if (item.duration || item.type === 'playlist') thumb.append(el('span',item.duration || 'Playlist'));
  const info = el('div');
  info.append(el('h3',item.title));
  if (item.channel && item.channel !== item.title) info.append(el('div',item.channel,'muted'));
  info.append(el('div',[item.views,item.age].filter(Boolean).join(' · '),'muted'));
  a.append(thumb,info);
  return a;
}

function list(container, view, type, signal) {
  const count = ['related','playlist'].includes(type) ? 12 : 24;
  const grid = el('div',null,count === 12 ? 'stack' : 'grid');
  let shown = 0;
  const more = button('Tải thêm', async () => {
    more.disabled = true;
    try {
      if (shown + count > view.items.length && view.continuation) {
        const path = type === 'search' ? 'search' : type === 'related' ? 'next' : 'browse';
        const data = await api(path,{ continuation:view.continuation },signal);
        if (signal?.aborted) return;
        const next = parseFeed(data,type);
        const seen = new Set(view.items.map(item => item.url));
        view.items.push(...next.items.filter(item => !seen.has(item.url)));
        view.continuation = next.continuation === view.continuation ? '' : next.continuation;
      }
      draw(shown + count);
    } catch {
      if (!signal?.aborted) {
        draw(shown + count);
        more.textContent = 'Thử tải lại';
        if (!container.querySelector('.recovery')) container.append(link('Mở YouTube gốc',variant('off'),'recovery'));
      }
    } finally { more.disabled = false; }
  },'more');
  function draw(limit) {
    const fragment = document.createDocumentFragment();
    for (const item of view.items.slice(shown, limit)) fragment.append(card(item));
    grid.append(fragment);
    view.shown = shown = grid.childElementCount;
    more.hidden = shown >= view.items.length && !view.continuation;
    more.textContent = 'Tải thêm';
  }
  container.append(grid,more);
  draw(view.shown || count);
}

function renderFeed(type, view, signal) {
  const nav = el('nav',null,'row');
  for (const [name,url,key] of [['Đề xuất','/','home'],['Kênh đăng ký','/feed/subscriptions','subscriptions']]) {
    const a = link(name,url,'pill');
    if (type === key) a.setAttribute('aria-current','page');
    nav.append(a);
  }
  if (type === 'search') nav.append(el('strong','Kết quả tìm kiếm'));
  main.replaceChildren(nav);
  if (view.filters.length) {
    const filters = el('details',null,'filters');
    filters.append(el('summary','Bộ lọc'));
    const groups = new Map();
    for (const filter of view.filters) {
      if (!groups.has(filter.group)) {
        const row = el('div',null,'row');
        row.append(el('strong',filter.group));
        filters.append(row);
        groups.set(filter.group,row);
      }
      const option = link(filter.label,filter.url,'pill');
      if (filter.selected) option.setAttribute('aria-current','true');
      groups.get(filter.group).append(option);
    }
    main.append(filters);
  }
  if (!view.items.length && !view.continuation) {
    const empty = el('section',null,'empty');
    const heading = type === 'home' ? 'Tìm video để bắt đầu' : type === 'search' ? 'Chưa có kết quả' : 'Chưa có video đăng ký';
    empty.append(el('h2',heading),el('p','Thử tìm kiếm hoặc kiểm tra tài khoản trên YouTube.','muted'),
      link('Mở YouTube gốc',variant('off'),'pill'));
    main.append(empty);
  } else list(main,view,type,signal);
}
