import test from 'node:test';
import assert from 'node:assert/strict';
import {NYE_LAB_TARGETS as urls,nyeLabClassification as classify,assessNyeLab} from '../nye-lab-policy.mjs';
test('only fixed staging navigation targets are accepted',()=>{
 assert.throws(()=>classify('https://krawlthroughkrakow.com/','GET','document','https://krawlthroughkrakow.com/'),/Fixed staging/);
 assert.equal(classify(urls.nye,'GET','document',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/','GET','document',urls.nye),'blocked-unknown');
});
test('mutations, collections and unknown dynamic requests are blocked',()=>{
 for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(classify(urls.nye,method,'fetch',urls.nye),'blocked-write');
 for(const type of ['fetch','xhr','ping','eventsource','websocket'])assert.equal(classify('https://krawlthroughkrakow.com/9z78/gs/ccm/collect?test=1','GET',type,urls.nye),'blocked-dynamic');
 assert.equal(classify('https://www.facebook.com/tr/?id=test','GET','image',urls.nye),'blocked-collection');
 assert.equal(classify('https://krawlthroughkrakow.com/wp-json/ktk-storefront/v1/orders/1','GET','fetch',urls.nye),'blocked-dynamic');
});
test('existing SDK and owned static resources remain allowed',()=>{
 assert.equal(classify('https://krawlthroughkrakow.com/9z78/','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/9z78/?fps=fe','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://www.googletagmanager.com/gtag/js?id=AW-test','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/consent.js?v=1','GET','script',urls.nye),'allowed');
 assert.equal(classify('https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1/products/nye-pub-crawl-32','GET','fetch',urls.nye),'allowed-readonly-api');
});
const rows=()=>['mobile','desktop'].flatMap(device=>['home','nye'].flatMap(route=>[1,2,3].map(run=>({device,route,run,score:99,LCP:1000,FCP:500,TBT:50,CLS:0,bytes:500000,benchmark:1900}))));
test('frozen assessment requires every sample and retains failed targets',()=>{
 assert(assessNyeLab(rows()).passed);assert.throws(()=>assessNyeLab(rows().slice(1)),/Three unique/);
 const slower=rows();for(const r of slower)if(r.device==='mobile'&&r.route==='nye')r.LCP=3000;
 const result=assessNyeLab(slower);assert(!result.passed);assert(result.checks.some(c=>c.device==='mobile'&&c.metric==='LCP'&&!c.pass));
 const shifted=rows();for(const r of shifted)if(r.device==='mobile'&&r.route==='nye')r.CLS=.01;
 assert(!assessNyeLab(shifted).passed);
});
