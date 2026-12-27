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
