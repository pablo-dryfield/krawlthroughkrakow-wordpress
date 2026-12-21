/* Decision receipts are asynchronous first-party records, never conversion events. */
(function (w) {
    'use strict';
    var api=w.KTKConsent, config=w.KTK_CONSENT_CONFIG;
    if (!api || !config || w.__ktkConsentReceipts) return;
    w.__ktkConsentReceipts=true;
    var KEY='ktk_consent_staging_receipts_v1', queue=[], busy=false, attempts=0, timer=null, storageLocked=false;
    function valid(r) { return r && typeof r.id==='string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.id) && Number.isSafeInteger(r.at) && r.revision===1 && r.policy===config.policy && r.policyUpdated===config.policyUpdated && (r.noticeHash===config.noticeHash || (config.noticeHash==='1c99b10896620e99e6d1557d0a28dfe682b181c9b7dab1442d455c34264c2d27' && r.noticeHash==='48fb447b3fa5519be972f34921eb13d8f728c57e8944103281ddaeda4aac707d')) && r.purposes && Object.keys(r.purposes).length===4 && r.purposes[1]===true && [3,4,5].every(function(id){return typeof r.purposes[id]==='boolean';}) && r.uspr && Object.keys(r.uspr).length===3 && ['s','sh','adv'].every(function(key){return typeof r.uspr[key]==='boolean'&&(!r.gpc||r.uspr[key]===false);}) && typeof r.gpc==='boolean' && Object.keys(r).length===9 && Object.keys(r).every(function(k){return ['id','at','revision','policy','policyUpdated','noticeHash','purposes','uspr','gpc'].includes(k);}); }
    try { var saved=JSON.parse(w.localStorage.getItem(KEY)||'[]');if(Array.isArray(saved)&&saved.length<=16&&saved.every(valid))queue=saved;else storageLocked=true; } catch(e) { storageLocked=true; }
    // Unknown or earlier records are retained verbatim; never truncate or overwrite them.
    function persist() { if(storageLocked)return;try { w.localStorage.setItem(KEY,JSON.stringify(queue)); } catch(e) { storageLocked=true; } }
    function status(error) { w.KTKConsentReceiptStatus=Object.freeze({pending:queue.length,error:error||(storageLocked?'local_queue_unavailable':null)}); }
    function acknowledged(id) { return String(w.document.cookie||'').split(';').map(function(v){return v.trim();}).includes('ktk_consent_staging_receipt_v1='+id); }
    function restoreCurrent() { var receipt=api.getReceipt();if(valid(receipt)&&!acknowledged(receipt.id)&&!queue.some(function(r){return r.id===receipt.id;})&&queue.length<16){queue.push(receipt);persist();} }
    async function send() {
        if (busy || !queue.length || attempts>=3) return;
        busy=true;var next=queue[0];attempts++;
        var controller=new AbortController(),deadline=w.setTimeout(function(){controller.abort();},5000);
        try {
            var response=await w.fetch('/staging/wp-admin/admin-ajax.php?action=ktk_consent_receipt',{method:'POST',credentials:'omit',cache:'no-store',keepalive:true,signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});
            var body=await response.json();
            if (!response.ok || body.ok!==true || body.id!==next.id) throw new Error('receipt_unconfirmed');
            queue=queue.filter(function(r){return r.id!==next.id;});
            w.document.cookie='ktk_consent_staging_receipt_v1='+next.id+'; Path=/staging/; Max-Age=31536000; SameSite=Lax; Secure';
            persist();attempts=0;restoreCurrent();status();
        } catch(e) { status('delivery_pending'); }
        finally { w.clearTimeout(deadline);busy=false;if(queue.length&&attempts<3){timer=w.setTimeout(send,attempts?1000*Math.pow(2,attempts):0);} }
    }
    api.onChange(function (change) {
        if(change.reason!=='decision')return;
        var receipt=api.getReceipt();
        if(!valid(receipt)){status('invalid_receipt');return;}
        if(queue.length>=16){status('queue_full');return;}
        queue.push(receipt);persist();status();attempts=0;w.clearTimeout(timer);timer=w.setTimeout(send,0);
    });
    w.addEventListener('online',function(){attempts=0;send();});
    restoreCurrent();status();if(queue.length)timer=w.setTimeout(send,0);
})(window);
