(function (w, d) {
    'use strict';
    var api = w.KTKConsent;
    var host = d.querySelector('#ktk-consent');
    if (!api || !host || host.dataset.ready) return;
    host.dataset.ready = 'true';
    // This one-message request is separate from the long-lived ad, embed and
    // measurement choices. Never put contact details or a cookie receipt ID in it.
    var offerInput = host.querySelector('[name="confirmationPicks"]');
    var offerKey = 'ktk_confirmation_picks:' + w.KTK_CONSENT_CONFIG.path;
    var offerVersion = 'ktk-confirmation-picks-v1';
    var blocked = false;
    function discardOffer() {
        blocked = true;
        try { w.sessionStorage.removeItem(offerKey); } catch (e) { /* Unavailable storage cannot grant an offer. */ }
        if (offerInput) offerInput.checked = false;
    }
    function readOffer() {
        if (!offerInput || blocked || !api.getReceipt()) return null;
        try {
            var value = JSON.parse(w.sessionStorage.getItem(offerKey) || 'null');
            if (!value) return null;
            var age = Date.now() - value.decidedAt;
            if (value.version !== offerVersion || !Number.isSafeInteger(value.decidedAt) || age < 0 || age > 1800000 ||
                !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value.choiceId) ||
                !['custom-email', 'all-with-email'].includes(value.source)) {
                discardOffer();
                return null;
            }
            return {version:offerVersion, choiceId:value.choiceId, decidedAt:value.decidedAt, source:value.source};
        } catch (e) { discardOffer(); return null; }
    }
    function chooseOffer(source) {
        discardOffer();
        if (source && offerInput && api.getReceipt()) {
            try {
                var choice = {version:offerVersion, choiceId:w.crypto.randomUUID(), decidedAt:Date.now(), source:source};
                w.sessionStorage.setItem(offerKey, JSON.stringify(choice));
                blocked = false;
            } catch (e) { discardOffer(); }
        }
        var enabled = !!readOffer();
        w.dispatchEvent(new CustomEvent('ktk:confirmation-picks-change', {detail:{enabled:enabled}}));
        if (source && !enabled) throw new Error('Your cookie choices were saved. This browser could not save your email request. You can still book.');
    }
    w.KTKConfirmationPicks = Object.freeze({
        read:readOffer,
        consume:function (id) {
            var choice = readOffer();
            if (choice && choice.choiceId === id) discardOffer();
        }
    });
    var banner = host.querySelector('.ktk-consent-banner'), reopen=host.querySelector('.ktk-consent-reopen'), dialog = host.querySelector('dialog'), error = host.querySelector('.ktk-consent-error'), returnFocus = null;
    var cookieIcon = d.createElementNS('http://www.w3.org/2000/svg', 'svg');
    cookieIcon.setAttribute('viewBox', '0 0 24 24');
    cookieIcon.setAttribute('aria-hidden', 'true');
    cookieIcon.setAttribute('focusable', 'false');
    cookieIcon.innerHTML = '<path fill="currentColor" stroke="#003d1f" stroke-width="1.5" stroke-linejoin="round" d="M21 12a9 9 0 1 1-9-9 5 5 0 0 0 5 5 5 5 0 0 0 4 4Z"/><g fill="#003d1f"><circle cx="8" cy="8" r="1.2"/><circle cx="7" cy="14" r="1.3"/><circle cx="13" cy="16" r="1.2"/><circle cx="12" cy="11" r="1"/></g>';
    reopen.textContent = ''; reopen.appendChild(cookieIcon); reopen.title = 'Cookie settings'; reopen.classList.add('ktk-consent-icon');
    var nativeDialog = typeof dialog.showModal === 'function', backdrop=d.createElement('div'), hiddenSiblings=[];
    backdrop.className='ktk-consent-backdrop';backdrop.hidden=true;host.appendChild(backdrop);
    if(!nativeDialog){dialog.classList.add('ktk-consent-fallback');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');}
    function update() { banner.hidden = api.hasDecision();reopen.hidden=!banner.hidden;w.KTKGPP?.display(!banner.hidden || dialog.open); }
    function close() {
        if(nativeDialog)dialog.close();else{dialog.removeAttribute('open');dialog.open=false;backdrop.hidden=true;hiddenSiblings.forEach(function(value){if(value[1]===null)value[0].removeAttribute('aria-hidden');else value[0].setAttribute('aria-hidden',value[1]);});hiddenSiblings=[];}
        update();var target=returnFocus&&returnFocus.isConnected&&returnFocus.getClientRects().length?returnFocus:reopen;if(!target.hidden)target.focus({preventScroll:true});
    }
    function open() {
        if (dialog.open) return;
        returnFocus = d.activeElement;
        var preferences = api.getPreferences(), p = preferences.purposes;
        if (offerInput) offerInput.checked = !!readOffer();
        [3,4,5].forEach(function (id) { dialog.querySelector('[name="purpose'+id+'"]').checked = p[id]; });
        ['s','sh','adv'].forEach(function (key) { var input=dialog.querySelector('[name="us-'+key+'"]');input.checked=!preferences.uspr[key];input.disabled=preferences.gpc; });
        dialog.querySelector('.ktk-consent-gpc').hidden = !preferences.gpc;
        error.hidden = true;
        if(nativeDialog)dialog.showModal();else{dialog.open=true;dialog.setAttribute('open','');backdrop.hidden=false;}
        update();dialog.querySelector('input:not(:disabled)').focus();
        if(!nativeDialog)Array.from(d.body.children).concat(Array.from(host.children)).forEach(function(node){if(node===host||node===dialog||node===backdrop)return;hiddenSiblings.push([node,node.getAttribute('aria-hidden')]);node.setAttribute('aria-hidden','true');});
    }
    function decide(fn) { try { fn(); error.hidden = true; update(); if (dialog.open) close(); } catch (e) { if (!dialog.open) open(); error.textContent = e.message; error.hidden = false; } }
    host.addEventListener('click', function (event) {
        var button = event.target.closest('button[data-action]'); if (!button) return;
        var action = button.dataset.action;
        if (action === 'preferences') open();
        if (action === 'close') close();
        if (action === 'reject') decide(function () { chooseOffer(null); api.rejectAll(); });
        if (action === 'accept') decide(function () {
            api.acceptAll();
            // Only a new, explicit click on the combined offer button qualifies.
            if (event.isTrusted && button.dataset.emailChoice === offerVersion && offerInput) chooseOffer('all-with-email');
        });
        if (action === 'save') decide(function () {
            var purposes = {1:true}, uspr = {}, requested = offerInput && offerInput.checked;
            [3,4,5].forEach(function(id){purposes[id]=dialog.querySelector('[name="purpose'+id+'"]').checked;});
            ['s','sh','adv'].forEach(function(key){uspr[key]=!dialog.querySelector('[name="us-'+key+'"]').checked;});
            if (!requested) chooseOffer(null);
            api.setPreferences({purposes:purposes,uspr:uspr});
            if (event.isTrusted && requested && !readOffer()) chooseOffer('custom-email');
        });
    });
    dialog.addEventListener('cancel', function (event) { event.preventDefault(); close(); });
    d.addEventListener('keydown',function(event){
        if(!dialog.open)return;
        if(event.key==='Escape'&&!nativeDialog){event.preventDefault();close();return;}
        if(event.key!=='Tab')return;
        var controls=Array.from(dialog.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]')).filter(function(node){return node.getClientRects().length>0;});
        if(!controls.length)return;var first=controls[0],last=controls[controls.length-1];
        if(event.shiftKey&&d.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&d.activeElement===last){event.preventDefault();first.focus();}
    });
    d.addEventListener('focusin',function(event){if(!nativeDialog&&dialog.open&&!dialog.contains(event.target))dialog.querySelector('input:not(:disabled)').focus();});
    d.addEventListener('click', function (event) { var link = event.target.closest('a.iubenda-cs-preferences-link,[data-ktk-consent-settings]'); if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; event.preventDefault(); open(); });
    w.addEventListener('ktk:consent-open', open);
    api.onChange(function (change) {
        if (change.reason === 'storage-error') chooseOffer(null);
        update();
    });
    update(); host.hidden = false;
})(window, document);
