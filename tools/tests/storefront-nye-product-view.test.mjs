import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {resolve,dirname,join,basename} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readInitialProduct,publicProductContextAllowed} from '../../staging/wp-content/plugins/ktk-storefront/frontend/src/initial-nye-product.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const plugin=join(root,'staging/wp-content/plugins/ktk-storefront'),frontend=join(plugin,'frontend');
process.env.NODE_ENV='production';
const require=createRequire(join(frontend,'package.json')),React=require('react'),{renderToString}=require('react-dom/server'),esbuild=require('esbuild');
const temporary=await mkdtemp(join(tmpdir(),'ktk-nye-view-contract-'));
let bound;
try{
 const shared={name:'one-react',setup(build){build.onResolve({filter:/^react(?:-dom)?$/},args=>({path:pathToFileURL(require.resolve(args.path)).href,external:true}));}};
 const source=await readFile(join(frontend,'src/ProductView.jsx'),'utf8');
 const output=await esbuild.build({stdin:{contents:source+"\nexport {getProductContent} from './product-content';\n",loader:'jsx',resolveDir:join(frontend,'src'),sourcefile:'nye-view-contract.jsx'},bundle:true,format:'esm',platform:'node',write:false,plugins:[shared],define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
 const file=join(temporary,'view.mjs');await writeFile(file,output.outputFiles[0].text);bound=await import(pathToFileURL(file));
}finally{
 assert.equal(dirname(temporary),resolve(tmpdir()));assert(basename(temporary).startsWith('ktk-nye-view-contract-'));
 await rm(temporary,{recursive:true,force:true});
}
const media=JSON.parse(await readFile(join(plugin,'includes/product-responsive-32.json'),'utf8'));delete media.files;
const urls=Object.keys(media.images);
const config={siteUrl:'https://krawlthroughkrakow.com/staging/',baseUrl:'https://krawlthroughkrakow.com/staging/store2',restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',path:'nye-pub-crawl-32',assetBaseUrl:'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/',publicGalleryAvif:true,publicGalleryThumbnails:null,publicProductMedia:media};
const base={kind:'product',product:{id:32,slug:config.path,name:'NYE Pub Crawl',price:{amount:299,currency:'PLN'},config:{content:{summary:'The existing NYE summary.',description:'The approved NYE experience.',highlights:['First group','Second group'],importantInformation:['Arrive on time.'],meetingPoint:{name:'Adam Statue',address:'Main Market Square',instructions:'Look for the pink umbrella.',mapUrl:'https://maps.google.com/?q=Adam+Statue'}}},addons:[],images:urls},cancellationPolicy:{title:'Existing policy',summary:'The existing rules.',items:[]}};
function execute(data,context={}){
 const input={data,query:{ktk_storefront_path:config.path},server:{REQUEST_URI:'/staging/store2/'+config.path+'/'},...context};
 return JSON.parse(execFileSync('php',[join(root,'tools/tests/storefront-product-view-fixture.php')],{cwd:root,input:JSON.stringify(input),maxBuffer:4*1024*1024}));
}
function expected(data){
 const noop=()=>{},product=data.product;
 function Link({path='',navigate,children,...props}){assert.equal(path,'');return React.createElement('a',{...props,href:config.baseUrl+'/'},children);}
 const view=React.createElement(bound.default,{product,content:bound.getProductContent(product),basePrice:product.price.amount,cancellationPolicy:data.cancellationPolicy,activeImage:0,setActiveImage:noop,navigate:noop,money:new Intl.NumberFormat('en-GB',{style:'currency',currency:'PLN',minimumFractionDigits:2}),config,StorefrontLink:Link,ProductArt:()=>{throw Error('Unexpected artwork fallback');},booking:React.createElement(bound.PublicProductBooking,{contactUrl:config.siteUrl+'contact/'}),semanticHeadings:true,bookingClassName:'ktk-public-booking'});
 const text=renderToString(React.createElement('div',{className:'ktk-app'},React.createElement('button',{className:'ktk-cart-link',type:'button',disabled:true},'Cart ',React.createElement('span',null,0)),view));
 return text.slice(text.indexOf('<div class="ktk-app">'));
}
for(const [name,mutate] of [
 ['all fourteen NYE photos',()=>{}],
 ['live price and Unicode copy',d=>{d.product.price.amount=345.67;d.product.name='NYE & Kraków';d.product.config.content.summary='<script>never execute</script> & friends';}],
 ['reordered and unregistered photos',d=>{d.product.images=[urls[13],'https://example.test/unknown.jpg',urls[4]];}],
 ['empty optional content',d=>{d.product.config.content.meetingPoint=null;d.product.config.content.importantInformation=[];d.cancellationPolicy=null;}],
 ['existing fallback content',d=>{d.product.config={};}],
]) test('NYE PHP equals the original React presentation: '+name,()=>{
 const data=structuredClone(base);mutate(data);const result=execute(data);
 assert.equal(result.rendered,true);
 assert.equal(result.result.html.replaceAll(' data-no-lazy="1"',''),expected(data));
 assert.equal((result.result.html.match(/ data-no-lazy="1"/g)||[]).length,(result.result.html.match(/<img\b/g)||[]).length);
 assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 assert(!/<(?:input|select|textarea)\b/.test(result.result.html));
 const value=result.result.bootstrap.match(/>([\s\S]*)<\/script>$/)[1];
 const doc={cookie:'',getElementById:id=>id==='ktk-storefront-root'?{getAttribute:()=> '1'}:id==='ktk-storefront-product-bootstrap'?{getAttribute:()=> 'application/json',textContent:value}:null};
 assert.deepEqual(readInitialProduct(doc,{href:config.baseUrl+'/'+config.path+'/'},config),{product:data.product,cancellationPolicy:data.cancellationPolicy});
 assert.equal(readInitialProduct({...doc,cookie:'unknown=1'},{href:config.baseUrl+'/'+config.path+'/'},config),null);
 for(const suffix of ['?ad_id=test','#book'])assert.equal(readInitialProduct(doc,{href:config.baseUrl+'/'+config.path+'/'+suffix},config),null);
 assert.equal(publicProductContextAllowed({href:config.baseUrl+'/'+config.path+'/?ad_id=test'},''),false);
});
test('NYE private, query, alias and invalid product requests keep the original fallback',()=>{
 for(const context of [
  {home:'https://krawlthroughkrakow.com/'},{site:'https://krawlthroughkrakow.com/'},
  {server:{REQUEST_URI:'/staging/store2/'+config.path+'/?ad_id=test',QUERY_STRING:'ad_id=test'},get:{ad_id:'test'}},
  {server:{REQUEST_URI:'/staging/store2/'+config.path+'/',HTTP_HOST:'www.krawlthroughkrakow.com'}},
  ...['HTTP_COOKIE','HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN'].map(key=>({server:{REQUEST_URI:'/staging/store2/'+config.path+'/',[key]:'test'}})),
  {cookies:{unknown:'test'}},{admin:true},{logged:true},
 ]){
  const result=execute(base,context);assert.equal(result.rendered,false);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 }
 for(const mutate of [d=>d.product.id=28,d=>d.product.slug='pub-crawl-28',d=>d.product.price.currency='EUR',d=>d.product.price.amount=-1]){
  const data=structuredClone(base);mutate(data);assert.equal(execute(data).rendered,false);
 }
});
