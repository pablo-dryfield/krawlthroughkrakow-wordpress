import {publicProductRequest} from './public-product-api.js';

const READ_URL='https://krawlthroughkrakow.com/staging/store2/pub-crawl-28/data.json';
const PRODUCT_PATH='/products/pub-crawl-28';
export const EARLY_READ_KEY='__KTK_INITIAL_PUBLIC_PRODUCT_READ_V1__';
const MAX_BYTES=65536;

/** Use server snapshot time plus CDN Age; never introduce a browser-cache TTL. */
export function publicReadDeadline(headers,startedAt,receivedAt){
  const generated=headers.get('X-KTK-Public-Read-Generated');
  const expires=headers.get('X-KTK-Public-Read-Expires');
  const age=headers.get('Age')??'0';
  if(!/^[1-9]\d{8,10}$/.test(generated??'')||!/^[1-9]\d{8,10}$/.test(expires??'')||!/^\d{1,6}$/.test(age))return null;
  const lifetime=Number(expires)-Number(generated);
  if(lifetime<1||lifetime>300||!Number.isFinite(startedAt)||!Number.isFinite(receivedAt)||receivedAt<startedAt)return null;
  // Age has whole-second precision. Include full request time and one extra
  // second conservatively; performance.now avoids local wall-clock skew.
  return receivedAt+(lifetime-Number(age))*1000-(receivedAt-startedAt)-1000;
}

async function validatePublicResponse(response,entry,context){
  if(response.status!==200||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('Content-Type')??''))return {usable:false};
  const deadline=publicReadDeadline(response.headers,entry.startedAt,context.now());
  if(deadline===null||context.now()>=deadline)return {usable:false};
  const reader=response.clone().body?.getReader();
  if(!reader)return {usable:false};
  let total=0;const chunks=[];
  while(true){
    const {value,done}=await reader.read();if(done)break;
    total+=value.byteLength;
    if(total>MAX_BYTES){entry.controller.abort();return {usable:false};}
    chunks.push(value);
  }
  const bytes=new Uint8Array(total);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  let payload;
  try{payload=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{return {usable:false};}
  if(payload?.product?.id!==28||payload.product.slug!=='pub-crawl-28'||context.now()>=deadline)return {usable:false};
  return {usable:true,response,deadline};
}

/** Start exactly one canonical eligible public GET; no storage or collection. */
export function startPublicRead(config,context){
  try{
    if(!context.target||Object.hasOwn(context.target,EARLY_READ_KEY)||typeof context.fetch!=='function'||typeof context.now!=='function'||typeof context.AbortController!=='function'||typeof context.setTimeout!=='function'||typeof context.clearTimeout!=='function')return null;
    const request=publicProductRequest(config,PRODUCT_PATH,{},context);
    if(request.url!==READ_URL)return null;
    const entry={version:1,url:request.url,credentials:request.credentials??'same-origin',startedAt:context.now(),consumed:false,controller:new context.AbortController(),promise:null};
    context.target[EARLY_READ_KEY]=entry;
    const timer=Reflect.apply(context.setTimeout,context.target,[()=>entry.controller.abort(),8000]);
    entry.promise=(async()=>{
      try{
        const response=await context.fetch(request.url,{headers:{Accept:'application/json'},...(request.credentials?{credentials:request.credentials}:{}),signal:entry.controller.signal,priority:'low'});
        const result=await validatePublicResponse(response,entry,context);
        if(!result.usable)entry.controller.abort();
        return result;
      }catch{return {usable:false};}
      finally{Reflect.apply(context.clearTimeout,context.target,[timer]);}
    })();
    return entry;
  }catch{return null;}
}

/** Reuse once only while the original server deadline remains valid. */
export function takePublicRead(request,options,context){
  try{
    if(request.url!==READ_URL||(options.method??'GET')!=='GET'||Object.keys(options).some(k=>!['method','signal'].includes(k)))return null;
    const entry=context.target?.[EARLY_READ_KEY];
    if(!entry||entry.version!==1||entry.consumed||entry.url!==request.url||entry.credentials!==(request.credentials??'same-origin')||typeof entry.promise?.then!=='function')return null;
    if(options.signal&&typeof options.signal.addEventListener!=='function')return null;
    entry.consumed=true;
    return (async()=>{
      const abort=()=>entry.controller.abort();
      try{
        if(options.signal?.aborted){abort();throw new DOMException('The operation was aborted.','AbortError');}
        options.signal?.addEventListener('abort',abort,{once:true});
        const result=await entry.promise;
        if(options.signal?.aborted)throw new DOMException('The operation was aborted.','AbortError');
        return result.usable&&context.now()<result.deadline?result.response.clone():null;
      }finally{
        options.signal?.removeEventListener('abort',abort);
        if(context.target[EARLY_READ_KEY]===entry)delete context.target[EARLY_READ_KEY];
      }
    })();
  }catch{return null;}
}
