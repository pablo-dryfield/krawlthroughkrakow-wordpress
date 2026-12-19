(() => {
  'use strict';
  const originalId = 'ktk-highlights-v1';
  const assetPattern = /^(?:ktk-highlights-v1|[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/;
  const source = (id, variant) => 'https://media.krawlthroughkrakow.com/videos/' + id + '/' + variant + '.mp4';
  const qualityName = (id, variant) => variant === 'original' ? (id === originalId ? '1080p' : 'original') : variant + 'p';
  const durationLabel = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  let active = null;

  // A product can name a published asset, never a third-party player or arbitrary media URL.
  function publishedAsset(video) {
    if (typeof video?.url !== 'string') return null;
    const id = video.url.split('/')[4];
    return assetPattern.test(id) && video.url === source(id, 'original')
      && ['original', '720', '540'].every(key => video.sources?.[key] === source(id, key)) ? id : null;
  }

  function initialQuality() {
    const network = navigator.connection;
    if (network?.saveData || ['slow-2g', '2g'].includes(network?.effectiveType)) return '540';
    if (network?.effectiveType === '3g') return '720';
    return 'original';
  }

  // Optional reporting must never gate access to the first-party film.
  function report(method, ...args) {
    try { window.KTKVideoJourney?.[method]?.(...args); } catch { /* Playback is independent of analytics. */ }
  }

  const details = new WeakMap();
  const impressions = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const info = details.get(entry.target);
      if (info && entry.isIntersecting && entry.intersectionRatio >= 0.5 && !document.hidden) {
        report('impression', { ...info, quality: qualityName(info.assetId, initialQuality()) });
      }
    }
  }, { threshold: 0.5 }) : null;

  function bind(button, info) {
    details.set(button, info);
    impressions?.observe(button);
    button.addEventListener('click', () => open(button, info));
  }

  // Recheck visibility if consent was granted while the button was already on
  // screen. The collector deduplicates per placement and product.
  function recheck() {
    if (!impressions || document.hidden || window.KTK_ANALYTICS_CONSENT !== true) return;
    for (const button of document.querySelectorAll('button[data-ktk-video]')) {
      if (!details.has(button)) continue;
      impressions.unobserve(button);
      impressions.observe(button);
    }
  }
  window.addEventListener('ktk:analytics-consent', recheck);
  document.addEventListener('visibilitychange', recheck);

  function open(button, info) {
    if (active || !button.isConnected) return;
    const { assetId, placement } = info;
    const dialog = document.createElement('dialog');
    if (!dialog.showModal) {
      window.location.assign(source(assetId, initialQuality()));
      return;
    }
    const original = assetId === originalId;
    dialog.id = 'ktk-highlight-dialog';
    dialog.setAttribute('aria-label', button.getAttribute('aria-label') || button.textContent);
    dialog.innerHTML = '<div class="ktk-highlight-top"><select aria-label="Video quality">'
      + '<option value="original">Original' + (original ? ' · 1080p' : '') + '</option>'
      + '<option value="720">HD · 720p</option><option value="540">Save data · 540p</option></select>'
      + '<button type="button" autofocus>Close ×</button></div>'
      + '<video controls playsinline preload="none"></video>'
      + '<div class="ktk-highlight-notice"></div><div role="status"></div>';
    const player = dialog.querySelector('video');
    const quality = dialog.querySelector('select');
    const status = dialog.querySelector('[role=status]');
    const note = dialog.querySelector('.ktk-highlight-notice');
    const poster = button.querySelector('img');
    if (poster) player.poster = poster.src;
    player.setAttribute('aria-label', original ? 'Krakow pub crawl highlights with music and flashing lights' : 'Experience video');
    note.textContent = original ? 'Krawl Through Krakow · Pub crawl highlights' : 'Krawl Through Krakow';
    if (original && placement.startsWith('nye_') && Date.now() < 1798801200000) {
      note.innerHTML = 'Pub crawl highlights · <strong>NYE meets at Frantic Club</strong>';
    }
    quality.value = initialQuality();

    function playAt(time, resume) {
      status.textContent = '';
      player.onloadedmetadata = () => {
        if (time > 0) player.currentTime = Math.min(time, player.duration);
      };
      player.src = source(assetId, quality.value);
      if (resume) {
        player.play().catch(error => {
          if (dialog.open && error.name !== 'AbortError') status.textContent = 'Try Play or choose another quality.';
        });
      } else {
        // Paused quality changes still need metadata to seek before the next play.
        player.preload = 'metadata';
        player.load();
      }
    }

    function close() {
      if (active?.dialog !== dialog) return;
      active = null;
      report('close', 'close');
      player.onloadedmetadata = null;
      player.pause();
      player.removeAttribute('src');
      player.load();
      if (dialog.open) dialog.close();
      dialog.remove();
      if (button.isConnected) button.focus({ preventScroll: true });
    }

    quality.addEventListener('change', () => {
      report('switchQuality', qualityName(assetId, quality.value));
      playAt(player.currentTime, !player.paused);
    });
    player.addEventListener('error', () => {
      if (dialog.open) status.textContent = 'The video couldn’t load. Try another quality.';
    });
    dialog.querySelector('button').addEventListener('click', close);
    dialog.addEventListener('close', close);
    document.body.append(dialog);
    active = { dialog, close };
    dialog.showModal();
    report('open', player, { ...info, quality: qualityName(assetId, quality.value) });
    playAt(0, true);
  }

  window.addEventListener('pagehide', () => active?.close());
  const cover = document.querySelector('button.ktk-film[data-ktk-video]');
  if (cover) {
    bind(cover, { placement: cover.dataset.ktkVideo, assetId: originalId });
    return;
  }

  const root = document.getElementById('ktk-storefront-root');
  if (!root) return;
  const mounted = new Map();
  let current = null;
  let key = '';
  const routeProduct = () => Number(location.pathname.match(/\/store2\/[a-z0-9-]+-([1-9]\d*)\/?$/)?.[1]);

  function removeButton(slot) {
    const button = mounted.get(slot);
    if (!button) return;
    impressions?.unobserve(button);
    details.delete(button);
    button.remove();
    mounted.delete(slot);
  }

  function reset() {
    changes.disconnect();
    active?.close();
    removeButton('gallery');
    removeButton('booking');
    key = '';
    current = null;
  }

  // The booking panel may mount after the gallery. Never rewrite a React-owned node.
  function place() {
    if (!current || current.productId !== routeProduct()) return reset();
    const { productId, assetId, durationMs, gallery, booking } = current;
    const prefix = productId === 28 ? 'pub_' : productId === 32 ? 'nye_' : 'product_';
    for (const [slot, label, selector] of [
      ['gallery', gallery, '.ktk-detail .ktk-gallery__stage'],
      ['booking', booking, '#build-your-booking .ktk-configurator__heading h2'],
    ]) {
      if (!label || mounted.get(slot)?.isConnected) continue;
      removeButton(slot);
      const target = root.querySelector(selector);
      if (!target) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ktkreel ktkreel-' + (slot === 'gallery' ? 'product' : 'booking');
      button.dataset.ktkVideo = prefix + slot;
      button.setAttribute('aria-haspopup', 'dialog');
      const seconds = Math.max(1, Math.round(durationMs / 1000));
      button.setAttribute('aria-label', label + ', ' + seconds + ' seconds' + (assetId === originalId ? ', music and flashing lights' : ''));
      const icon = document.createElement('i');
      icon.setAttribute('aria-hidden', 'true');
      button.append(icon, label);
      if (slot === 'gallery') {
        const duration = document.createElement('span');
        duration.textContent = durationLabel(seconds);
        button.append(duration);
      }
      bind(button, { placement: prefix + slot, assetId, productId, durationMs });
      mounted.set(slot, button);
      if (slot === 'gallery') target.append(button);
      else target.after(button);
    }
  }
  const changes = new MutationObserver(place);
  const label = slot => typeof slot?.label === 'string' ? slot.label.trim() : '';

  function update(detail) {
    const productId = Number(detail?.productId);
    const video = detail?.highlightVideo;
    const assetId = publishedAsset(video);
    const gallery = label(video?.gallery);
    const booking = label(video?.booking);
    if (!assetId || productId !== routeProduct() || (!gallery && !booking)) return reset();
    const durationMs = video.durationMs ?? (assetId === originalId ? 57408 : null);
    if (!Number.isSafeInteger(durationMs) || durationMs <= 0) return reset();
    const next = { productId, assetId, durationMs, gallery, booking };
    const nextKey = JSON.stringify(next);
    if (key !== nextKey) {
      reset();
      current = next;
      key = nextKey;
      changes.observe(root, { subtree: true, childList: true });
    }
    place();
  }
  window.addEventListener('ktk:product-video', event => update(event.detail));
  window.addEventListener('popstate', () => { if (current && current.productId !== routeProduct()) reset(); });
  update(window.KTK_PRODUCT_VIDEO);
})();
