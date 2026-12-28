// ==UserScript==
// @name         YouTube Lite
// @namespace    local.youtube-lite
// @version      0.1.2
// @updateURL    https://raw.githubusercontent.com/mikele-1105/youtube-lite/main/youtube-lite.user.js
// @downloadURL  https://raw.githubusercontent.com/mikele-1105/youtube-lite/main/youtube-lite.user.js
// @description  Giao diện nhẹ cho YouTube trên máy tính, giữ trình phát gốc.
// @match        https://www.youtube.com/*
// @run-at       document-start
// @grant        none
// @inject-into  page
// @sandbox      raw
// @noframes
// ==/UserScript==

(() => {
'use strict';

const css = "#yl {\n  color-scheme:light dark; --bg:light-dark(#fff,#101113);--fg:light-dark(#15171b,#f3f4f6);\n  --dim:light-dark(#59616b,#abb0b9);--surface:light-dark(#f1f3f5,#24262a);\n  --line:light-dark(#dde1e6,#393c42);--accent:light-dark(#075cb6,#86befd);\n  --width:278px;--gap:22px;--pad:clamp(16px,3.2vw,58px);\n  margin:0;background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif;\n}\n#yl[data-theme=dark]{color-scheme:dark}\n#yl[data-theme=light]{color-scheme:light}\n#yl[data-size=small]{--width:205px}\n#yl[data-size=large]{--width:360px}\n#yl[data-density=compact]{--gap:12px;font-size:14px}\n#yl :where(header,main,dialog) :where(input,button,select,.pill,.card,.thumb){box-sizing:border-box}\n#yl :where(a){color:inherit;text-decoration:none}\n#yl :where(button:not(.ytp-button),select,input,.pill):not(:where(#player-api *)){\n  background:var(--surface);color:inherit;border:none;padding:9px 15px;\n  border-radius:10px;font:inherit;cursor:pointer;\n}\n#yl :where(.pill,header button,.more,.owner button,dialog button):hover{background:var(--line)}\n#yl :where(.pill[aria-current],.primary){background:var(--fg)!important;color:var(--bg)!important}\n#yl header{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:14px;\n  padding:12px var(--pad);background:var(--bg);border-bottom:1px solid var(--line)}\n#yl header svg{width:22px;height:22px;display:block}\n#yl .logo{display:flex;align-items:center;font-weight:750;letter-spacing:-.9px;font-size:21px}\n#yl .logo svg{width:34px;height:32px;color:#ff1534;fill-rule:evenodd;margin-right:5px}\n#yl .logo span{color:var(--dim);font-weight:450;margin-left:5px}\n#yl header form{display:flex;flex:1;min-width:0;max-width:640px;margin:auto;border:1px solid var(--line);border-radius:24px}\n#yl header form input{background:transparent;min-width:0;width:100%;cursor:text;border-radius:24px 0 0 24px}\n#yl header form button{border-radius:0 24px 24px 0}\n#yl .owner a,#yl .avatar{display:flex;align-items:center;gap:10px;font-weight:650}\n#yl .avatar img,#yl .owner img{width:36px;height:36px;border-radius:50%}\n#yl main{padding:var(--gap) var(--pad);max-width:1820px;margin:auto}\n#yl .row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}\n#yl nav,#yl .filters{margin-bottom:var(--gap)}\n#yl .filters .row{margin:12px 0}\n#yl .filters strong{min-width:130px}\n#yl h1,#yl h2,#yl h3{font-weight:650;line-height:1.35;overflow-wrap:anywhere}\n#yl h1{font-size:1.42em;margin:16px 0}\n#yl h2{font-size:1.2em;margin:0 0 16px}\n#yl h3{font-size:1.04em;margin:0 0 5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n#yl .muted{color:var(--dim);font-size:.92em}\n#yl .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,var(--width)),1fr));gap:calc(var(--gap) + 8px) var(--gap)}\n#yl .card{min-width:0;content-visibility:auto;contain-intrinsic-size:auto 250px}\n#yl .card:hover h3,#yl .yl-body a,#yl .recovery,#yl .warning a,#yl dialog a,#yl .avatar:hover{color:var(--accent)}\n#yl .thumb{aspect-ratio:16/9;position:relative;border-radius:10px;overflow:hidden;background:var(--surface);margin-bottom:10px}\n#yl .thumb img{display:block;width:100%;height:100%;object-fit:cover}\n#yl .thumb.channel img{object-fit:contain}\n#yl .thumb span{position:absolute;bottom:6px;right:6px;background:#101010e6;font-size:12px;color:white;padding:2px 5px;border-radius:4px}\n#yl .more:not([hidden]){display:block;margin:24px auto}\n#yl .empty{margin:12vh auto;text-align:center}\n#yl .empty p{margin-bottom:26px}\n#yl .layout{display:grid;grid-template-columns:minmax(0,1fr) clamp(315px,28vw,420px);gap:calc(var(--gap) + 6px)}\n#yl #player-api{aspect-ratio:16/9;position:relative;background:black;width:100%;overflow:hidden;border-radius:12px}\n#yl #movie_player{width:100%;height:100%}\n#yl .owner{margin-bottom:16px}\n#yl .owner button{margin-left:auto}\n#yl .stack{display:grid;gap:var(--gap)}\n#yl .stack .card{display:grid;grid-template-columns:42% 1fr;gap:12px;font-size:.92em;contain-intrinsic-size:auto 94px}\n#yl .stack .thumb{margin:0}\n#yl .playlist{max-height:48vh;overflow:auto;margin-bottom:22px}\n#yl details{border-top:1px solid var(--line)}\n#yl summary{font-weight:600;padding:15px 0;cursor:pointer}\n#yl details p{margin:0 0 12px;overflow-wrap:anywhere;white-space:pre-wrap}\n#yl .actions .row{margin-bottom:16px}\n#yl .yl-body{max-height:52vh;overflow:auto;overflow-wrap:anywhere;padding-bottom:16px}\n#yl .yl-body iframe{width:100%;height:400px;border:0}\n#yl dialog{border:1px solid var(--line);color:inherit;background:var(--bg);border-radius:16px;padding:24px;width:min(360px,80vw)}\n#yl dialog::backdrop{background:#0008}\n#yl dialog label{display:flex;align-items:center;justify-content:space-between;margin:12px 0}\n#yl dialog select{min-width:140px}\n#yl dialog a{margin-right:auto}\n#yl .warning{padding:10px;background:var(--surface)}\n@media(max-width:960px){\n  #yl .layout{display:block}#yl aside{margin-top:24px}\n  #yl .stack .card{grid-template-columns:min(38%,200px) 1fr}\n}\n@media(max-width:670px){\n  #yl header{flex-wrap:wrap;gap:10px}#yl header form{order:3;flex-basis:100%}\n  #yl .logo{margin-right:auto}#yl .logo span{display:none}\n  #yl dialog{padding:16px}\n}";

function parseFeed(data, kind) {
  const items = [], filters = [], seen = new Set();
  let continuation = '';
  const text = value => typeof value === 'string' ? value :
    value?.simpleText || value?.content || value?.runs?.map(run => run.text).join('') || '';
  const webUrl = endpoint => endpoint?.commandMetadata?.webCommandMetadata?.url || '';
  const validId = id => typeof id === 'string' && /^[\w-]+$/.test(id);

  function thumbnail(sources) {
    const src = sources?.find(image => image.width >= 320) || sources?.at(-1);
    const url = src?.url?.replace(/^\/\//, 'https://') || '';
    return /^https:\/\/(?:[\w-]+\.)*(?:ytimg\.com|ggpht\.com|googleusercontent\.com)\//i.test(url) ? url : '';
  }

  function add(card, type) {
    const id = card.contentId || card.videoId || card.channelId || card.playlistId;
    const meta = card.metadata?.lockupMetadataViewModel;
    const title = text(meta?.title || card.title);
    if (!validId(id) || !title) return;
    const endpoint = card.navigationEndpoint || card.rendererContext?.commandContext?.onTap?.innertubeCommand;
    const overlays = card.thumbnailOverlays || [];
    if (endpoint?.reelWatchEndpoint || webUrl(endpoint).startsWith('/shorts/') ||
        overlays.some(o => o.thumbnailOverlayTimeStatusRenderer?.style === 'SHORTS')) return;

    let url = type === 'playlist' ? '/playlist?list=' + id :
      type === 'channel' ? '/channel/' + id : '/watch?v=' + id;
    if (kind === 'playlist') {
      const link = webUrl(endpoint);
      // Preserve playlist position even if the same video occurs twice.
      if (link.startsWith('/watch?')) url = link;
      else if (validId(endpoint?.watchEndpoint?.playlistId)) url += '&list=' + endpoint.watchEndpoint.playlistId;
    }
    if (seen.has(url)) return;
    seen.add(url);

    const image = card.contentImage;
    const thumb = image?.thumbnailViewModel || image?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel;
    const badges = thumb?.overlays?.flatMap(o => o.thumbnailBottomOverlayViewModel?.badges ||
      o.thumbnailOverlayBadgeViewModel?.thumbnailBadges || []) || [];
    const rows = meta?.metadata?.contentMetadataViewModel?.metadataRows;
    const part = (row, col) => text(rows?.[row]?.metadataParts?.[col]?.text);
    items.push({
      type, id, url, title,
      channel: part(0, 0) || text(card.ownerText || card.shortBylineText || card.longBylineText),
      views: (type === 'video' && part(1, 0)) || text(card.shortViewCountText || card.viewCountText || card.videoCountText),
      age: (type === 'video' && part(1, 1)) || text(card.publishedTimeText),
      duration: text(card.lengthText || card.videoCountShortText ||
        overlays.find(o => o.thumbnailOverlayTimeStatusRenderer)?.thumbnailOverlayTimeStatusRenderer.text ||
        badges[0]?.thumbnailBadgeViewModel?.text),
      thumbnail: thumbnail(thumb?.image?.sources || card.thumbnail?.thumbnails ||
        card.thumbnails?.[0]?.thumbnails || image?.avatarViewModel?.image?.sources)
    });
  }

  // Only follow feed containers. Menus, ads, player overlays and comments can contain unrelated videos or cursors.
  const containers = new Set([
    'contents', 'items', 'content', 'results', 'secondaryResults', 'primaryContents',
    'richGridRenderer', 'richItemRenderer', 'sectionListRenderer', 'itemSectionRenderer',
    'gridRenderer', 'expandedShelfContentsRenderer', 'shelfRenderer', 'horizontalListRenderer',
    'appendContinuationItemsAction', 'reloadContinuationItemsCommand', 'continuationItems',
    'richGridContinuation', 'sectionListContinuation', 'itemSectionContinuation', 'gridContinuation'
  ]);
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    const cursor = node.continuationItemRenderer;
    if (cursor) {
      const token = cursor.continuationEndpoint?.continuationCommand?.token;
      if (typeof token === 'string') continuation = token;
      return;
    }
    const lockup = node.lockupViewModel;
    if (lockup) {
      const type = lockup.contentType?.replace(/^LOCKUP_CONTENT_TYPE_/, '');
      if (type === 'VIDEO') add(lockup, 'video');
      else if (type === 'PLAYLIST' || type === 'COURSE') add(lockup, 'playlist');
      else if (type === 'CHANNEL') add(lockup, 'channel');
      return;
    }
    const video = node.videoRenderer || node.gridVideoRenderer || node.compactVideoRenderer || node.playlistPanelVideoRenderer;
    if (video) return add(video, 'video');
    if (node.channelRenderer) return add(node.channelRenderer, 'channel');
    if (node.playlistRenderer || node.compactPlaylistRenderer) return add(node.playlistRenderer || node.compactPlaylistRenderer, 'playlist');
    for (const key of Object.keys(node)) if (containers.has(key)) visit(node[key]);
  }

  function searchFilters(header) {
    if (!header || typeof header !== 'object') return;
    const group = header.searchFilterGroupRenderer;
    if (!group) return Object.values(header).forEach(searchFilters);
    for (const { searchFilterRenderer: option } of group.filters || []) {
      const url = webUrl(option?.navigationEndpoint);
      const label = text(option?.label);
      if (!url.startsWith('/results?') || !label || /^shorts$/i.test(label)) continue;
      filters.push({ label, group: text(group.title), url, selected: option.status === 'FILTER_STATUS_SELECTED' });
    }
  }

  const contents = data?.contents;
  const watch = contents?.twoColumnWatchNextResults;
  const tabs = contents?.twoColumnBrowseResultsRenderer?.tabs;
  if (watch) {
    if (kind === 'playlist') visit(watch.playlist?.playlist?.contents);
    if (kind === 'related') visit(watch.secondaryResults);
  } else if (tabs) {
    visit((tabs.find(t => t.tabRenderer?.selected) || tabs[0])?.tabRenderer?.content);
  } else if (contents?.twoColumnSearchResultsRenderer) {
    visit(contents.twoColumnSearchResultsRenderer.primaryContents);
  } else {
    // An empty action list can accompany a continuation in a different envelope.
    for (const group of [data?.onResponseReceivedActions, data?.onResponseReceivedCommands,
      data?.onResponseReceivedEndpoints, data?.continuationContents, data]) {
      visit(group);
      if (items.length || continuation) break;
    }
  }
  if (kind === 'search') searchFilters(data?.header);
  return { items, continuation, filters };
}

function monitorPlayer(player, prefs, notice) {
  const heights = { tiny: 144, small: 240, medium: 360, large: 480, highres: 4320 };
  let initial = prefs.quality !== 'auto';
  let mayReduce = prefs.autoReduce;
  let previous, badWindows = 0;
  notice.setAttribute('role', 'status');

  // The native player may expose only a single frame rate per quality.
  function levels() {
    let data = player.getAvailableQualityData?.();
    if (!data?.length) {
      data = (player.getAvailableQualityLevels?.() || []).map(quality => ({ quality }));
    }
    return data.filter(q => q.isPlayable !== false && q.quality !== 'auto').map(q => {
      const label = q.qualityLabel?.match(/(\d+)p(\d+)?/i);
      const height = heights[q.quality] || Number(q.quality?.match(/^hd(\d+)$/)?.[1] || label?.[1]);
      const fps = Number(q.fps || label?.[2] || 30);
      return { ...q, height, fps };
    }).filter(q => q.quality && q.height > 0).sort((a, b) =>
      b.height - a.height || (prefs.fps === 'auto' ? 0 :
        Math.abs(a.fps - prefs.fps) - Math.abs(b.fps - prefs.fps)));
  }

  function request(q) {
    if (!q || typeof player.setPlaybackQualityRange !== 'function') return false;
    try {
      player.setPlaybackQualityRange(q.quality, q.quality, q.formatId);
      return true;
    } catch {
      return false;
    }
  }

  function lowerLevel() {
    if (typeof player.setPlaybackQualityRange !== 'function') return;
    const options = levels();
    const current = player.getPlaybackQuality?.();
    const height = options.find(q => q.quality === current)?.height;
    return options.find(q => q.height < height);
  }

  function hide() {
    notice.hidden = true;
    notice.replaceChildren();
  }

  function button(label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.addEventListener('click', action);
    notice.append(el);
  }

  function warn(ratio) {
    const lower = lowerLevel();
    const auto = mayReduce && request(lower);
    mayReduce = false;
    stopSampling();
    notice.hidden = false;
    notice.replaceChildren('Video bị rớt ' + Math.round(ratio * 100) + '% khung hình. ');
    if (auto) {
      notice.append('Đã yêu cầu giảm xuống ' + lower.height + 'p. ');
    } else if (lower) {
      button('Giảm xuống ' + lower.height + 'p', () => {
        try {
          const current = lowerLevel();
          if (!player.classList.contains('ad-showing') && current?.height === lower.height && request(current)) {
            hide();
            return;
          }
        } catch { /* The player may have switched sources. */ }
        notice.replaceChildren('Hãy chọn chất lượng trong trình phát. ');
        button('Đóng', hide);
      });
    }
    button('Đóng', hide);
  }

  function reset() {
    previous = undefined;
    badWindows = 0;
  }

  function manual(event) {
    if (!event.target.closest?.('.ytp-settings-menu, .ytp-settings-button')) return;
    initial = mayReduce = false;
    reset();
    hide();
  }

  function sample() {
    try {
      const video = player.querySelector('video.html5-main-video') || player.querySelector('video');
      if (!video || document.hidden || player.classList.contains('ad-showing')) return reset();
      if (initial && video.readyState >= 1 && typeof player.setPlaybackQualityRange === 'function') {
        const options = levels();
        if (options.length) {
          initial = false;
          request(options.find(q => q.height <= Number(prefs.quality)));
        }
      }
      if (video.paused || video.seeking || video.ended || !video.getVideoPlaybackQuality) return reset();
      const frame = video.getVideoPlaybackQuality();
      const last = previous;
      previous = { video, frame };
      if (!last || last.video !== video) {
        badWindows = 0;
        return;
      }
      const total = frame.totalVideoFrames - last.frame.totalVideoFrames;
      const dropped = frame.droppedVideoFrames - last.frame.droppedVideoFrames;
      const ratio = dropped / total;
      badWindows = total >= 45 && ratio >= 0.05 && ratio <= 1 ? badWindows + 1 : 0;
      if (badWindows >= 2) warn(ratio);
    } catch {
      // Player methods can disappear during source and ad transitions.
      reset();
    }
  }

  function stopSampling() {
    clearInterval(interval);
    player.removeEventListener('loadedmetadata', sample, true);
    document.removeEventListener('visibilitychange', reset);
    reset();
  }

  player.addEventListener('click', manual, true);
  player.addEventListener('loadedmetadata', sample, true);
  document.addEventListener('visibilitychange', reset);
  const interval = setInterval(sample, 3000);
  sample();
  return () => {
    stopSampling();
    player.removeEventListener('click', manual, true);
    hide();
  };
}

function watchPanels(container, data, playerResponse, api, originalUrl) {
  const watch = data?.contents?.twoColumnWatchNextResults;
  const video = playerResponse?.videoDetails;
  const tracks = playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
  const panels = data?.engagementPanels || [];

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function text(value) {
    if (typeof value === 'string') return value;
    return value?.simpleText || value?.content || value?.runs?.map(run => run.text).join('') || '';
  }

  function fallback() {
    const link = element('a', 'Mở trên YouTube gốc');
    link.href = originalUrl;
    return link;
  }

  function panel(title, load) {
    const box = element('details');
    box.className = 'yl-panel';
    const body = element('div');
    body.className = 'yl-body';
    body.setAttribute('aria-live', 'polite');
    box.append(element('summary', title), body);
    container.append(box);
    let pending;
    box.addEventListener('toggle', () => {
      pending?.abort();
      body.replaceChildren();
      if (!box.open) return;

      async function show(cursor) {
        pending = new AbortController();
        const {signal} = pending;
        body.replaceChildren(element('p', 'Đang tải…'));
        try {
          const {nodes, next} = await load(cursor, signal);
          if (!box.open || signal.aborted) return;
          if (!nodes.length) throw new Error();
          body.replaceChildren(...nodes);
          if (next) {
            const more = element('button', 'Trang tiếp theo');
            more.type = 'button';
            more.addEventListener('click', () => show(next));
            body.append(more);
          }
          body.scrollTop = 0;
        } catch {
          if (box.open && !signal.aborted) {
            body.replaceChildren(element('p', 'Nội dung không khả dụng.'), fallback());
          }
        }
      }
      show();
    });
  }

  function continuation(items) {
    // Only top-level continuations page the list. Nested ones load replies.
    return items?.find(item => item.continuationItemRenderer)
      ?.continuationItemRenderer.continuationEndpoint?.continuationCommand?.token;
  }

  panel('Bình luận', async (cursor, signal) => {
    const section = watch?.results?.results?.contents?.find(item =>
      item.itemSectionRenderer?.targetId === 'comments-section' ||
      item.itemSectionRenderer?.sectionIdentifier === 'comment-item-section'
    )?.itemSectionRenderer;
    const token = cursor || continuation(section?.contents);
    if (!token) return {nodes: []};
    const result = await api('next', {continuation: token}, signal);
    const commands = result.onResponseReceivedEndpoints || result.onResponseReceivedActions || [];
    const items = commands.flatMap(command =>
      command.reloadContinuationItemsCommand?.continuationItems ||
      command.appendContinuationItemsAction?.continuationItems || []
    );
    const entities = new Map();
    for (const mutation of result.frameworkUpdates?.entityBatchUpdate?.mutations || []) {
      const comment = mutation.payload?.commentEntityPayload;
      if (comment) entities.set(comment.key || mutation.entityKey, comment);
    }
    const nodes = [];
    for (const {commentThreadRenderer: thread} of items) {
      if (!thread) continue;
      const comment = entities.get(thread.commentViewModel?.commentViewModel?.commentKey);
      const legacy = thread.comment?.commentRenderer;
      const message = text(comment?.properties?.content || legacy?.contentText);
      if (!message) continue;
      const author = text(comment?.author?.displayName || legacy?.authorText);
      const row = element('article');
      row.append(element('strong', author), element('p', message));
      nodes.push(row);
    }
    return {nodes, next: continuation(items)};
  });

  function transcriptLines(result) {
    const lines = [];
    function visit(node) {
      if (!node || typeof node !== 'object') return;
      const segment = node.transcriptSegmentRenderer || node.transcriptSegmentViewModel;
      if (segment) {
        const line = text(segment.snippet || segment.text || segment.simpleText);
        const time = text(segment.startTimeText || segment.timestamp);
        if (line) lines.push([time, line].filter(Boolean).join('  '));
        return;
      }
      for (const child of Object.values(node)) visit(child);
    }
    visit(result?.content || result?.actions || result?.transcript || result);
    return lines;
  }

  async function captions(signal) {
    const track = tracks?.[0];
    if (!track) return [];
    const url = new URL(track.baseUrl, location.origin);
    if (url.origin !== location.origin || url.pathname !== '/api/timedtext') return [];
    url.searchParams.set('fmt', 'json3');
    const response = await request(url, {redirect: 'error'}, signal);
    const result = await response.json();
    return (result.events || []).map(event => {
      const line = event.segs?.map(seg => seg.utf8).join('').trim();
      if (!line) return '';
      const time = Math.floor((event.tStartMs || 0) / 1000);
      return Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0') + '  ' + line;
    }).filter(Boolean);
  }

  panel('Bản chép lời', async (_, signal) => {
    const descriptions = panels.flatMap(item => item.engagementPanelSectionListRenderer
      ?.content?.structuredDescriptionContentRenderer?.items || []);
    const button = descriptions.find(item => item.videoDescriptionTranscriptSectionRenderer)
      ?.videoDescriptionTranscriptSectionRenderer.primaryButton?.buttonRenderer;
    const endpoint = button?.command?.commandExecutorCommand?.commands
      ?.find(command => command.showEngagementPanelEndpoint)?.showEngagementPanelEndpoint;
    const panelId = endpoint?.identifier?.tag;
    const panelParams = endpoint?.globalConfiguration?.params;
    const transcript = panels.find(item =>
      item.engagementPanelSectionListRenderer?.targetId === 'engagement-panel-searchable-transcript'
    )?.engagementPanelSectionListRenderer;
    const params = transcript?.content?.continuationItemRenderer?.continuationEndpoint
      ?.getTranscriptEndpoint?.params;
    let lines = [];
    try {
      if (panelId && panelParams) {
        lines = transcriptLines(await api('get_panel', {panelId, params: panelParams}, signal));
      } else if (params) {
        lines = transcriptLines(await api('get_transcript', {params}, signal));
      }
    } catch {
      // Some videos expose a caption track but refuse the transcript endpoint.
    }
    if (!lines.length && !signal.aborted) lines = await captions(signal);
    return {nodes: lines.length ? [element('p', lines.join('\n'))] : []};
  });

  const chat = watch?.conversationBar?.liveChatRenderer;
  if ((chat || video?.isLive) && /^[\w-]{11}$/.test(video?.videoId)) {
    panel('Trò chuyện trực tiếp', () => {
      const frame = element('iframe');
      frame.title = 'Trò chuyện trực tiếp trên YouTube';
      frame.src = (chat?.isReplay ? '/live_chat_replay' : '/live_chat') + '?v=' + video.videoId;
      return {nodes: [frame, fallback()]};
    });
  }
}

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
    more.textContent = 'Đang tải…';
    try {
      if (shown + count > view.items.length && view.continuation) {
        await loadMore(view,type,signal);
        if (signal?.aborted) return;
      }
      container.querySelector('.recovery')?.remove();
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

})();
