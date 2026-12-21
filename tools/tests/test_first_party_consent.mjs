import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID,randomFillSync} from 'node:crypto';
import vm from 'node:vm';
import test from 'node:test';
const script=readFileSync(new URL('../../staging/wp-content/mu-plugins/ktk-consent-assets/consent.js',import.meta.url),'utf8');
const now=Date.parse('2026-12-01T18:00:00Z');
const purposes={1:true,3:true,4:true,5:true};
const stored=(overrides={})=>({v:1,policy:42008139,policyUpdated:1765027191,at:now,id:randomUUID(),purposes:{...purposes},uspr:{s:true,sh:true,adv:true},gpc:false,...overrides});
const encoded=(name,value)=>name+'='+encodeURIComponent(JSON.stringify(value));
function browser({cookie='',storage='ok',location={protocol:'https:',hostname:'krawlthroughkrakow.com',pathname:'/staging/'},config={policy:42008139,policyUpdated:1765027191,path:'/staging/'}}={}){
 let raw=cookie;const writes=[],events=[],handlers=new Map();
 const document={readyState:'complete',documentElement:{},querySelectorAll:()=>[],addEventListener(){}};
 Object.defineProperty(document,'cookie',{get(){if(storage==='throw')throw Error('Storage disabled');return raw;},set(value){writes.push(value);if(storage==='throw')throw Error('Storage disabled');if(storage==='blocked')return;const entry=value.split(';')[0],name=entry.slice(0,entry.indexOf('='));raw=raw.split(';').map(s=>s.trim()).filter(s=>!s.startsWith(name+'=')&&s).concat(entry).join('; ');}});
 const window={location,crypto:{randomUUID,getRandomValues:array=>randomFillSync(array)},navigator:{globalPrivacyControl:false},KTK_CONSENT_CONFIG:config,addEventListener(name,fn){handlers.set(name,fn);},dispatchEvent(event){events.push(event);handlers.get(event.type)?.(event);}};
 class FixedDate extends Date {static now(){return now;}}
 const context=vm.createContext({window,document,Date:FixedDate,Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},MutationObserver:class{observe(){}},WeakSet});
 vm.runInContext(script,context);
 return {window,document,api:window.KTKConsent,writes,events,rerun(){vm.runInContext(script,context);},setCookie(value){raw=value;},focus(){handlers.get('focus')?.();}};
}
test('Fresh visitors deny optional purposes and default all seven Google signals before an event',()=>{
 const b=browser();assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);assert.equal(b.api.hasDecision(),false);
 assert.deepEqual(JSON.parse(JSON.stringify(b.api.getPreferences().purposes)),{1:true,3:false,4:false,5:false});
 const command=b.window.dataLayer[0];assert.equal(command[0],'consent');assert.equal(command[1],'default');assert(Object.values(command[2]).every(value=>value==='denied'));assert.equal(b.writes.length,0);
});
test('Grants persist only in a Secure, host-only staging cookie and do not mutate a legacy cookie',()=>{
 const b=browser();b.api.acceptAll();assert.equal(b.window.KTK_ANALYTICS_CONSENT,true);assert(b.writes.some(w=>w.startsWith('ktk_consent_staging_v1=')));
 for(const write of b.writes){assert.match(write,/; Path=\/staging\/; Max-Age=31536000; SameSite=Lax; Secure$/);assert(!write.includes('Domain='));assert(!write.startsWith('_iub'));}
 const returning=browser({cookie:b.document.cookie});assert.equal(returning.window.dataLayer[0][2].analytics_storage,'granted');assert.equal(returning.api.hasDecision(),true);
});
test('Previous notice preserves cookie choices without granting confirmation offers',()=>{
 const previous='48fb447b3fa5519be972f34921eb13d8f728c57e8944103281ddaeda4aac707d';
 const config={policy:42008139,policyUpdated:1765027191,path:'/staging/',noticeHash:previous};
 const initial=browser({config});initial.api.acceptAll();
 const revisited=browser({config:{...config,noticeHash:'1c99b10896620e99e6d1557d0a28dfe682b181c9b7dab1442d455c34264c2d27'},cookie:initial.document.cookie});
 assert.equal(revisited.api.hasDecision(),true);
 assert.equal(revisited.api.getReceipt().noticeHash,previous);
 assert.equal(revisited.api.getPreferences().purposes[5],true);
 assert.equal(Object.hasOwn(revisited.api.getReceipt(),'confirmationPicks'),false);
 assert.equal(revisited.writes.length,0);
});
test('Withdrawal takes effect synchronously, including advertising and the booking permission',()=>{
 const b=browser();b.api.acceptAll();b.api.rejectAll();assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);assert.equal(b.api.getPreferences().purposes[5],false);
 const latest=b.window.dataLayer.at(-1);assert.equal(latest[1],'update');assert(Object.values(latest[2]).every(value=>value==='denied'));
});
for(const [name,value] of Object.entries({expired:stored({at:now-31536000001}),future:stored({at:now+60001}),oldPolicy:stored({policyUpdated:1765027190}),otherPolicy:stored({policy:12}),otherVersion:stored({v:2}),invalidId:stored({id:'invalid'}),missingPurpose:stored({purposes:{1:true,4:true,5:true}}),stringGrant:stored({purposes:{1:true,3:false,4:'true',5:false}}),unexpectedPurpose:stored({purposes:{...purposes,2:true}}),necessaryDisabled:stored({purposes:{...purposes,1:false}})})){
 test(name+' fails closed even when an older Iubenda grant exists',()=>{
  const legacy={timestamp:new Date(now).toISOString(),purposes};const b=browser({cookie:encoded('ktk_consent_staging_v1',value)+'; '+encoded('_iub_cs-s4338574',legacy)});assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);assert.equal(b.api.hasDecision(),false);
 });
}
test('Corrupt and ambiguous own cookies cannot fall back to an old grant',()=>{
 for(const raw of ['ktk_consent_staging_v1=%bad','ktk_consent_staging_v1=false',encoded('ktk_consent_staging_v1',stored())+'; '+encoded('ktk_consent_staging_v1',stored())]){
  const b=browser({cookie:raw+'; '+encoded('_iub_cs-s4338574',{timestamp:new Date(now).toISOString(),purposes})});assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);
 }
});
test('A complete current Iubenda decision is respected without copying production cookie values',()=>{
 const b=browser({cookie:encoded('_iub_cs-s4338574',{timestamp:new Date(now).toISOString(),purposes})});assert.equal(b.window.KTK_ANALYTICS_CONSENT,true);assert.equal(b.api.hasDecision(),true);assert.equal(b.writes.length,0);
});
test('Blocked writes and blocked reads deny optional work and report an honest storage failure',()=>{
 for(const storage of ['blocked','throw']){const b=browser({storage});assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);assert.throws(()=>b.api.acceptAll(),/could not save/);assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);assert.equal(b.api.getPreferences().purposes[5],false);}
 const b=browser({cookie:encoded('ktk_consent_staging_v1',stored()),storage:'blocked'});assert.equal(b.window.KTK_ANALYTICS_CONSENT,true);assert.throws(()=>b.api.rejectAll(),/could not save/);assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);
});
test('Malformed API choices do not create or widen consent',()=>{
 const b=browser();for(const value of [null,{}, {purposes:{4:true}}, {purposes:{1:true,3:false,4:1,5:false}}, {purposes:{...purposes,unexpected:true}}])assert.throws(()=>b.api.setPreferences(value));assert.equal(b.writes.length,0);assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);
});
test('Purpose selection maps experience, measurement and marketing independently',()=>{
 for(const id of [3,4,5]){const b=browser(),p={1:true,3:false,4:false,5:false};p[id]=true;b.api.setPreferences({purposes:p});const signals=b.window.dataLayer.at(-1)[2];assert.equal(signals.analytics_storage,id===4?'granted':'denied');assert.equal(signals.ad_storage,id===5?'granted':'denied');assert.equal(signals.personalization_storage,id===3?'granted':'denied');}
});

test('The legacy global consent getter means full consent; measurement-only permission stays independent',()=>{
 const b=browser(),legacy=b.window._iub.cs.api;assert.equal(legacy.isConsentGiven(),false);assert.equal(Object.hasOwn(legacy.getPreferences(),'consent'),false);
 for(const id of [3,4,5]){const p={1:true,3:false,4:false,5:false};p[id]=true;b.api.setPreferences({purposes:p});assert.equal(legacy.isConsentGiven(),false);assert.equal(b.window.KTK_ANALYTICS_CONSENT,id===4);}
 b.api.acceptAll();assert.equal(legacy.isConsentGiven(),true);b.api.rejectAll();assert.equal(legacy.isConsentGiven(),false);
});
test('Returned objects cannot mutate the decision, duplicate embeds add no commands, and one failed listener cannot block withdrawal',()=>{
 const b=browser();b.api.acceptAll();b.api.getPreferences().purposes[4]=false;assert.equal(b.api.getPreferences().purposes[4],true);const count=b.window.dataLayer.length;b.rerun();assert.equal(b.window.dataLayer.length,count);let seen=false;b.api.onChange(()=>{throw Error('Integration failure');});b.api.onChange(()=>{seen=true;});b.api.rejectAll();assert.equal(seen,true);assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);
});
test('Another tab withdrawal is reflected on focus and an expired decision cannot retain the old analytics permission',()=>{
 const b=browser({cookie:encoded('ktk_consent_staging_v1',stored())});b.setCookie(encoded('ktk_consent_staging_v1',stored({purposes:{1:true,3:false,4:false,5:false}})));b.focus();assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);b.setCookie('');b.focus();assert.equal(b.api.hasDecision(),false);
});
test('Production, another host, HTTP and another path are inert',()=>{
 for(const location of [{protocol:'https:',hostname:'krawlthroughkrakow.com',pathname:'/'},{protocol:'https:',hostname:'evil.test',pathname:'/staging/'},{protocol:'http:',hostname:'krawlthroughkrakow.com',pathname:'/staging/'},{protocol:'https:',hostname:'krawlthroughkrakow.com',pathname:'/staging-other/'}]){const b=browser({location});assert.equal(b.api,undefined);assert.equal(b.window.dataLayer,undefined);assert.equal(b.writes.length,0);}
});
test('US sale/sharing/advertising choices and Global Privacy Control preserve their independent Google mappings',()=>{
 const b=browser();b.api.acceptAll();
 for(const [key,signals]of [['s',['denied','denied','granted']],['sh',['granted','denied','denied']],['adv',['granted','denied','denied']]]){const u={s:true,sh:true,adv:true};u[key]=false;b.api.setPreferences({purposes,uspr:u});const g=b.window.dataLayer.at(-1)[2];assert.deepEqual([g.analytics_storage,g.ad_storage,g.ad_personalization],signals);}
 b.window.navigator.globalPrivacyControl=true;b.focus();const g=b.window.dataLayer.at(-1)[2];assert.equal(g.analytics_storage,'denied');assert.equal(g.ad_storage,'denied');assert.equal(g.personalization_storage,'granted');assert.equal(b.window.KTK_ANALYTICS_CONSENT,true,'Existing first-party booking permission remains purpose 4');
});
test('Removing or expiring a prior grant also sends Google a denied update',()=>{
 const b=browser({cookie:encoded('ktk_consent_staging_v1',stored())});b.setCookie('');b.focus();assert.equal(b.window.dataLayer.at(-1)[1],'update');assert.equal(b.window.dataLayer.at(-1)[2].ad_storage,'denied');
});
test('Deleting a first-party decision cannot resurrect an older legacy grant after an explicit first-party choice',()=>{
 const b=browser({cookie:'ktk_consent_staging_choice_v1=1; '+encoded('_iub_cs-s4338574',{timestamp:new Date(now).toISOString(),purposes})});assert.equal(b.window.KTK_ANALYTICS_CONSENT,false);assert.equal(b.api.hasDecision(),false);
});
test('Caller-owned privacy objects cannot alter a stored choice after saving',()=>{
 const b=browser(),u={s:false,sh:true,adv:true};b.api.setPreferences({purposes,uspr:u});u.s=true;assert.equal(b.api.getPreferences().uspr.s,false);
});

test('Withdrawal during the Meta download precedes initialization and preserves non-consent commands',()=>{
 const b=browser(),init=['init','1018986598176189',{}],event=['track','PageView',[]],queue=[['consent','grant'],init,event];
 const pixel=function(){pixel.queue.push(arguments);};pixel.queue=queue;b.window.fbq=pixel;
 b.api.rejectAll();assert.equal(pixel.queue,queue);assert.equal(queue.length,3);assert.deepEqual(Array.from(queue[0]),['consent','revoke']);assert.equal(queue[1],init);assert.equal(queue[2],event);
 // The real SDK stops replay at a revoke: no initialization or event may precede it.
 const executed=[];while(queue.length){const command=queue.shift();executed.push(Array.from(command));if(command[0]==='consent'&&command[1]==='revoke')break;}
 assert.deepEqual(executed,[['consent','revoke']]);assert.equal(queue[0],init);assert.equal(queue[1],event);
});

test('The latest pre-SDK grant removes stale consent entries without changing event identity or order',()=>{
 const b=browser(),init=['init','1018986598176189'],event=['track','PageView',{eventID:'synthetic'}],pixel=function(){pixel.queue.push(arguments);};pixel.queue=[['consent','revoke'],init,['consent','grant'],event];b.window.fbq=pixel;
 b.api.acceptAll();b.api.rejectAll();b.api.acceptAll();assert.equal(pixel.queue.length,3);assert.deepEqual(Array.from(pixel.queue[0]),['consent','grant']);assert.equal(pixel.queue[1],init);assert.equal(pixel.queue[2],event);
});

test('US opt-outs and GPC also overtake pending Meta initialization',()=>{
 for(const privacy of ['s','sh','adv','gpc']){const b=browser(),init=['init','1018986598176189'],pixel=function(){pixel.queue.push(arguments);};pixel.queue=[init];b.window.fbq=pixel;const uspr={s:true,sh:true,adv:true};if(privacy==='gpc')b.window.navigator.globalPrivacyControl=true;else uspr[privacy]=false;b.api.setPreferences({purposes,uspr});assert.deepEqual(Array.from(pixel.queue[0]),['consent','revoke']);assert.equal(pixel.queue[1],init);}
});

test('An initialized Meta SDK receives its normal consent API calls without queue surgery',()=>{
 const b=browser(),pending=[['track','PageView']],calls=[],pixel=function(){calls.push(Array.from(arguments));};pixel.callMethod=function(){};pixel.queue=pending;b.window.fbq=pixel;
 b.api.acceptAll();b.api.rejectAll();assert.deepEqual(calls,[['consent','grant'],['consent','revoke']]);assert.equal(pixel.queue,pending);assert.deepEqual(pending,[['track','PageView']]);
});
test('Browsers without randomUUID can still store an unpredictable, valid v4 decision ID',()=>{
 const b=browser();delete b.window.crypto.randomUUID;b.api.acceptAll();assert.match(b.api.getPreferences().id,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);assert.equal(b.window.KTK_ANALYTICS_CONSENT,true);
});
