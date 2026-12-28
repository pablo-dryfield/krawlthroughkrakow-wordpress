/* Gallery metadata comes from OmniLodge; Instagram media requires the existing Experience choice. */
(function (w, d) {
    'use strict';
    var root=d.getElementById('ktk-social-gallery'),api=w.KTKConsent;
    if(!root||!api||root.dataset.started) return;
    root.dataset.started='1';
    var endpoint='https://omni-lodge.com/api/public/social-feeds/krawl-through-krakow';
    var grid=root.querySelector('[data-gallery-grid]'),enable=root.querySelector('[data-gallery-enable]'),more=root.querySelector('[data-gallery-more]'),status=root.querySelector('[data-gallery-status]'),notice=root.querySelector('[data-gallery-notice]'),dialog=root.querySelector('dialog');
    var original=root.parentElement.querySelector('.et_pb_gallery_0'),cursor=null,controller=null,busy=false,loaded=false,generation=0,ids=new Set(),lastFocus=null;
    if(original)original.classList.add('ktk-gallery-fallback');
    function permitted(){try{return api.getPreferences().purposes[3]===true;}catch(_){return false;}}
    function instagram(value){try{var u=new URL(value);return u.protocol==='https:'&&u.hostname==='www.instagram.com'&&/^\/(?:p|reel|tv)\/[A-Za-z0-9_-]+\/$/.test(u.pathname)&&!u.username&&!u.password?u.href:null;}catch(_){return null;}}
    function image(value){try{var u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(/(^|\.)cdninstagram\.com$/.test(u.hostname)||/(^|\.)fbcdn\.net$/.test(u.hostname))?u.href:null;}catch(_){return null;}}
    function clearMedia(){var img=dialog.querySelector('img'),video=dialog.querySelector('video'),embed=dialog.querySelector('[data-gallery-embed]');img.removeAttribute('src');img.hidden=true;video.pause();video.removeAttribute('src');video.load();video.hidden=true;embed.replaceChildren();embed.hidden=true;}
    function close(){if(dialog.open)dialog.close();clearMedia();if(lastFocus&&d.contains(lastFocus))lastFocus.focus();}
    root.querySelector('[data-gallery-close]').addEventListener('click',close);
    dialog.addEventListener('cancel',function(e){e.preventDefault();close();});
    dialog.addEventListener('click',function(e){if(e.target===dialog)close();});
    function add(item,display){
        var link=instagram(item.permalink),src=image(item.kind==='reel'?item.thumbnailUrl:(item.mediaUrl||item.children?.[0]?.mediaUrl));
        if(!link||ids.has(item.id)||!['photo','reel','carousel'].includes(item.kind))return;
        ids.add(item.id);var card=d.createElement('figure'),anchor=d.createElement('a');anchor.href=link;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.setAttribute('aria-label',(item.kind==='reel'?'Watch Reel':'View photo')+' on Instagram');
        if(src){var img=d.createElement('img');img.src=src;img.alt=String(item.altText||'Krawl Through Krakow night out');img.loading='lazy';img.decoding='async';img.width=500;img.height=500;img.addEventListener('error',function(){img.remove();anchor.textContent='View on Instagram ↗';},{once:true});anchor.append(img);}
        else anchor.textContent='View on Instagram ↗';
        if(item.kind!=='photo'){var badge=d.createElement('span');badge.className='ktk-gallery-kind';badge.textContent=item.kind==='reel'?'▶ Reel':'▣ Photos';anchor.append(badge);}
        var action=item.action||display.imageAction;
        if((item.kind!=='reel'&&action==='lightbox'&&src)||(item.kind==='reel'&&['video','embed'].includes(action)))anchor.addEventListener('click',function(e){if(!permitted()||typeof dialog.showModal!=='function')return;e.preventDefault();lastFocus=anchor;clearMedia();
            if(item.kind==='reel'&&action==='video'){var video=dialog.querySelector('video'),videoUrl=image(item.mediaUrl);if(!videoUrl){w.open(link,'_blank','noopener,noreferrer');return;}video.src=videoUrl;video.hidden=false;}
            else if(item.kind==='reel'){var frame=d.createElement('iframe'),embed=dialog.querySelector('[data-gallery-embed]');frame.title='Instagram Reel';frame.src=link+'embed/';frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups');embed.append(frame);embed.hidden=false;}
            else{var img=dialog.querySelector('img');img.src=src;img.hidden=false;img.alt=String(item.altText||'Krawl Through Krakow night out');}
            dialog.querySelector('a').href=link;dialog.showModal();});
        card.append(anchor);if(display.showCaptions&&item.caption){var caption=d.createElement('figcaption');caption.textContent=String(item.caption).slice(0,240);card.append(caption);}if(display.showDates&&item.publishedAt){var date=d.createElement('figcaption');date.textContent=new Date(item.publishedAt).toLocaleDateString();card.append(date);}grid.append(card);
    }
    async function load(restart){
        if(busy||!permitted())return;busy=true;more.disabled=true;enable.disabled=true;status.textContent='Loading photos…';
        var current=++generation;controller=new AbortController();var next=restart?null:cursor;
        try{
            var u=new URL(endpoint);if(next)u.searchParams.set('cursor',next);
            var r=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
            if(r.status===409&&next){cursor=null;loaded=false;status.textContent='The gallery has been updated. Load the latest photos.';enable.hidden=false;enable.textContent='Refresh Gallery';more.hidden=true;return;}
            if(!r.ok)throw new Error('unavailable');var data=await r.json();
            if(!permitted()||current!==generation)return;
            if(data.schemaVersion!==1||!Array.isArray(data.items)||data.items.length>100)throw new Error('invalid');
            if(restart){grid.replaceChildren();ids.clear();}var display=data.display||{};
            [['--gallery-columns',display.columns?.mobile],['--gallery-tablet-columns',display.columns?.tablet],['--gallery-desktop-columns',display.columns?.desktop]].forEach(function(pair){var n=Number(pair[1]);if(Number.isInteger(n)&&n>=1&&n<=8)root.style.setProperty(pair[0],n);});
            root.style.setProperty('--gallery-ratio',display.aspectRatio==='portrait'?'4/5':display.aspectRatio==='original'?'auto':'1');
            root.classList.toggle('ktk-gallery-original',display.aspectRatio==='original');
            data.items.forEach(function(item){add(item,display);});cursor=typeof data.nextCursor==='string'?data.nextCursor:null;loaded=true;grid.hidden=false;enable.hidden=true;notice.hidden=true;more.hidden=!cursor;status.textContent=ids.size?'':'More photos are coming soon.';if(original)original.hidden=ids.size>0;
        }catch(e){if(current!==generation)return;if(e.name!=='AbortError'){status.textContent='The live gallery is temporarily unavailable. Browse our photos below or visit Instagram.';enable.hidden=false;enable.textContent='Try Again';}}
        finally{if(current===generation){busy=false;more.disabled=false;enable.disabled=false;}}
    }
    function sync(){enable.hidden=permitted();if(!permitted()){generation++;if(controller)controller.abort();controller=null;busy=false;loaded=false;cursor=null;ids.clear();grid.replaceChildren();grid.hidden=true;more.hidden=true;enable.hidden=false;enable.disabled=false;notice.hidden=false;status.textContent='';if(original)original.hidden=false;close();}else if(!loaded&&!busy)load(true);}
    enable.addEventListener('click',function(){if(!permitted()){var current=api.getPreferences();api.setPreferences({purposes:Object.assign({},current.purposes,{3:true}),uspr:current.uspr});}else load(true);});
    more.addEventListener('click',function(){load(false);});api.onChange(sync);sync();
})(window,document);
