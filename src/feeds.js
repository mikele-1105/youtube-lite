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
