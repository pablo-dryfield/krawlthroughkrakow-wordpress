/* Local previews for existing Experience embeds; the consent API owns the saved choice. */
(function (w, d) {
    'use strict';
    if (w.__ktkEmbedPreviews || !w.KTKConsent) return;
    var script = d.currentScript;
    if (!script || !script.src) return;
    var assets = new URL('./embed-previews/', script.src);
    if (assets.origin !== w.location.origin) return;
    w.__ktkEmbedPreviews = true;
    var api = w.KTKConsent, records = [];
    var posters = new Set(['VFg7cC2sSes','bWNNQgq-pEc','uyoNnHguaOc','2rfEGgljN4o','SD9oqvIqIKM','ru5uyoskbw4']);
    var play = '<svg viewBox="0 0 68 48" aria-hidden="true" focusable="false"><rect y="1" width="68" height="46" rx="11" fill="#f03"/><path d="M27 13 46 24 27 35Z" fill="#fff"/></svg>';
    var pin = '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 43S8 28 8 18a16 16 0 1 1 32 0c0 10-16 25-16 25Z" fill="#ff0088"/><circle cx="24" cy="18" r="6" fill="#fff"/></svg>';
    var generic = '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect x="5" y="7" width="38" height="34" rx="6" fill="none" stroke="#ff0088" stroke-width="4"/><path d="m18 17-7 7 7 7m12-14 7 7-7 7" fill="none" stroke="#fff" stroke-width="3"/></svg>';
    function consent() { try { return api.getPreferences().purposes[3] === true; } catch (_) { return false; } }
    function kind(url) {
        if (url.hostname === 'www.google.com' && url.pathname.startsWith('/maps/')) return {type:'map',label:'Enable Map',icon:pin};
        if (['www.youtube.com','www.youtube-nocookie.com'].includes(url.hostname) && /^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname)) {
            var id = url.pathname.slice(7);
            return {type:'youtube',label:'Play Videos',icon:play,poster:posters.has(id) ? id + '.jpg' : null};
        }
        if (url.hostname === 'player.vimeo.com') return {type:'vimeo',label:'Enable Video',icon:play};
        if (url.hostname === 'www.facebook.com') return {type:'facebook',label:'Enable Facebook Video',icon:play};
        if (url.hostname === 'www.instagram.com') return {type:'instagram',label:'Enable Instagram',icon:generic};
        if (url.hostname === 'app.shapo.io') return {type:'reviews',label:'Enable Reviews',icon:generic};
        return {type:'content',label:'Enable Embedded Content',icon:generic};
    }
    function size(record) {
        var frame = record.frame, layer = record.layer;
        if (record.compact) { layer.classList.add('ktk-embed-preview-compact'); return; }
        layer.style.left = frame.offsetLeft + 'px'; layer.style.top = frame.offsetTop + 'px';
        layer.style.width = frame.offsetWidth + 'px'; layer.style.height = frame.offsetHeight + 'px';
        layer.classList.toggle('ktk-embed-preview-small', frame.offsetHeight < 210);
    }
    function sync() {
        var granted = consent();
        records.forEach(function (record) {
            if (!granted && record.playbackSource) {
                record.frame.dataset[record.sourceKey] = record.originalSource;
                record.playbackSource = null;
            }
            record.layer.hidden = granted;
            if (!granted && record.image && !record.image.hasAttribute('src')) record.image.src = new URL(record.poster, assets).href;
            size(record);
        });
    }
    d.querySelectorAll('#main-content iframe[data-ktk-map-src],#main-content iframe[data-ktk-embed-src]').forEach(function (frame, index) {
        var sourceKey = frame.hasAttribute('data-ktk-map-src') ? 'ktkMapSrc' : 'ktkEmbedSrc';
        var url; try { url = new URL(frame.dataset[sourceKey]); } catch (_) { return; }
        if (url.protocol !== 'https:' || url.username || url.password || url.port) return;
        var info = kind(url), parent = frame.parentElement;
        if (!parent || parent.querySelectorAll('iframe').length !== 1) return;
        // Three original zero-height Instagram frames already have native post alternatives.
        // Keep these inactive slots and their existing native content intact.
        if (frame.getAttribute('height') === '0' && getComputedStyle(frame).position === 'absolute') return;
        var fallback = parent.querySelector('[data-ktk-contact-map-fallback]');
        var compact = !!fallback;
        if (!compact && getComputedStyle(parent).position === 'static') parent.classList.add('ktk-embed-preview-container');
        var layer = frame.nextElementSibling;
        if (!layer || !layer.hasAttribute('data-ktk-embed-notice')) { layer = d.createElement('p'); if (compact) fallback.prepend(layer); else frame.after(layer); }
        layer.setAttribute('data-ktk-embed-preview', info.type); layer.classList.add('ktk-embed-preview'); layer.replaceChildren();
        var image = null;
        if (info.poster) { image = d.createElement('img'); image.alt = ''; image.width = 480; image.height = 360; image.loading = 'lazy'; image.decoding = 'async'; layer.append(image); }
        var button = d.createElement('button'); button.type = 'button'; button.className = 'ktk-embed-enable'; button.innerHTML = info.icon;
        var label = d.createElement('span'); label.textContent = info.label; button.append(label);
        var notice = d.createElement('span'); notice.id = 'ktk-embed-choice-' + index; notice.className = 'ktk-embed-preview-disclosure';
        notice.append('Enables Experience embeds across this site. Analytics and marketing stay unchanged. ');
        var settings = d.createElement('a'); settings.href = '#cookie-settings'; settings.textContent = 'Cookie settings';
        settings.addEventListener('click', function (event) { event.preventDefault(); api.showPreferences(); }); notice.append(settings);
        button.setAttribute('aria-describedby', notice.id);
        var status = d.createElement('span'); status.className = 'ktk-embed-preview-error'; status.setAttribute('role','status'); status.hidden = true;
        layer.append(button, notice, status);
        var record = {frame:frame,layer:layer,compact:compact,sourceKey:sourceKey,originalSource:frame.dataset[sourceKey],playbackSource:null,image:image,poster:info.poster};
        records.push(record);
        button.addEventListener('click', function () {
            status.hidden = true;
            try {
                var previous = api.getPreferences(), p = previous.purposes;
                if (!p || p[1] !== true || ![3,4,5].every(function (id) { return typeof p[id] === 'boolean'; })) throw new Error('Open Cookie settings to enable Experience content.');
                if (info.type === 'youtube') {
                    var playback = new URL(record.originalSource); playback.searchParams.set('autoplay','1'); playback.searchParams.set('playsinline','1');
                    record.playbackSource = playback.href; frame.dataset[sourceKey] = playback.href;
                }
                api.setPreferences({purposes:{1:true,3:true,4:p[4],5:p[5]},uspr:previous.uspr});
                if (!consent()) throw new Error('Experience content remains disabled. Open Cookie settings to try again.');
                var target = frame.dataset[sourceKey]; if (frame.getAttribute('src') !== target) frame.src = target;
                frame.focus({preventScroll:true});
            } catch (error) {
                if (record.playbackSource) { frame.dataset[sourceKey] = record.originalSource; record.playbackSource = null; }
                status.textContent = error.message || 'Preferences could not be saved. Open Cookie settings to try again.'; status.hidden = false;
                sync();
            }
        });
    });
    if (!records.length) return;
    if (typeof ResizeObserver === 'function') { var observer = new ResizeObserver(function () { records.forEach(size); }); records.forEach(function (record) { observer.observe(record.frame); }); }
    else w.addEventListener('resize', function () { records.forEach(size); });
    api.onChange(sync); sync();
})(window, document);
