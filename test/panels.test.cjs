const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../src/panels.js'), 'utf8');

class Element {
  children = [];
  handlers = {};
  constructor(tag) { this.tag = tag; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  setAttribute(name, value) { this[name] = value; }
  addEventListener(name, callback) { this.handlers[name] = callback; }
  toggle() { this.open = !this.open; this.handlers.toggle(); }
  get body() { return this.children[1].children; }
}

const flush = () => new Promise(resolve => setImmediate(resolve));
const more = token => ({
  continuationItemRenderer: {continuationEndpoint: {continuationCommand: {token}}}
});
const original = '/watch?v=cK_knsoyT3A&original=1';

function setup(api, {chat, baseUrl, request, modern} = {}) {
  const root = new Element('div');
  const init = vm.runInNewContext(source + '\nwatchPanels', {
    document: {createElement: tag => new Element(tag)}, URL, request, AbortController,
    location: {origin: 'https://www.youtube.com'}
  });
  const section = {targetId: 'comments-section', contents: [more('page1')]};
  const panel = {
    targetId: 'engagement-panel-searchable-transcript',
    content: {continuationItemRenderer: {continuationEndpoint: {getTranscriptEndpoint: {params:'en'}}}}
  };
  const watch = {
    results: {results: {contents: [{itemSectionRenderer: section}]}},
    conversationBar: {liveChatRenderer: chat}
  };
  const data = {
    contents: {twoColumnWatchNextResults: watch},
    engagementPanels: [{engagementPanelSectionListRenderer: panel}]
  };
  if (modern) {
    const commands = [{showEngagementPanelEndpoint: {
      identifier: {tag: 'PAmodern_transcript_view'}, globalConfiguration: {params: 'modern'}
    }}];
    const buttonRenderer = {command: {commandExecutorCommand: {commands}}};
    const items = [{videoDescriptionTranscriptSectionRenderer: {primaryButton: {buttonRenderer}}}];
    data.engagementPanels.push({engagementPanelSectionListRenderer: {
      content: {structuredDescriptionContentRenderer: {items}}
    }});
  }
  init(root, data, {
    videoDetails: {videoId: 'cK_knsoyT3A'},
    captions: {playerCaptionsTracklistRenderer: {captionTracks: baseUrl ? [{baseUrl}] : []}}
  }, api, original);
  return root.children;
}

test('comments use current and legacy formats, with only the top-level cursor', async () => {
  const calls = [];
  const [comments] = setup(async (name, payload) => {
    calls.push([name, payload.continuation]);
    if (payload.continuation === 'page2') {
      const commentRenderer = {contentText: {runs: [{text:'next'}]}};
      return {onResponseReceivedActions: [{appendContinuationItemsAction: {
        continuationItems: [{commentThreadRenderer: {comment:{commentRenderer}}}]
      }}]};
    }
    const entity = {key: 'A', properties:{content:{content:'<video>'}},author:{displayName:'@alice'}};
    const thread = {
      commentViewModel: {commentViewModel: {commentKey:'A'}},
      replies: {commentRepliesRenderer: {contents: [more('reply')]}}
    };
    return {
      frameworkUpdates: {entityBatchUpdate: {mutations: [{payload:{commentEntityPayload: entity}}]}},
      onResponseReceivedEndpoints: [{reloadContinuationItemsCommand: {
        continuationItems: [{commentThreadRenderer: thread}, more('page2')]
      }}]
    };
  });
  assert.equal(calls.length, 0);
  comments.toggle();
  await flush();
  assert.equal(comments.body[0].children[0].textContent, '@alice');
  assert.equal(comments.body[0].children[1].textContent, '<video>');
  comments.body[1].handlers.click();
  await flush();
  assert.deepEqual(calls, [['next', 'page1'], ['next','page2']]);
  assert.equal(comments.body.length, 1);
  assert.equal(comments.body[0].children[1].textContent, 'next');
});

test('transcript loads on request, discards stale responses after reopen', async () => {
  const pending = [];
  let active;
  const [,transcript] = setup((name, payload, signal) => {
    active = signal;
    assert.equal(name, 'get_transcript');
    assert.equal(payload.params, 'en');
    return new Promise(resolve => pending.push(resolve));
  });
  const data = line => ({actions:[{transcriptSegmentRenderer: {
    snippet: {runs:[{text:line}]}, startTimeText: {simpleText:'0:01'}
  }}]});
  transcript.toggle();
  assert.equal(active.aborted, false);
  transcript.toggle();
  assert.equal(active.aborted, true);
  assert.equal(transcript.body.length, 0);
  transcript.toggle();
  pending[1](data('second'));
  pending[0](data('first'));
  await flush();
  assert.equal(transcript.body[0].textContent, '0:01  second');
});

test('caption fallback accepts only the local timedtext endpoint', async () => {
  let calls = 0;
  for (const baseUrl of ['https://elsewhere.invalid/api/timedtext', '/wrong', '/api/timedtext']) {
    const [,transcript] = setup(async () => { throw Error(); }, {baseUrl, request:async url => {
      calls++;
      assert.equal(url.searchParams.get('fmt'), 'json3');
      return {ok:true,json: async () => ({events:[{tStartMs:62000,segs:[{utf8:'caption'}]}]})};
    }});
    transcript.toggle();
    await flush();
    if (baseUrl === '/api/timedtext') assert.equal(transcript.body[0].textContent, '1:02  caption');
    else assert.equal(transcript.body[1].href, original);
  }
  assert.equal(calls, 1);
});

test('modern transcript command takes precedence over legacy endpoint', async () => {
  const [,transcript] = setup(async (name, payload) => {
    assert.equal(name, 'get_panel');
    assert.equal(payload.params, 'modern');
    assert.equal(payload.panelId, 'PAmodern_transcript_view');
    return {content: {items: [{transcriptSegmentViewModel: {simpleText:'Hello', timestamp:'0:12'}}]}};
  }, {modern:true});
  transcript.toggle();
  await flush();
  assert.equal(transcript.body[0].textContent, '0:12  Hello');
});

test('chat is absent on ordinary videos and unloaded upon close', async () => {
  assert.equal(setup().length, 2);
  const [,,chat] = setup(undefined, {chat:{isReplay:true}});
  assert.equal(chat.body.length, 0);
  chat.toggle();
  await flush();
  assert.equal(chat.body[0].src, '/live_chat_replay?v=cK_knsoyT3A');
  chat.toggle();
  assert.equal(chat.body.length, 0);
});
