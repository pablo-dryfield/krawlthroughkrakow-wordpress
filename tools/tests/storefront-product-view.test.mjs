import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm,mkdir,copyFile,symlink} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {resolve,dirname,join,basename,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readInitialProduct} from '../../staging/wp-content/plugins/ktk-storefront/frontend/src/initial-product.js';
import {inversePreparedUpgradeSource} from '../prepared-upgrade-source-inverse.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const frontend=join(root,'staging/wp-content/plugins/ktk-storefront/frontend');
process.env.NODE_ENV='production';
const require=createRequire(join(frontend,'package.json')),React=require('react'),{renderToString}=require('react-dom/server'),esbuild=require('esbuild');
const temporary=await mkdtemp(join(tmpdir(),'ktk-product-view-contract-'));
let bound;
try{
 const source=await readFile(join(frontend,'src/ProductView.jsx'),'utf8');
 const shared={name:'one-react',setup(build){build.onResolve({filter:/^react(?:-dom)?$/},args=>({path:pathToFileURL(require.resolve(args.path)).href,external:true}));}};
 const output=await esbuild.build({stdin:{contents:source+"\nexport {getProductContent} from './product-content';\n",loader:'jsx',resolveDir:join(frontend,'src'),sourcefile:'product-view-contract.jsx'},bundle:true,format:'esm',platform:'node',write:false,plugins:[shared],define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
 const file=join(temporary,'view.mjs');await writeFile(file,output.outputFiles[0].text);
 try{bound=await import(pathToFileURL(file));}catch(error){throw Error('Product contract import: '+error.message);}
}finally{
 assert.equal(dirname(temporary),resolve(tmpdir()));assert.ok(basename(temporary).startsWith('ktk-product-view-contract-'));
 await rm(temporary,{recursive:true,force:true});
}
const original=JSON.parse(await readFile(join(frontend,'../includes/product-image-sizes.json'),'utf8'));
const thumbnails=JSON.parse(await readFile(join(frontend,'../includes/product-thumbnail-images.json'),'utf8'));
const urls=Object.keys(original.images);
const digest=value=>createHash('sha256').update(value).digest('hex');
test('the exact source inverse retains every original metadata handler, business callback and other main component',async()=>{
 const fixture=await readFile(join(root,'tools/fixtures/storefront-product-view-source-inverse-20261207.json'));
 assert.equal(digest(fixture),'83f7a026f3c909e2e570cdcef83133224fa4a6031ff5a39de83ff86ed5ed2f3a');
 const recipe=JSON.parse(fixture);
 // First reverse only the success-page additions, including cart preservation.
 // Verify both complete CRLF inputs before applying the older view extraction.
 const receiptRaw=await readFile(join(root,'tools/fixtures/storefront-success-main-inverse.json'));
 assert.equal(digest(receiptRaw),'0b61793f1232e37db4b1589460adb241b45e28b5685114f7632112e4c54da9d3');
 const receipt=JSON.parse(receiptRaw);
 const current=await inversePreparedUpgradeSource(root,await readFile(join(frontend,'src/main.jsx'),'utf8'));
 assert.equal(digest(current),receipt.current);
 const lines=current.split('\n');
 for(const {index,remove,replace} of [...receipt.operations].reverse()) lines.splice(index,remove,...replace);
 const previous=lines.join('\n');
 assert.equal(digest(previous),'c08657dd4ed7cc5dd8630f0343fb1153b40a807d23fd6cc50346f5b84e9ccea2');
 let main=previous.replaceAll('\r\n','\n');
 for(const {before,after}of [...recipe.operations].reverse()){
  assert.equal(main.split(after).length,2);main=main.replace(after,before);
 }
 assert.equal(digest(main.replaceAll('\n','\r\n')),recipe.pureExtractionMainSHA256);
 const start=main.indexOf('function ProductDetail('),end=main.indexOf('\nfunction EmptyCart(',start);
 assert.ok(start>=0&&end>start);
 main=main.slice(0,start)+recipe.originalProductDetail+main.slice(end);
 assert.equal(main.split("import ProductView from './ProductView';\n").length,2);
 main=main.replace("import ProductView from './ProductView';\n",'');
 assert.equal(digest(main.replaceAll('\n','\r\n')),'8389503c95c5ab831d27868e367ecb6c8dd6b2e729cf56951293cdec7cfe0b36');
 assert.equal(recipe.legacyMainSHA256,'8389503c95c5ab831d27868e367ecb6c8dd6b2e729cf56951293cdec7cfe0b36');
});
const config={siteUrl:'https://krawlthroughkrakow.com/staging/',baseUrl:'https://krawlthroughkrakow.com/staging/store2',restUrl:'https://krawlthroughkrakow.com/staging/wp-json/ktk-storefront/v1',path:'pub-crawl-28',assetBaseUrl:'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/',publicGalleryAvif:true,publicGalleryThumbnails:thumbnails,publicProductMedia:null};
const base={kind:'product',product:{id:28,slug:'pub-crawl-28',name:'Pub Crawl',price:{amount:120,currency:'PLN'},config:{content:{summary:'The public summary.',description:'A locally organised night.',highlights:['One hour','Venues'],importantInformation:['Please arrive on time.'],meetingPoint:{name:'Adam Statue',address:'Main Market Square',instructions:'Look for the pink umbrella.',mapUrl:'https://maps.google.com/?q=Adam+Statue&z=15'}}},addons:[],images:urls},cancellationPolicy:{title:'Cancellation policy',summary:'The existing rules.',items:[{title:'Notice',description:'Existing policy wording.'}]}};
function execute(data,context={}){
 return JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(root,'tools/tests/storefront-product-view-fixture.php')],{input:JSON.stringify({data,...context}),encoding:'utf8'}));
}

test('campaign URLs generate the exact clean public hydration HTML and data without server-side attribution injection',()=>{
 const clean=execute(base);assert(clean.rendered);
 for(const raw of ['utm_source=google&utm_medium=cpc&gclid=synthetic-fixture','utm_term=pub+crawl&ad_id=123','fbclid=synthetic-fixture']){
  const tracked=execute(base,{get:Object.fromEntries(new URLSearchParams(raw)),server:{QUERY_STRING:raw,REQUEST_URI:'/staging/store2/pub-crawl-28/?'+raw}});
  assert(tracked.rendered);assert.deepEqual(tracked.result,clean.result);
  assert.deepEqual(tracked.requests,[]);assert.deepEqual(tracked.transients,[]);
 }
});
function render(data){
 const product=data.product,content=bound.getProductContent(product),noop=()=>{};
 function Link({path='',navigate,children,...props}){return React.createElement('a',{...props,href:config.baseUrl+'/'+(path?encodeURIComponent(path)+'/':'')},children);}
 const view=React.createElement(bound.default,{product,content,basePrice:product.price.amount,cancellationPolicy:data.cancellationPolicy,activeImage:0,setActiveImage:noop,navigate:noop,money:new Intl.NumberFormat('en-GB',{style:'currency',currency:'PLN',minimumFractionDigits:2}),config,StorefrontLink:Link,ProductArt:()=>{throw Error('Unexpected public Pub Crawl artwork');},booking:React.createElement(bound.PublicProductBooking,{contactUrl:config.siteUrl+'contact/'}),semanticHeadings:true,bookingClassName:'ktk-public-booking'});
 const result=renderToString(React.createElement('div',{className:'ktk-app'},React.createElement('button',{className:'ktk-cart-link',type:'button',disabled:true},'Cart ',React.createElement('span',null,0)),view));
 const start=result.indexOf('<div class="ktk-app">');assert.ok(start>=0);
 // React can hoist optional preload hints for an unregistered probe photo.
 // The existing source-owned native head retains image-discovery ownership.
 assert.match(result.slice(0,start),/^(?:<link\b[^>]*\/>)*$/);
 return {html:result.slice(start),content};
}
const variants=[
 ['current public shape',()=>{}],
 ['changed price and Unicode text',d=>{d.product.price.amount=125.5;d.product.name="O'Hara & Kraków";d.product.config.content.summary='Friends <script>alert("x")</script> & company';d.product.config.content.highlights=['Łódź & Kraków','A "quoted" inclusion'];}],
 ['new photo and reordered known photos',d=>{d.product.images=['https://example.test/new-photo.jpg?size=2&v=1',urls[7],urls[2]];}],
 ['no optional meeting, important information or policy',d=>{d.product.config.content.meetingPoint=null;d.product.config.content.importantInformation=[];d.cancellationPolicy=null;}],
 ['partial meeting and policy without summary or items',d=>{d.product.config.content.meetingPoint={name:'',address:'Main Square',instructions:'',mapUrl:''};d.cancellationPolicy={title:'Existing terms',summary:'',items:[]};}],
 ['empty public config retains the existing fallback content',d=>{d.product.config={};}],
];
for(const [name,mutate]of variants)test('generated PHP and shared React agree: '+name,()=>{
 const data=structuredClone(base);mutate(data);
 const actual=execute(data),expected=render(data);
 assert.equal(actual.rendered,true);assert.deepEqual(actual.requests,[]);assert.deepEqual(actual.transients,[]);
 assert.deepEqual(actual.resolved,expected.content);assert.equal(actual.result.html,expected.html);
 assert.ok(actual.result.html.includes('<h2>Bookings</h2>'));
 assert.ok(actual.result.html.includes('href="'+config.siteUrl+'contact/"'));
 assert.equal(/<(?:input|select|textarea)\b/.test(actual.result.html),false);
 const json=actual.result.bootstrap.match(/^<script id="ktk-storefront-product-bootstrap" type="application\/json">([\s\S]*)<\/script>$/)?.[1];
 assert.ok(json);assert.equal(json.includes('<'),false);
 const doc={cookie:'',getElementById(id){return id==='ktk-storefront-root'?{getAttribute:()=> '1'}:id==='ktk-storefront-product-bootstrap'?{getAttribute:()=> 'application/json',textContent:json}:null;}};
 const initial=readInitialProduct(doc,{href:config.baseUrl+'/pub-crawl-28/'},config);
 assert.equal(initial.product.name,data.product.name);assert.equal(initial.product.price.amount,data.product.price.amount);
});
test('the actual WordPress template uses the public snapshot and emits one hydrated root, bootstrap and no-JS contact',()=>{
 const result=execute(base,{template:{head:'<title>Owned template fixture</title>',bodyOpen:'<!-- original body open -->',footer:'<!-- original footer -->'}});
 assert.equal(result.rendered,true);assert.equal(result.templateCacheExact,true);assert.deepEqual(result.requests,[]);
 assert.equal((result.template.match(/id="ktk-storefront-root"/g)||[]).length,1);
 assert.equal((result.template.match(/id="ktk-storefront-product-bootstrap"/g)||[]).length,1);
 assert.ok(result.template.includes('<div id="ktk-storefront-root" data-ktk-product-hydration="1">'+result.result.html+'</div>'+result.result.bootstrap));
 assert.ok(!result.template.includes('id="ktk-storefront-public-content"'));
 assert.ok(result.template.includes('<title>Owned template fixture</title>'));
 assert.ok(result.template.includes('<!-- original body open -->'));assert.ok(result.template.includes('<!-- original footer -->'));
 assert.ok(result.template.includes('<noscript><style>#ktk-storefront-root[data-ktk-product-hydration]'));
 assert.ok(result.template.includes('<h2>Bookings</h2>'));assert.equal(/<(?:input|select|textarea)\b/.test(result.template),false);
});

test('the actual template retains the original public fallback on cookie and Origin requests',()=>{
 for(const server of [{HTTP_COOKIE:'owned=1'},{HTTP_ORIGIN:'https://example.test'},{HTTP_X_WP_NONCE:'0'}]){
  const result=execute(base,{server,template:{head:'<title>Owned fallback</title>'}});
  assert.equal(result.rendered,false);assert.equal(result.templateCacheExact,true);assert.deepEqual(result.requests,[]);
  assert.ok(result.template.includes('id="ktk-storefront-public-content"'));
  assert.ok(result.template.includes('<div id="ktk-storefront-root" hidden>'));
  assert.equal(result.template.includes('data-ktk-product-hydration'),false);
  assert.equal(result.template.includes('id="ktk-storefront-product-bootstrap"'),false);
  assert.ok(result.template.includes('<h2>Bookings</h2>'));
 }
});

test('production, private and unrecognised requests retain the original renderer without requests or writes',()=>{
 for(const context of[
  {home:'https://krawlthroughkrakow.com/'},{site:'https://krawlthroughkrakow.com/'},
  {server:{HTTP_HOST:'www.krawlthroughkrakow.com'}},{server:{REQUEST_METHOD:'POST'}},
  {server:{REQUEST_URI:'/staging/store2/nye-pub-crawl-32/'}},{server:{QUERY_STRING:'book=1'}},
  {server:{HTTP_COOKIE:'saved=1'}},{cookies:{saved:'1'}},{get:{book:'1'}},
  {server:{HTTP_AUTHORIZATION:'test-placeholder'}},{server:{HTTP_ORIGIN:'https://example.test'}},
  ...['HTTP_COOKIE','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','PHP_AUTH_USER','PHP_AUTH_PW','REMOTE_USER','HTTP_ORIGIN'].map(key=>({server:{[key]:'0'}})),
  {admin:true},{logged:true},
  {query:{ktk_storefront_path:'nye-pub-crawl-32'}},
 ]){
  const result=execute(base,context);assert.equal(result.rendered,false);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 }
});
test('malformed public product data fails closed before it can create stale booking controls',()=>{
 for(const mutate of[
  d=>{d.product.id='28';},d=>{d.product.slug='other';},d=>{d.product.name='';},
  d=>{d.product.price.amount='120';},d=>{d.product.price.amount=-1;},d=>{d.product.price.currency='EUR';},
  d=>{d.product.config=[];d.product.config.push({invalid:true});},d=>{d.product.addons={changed:true};},
  d=>{d.product.config.content.meetingPoint.mapUrl='javascript:alert(1)';},
  d=>{d.product.images=['https://example.test/unsafe photo.jpg'];},
  d=>{d.product.config=JSON.parse('{"__proto__":{"unsafe":true}}');},
 ]){
  const data=structuredClone(base);mutate(data);const result=execute(data);
  assert.equal(result.rendered,false);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
 }
});

test('missing, changed or linked dependencies retain the original renderer before optional PHP can execute',async t=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-product-view-binding-')),plugin='staging/wp-content/plugins/ktk-storefront/';
 try{
  const manifestPath=join(root,plugin,'includes/product-view-manifest.php').replaceAll('\\','/').replaceAll("'","\\'");
  const manifest=JSON.parse(execFileSync(process.env.PHP_BINARY||'php',['-r',"define('ABSPATH', '.'); echo json_encode(require '"+manifestPath+"');"],{encoding:'utf8'}));
  const names=new Set(['tools/tests/storefront-public-stubs.php','tools/tests/storefront-product-view-fixture.php',plugin+'includes/class-ktk-storefront.php',plugin+'includes/class-ktk-storefront-product-view.php',plugin+'includes/product-view-manifest.php',plugin+'includes/product-view-template.php',...Object.keys(manifest.assets).map(p=>plugin+p),...Object.keys(manifest.inputs).map(p=>plugin+p)]);
  for(const name of['class-ktk-storefront-product-avif.php','class-ktk-storefront-product-thumbnails.php']){
   const source=await readFile(join(root,plugin,'includes',name),'utf8');
   for(const match of source.matchAll(/'((?:assets|includes|product-images)\/[a-zA-Z0-9/._-]+)'\s*=>\s*'[a-f0-9]{64}'/g))names.add(plugin+(match[1].startsWith('product-images/')?'assets/':'')+match[1]);
  }
  for(const name of names){const target=resolve(owned,name);assert.ok(target.startsWith(owned+sep));await mkdir(dirname(target),{recursive:true});await copyFile(join(root,name),target);}
  const fixture=join(owned,'tools/tests/storefront-product-view-fixture.php');
  const executeCopy=()=>JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[fixture],{input:JSON.stringify({data:base}),encoding:'utf8'}));
  const current=executeCopy();assert.equal(current.rendered,true);assert.deepEqual(current.requests,[]);assert.deepEqual(current.transients,[]);
  const cases=[
   ['missing caller-bound helper','includes/class-ktk-storefront-product-view.php',null],
   ['changed helper must not execute','includes/class-ktk-storefront-product-view.php','<?php echo "UNEXPECTED_OPTIONAL_EXECUTION";'],
   ['missing manifest','includes/product-view-manifest.php',null],
   ['changed manifest must not execute','includes/product-view-manifest.php','<?php echo "UNEXPECTED_MANIFEST_EXECUTION";'],
   ['missing template data','includes/product-view-template.php',null],
   ['changed template data must not execute','includes/product-view-template.php','<?php echo "UNEXPECTED_TEMPLATE_EXECUTION";'],
   ['changed client','assets/storefront.js','changed'],
   ['changed stylesheet','assets/storefront.css','changed'],
   ['changed original reviewed AVIF dependency','assets/product-images/pub-crawl-01-1080-99b420e4fffa.avif','changed'],
   ['changed media registry','includes/product-image-sizes.json','{}'],
   ['changed thumbnail registry','includes/product-thumbnail-images.json','{}'],
   ['changed current thumbnail helper','includes/class-ktk-storefront-product-thumbnails.php',source=>source+'\n/* changed optional source */\n'],
   ['changed content resolver','includes/class-ktk-storefront-public-content.php',source=>source+'\n/* changed resolver source */\n'],
  ];
  for(const [name,file,change]of cases)await t.test(name,async()=>{
   const path=resolve(owned,plugin,file);assert.ok(path.startsWith(owned+sep));const before=await readFile(path);
   try{
    if(change===null)await rm(path);else await writeFile(path,typeof change==='function'?change(before.toString()):change);
    const result=executeCopy();assert.equal(result.rendered,false);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
   }finally{await writeFile(path,before);}
  });
  const path=join(owned,plugin,'includes/product-view-template.php'),before=await readFile(path),target=join(owned,'exact-template-link-target.php');
  await writeFile(target,before);await rm(path);
  try{
   try{await symlink(target,path,'file');}
   catch(error){if(process.platform!=='win32'||!['EPERM','EACCES'].includes(error.code))throw error;t.diagnostic('Native Windows symlink creation unavailable; Linux CI exercises this boundary.');return;}
   const result=executeCopy();assert.equal(result.rendered,false);assert.deepEqual(result.requests,[]);assert.deepEqual(result.transients,[]);
  }finally{await rm(path,{force:true});await writeFile(path,before);}
  assert.deepEqual(executeCopy(),current);
 }finally{
  assert.equal(dirname(resolve(owned)),resolve(tmpdir()));assert.ok(basename(owned).startsWith('ktk-product-view-binding-'));
  await rm(owned,{recursive:true,force:true});
 }
});
