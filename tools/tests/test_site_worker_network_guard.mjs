import assert from 'node:assert/strict';
import test from 'node:test';
import {classifyGoogleWorkerRead,installWorkerNetworkGuard} from '../site-worker-network-guard.mjs';

const worker='https://krawlthroughkrakow.com/9z78/_/service_worker/6c10/sw.js?path=%2F9z78';
const protocol={version:{major:'1',minor:'3'},domains:[{domain:'Target',commands:[{name:'setAutoAttach',parameters:[{name:'filter'},{name:'flatten'}]}]},{domain:'Fetch',events:[{name:'requestPaused'}]}]};
class Session{
 constructor(name,events){this.name=name;this.events=events;this.handlers=new Map();this.fail=new Set();}
 on(name,fn){this.handlers.set(name,[...(this.handlers.get(name)||[]),fn]);}
 async emit(name,value){await Promise.all((this.handlers.get(name)||[]).map(fn=>fn(value)));}
 async send(name,value){this.events.push({session:this.name,name,value});if(this.fail.has(name))throw Error('Synthetic protocol failure');return{};}
 async detach(){this.events.push({session:this.name,name:'detach'});}
}
async function fixture(fn,{capabilities=protocol,endpoint='ws://127.0.0.1:9333/devtools/browser/owned'}={}){
 const events=[],client=new Session('browser',events),sessions=new Map();client.connection=()=>({session:id=>sessions.get(id)});
 const browser={connected:true,wsEndpoint:()=>endpoint,target:()=>({createCDPSession:async()=>client}),async close(){events.push({name:'browser.close'});this.connected=false;}};
 const previous=globalThis.fetch;let protocolReads=0;
 globalThis.fetch=async url=>{assert.equal(url,'http://127.0.0.1:9333/json/protocol');protocolReads++;return{json:async()=>capabilities};};
 const attach=async(type='service_worker',id='one',parent=client)=>{const s=new Session(id,events);sessions.set(id,s);await parent.emit('Target.attachedToTarget',{sessionId:id,targetInfo:{type,url:worker,targetId:id},waitingForDebugger:true});return s;};
 try{await fn({events,client,sessions,browser,attach,protocolReads:()=>protocolReads});}
 finally{globalThis.fetch=previous;}
}
const paused=(method='POST',url='https://example.invalid/collect?secret=synthetic')=>({requestId:'request',request:{method,url},resourceType:'Fetch'});

test('only the exact reviewed public Google worker read is allowed',()=>{
 for(const method of['GET','HEAD'])assert.match(classifyGoogleWorkerRead(worker,method),/^allowed/);
 for(const method of['POST','PUT','PATCH','DELETE','OPTIONS'])assert.match(classifyGoogleWorkerRead(worker,method),/^blocked/);
 for(const url of[worker+'&token=x',worker+'&path=%2Fother',worker.replace('6c10','changed'),worker.replace('https:','http:'),worker.replace('krawlthroughkrakow.com','foreign.test'),worker+'#fragment',worker.replace('https://','https://user:password@'),':invalid'])assert.match(classifyGoogleWorkerRead(url,'GET'),/^blocked/);
});

test('a foreign debugger is refused before any protocol read or attachment',async()=>fixture(async({browser,events,protocolReads})=>{
 await assert.rejects(installWorkerNetworkGuard(browser),/loopback/);assert.equal(protocolReads(),0);assert.deepEqual(events,[]);
},{endpoint:'ws://foreign.test:9333/devtools/browser/not-owned'}));

test('missing native interception capabilities stop before browser attachment',async()=>fixture(async({browser,events})=>{
 await assert.rejects(installWorkerNetworkGuard(browser),/protocol required/);assert.deepEqual(events,[]);
},{capabilities:{domains:[]}}));

for(const type of['service_worker','worker','shared_worker'])test(type+' cannot send a write even if a classifier incorrectly allows it',async()=>fixture(async({browser,events,attach})=>{
 const guard=await installWorkerNetworkGuard(browser,{classify:()=> 'allowed-bad-fixture-policy'}),s=await attach(type);
 await s.emit('Fetch.requestPaused',paused());assert.equal(guard.requests[0].continued,false);assert.equal(guard.requests[0].url,'https://example.invalid/collect');assert.equal(guard.requests[0].outcome,'blocked-worker-write');
 assert(events.some(e=>e.name==='Fetch.failRequest'));assert(!events.some(e=>e.name==='Fetch.continueRequest'));await guard.closeBrowser();
}));

test('a worker whose interception fails is held and never resumed',async()=>fixture(async({browser,events,client,sessions})=>{
 const guard=await installWorkerNetworkGuard(browser),s=new Session('failed',events);s.fail.add('Fetch.enable');sessions.set('failed',s);
 await client.emit('Target.attachedToTarget',{sessionId:'failed',targetInfo:{type:'worker',url:worker},waitingForDebugger:true});
 assert.equal(guard.errors.length,1);assert.equal(guard.targets[0].ready,false);assert(!events.some(e=>e.session==='failed'&&e.name==='Runtime.runIfWaitingForDebugger'));await guard.closeBrowser();
}));

test('nested workers retain interception and only explicit reads continue',async()=>fixture(async({browser,events,attach})=>{
 const guard=await installWorkerNetworkGuard(browser),parent=await attach('worker','parent'),child=await attach('shared_worker','child',parent);
 await child.emit('Fetch.requestPaused',paused('GET',worker));await child.emit('Fetch.requestPaused',paused('GET','https://example.invalid/private?secret=synthetic'));
 assert.equal(guard.targets.length,2);assert.equal(guard.requests[0].continued,true);assert.equal(guard.requests[1].continued,false);assert(!JSON.stringify(guard.requests).includes('secret'));assert.equal(guard.errors.length,0);await guard.closeBrowser();
}));

test('policy errors and invalid URLs fail closed without leaking query values',async()=>fixture(async({browser,attach})=>{
 const guard=await installWorkerNetworkGuard(browser,{classify:()=>{throw Error('synthetic-secret');}}),s=await attach();
 await s.emit('Fetch.requestPaused',paused('GET'));await s.emit('Fetch.requestPaused',paused('GET',':invalid'));
 assert(guard.requests.every(r=>!r.continued));assert(!JSON.stringify({requests:guard.requests,errors:guard.errors}).includes('synthetic-secret'));await guard.closeBrowser();
}));

test('shutdown blocks a late write and closes Chrome before detaching, without disabling Fetch',async()=>fixture(async({browser,events,attach})=>{
 const guard=await installWorkerNetworkGuard(browser),s=await attach();browser.close=async()=>{await s.emit('Fetch.requestPaused',paused());events.push({name:'browser.close'});browser.connected=false;};
 await guard.closeBrowser();assert.equal(guard.requests[0].continued,false);assert(!events.some(e=>e.name==='Fetch.disable'));assert(events.findIndex(e=>e.name==='browser.close')<events.findIndex(e=>e.name==='detach'));
}));

test('a browser that fails to close keeps interception and reports the failure',async()=>fixture(async({browser,events})=>{
 const guard=await installWorkerNetworkGuard(browser);browser.close=async()=>{};await assert.rejects(guard.closeBrowser(),/still connected/);assert(!events.some(e=>e.name==='Fetch.disable'||e.name==='detach'));
}));
