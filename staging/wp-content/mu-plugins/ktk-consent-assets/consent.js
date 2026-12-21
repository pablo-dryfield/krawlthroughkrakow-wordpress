/* KTK first-party consent. No external runtime, polling, collection or account changes. */
(function (w, d) {
    'use strict';
    if (w.KTKConsent) return;
    var config = w.KTK_CONSENT_CONFIG;
    if (!config || config.policy !== 42008139 || config.path !== '/staging/' || w.location.protocol !== 'https:' || w.location.hostname !== 'krawlthroughkrakow.com' || !w.location.pathname.startsWith(config.path)) return;
    var KEY = 'ktk_consent_staging_v1', REVISION = 1, MAX_AGE = 31536000;
    var DENIED = {1: true, 3: false, 4: false, 5: false};
    var state = null, lastAnalytics = null, lastGoogle = '', listeners = [], activated = new WeakSet(), activating = false, rescan = false, dependencies = Object.create(null);
    var dl = w.dataLayer = w.dataLayer || [];
    // Some legacy form integrations call fbq after a response. Until marketing
    // consent, discard those calls instead of queueing denied events for later.
    var blockedFbq = function () {};
    if (!w.fbq) w.fbq = blockedFbq;
    w.gtag = w.gtag || function () { dl.push(arguments); };
    function uuid() {
        if (typeof w.crypto?.randomUUID === 'function') return w.crypto.randomUUID();
        if (typeof w.crypto?.getRandomValues !== 'function') throw new Error('Your browser cannot save cookie preferences securely. Please update your browser.');
        var bytes = new Uint8Array(16); w.crypto.getRandomValues(bytes); bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
        var hex=Array.from(bytes,function(value){return value.toString(16).padStart(2,'0');}).join('');
        return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
    }
    function copy(p) { return {1: true, 3: p[3] === true, 4: p[4] === true, 5: p[5] === true}; }
    function validUS(u) { return u && Object.keys(u).length === 3 && ['s','sh','adv'].every(function (key) { return typeof u[key] === 'boolean'; }); }
    function gpc() { return w.navigator?.globalPrivacyControl === true; }
    function privacy() {
        if (gpc()) return {s:false,sh:false,adv:false};
        var u = state && state.uspr;
        if (!u) u = cookie('_iub_cs-s4338574-uspr');
        if (!u) return {s:true,sh:true,adv:true};
        return validUS(u) ? {s:u.s,sh:u.sh,adv:u.adv} : {s:false,sh:false,adv:false};
    }
    function valid(p) { return p && p[1] === true && [3, 4, 5].every(function (id) { return typeof p[id] === 'boolean'; }) && Object.keys(p).every(function (id) { return ['1','3','4','5'].includes(id); }); }
    function cookie(name) {
        var raw;
        try { raw = String(d.cookie || ''); } catch (e) { return {invalid:true}; }
        var matches = raw.split(';').map(function (v) { return v.trim(); }).filter(function (v) { return v.startsWith(name + '='); });
        // Ambiguous cookies never confer consent.
        if (!matches.length) return null;
        if (matches.length !== 1) return {invalid:true};
        try { return JSON.parse(decodeURIComponent(matches[0].slice(name.length + 1))) || {invalid:true}; } catch (e) { return {invalid:true}; }
    }
    function read() {
        // The previous notice has identical cookie purposes. Its ad decision
        // never grants the separate one-booking request in the new panel.
        var value = cookie(KEY), now = Date.now();
        if (value) {
            if (value.v === REVISION && value.policy === config.policy && value.policyUpdated === config.policyUpdated && (value.noticeHash === config.noticeHash || (config.noticeHash === '1c99b10896620e99e6d1557d0a28dfe682b181c9b7dab1442d455c34264c2d27' && value.noticeHash === '48fb447b3fa5519be972f34921eb13d8f728c57e8944103281ddaeda4aac707d')) && valid(value.purposes) && validUS(value.uspr) && typeof value.gpc === 'boolean' && Number.isSafeInteger(value.at) && value.at <= now + 60000 && value.at >= config.policyUpdated * 1000 && now - value.at < MAX_AGE * 1000 && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value.id || '')) return value;
            return null;
        }
        // Once this browser has made a first-party decision, deleting just that
        // decision must not revive an older production-scoped Iubenda grant.
        if (cookie('ktk_consent_staging_choice_v1')) return null;
        // Existing decisions are read only. Never write/delete production-scoped Iubenda cookies.
        var legacy = cookie('_iub_cs-s4338574') || cookie('_iub_cs-42008139');
        if (!legacy || !valid(legacy.purposes)) return null;
        var at = typeof legacy.timestamp === 'string' ? Date.parse(legacy.timestamp) : NaN;
        if (!Number.isFinite(at) || at > now + 60000 || at < config.policyUpdated * 1000 || now - at >= MAX_AGE * 1000) return null;
        return {v: REVISION, policy: config.policy, policyUpdated: config.policyUpdated, at: at, id: uuid(), purposes: copy(legacy.purposes), migrated: true};
    }
    function current() { return state ? copy(state.purposes) : copy(DENIED); }
    function syncMetaConsent() {
        var pixel = w.fbq;
        if (typeof pixel !== 'function') return;
        var p = current(), u = privacy(), grant = p[5] && u.s && u.sh && u.adv;
        // While the SDK downloads, put the latest decision before initialization.
        // A revoke pauses Meta's queue, so never put a stale revoke before a grant.
        if (typeof pixel.callMethod !== 'function' && Array.isArray(pixel.queue)) {
            for (var i = pixel.queue.length - 1; i >= 0; i--) {
                if (pixel.queue[i] && pixel.queue[i][0] === 'consent') pixel.queue.splice(i, 1);
            }
            pixel.queue.unshift(['consent', grant ? 'grant' : 'revoke']);
        } else pixel('consent', grant ? 'grant' : 'revoke');
    }
    function google(p) { var u=privacy();return {analytics_storage: p[4] && u.s ? 'granted' : 'denied', ad_storage: p[5] && u.s && u.sh && u.adv ? 'granted' : 'denied', personalization_storage: p[3] ? 'granted' : 'denied', ad_personalization: p[5] && u.sh && u.adv ? 'granted' : 'denied', ad_user_data: p[5] && u.sh && u.adv ? 'granted' : 'denied'}; }
    // A valid returning decision is reflected in the default, as in the current CMP.
    state = read();
    w.gtag('consent', 'default', Object.assign({functionality_storage:'denied', security_storage:'denied'}, google(current())));
    function notify(reason) {
        var p = current(), u = privacy(), signals = google(p), signature = JSON.stringify(signals);
        if (w.KTKGPP) w.KTKGPP.update(u,gpc(),!!state); else w.KTKGPPPending = [u,gpc(),!!state];
        if ((state || lastGoogle) && signature !== lastGoogle) { lastGoogle = signature; w.gtag('consent', 'update', signals); }
        if (lastAnalytics !== p[4]) {
            lastAnalytics = p[4]; w.KTK_ANALYTICS_CONSENT = p[4];
            w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); };
            w.clarity('consentv2', {ad_Storage:'denied', analytics_Storage:p[4] ? 'granted' : 'denied'});
            w.dispatchEvent(new CustomEvent('ktk:analytics-consent', {detail:{analytics:p[4]}}));
        }
        syncMetaConsent();
        activate();
        listeners.forEach(function (fn) { try { fn({purposes:copy(p), reason:reason}); } catch (e) { /* One integration cannot prevent the others receiving withdrawal. */ } });
        w.dispatchEvent(new CustomEvent('ktk:consent-change', {detail:{purposes:copy(p), reason:reason}}));
        // Existing code-page embeds listen for this DOM event, not a GTM event.
        w.dispatchEvent(new Event('iubenda_consent_updated'));
    }
    function save(p, uspr) {
        if (!valid(p)) throw new TypeError('Complete boolean consent purposes required');
        if (uspr !== undefined && !validUS(uspr)) throw new TypeError('Complete boolean privacy choices required');
        var choices = uspr || privacy();
        var next = {v:REVISION, policy:config.policy, policyUpdated:config.policyUpdated, noticeHash:config.noticeHash, at:Date.now(), id:uuid(), purposes:copy(p), uspr:gpc()?{s:false,sh:false,adv:false}:{s:choices.s,sh:choices.sh,adv:choices.adv},gpc:gpc()};
        var stored = null;
        try { d.cookie = 'ktk_consent_staging_choice_v1=1; Path=' + config.path + '; Max-Age=' + MAX_AGE + '; SameSite=Lax; Secure'; d.cookie = KEY + '=' + encodeURIComponent(JSON.stringify(next)) + '; Path=' + config.path + '; Max-Age=' + MAX_AGE + '; SameSite=Lax; Secure'; stored = cookie(KEY); } catch (e) { /* Fail closed below, including when a previously accepted decision cannot be overwritten. */ }
        if (!stored || stored.id !== next.id) {
            state = Object.assign({}, next, {purposes:copy(DENIED),storageFailed:true}); notify('storage-error');
            throw new Error('Your browser could not save these preferences. Nonessential features are disabled on this page. Enable cookie storage to remember your choice.');
        }
        state = next; notify('decision'); return preferences();
    }
    function preferences() { return {purposes:current(), uspr:privacy(), gpc:gpc(), id:state ? state.id : '', timestamp:state ? new Date(state.at).toISOString() : null}; }
    function allowed(node) {
        var ids = String(node.getAttribute('data-ktk-purpose') || node.getAttribute('data-iub-purposes') || '').split(',').map(function (id) { return id.trim(); });
        var u = privacy();
        return ids.length > 0 && ids.every(function (id) { return ['1','3','4','5'].includes(id) && current()[id] === true && (id !== '5' || (u.s && u.sh && u.adv)); });
    }
    async function activate() {
        d.querySelectorAll('iframe[data-ktk-purpose][data-ktk-src]').forEach(function (frame) { if (allowed(frame) && !frame.hasAttribute('src')) frame.src = frame.getAttribute('data-ktk-src'); else if (!allowed(frame)) frame.removeAttribute('src'); });
        rescan = true;
        if (activating) return;
        activating = true;
        try { do {
        rescan = false;
        for (var original of d.querySelectorAll('script[type="text/plain"][data-ktk-purpose],script[type="text/plain"][data-iub-purposes]')) {
            if (!allowed(original) || activated.has(original)) continue;
            var requires=original.getAttribute('data-ktk-requires');
            if(requires && dependencies[requires]!==true) continue;
            activated.add(original);
            if(original.getAttribute('data-ktk-meta-bootstrap')==='1' && w.fbq===blockedFbq)delete w.fbq;
            var script = d.createElement('script');
            Array.from(original.attributes).forEach(function (a) { if (!['type','src','data-src','data-suppressedsrc'].includes(a.name)) script.setAttribute(a.name,a.value); });
            script.async = false; script.type = original.getAttribute('data-ktk-type') || 'text/javascript';
            var src = original.getAttribute('data-suppressedsrc') || original.getAttribute('data-src') || original.getAttribute('src');
            if (src) script.src = src; else script.textContent = original.textContent;
            if(src){
                var dependency=original.getAttribute('data-ktk-dependency');
                var loaded=await new Promise(function(resolve){var timeout=w.setTimeout(function(){resolve(false);},5000);script.addEventListener('load',function(){w.clearTimeout(timeout);resolve(true);},{once:true});script.addEventListener('error',function(){w.clearTimeout(timeout);resolve(false);},{once:true});original.replaceWith(script);});
                if(dependency)dependencies[dependency]=loaded;
                if(dependency)rescan=true;
            }else { original.replaceWith(script); if(original.getAttribute('data-ktk-meta-bootstrap')==='1')syncMetaConsent(); }
        }
        }while(rescan);
        }finally{activating=false;}
    }
    var api = Object.freeze({
        getPreferences:preferences,
        setPreferences:function (value) { return save(value && value.purposes, value && value.uspr); },
        acceptAll:function () { return save({1:true,3:true,4:true,5:true}); },
        rejectAll:function () { return save(copy(DENIED)); },
        onChange:function (fn) { if (typeof fn !== 'function') throw new TypeError('Listener required'); listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
        hasDecision:function () { return !!state; },
        getReceipt:function () { return !state || state.migrated || state.storageFailed ? null : {id:state.id,at:state.at,revision:REVISION,policy:config.policy,policyUpdated:config.policyUpdated,noticeHash:state.noticeHash,purposes:current(),uspr:{s:state.uspr.s,sh:state.uspr.sh,adv:state.uspr.adv},gpc:state.gpc}; },
        showPreferences:function () { w.dispatchEvent(new Event('ktk:consent-open')); },
        activate:activate
    });
    w.KTKConsent = api;
    // A named legacy adapter keeps the existing protected booking readers unchanged.
    w._iub = w._iub || {};
    w._iub.csConfiguration = {cookiePolicyId:config.policy};
    w._iub.cs = {api:{getPreferences:preferences, getPreferenceId:function () { return state ? state.id : ''; }, isConsentGiven:function () { var p=current();return !!state&&p[3]&&p[4]&&p[5]; }, setPreferences:api.setPreferences, acceptAll:api.acceptAll, rejectAll:api.rejectAll, showPreferences:api.showPreferences, openPreferences:api.showPreferences}};
    // Keep the legacy read-only USP interface current while the larger GPP codec
    // loads asynchronously. No visitor identifier is exposed through either API.
    w.__uspapi = function (command, version, callback) {
        if (typeof callback !== 'function') return;
        if (command === 'getUSPData' && version === 1) callback({version:1,uspString:'1Y'+(privacy().s?'N':'Y')+'-'},true);
        else callback(null,false);
    };
    function uspLocator() {
        if (w.frames && w.frames.__uspapiLocator) return;
        var frame=d.createElement('iframe');frame.name='__uspapiLocator';frame.style.display='none';d.body.appendChild(frame);
    }
    if (d.body) uspLocator(); else d.addEventListener('DOMContentLoaded',uspLocator,{once:true});
    w.addEventListener('message', function (event) {
        var value=event.data, wasString=typeof value==='string';
        if(wasString){if(value.length>4096)return;try{value=JSON.parse(value);}catch(e){return;}}
        var call=value&&value.__uspapiCall;
        if(!call||!event.source||typeof event.source.postMessage!=='function'||!(typeof call.callId==='string'&&call.callId.length<=128||Number.isSafeInteger(call.callId)))return;
        w.__uspapi(call.command,call.version,function(data,success){var result={__uspapiReturn:{returnValue:data,success:success,callId:call.callId}};event.source.postMessage(wasString?JSON.stringify(result):result,event.origin==='null'?'*':event.origin);});
    });
    notify('initial');
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', activate, {once:true}); else activate();
    // Narrow observer: only already-inert, explicitly classified integrations are activated.
    var observer = new MutationObserver(function (entries) { if (entries.some(function (e) { return Array.from(e.addedNodes).some(function (n) { return n.nodeType === 1 && (n.matches?.('script[type="text/plain"][data-iub-purposes],script[type="text/plain"][data-ktk-purpose],iframe[data-ktk-purpose]') || n.querySelector?.('script[type="text/plain"][data-iub-purposes],script[type="text/plain"][data-ktk-purpose],iframe[data-ktk-purpose]')); }); })) activate(); });
    observer.observe(d.documentElement, {childList:true,subtree:true});
    w.addEventListener('focus', function () { state = read(); notify('external'); });
})(window, document);
