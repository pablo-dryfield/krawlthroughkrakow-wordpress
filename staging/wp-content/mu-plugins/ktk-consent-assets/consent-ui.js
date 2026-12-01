(function (w, d) {
    'use strict';
    var api = w.KTKConsent;
    var host = d.querySelector('#ktk-consent');
    if (!api || !host || host.dataset.ready) return;
    host.dataset.ready = 'true';
    var banner = host.querySelector('.ktk-consent-banner'), reopen=host.querySelector('.ktk-consent-reopen'), dialog = host.querySelector('dialog'), error = host.querySelector('.ktk-consent-error'), returnFocus = null;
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
        if (action === 'accept') decide(api.acceptAll);
        if (action === 'reject') decide(api.rejectAll);
        if (action === 'save') decide(function () { var purposes={1:true},uspr={};[3,4,5].forEach(function(id){purposes[id]=dialog.querySelector('[name="purpose'+id+'"]').checked;});['s','sh','adv'].forEach(function(key){uspr[key]=!dialog.querySelector('[name="us-'+key+'"]').checked;});api.setPreferences({purposes:purposes,uspr:uspr}); });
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
    w.addEventListener('ktk:consent-open', open); api.onChange(update); update(); host.hidden = false;
})(window, document);
