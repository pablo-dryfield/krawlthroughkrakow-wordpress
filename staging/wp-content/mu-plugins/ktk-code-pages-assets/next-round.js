// The Europe guide has a dialog. City Partners presents the same directory inline.
(() => {
    'use strict';
    const section = document.getElementById('the-next-round');
    const api = window.KTKConsent;
    const preview = document.currentScript.hasAttribute('data-local-preview') &&
        ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && !api;
    if (!section || (!preview && !api?.onChange)) return;

    const open = section.querySelector('.eu-directory button');
    const note = section.querySelector('#eu-permission');
    const dialog = section.querySelector('dialog');
    const inline = section.querySelector('#cp-map');
    const container = inline || dialog;
    if (!container || (dialog && !dialog.showModal)) return;

    // The published city list accepts a site origin but rejects the sandbox's null origin.
    // Only read this fixed public CSV. Never fetch a URL supplied by the iframe.
    const sheet = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSx-BGJCBLeE7nZHV_DPl0KgMpKMYH3Nb2_U9m9VoWhSjbLq5LWJ2IqfSpNormyLQzIFZSOBGgWr6Be/pub?gid=1135348506&single=true&output=csv';
    // Keep the supplied Krakow loader and its code execution inside the sandbox.
    const directory = String.raw`<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="origin"><title>The Next Round</title>
<style>body{margin:0;background:#101110;color:white;font:16px/1.5 system-ui,sans-serif}
aside{padding:2em 1em;text-align:center}a{color:#ff81b6}body:has(#nr2s) aside{display:none}
#nr2:not(:has(#nr2s)){visibility:hidden}</style>
</head><body>
<aside><p role="status">Loading cities…</p><a href="https://www.lospatosbarcelona.com/city-partners/" target="_blank" rel="noopener">Open on Los Patos instead</a></aside>
<script>
    const cities = new Promise(resolve => {
        window.addEventListener('message', event => {
            if (event.source === parent && typeof event.data?.cities === 'string') resolve(event.data.cities);
        });
    });
    const request = window.fetch.bind(window);
    window.fetch = (url, options) => typeof url === 'string' && url.split('&t=')[0] === '${sheet}'
        ? cities.then(csv => new Response(csv, {status:csv ? 200 : 503}))
        : request(url, options);
    setTimeout(() => { document.querySelector('aside p').textContent = 'The directory is taking longer than usual.'; }, 12000);
    // The sandbox has no clipboard permission. Select the code for manual copying if native copy fails.
    document.addEventListener('click', event => {
        const button = event.target.closest('#nr2cp');
        const code = button?.querySelector('strong');
        const label = button?.querySelector('small');
        if (!event.isTrusted || !code || !label || code.textContent !== 'NEXTROUND') return;
        event.stopPropagation();
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        let copied = false;
        try { copied = document.execCommand('copy'); } catch {}
        label.textContent = copied ? 'Code copied' : 'Copy the selected code';
    }, true);
</script>
<div id="nr2" data-city="Krakow"></div>
<script data-category="functional" data-service="next-round">(function(){var K="nr2eng",E="https://www.lospatosbarcelona.com/wp-json/wp/v2/pages/1911?_fields=content";function run(c){var s=document.createElement("script");s.textContent=c;document.body.appendChild(s)}var c="";try{c=localStorage.getItem(K)||""}catch(e){}if(c)run(c);fetch(E+'&v='+Math.floor(Date.now()/6e5),{cache:'no-cache'}).then(function(r){return r.json()}).then(function(j){var m=/id="nrengine"[^>]*>([A-Za-z0-9+\/=\s]+)</.exec(j.content.rendered);if(!m)return;var n=atob(m[1].replace(/\s/g,""));try{localStorage.setItem(K,n)}catch(e){}if(!c)run(n)}).catch(function(){})})();</script>
</body></html>`;

    // Apply KTK's selection once, before the widget builds its map, cards, gallery and totals.
    // Preserve the original CSV records, including quoted commas, newlines and shared settings.
    function partnerRows(csv) {
        const keep = [];
        let start = 0, quoted = false, fields = [], value = '', city, country;
        for (let i = 0; i <= csv.length; i++) {
            const ch = csv[i];
            if (ch === '"') {
                if (quoted && csv[i + 1] === '"') { value += '"'; i++; }
                else quoted = !quoted;
            } else if (!quoted && (ch === ',' || ch === '\n' || ch === '\r' || ch === undefined)) {
                fields.push(value.trim().toLowerCase());
                value = '';
                if (ch === ',') continue;
                const row = csv.slice(start, i);
                if (city === undefined) {
                    city = fields.indexOf('city');
                    country = fields.indexOf('country');
                    if (city < 0 || country < 0) return '';
                    keep.push(row);
                } else if (row && (fields[city]?.startsWith('_') ||
                    (fields[city] !== 'paris' && fields[country] !== 'portugal'))) {
                    keep.push(row);
                }
                start = i + 1;
                fields = [];
            } else value += ch;
        }
        return quoted ? '' : keep.join('\n');
    }

    function allowed() {
        return preview || api.getPreferences().purposes[3] === true;
    }
    let active;
    function unload() {
        active?.abort();
        container.querySelector('iframe')?.remove();
        if (inline) inline.hidden = true;
    }
    function sync() {
        const enabled = allowed();
        open.textContent = enabled ? 'Explore cities' : 'Enable & explore cities';
        note.textContent = enabled ? '' : 'This enables Experience content across our site and loads the Los Patos directory and map.';
        if (!enabled) {
            unload();
            dialog?.close();
        } else if (inline) loadDirectory();
    }

    open.addEventListener('click', () => {
        if (dialog?.open) return;
        try {
            if (!allowed()) {
                const {purposes: p, uspr} = api.getPreferences();
                if (p[1] !== true || ![3,4,5].every(id => typeof p[id] === 'boolean')) throw new Error();
                api.setPreferences({purposes:{1:true, 3:true, 4:p[4], 5:p[5]}, uspr});
                if (!allowed()) throw new Error();
            }
        } catch {
            note.textContent = 'Open Cookie settings to enable Experience, or visit Los Patos directly.';
            return;
        }
        const frame = loadDirectory();
        if (dialog) dialog.showModal();
        else {
            frame.focus({preventScroll:true});
            inline.scrollIntoView({block:'start'});
        }
    });

    function loadDirectory() {
        const previous = container.querySelector('iframe');
        if (previous) return previous;
        const frame = document.createElement('iframe');
        frame.title = 'The Next Round city partners and map';
        frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
        frame.referrerPolicy = 'origin';
        active = new AbortController();
        const {signal} = active;
        frame.addEventListener('load', async () => {
            const url = sheet + '&t=' + Math.floor(Date.now() / 300000);
            let cities = '';
            try {
                const response = await fetch(url, {signal, credentials:'omit', referrerPolicy:'no-referrer'});
                if (response.ok && response.headers.get('content-type')?.startsWith('text/csv')) cities = partnerRows(await response.text());
            } catch { /* The direct partner link remains available. */ }
            if (!signal.aborted) frame.contentWindow.postMessage({cities}, '*');
        }, {once:true});
        frame.srcdoc = directory;
        if (inline) inline.hidden = false;
        container.append(frame);
        return frame;
    }
    dialog?.querySelector('button').addEventListener('click', () => dialog.close());
    dialog?.addEventListener('close', () => { if (!dialog.open) unload(); });
    if (!preview) api.onChange(sync);
    window.addEventListener('pageshow', sync);
    sync();
    open.hidden = false;
})();
