// The booking panel stays server rendered. Only the decorative panel changes.
(() => {
    'use strict';
    const hero = document.getElementById('ktk-seasonal-hero');
    const panels = hero?.querySelector('.ktk-hero-panels');
    if (!panels || !hero.dataset.ktkSeason) return;

    function startMotion(panel) {
        const video = panel.querySelector('video');
        const button = panel.querySelector('button');
        if (!video || !button || !video.canPlayType('video/mp4')) return;
        const motion = matchMedia('(prefers-reduced-motion: reduce)');
        const wide = matchMedia('(min-width: 1100px)');
        const connection = navigator.connection;
        const saveData = () => motion.matches || connection?.saveData ||
            ['slow-2g', '2g', '3g'].includes(connection?.effectiveType);
        const events = new AbortController();
        const on = (el, name, fn) => el?.addEventListener?.(name, fn, {signal: events.signal, passive: true});
        let manual = null, ready = false, visible = false, failed = false;
        let efficientWidth = 0, usingAv1 = false;
        video.muted = true;

        // Probe during startup without waiting for the result. Manual play,
        // slow probes and devices without efficient AV1 decoding use H.264.
        function checkDecoder() {
            if (saveData() || !navigator.mediaCapabilities?.decodingInfo) return;
            const small = !wide.matches;
            const width = small ? 432 : 1024;
            if (!(small ? video.dataset.av1Small : video.dataset.av1Large)) return;
            const contentType = 'video/mp4; codecs="av01.0.04M.08"';
            if (!video.canPlayType(contentType)) return;
            navigator.mediaCapabilities.decodingInfo({
                type: 'file',
                video: {contentType, width, height: small ? 768 : 576,
                    bitrate: small ? 790000 : 1220000, framerate: 25}
            }).then(info => {
                if (small === !wide.matches && info.supported && info.smooth && info.powerEfficient) efficientWidth = width;
            }).catch(() => {});
        }
        button.hidden = false;

        // Only move the control inwards while the fixed booking tab crosses its row.
        const tab = document.getElementById('ktk-cta');
        let placement;
        function placeControl() {
            if (!tab || !visible || placement || button.hidden) return;
            placement = requestAnimationFrame(() => {
                placement = null;
                const control = button.getBoundingClientRect();
                const booking = tab.getBoundingClientRect();
                button.classList.toggle('clear-booking',
                    control.bottom + 4 > booking.top && control.top - 4 < booking.bottom);
            });
        }
        on(window, 'scroll', placeControl);
        on(window, 'resize', placeControl);
        placeControl();

        function label(playing) {
            button.classList.toggle('is-playing', playing);
            button.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' background video');
        }
        function update() {
            if (events.signal.aborted || failed) return;
            const wanted = manual ?? (ready && !saveData());
            if (!wanted || !visible || document.hidden) {
                video.pause();
                label(false);
                return;
            }
            if (!video.hasAttribute('src')) {
                const small = !wide.matches;
                usingAv1 = efficientWidth === (small ? 432 : 1024);
                video.src = usingAv1 ? (small ? video.dataset.av1Small : video.dataset.av1Large)
                    : (small ? video.dataset.small : video.dataset.large);
            }
            if (!video.paused) return;
            label(true);
            const triedAv1 = usingAv1;
            video.play().catch(error => {
                if (events.signal.aborted || error.name === 'AbortError') return;
                if (triedAv1 && (!usingAv1 || video.error || error.name === 'NotSupportedError')) return; // The error handler will try H.264.
                manual = false;
                label(false);
            });
        }
        function afterLoad() {
            checkDecoder();
            // Let the first paint, local fonts and visible imagery win the network.
            requestAnimationFrame(() => requestAnimationFrame(() => {
                const begin = () => { ready = true; update(); };
                if ('requestIdleCallback' in window) requestIdleCallback(begin, {timeout: 1500});
                else setTimeout(begin, 150);
            }));
        }
        on(button, 'click', () => {
            manual = !button.classList.contains('is-playing');
            visible = true;
            update();
        });
        on(video, 'loadeddata', () => video.classList.add('has-frame'));
        on(video, 'emptied', () => video.classList.remove('has-frame'));
        on(wide, 'change', () => {
            // Never stretch the phone cut into the wide layout, or vice versa.
            efficientWidth = 0;
            usingAv1 = false;
            if (video.hasAttribute('src')) {
                video.pause();
                video.classList.remove('has-frame');
                video.removeAttribute('src');
                video.load();
            }
            if (ready) checkDecoder();
            update();
        });
        on(video, 'error', () => {
            if (usingAv1) {
                usingAv1 = false;
                efficientWidth = 0;
                video.removeAttribute('src');
                video.load();
                update();
                return;
            }
            failed = true;
            button.hidden = true;
            video.removeAttribute('src');
            video.load();
        });
        on(motion, 'change', () => { if (motion.matches) manual = null; update(); });
        on(connection, 'change', update);
        on(document, 'visibilitychange', update);
        on(window, 'pageshow', update);
        on(window, 'pagehide', () => video.pause());
        let observer;
        if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting && entry.intersectionRatio >= .12;
                placeControl();
                update();
            }, {threshold: [0, .12]});
            observer.observe(panel);
        }
        if (document.readyState === 'complete') afterLoad();
        else on(window, 'load', afterLoad);
        return () => {
            events.abort();
            cancelAnimationFrame(placement);
            observer?.disconnect();
            video.pause();
            video.removeAttribute('src');
            video.load();
        };
    }

    const currentMotion = panels.querySelector('.ktk-hero-motion');
    const regular = currentMotion?.cloneNode(true) ||
        document.getElementById('ktk-season-regular')?.content.firstElementChild;
    let stop = currentMotion && startMotion(currentMotion);
    if (hero.dataset.ktkSeasonPreview === 'true' || !window.Intl) return;
    const warsaw = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Warsaw', year: 'numeric', month: 'numeric',
        hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23'
    });
    let timer;
    function refresh() {
        clearTimeout(timer);
        if (document.hidden) return;
        const now = new Date();
        const local = Object.fromEntries(warsaw.formatToParts(now).map(p => [p.type, Number(p.value)]));
        const season = local.month >= 11 ? 'nye' : local.month === 10 ? 'halloween' : 'regular';
        // Check at local midnight and periodically for changes to the device clock.
        const untilMidnight = ((24 - local.hour) * 3600 - local.minute * 60 - local.second) * 1000 - now.getMilliseconds();
        timer = setTimeout(refresh, Math.min(3600000, Math.max(50, untilMidnight)));
        if (season === hero.dataset.ktkSeason && local.year === Number(hero.dataset.ktkSeasonYear)) return;
        const confirmed = document.getElementById('ktk-season-nye-confirmed')?.content.firstElementChild;
        const useConfirmed = season === 'nye' && confirmed?.dataset.eventDate === local.year + '-12-31'
            && Number(confirmed.dataset.ktkPromotionEnds) * 1000 > now.getTime();
        const source = season === 'regular' ? regular : useConfirmed ? confirmed :
            document.getElementById('ktk-season-' + season)?.content.firstElementChild;
        if (!source) return;
        const next = source.cloneNode(true);
        if (season === 'nye') {
            next.dataset.eventDate = local.year + '-12-31';
            next.querySelector('.ktk-hero-date strong').textContent = '31 December ' + local.year;
            next.querySelector('.ktk-hero-flag text').textContent = local.year + 1;
        } else if (season === 'halloween') {
            next.dataset.eventDate = local.year + '-10-31';
            next.querySelector('.ktk-hero-halloween-detail strong').textContent = local.year;
        }
        stop?.();
        const focused = panels.lastElementChild.contains(document.activeElement);
        panels.lastElementChild.replaceWith(next);
        // The seasonal caption spans both panels. In the video layout it aligns
        // with the booking column. Move the same node so there is only one caption.
        const first = panels.firstElementChild;
        const banner = first.querySelector('.ktk-hero-banner--first');
        // The extra map target belongs to the standalone statue layout only.
        first.querySelector('.ktk-hero-art--regular').toggleAttribute('inert', season !== 'regular');
        if (season === 'regular') {
            first.querySelector('.ktk-poster-stack').prepend(banner);
        } else {
            first.querySelector('.ktk-hero-copy').before(banner);
            first.querySelectorAll('[data-ktk-desktop-art],[data-ktk-tablet-art]').forEach(el => el.remove());
        }
        panels.firstElementChild.classList.toggle('ktk-hero-panel--pink', season === 'halloween');
        hero.dataset.ktkSeason = season;
        hero.dataset.ktkSeasonYear = local.year;
        stop = season === 'regular' ? startMotion(next) : null;
        if (focused) panels.querySelector('.ktk-hero-cta')?.focus({preventScroll: true});
    }
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    refresh();
})();
