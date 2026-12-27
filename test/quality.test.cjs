const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = readFileSync(join(__dirname, '../src/quality.js'), 'utf8');

function setup(options = {}) {
  const requests = [];
  const data = [
    { quality: 'hd1080', qualityLabel: '1080p60' },
    { quality: 'medium', qualityLabel: '360p' },
    { quality: 'hd720', qualityLabel: '720p', formatId: '136' },
    { quality: 'hd720', qualityLabel: '720p60', formatId: '298' },
    { quality: 'large', qualityLabel: '480p' },
    { quality: 'auto' }
  ];
  let sample, totalVideoFrames = 0, droppedVideoFrames = 0;
  const video = {
    readyState: 4,
    getVideoPlaybackQuality: () => ({ totalVideoFrames, droppedVideoFrames })
  };
  const player = {
    classList: { contains: () => !!player.ad },
    addEventListener: (key, fn) => player[key] = fn,
    removeEventListener: key => delete player[key],
    querySelector: () => video,
    getAvailableQualityData: () => data,
    getPlaybackQuality: () => player.current,
    current: 'hd720',
    setPlaybackQualityRange: (...args) => requests.push(args)
  };
  const document = {
    createElement: () => ({ addEventListener(key, fn) { this[key] = fn; } }),
    addEventListener: (key, fn) => document[key] = fn,
    removeEventListener: key => delete document[key]
  };
  const notice = {
    hidden: true,
    setAttribute() {},
    replaceChildren(...nodes) { this.nodes = nodes; },
    append(node) { this.nodes.push(node); }
  };
  const monitor = runInNewContext(source + '\nmonitorPlayer', {
    document, setInterval: fn => sample = fn, clearInterval: () => sample = null
  });
  Object.assign(video, options.video);
  Object.assign(player, options.player);
  const cleanup = monitor(player, { quality: '720', fps: '60', autoReduce: false, ...options.prefs }, notice);
  function tick(lost = 15, total = 150) {
    droppedVideoFrames += lost;
    totalVideoFrames += total;
    sample?.();
  }
  return { tick, player, video, data, document, requests, notice, cleanup };
}

test('prefers 720p60 once and permits 720p30 or auto', () => {
  const { tick, requests, player } = setup();
  assert.deepEqual(requests, [['hd720', 'hd720', '298']]);
  player.current = 'medium';
  tick(0);
  assert.equal(requests.length, 1);
  assert.equal(setup({ prefs: { fps: '30' } }).requests[0][2], '136');
  assert.deepEqual(setup({ prefs: { quality: 'auto' } }).requests, []);
});

test('skips ads and inaccessible levels, selects next available lower tier', () => {
  const { tick, requests, player, data } = setup({ player: { ad: true } });
  assert.equal(requests.length, 0);
  player.ad = false;
  data.filter(q => q.quality === 'hd720').forEach(q => q.isPlayable = false);
  tick();
  assert.equal(requests[0][0], 'large');
});

test('warning requires consecutive bad windows in foreground, requests lower tier only on click', () => {
  const { tick, requests, notice, document, video } = setup();
  tick();
  tick(0);
  tick();
  document.visibilitychange();
  tick();
  tick();
  video.paused = true;
  tick();
  video.paused = false;
  tick();
  tick();
  assert.equal(notice.hidden, true);
  tick();
  assert.equal(notice.hidden, false);
  assert.match(notice.nodes[0], /10%/);
  assert.equal(requests.length, 1);
  notice.nodes[1].click();
  assert.equal(requests[1][0], 'large');
  assert.equal(notice.hidden, true);
});

test('auto reduction happens once and respects manual settings', () => {
  const prefs = { autoReduce: true };
  const { tick, requests } = setup({ prefs });
  for (let n = 0; n < 12; n++) tick();
  assert.deepEqual(requests.map(r => r[0]), ['hd720', 'large']);
  const manual = setup({ prefs, video: { readyState: 0 } });
  manual.player.click({ target: { closest: () => true } });
  manual.video.readyState = 4;
  manual.tick(0);
  manual.tick();
  manual.tick();
  assert.equal(manual.notice.hidden, false);
  assert.equal(manual.requests.length, 0);
});

test('stale button cannot increase quality and cleanup releases listeners', () => {
  const { tick, requests, notice, player, document, cleanup } = setup();
  tick();
  tick();
  player.current = 'medium';
  notice.nodes[1].click();
  assert.equal(requests.length, 1);
  cleanup();
  assert.equal(player.click, undefined);
  assert.equal(document.visibilitychange, undefined);
  assert.equal(notice.hidden, true);
});

test('works with level keys alone, missing methods and throwing player', () => {
  const fallback = setup({ player: { getAvailableQualityData: null, getAvailableQualityLevels: () => ['tiny', 'large', 'hd1080'] } });
  assert.equal(fallback.requests[0][0], 'large');
  const missing = setup({ player: { setPlaybackQualityRange: null } });
  missing.tick();
  missing.tick();
  assert.equal(missing.notice.nodes.length, 2);
  assert.doesNotThrow(() => setup({ player: { getAvailableQualityData() { throw Error(); } } }));
});
