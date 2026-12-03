'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const m = require('../search-console-followup.cjs');

test('Pacific reporting date stays correct across Warsaw midnight and DST', () => {
  assert.equal(m.pacificDate(new Date('2026-12-03T00:15:00+01:00')), '2026-12-02');
  assert.equal(m.pacificDate(new Date('2026-07-01T00:15:00+02:00')), '2026-06-30');
  assert.equal(m.day('2026-12-01', -27), '2026-11-04');
  assert.throws(() => m.day('2026-02-30', 0));
});
test('rejects account writes, foreign inspections, filtered totals and extra request properties', () => {
  for (const op of ['PUT', 'delete', 'submit', 'index', 'settings']) assert.throws(() => m.request(op));
  for (const route of ['/staging/', 'https://other.example/', '/?token=secret']) assert.throws(() => m.request('inspect', route));
  for (const extra of [{dimensions:['query']}, {dimensionFilterGroups:[]}, {rowLimit:25000}, {siteUrl:'sc-domain:other.example'}]) assert.throws(() => m.request('analytics', {...m.analyticsBody('2026-11-01','2026-11-28'), ...extra}));
  assert.throws(() => m.publicUrl('/wp-admin/'));
  assert.throws(() => m.request('children', 'https://other.example/'));
});
test('does not turn absent data into zero or sum grouped rows', () => {
  assert.equal(m.metrics({rows:[]}).available, false);
  assert.throws(() => m.metrics({rows:[{keys:['query'],clicks:1}]}));
  assert.throws(() => m.metrics({rows:[{},{}]}));
});
test('inspection evidence excludes referring links, tracking and arbitrary payload', () => {
  const r=m.inspection({inspectionResult:{indexStatusResult:{googleCanonical:'https://krawlthroughkrakow.com/?email=private#token',referringUrls:['sensitive'],unknown:'private'}}});
  assert.equal(r.googleCanonical,m.PROPERTY); assert.ok(!JSON.stringify(r).includes('private')); assert.ok(!('referringUrls' in r));
  assert.equal(m.canonical('https://user:password@example.com/'),null);
});
test('collects independent aggregate totals, six inspections and seven HEAD controls', async () => {
  const calls=[]; const heads=[];
  const result=await m.collect({now:new Date('2026-12-03T08:00:00Z'), googleRequest:async r=>{
    calls.push(r);
    if(r.url.includes('/sitemaps'))return {data:{sitemap:m.MAPS.map((name,i)=>({path:m.PROPERTY+name,isPending:false,errors:'0',warnings:'0',contents:[{type:'web',submitted:i?'7':'116',indexed:'0'}]}))}};
    if(r.url.includes('urlInspection'))return {data:{inspectionResult:{indexStatusResult:{coverageState:'Submitted and indexed'}}}};
    if(r.data.dimensions)return {data:{rows:[{keys:['2026-11-29']},{keys:['2026-12-01']}]}};
    return {data:{rows:[{clicks:100,impressions:1000,ctr:.1,position:5}]}};
  },head:async route=>{heads.push(route);return {status:route==='/home/'||route==='/apply/'?301:200,contentType:route.endsWith('.xml')?'text/xml':'text/html',location:route==='/home/'?m.PROPERTY:route==='/apply/'?m.PROPERTY+'pub-crawl-jobs/':null};}});
  assert.equal(result.configurationChecksPass,true); assert.equal(result.latestReturnedFinalDate,'2026-12-01'); assert.equal(result.performance.afterDeliveryDataAvailable,false);
  assert.deepEqual([result.performance.current.startDate,result.performance.current.endDate,result.performance.previous.startDate,result.performance.previous.endDate],['2026-11-04','2026-12-01','2026-10-07','2026-11-03']);
  assert.equal(calls.filter(r=>r.url.includes('urlInspection')).length,6);
  const totals=calls.filter(r=>r.url.endsWith('/searchAnalytics/query')&&!r.data.dimensions); assert.equal(totals.length,2); assert.ok(totals.every(r=>r.data.rowLimit===1&&r.data.aggregationType==='byProperty'));
  assert.equal(heads.length,7); assert.ok(!JSON.stringify(result.sitemaps).includes('indexed'));
  assert.equal(result.accountWrites,0);
});
test('empty final-date result makes no fabricated aggregate calls; failed HTTP requests remain failures', async () => {
  let aggregates=0;
  const report=await m.collect({now:new Date('2026-12-03T08:00:00Z'),googleRequest:async r=>{if(r.url.endsWith('/searchAnalytics/query')&&!r.data.dimensions)aggregates++;return {data:{}};},head:async()=>({status:503,contentType:'text/html'})});
  assert.equal(report.performance,null); assert.equal(aggregates,0); assert.equal(report.configurationChecksPass,false);
});
test('HTML escapes provider values and evidence cannot overwrite an existing capture', () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ktk-gsc-'));
  try {
    const report={capturedAt:'2026-12-03T08:00:00.000Z',scheduledFor:null,configurationChecksPass:false,inspections:{'/':{coverageState:'<script>unsafe</script>'}},limits:['<unsafe>']};
    const saved=m.save(report,dir); assert.ok(fs.readFileSync(saved.html,'utf8').includes('&lt;script&gt;')); assert.ok(!fs.readFileSync(saved.html,'utf8').includes('<script>unsafe'));
    assert.throws(()=>m.save(report,dir),{code:'EEXIST'});
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
