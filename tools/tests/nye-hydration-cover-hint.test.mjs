import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),media=JSON.parse(await readFile(new URL('../../staging/wp-content/plugins/ktk-storefront/includes/product-responsive-32.json',import.meta.url)));
const urls=Object.keys(media.images);
const product={id:32,slug:'nye-pub-crawl-32',name:'NYE Pub Crawl',price:{amount:250,currency:'PLN'},config:{content:{summary:'The existing event.',description:'The approved NYE copy.',highlights:[],importantInformation:[],meetingPoint:null}},addons:[],images:urls};
function execute(context={}){return JSON.parse(execFileSync('php',['tools/tests/nye-hydration-cover-hint-fixture.php'],{cwd:root,input:JSON.stringify({product,...context}),encoding:'utf8'}));}
test('NYE hydrated markup retains one responsive hint for its actual first cover',()=>{
 for(const images of [urls,[urls[5],urls[0]]]){
  const r=execute({product:{...product,images}}),image=media.images[images[0]],base='https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/';
  assert(r.hint.includes('id="ktk-nye-cover-preload"'));assert(r.hint.includes('fetchpriority="high"'));
  assert(r.hint.includes('imagesizes="'+media.sizes.stage+'"'));
  for(const candidate of image.avif)assert(r.hint.includes(base+candidate.path+' '+candidate.width+'w'));
  assert.deepEqual(r.requests,[]);assert(r.transientsExact);
 }
});
test('unknown, private, production and fallback contexts emit no NYE hint',()=>{
 for(const context of [{home:'https://krawlthroughkrakow.com/'},{site:'https://krawlthroughkrakow.com/'},{admin:true},{logged:true},{cookies:{unknown:'1'}},{get:{ad_id:'test'}},
  ...['HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','PHP_AUTH_USER','PHP_AUTH_PW','REMOTE_USER','HTTP_ORIGIN'].map(k=>({server:{[k]:'test'}})),
  {server:{HTTP_HOST:'www.krawlthroughkrakow.com'}},{server:{REQUEST_METHOD:'POST'}},{server:{REQUEST_URI:'/staging/store2/pub-crawl-28/'}},
  {product:{...product,images:['https://example.test/unknown.jpg']}},
 ]){const r=execute(context);assert.equal(r.hint,'');assert.deepEqual(r.requests,[]);assert(r.transientsExact);}
});
