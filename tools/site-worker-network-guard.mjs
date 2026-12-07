/** Filter workers in a freshly launched, owned loopback Chrome. No user-browser attachment. */
export function classifyGoogleWorkerRead(raw,method){
 if(!['GET','HEAD'].includes(method))return 'blocked-worker-write';
 let u;try{u=new URL(raw);}catch{return 'blocked-worker-invalid-url';}
 return u.origin==='https://krawlthroughkrakow.com'&&!u.username&&!u.password&&!u.hash
  &&u.pathname==='/9z78/_/service_worker/6c10/sw.js'
  &&JSON.stringify([...u.searchParams.keys()])===JSON.stringify(['path'])&&u.searchParams.get('path')==='/9z78'
  ?'allowed-exact-google-worker-read':'blocked-worker-dynamic';
}

export async function installWorkerNetworkGuard(browser,{classify=classifyGoogleWorkerRead}={}){
 const endpoint=new URL(browser.wsEndpoint());
 if(!['127.0.0.1','localhost','[::1]'].includes(endpoint.hostname)||!['ws:','wss:'].includes(endpoint.protocol)||typeof classify!=='function')throw Error('Owned loopback Chrome and explicit worker policy required');
 const protocol=await (await fetch('http://'+endpoint.host+'/json/protocol')).json();
 const target=protocol.domains.find(d=>d.domain==='Target'),fetchDomain=protocol.domains.find(d=>d.domain==='Fetch');
 const command=target?.commands.find(c=>c.name==='setAutoAttach');
 if(!command?.parameters?.some(p=>p.name==='filter')||!command.parameters.some(p=>p.name==='flatten')||!fetchDomain?.events.some(e=>e.name==='requestPaused'))throw Error('Current native worker-interception protocol required');
 const client=await browser.target().createCDPSession(),workers=new Map(),requests=[],errors=[],targets=[];
 const filter=[{type:'service_worker'},{type:'worker'},{type:'shared_worker'},{exclude:true}];
 let closing=false;
 const attach=async event=>{
  const session=client.connection().session(event.sessionId);
  const row={sessionId:event.sessionId,type:event.targetInfo.type,url:event.targetInfo.url,waitingForDebugger:event.waitingForDebugger,ready:false};
  targets.push(row);
  if(!session){if(!closing)errors.push({target:row.type,setup:'Owned flattened session missing'});return;}
  workers.set(event.sessionId,{session,row});
  session.on('Fetch.requestPaused',async value=>{
   const method=value.request.method,url=value.request.url;let outcome;
   try{outcome=classify(url,method,value.resourceType,row.type);}
   catch{outcome='blocked-worker-policy-error';if(!closing)errors.push('Worker policy classification failed');}
   if(!['GET','HEAD'].includes(method))outcome='blocked-worker-write';
   let parsed;try{parsed=new URL(url);}catch{outcome='blocked-worker-invalid-url';}
   const allowed=!!parsed&&typeof outcome==='string'&&outcome.startsWith('allowed')&&['GET','HEAD'].includes(method);
   requests.push({targetType:row.type,url:allowed?url:parsed?parsed.origin+parsed.pathname:'invalid-url',method,type:value.resourceType,outcome,continued:allowed});
   try{await session.send(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId:value.requestId}:{requestId:value.requestId,errorReason:'BlockedByClient'});}
   catch{if(!closing)errors.push('Worker request disposition failed');}
  });
  session.on('Target.attachedToTarget',attach);
  try{
   await session.send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
   await session.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true,filter});
   row.ready=true;
  }catch{if(!closing)errors.push({target:row.type,setup:'Worker interception setup failed; target remains paused'});}
  // An unfiltered worker is never resumed, including setup failure and shutdown.
  if(row.ready){try{await session.send('Runtime.runIfWaitingForDebugger');}catch{if(!closing)errors.push({target:row.type,resume:'Worker resume failed'});}}
 };
 client.on('Target.attachedToTarget',attach);
 client.on('Target.detachedFromTarget',event=>workers.delete(event.sessionId));
 await client.send('Target.setAutoAttach',{autoAttach:true,waitForDebuggerOnStart:true,flatten:true,filter});
 return{
  requests,errors,targets,
  protocolSupport:{setAutoAttachFilter:true,flatten:true,fetchRequestPaused:true,nativeProtocolVersion:protocol.version},
  async closeBrowser(){
   closing=true;
   // Keep interception active until the owned browser is gone. Never disable
   // Fetch or resume a held target while a live worker could still transmit.
   try{await browser.close();}
   finally{
    if(browser.connected===true)throw Error('Owned browser still connected; worker guard retained');
    await client.detach().catch(()=>{});
   }
  },
 };
}
