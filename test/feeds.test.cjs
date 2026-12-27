const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../src/feeds.js'), 'utf8');
const parseFeed = vm.runInNewContext(source + '\nparseFeed');
const endpoint = url => ({ commandMetadata: { webCommandMetadata: { url } } });
const cursor = token => ({ continuationItemRenderer: {
  continuationEndpoint: { continuationCommand: { token } }
} });
const video = (videoId, extra) => ({ videoRenderer: {
  videoId, title: { runs: [{ text: 'A' }, { text: ' title' }] }, ...extra
} });

test('home and subscriptions only use the selected tab, no ads, Shorts or duplicates', () => {
  const tabs = [
    { tabRenderer: { content: video('unselected') } },
    { tabRenderer: { selected: true, content: { richGridRenderer: { contents: [
      { richItemRenderer: { content: video('regular') } },
      video('regular'),
      video('short', { navigationEndpoint: endpoint('/shorts/short') }),
      video('short2', { thumbnailOverlays: [{ thumbnailOverlayTimeStatusRenderer: { style: 'SHORTS' } }] }),
      { adSlotRenderer: video('advertisement') },
      { reelShelfRenderer: { items: [video('reel')] } }, cursor('more')
    ] } } } }
  ];
  for (const kind of ['home', 'subscriptions']) {
    const page = parseFeed({ contents: { twoColumnBrowseResultsRenderer: { tabs } } }, kind);
    assert.equal(page.items.length, 1);
    assert.equal(page.items[0].url, '/watch?v=regular');
    assert.equal(page.items[0].title, 'A title');
    assert.equal(page.continuation, 'more');
  }
});

test('playlist and related list do not pick up unrelated menus or comments', () => {
  const lockup = { lockupViewModel: {
    contentType: 'LOCKUP_CONTENT_TYPE_VIDEO', contentId: 'v_01',
    contentImage: { thumbnailViewModel: {
      image: { sources: [{ url: 'https://i.ytimg.com/a.jpg', width: 336 }, { url: 'https://i.ytimg.com/b.jpg', width: 720 }] },
      overlays: [{ thumbnailBottomOverlayViewModel: { badges: [{ thumbnailBadgeViewModel: { text: '1:01' } }] } }]
    } },
    metadata: { lockupMetadataViewModel: {
      title: { content: 'Demo' }, metadata: { contentMetadataViewModel: {
        metadataRows: [['Demo channel'], ['1K views', '1 day ago']].map(row => ({
          metadataParts: row.map(content => ({ text: { content } }))
        }))
      } }
    } },
    menu: video('wrong')
  } };
  const data = { contents: { twoColumnWatchNextResults: {
    results: { contents: [cursor('comments')] },
    secondaryResults: { secondaryResults: { results: [
      { itemSectionRenderer: { contents: [lockup, cursor('related')] } }
    ] } },
    playlist: { playlist: { contents: [1, 2].map(i => ({ playlistPanelVideoRenderer: {
      videoId: 'v_01', title: { simpleText: 'Demo' }, navigationEndpoint: endpoint('/watch?v=v_01&list=PLtest&index=' + i)
    } })) } }
  } } };
  const related = parseFeed(data, 'related');
  assert.equal(related.continuation, 'related');
  assert.equal(related.items.length, 1);
  assert.deepEqual({ ...related.items[0] }, {
    title: 'Demo', type: 'video', id: 'v_01', url: '/watch?v=v_01',
    channel: 'Demo channel', views: '1K views', age: '1 day ago', duration: '1:01',
    thumbnail: 'https://i.ytimg.com/a.jpg'
  });
  const playlist = parseFeed(data, 'playlist');
  assert.equal(playlist.continuation, '');
  assert.equal(playlist.items.length, 2);
  assert.equal(playlist.items[1].url, '/watch?v=v_01&list=PLtest&index=2');
  assert.equal(parseFeed({ contents: { twoColumnWatchNextResults: { results: cursor('comments') } } }, 'related').continuation, '');
});

test('search preserves encoded filters and returns local links for channels and playlists', () => {
  const filterUrl = '/results?search_query=test&sp=A%253D';
  const data = {
    header: { searchHeaderRenderer: { groups: [{ searchFilterGroupRenderer: {
      title: { simpleText: 'Type' }, filters: [
        { searchFilterRenderer: { label: 'Video', navigationEndpoint: endpoint(filterUrl), status: 'FILTER_STATUS_SELECTED' } },
        { searchFilterRenderer: { label: 'Shorts', navigationEndpoint: endpoint('/results?sp=short') } },
        { searchFilterRenderer: { label: 'Other', navigationEndpoint: endpoint('https://example.com/') } }
      ]
    } }] } },
    contents: { twoColumnSearchResultsRenderer: {
      secondaryContents: video('secondary'),
      primaryContents: { sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: [
        { channelRenderer: { channelId: 'UC_1', title: 'Channel', thumbnail: { thumbnails: [{ url: '//yt3.ggpht.com/x' }] } } },
        { lockupViewModel: { contentType: 'LOCKUP_CONTENT_TYPE_PLAYLIST', contentId: 'PL1',
          metadata: { lockupMetadataViewModel: { title: { content: 'Playlist' } } } } },
        video('x', { thumbnail: { thumbnails: [{ url: 'https://ytimg.com.example.com/image' }] } }),
        video('bad&other=1')
      ] } }] } }
    } }
  };
  const { items, filters } = parseFeed(data, 'search');
  assert.equal(items.length, 3);
  assert.equal(items[0].thumbnail, 'https://yt3.ggpht.com/x');
  assert.equal(items[0].url, '/channel/UC_1');
  assert.equal(items[1].url, '/playlist?list=PL1');
  assert.equal(items[2].thumbnail, '');
  assert.equal(filters.length, 1);
  assert.deepEqual({ ...filters[0] }, { label: 'Video', group: 'Type', url: filterUrl, selected: true });
});

test('continuations and empty pages', () => {
  for (const key of ['onResponseReceivedCommands', 'onResponseReceivedActions', 'onResponseReceivedEndpoints']) {
    const response = { [key]: [{ appendContinuationItemsAction: {
      continuationItems: [video('another'), cursor('page3')]
    } }] };
    const page = parseFeed(response, 'related');
    assert.equal(page.items[0].id, 'another');
    assert.equal(page.continuation, 'page3');
  }
  assert.equal(parseFeed(null, 'home').items.length, 0);
});
