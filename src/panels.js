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
