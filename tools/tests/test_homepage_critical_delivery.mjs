import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,copyFile,writeFile,rename,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {buildHomepageCriticalDelivery} from '../build-homepage-critical-delivery.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),assets='staging/wp-content/mu-plugins/ktk-homepage-assets/';
const manifest=JSON.parse(await readFile(join(root,assets,'performance-manifest.json'),'utf8'));
const files=['tools/tests/homepage-critical-delivery-fixture.php','tools/tests/storefront-style-processor-stub.php',assets+'performance-manifest.json',assets+'performance-delivery.php',...Object.keys(manifest.inputs).map(name=>'staging/wp-content/mu-plugins/'+name),...Object.keys(manifest.members).map(name=>assets+name)];
const sha=s=>createHash('sha256').update(s).digest('hex');
async function fixture(callback){
 const owned=await mkdtemp(join(tmpdir(),'ktk-homepage-critical-'));
 try{
  for(const name of files){const dest=join(owned,name);await mkdir(dirname(dest),{recursive:true});await copyFile(join(root,name),dest);}
  const run=context=>JSON.parse(execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/homepage-critical-delivery-fixture.php')],{input:JSON.stringify(context||{}),encoding:'utf8'}));
  return await callback(run,owned);
 }finally{assert.equal(dirname(owned),resolve(tmpdir()));await rm(owned,{recursive:true,force:true});}
}

test('locked minification and complete source-derived delivery reproduce exactly',async()=>{
 assert.equal((await buildHomepageCriticalDelivery()).passed,true);
});

test('complete CSS/cascade and unrelated page/provider bytes invert exactly',async()=>fixture(async run=>{
 const result=run();assert.equal(result.unchanged,false);
 assert.deepEqual(result.hooks,[{name:'muplugins_loaded',priority:-10001}]);
 let inverse=result.html;
 for(const [name,id]of Object.entries({'font-resilience.css':'ktk-homepage-font-inline','consent.css':'ktk-homepage-consent-inline'})){
  const expression=new RegExp('<style id="'+id+'"[^>]*>([\\s\\S]*?)</style>\\n','g'),matches=[...inverse.matchAll(expression)];assert.equal(matches.length,1);
  assert.equal(sha(matches[0][1]),sha(manifest.styles[name].replaceAll('__KTK_MU_BASE__','https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/')));
  const original=[...result.input.matchAll(/<link rel="stylesheet" href="[^"]+">/g)].map(m=>m[0]).find(s=>s.includes('/'+name+'?v='));assert(original);
  inverse=inverse.replace(expression,original);
 }
 for(const name of['parity.css','parity-runtime.css','hero.css']){
  const file=name.replace('.css','.min.css'),version=manifest.members[file].sha256.slice(0,12);
  const actual='<link rel="stylesheet" href="https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-homepage-assets/'+file+'?v='+version+'">\n';
  assert.equal(inverse.split(actual).length,2,'One exact complete minified sheet');
  const original=[...result.input.matchAll(/<link rel="stylesheet" href="[^"]+">/g)].map(m=>m[0]).find(s=>s.includes('/'+name+'?v='));assert(original);
  inverse=inverse.replace(actual,original);
 }
 assert.equal((inverse.match(/<link rel="preload" as="font"/g)||[]).length,2);
 assert(!result.html.includes('crossorigin href="https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-homepage-assets/montserrat-variable-latin.woff2"'),'Do not compete with the hero using a forced large text-font preload');
 inverse=inverse.replace(/<link rel="preload" as="font"[^>]+>\n/g,'');
 const originalScript=result.input.match(/<script src="[^"]+parity\.js[^"]+" defer><\/script>/)[0];
 inverse=inverse.replace(/<script src="[^"]+parity\.min\.js[^"]+" defer><\/script>/,originalScript);
 assert.equal(sha(inverse),sha(result.input));
 assert(!result.html.includes('__KTK_MU_BASE__'));
}));

test('used font retains both exact original binaries and ranges; complete original fallback remains',async()=>{
 const original=await readFile(join(root,assets,'font-resilience.css'),'utf8');
 const faces=[...original.matchAll(/@font-face\s*\{[^}]+\}/g)].map(m=>m[0]);assert.equal(faces.length,6);
 const used=faces.filter(s=>/font-weight:\s*400;/.test(s));assert.equal(used.length,2);
 const css=manifest.styles['font-resilience.css'];assert.equal((css.match(/@font-face/g)||[]).length,6);
 for(const face of used){const binary=face.match(/data:font\/woff2;base64,([^"\)]+)/)[1];assert(css.includes(binary),'Exact licensed font outlines');}
 for(const weight of[400,700,900])assert(css.includes('font-weight:'+weight+';'),'Complete actual-family face '+weight);
 for(const face of faces.filter(s=>!/font-weight:\s*400;/.test(s))){
  const binary=face.match(/data:font\/woff2;base64,([^"\)]+)/)[1];assert(!css.includes(binary),'Unused binary is not embedded');
  const exact=Object.keys(manifest.inputs).find(n=>n.includes('/parity/')&&manifest.inputs[n].sha256===sha(Buffer.from(binary,'base64')));assert(exact);
  assert(css.includes('__KTK_MU_BASE__'+exact),'Exact unused face remains externally available');
 }
});

test('production, other routes, private/mutating/unknown requests and unavailable readiness keep every original byte',async()=>fixture(async run=>{
 const cases=[{home:'https://krawlthroughkrakow.com/'},{site:'https://other.invalid/'},{content:'https://other.invalid/wp-content'},{admin:true},{loggedIn:true},{bundleReady:false},{withoutParser:true},{get:{unknown:'1'}},{server:{REQUEST_URI:'/staging/homepage-shortcode/'}},...Object.entries({HTTP_HOST:'other.invalid',REQUEST_METHOD:'POST',REQUEST_URI:'/staging/store2/',QUERY_STRING:'x=1',HTTP_AUTHORIZATION:'fixture',REDIRECT_HTTP_AUTHORIZATION:'fixture',HTTP_X_WP_NONCE:'fixture',HTTP_ORIGIN:'https://other.invalid'}).map(([k,v])=>({server:{[k]:v}}))];
 for(const context of cases)assert.equal(run(context).unchanged,true,JSON.stringify(context));
 for(const name of['QUERY_STRING','HTTP_AUTHORIZATION','REDIRECT_HTTP_AUTHORIZATION','HTTP_X_WP_NONCE','HTTP_ORIGIN'])assert.equal(run({server:{[name]:'0'}}).unchanged,true,name);
 for(const method of['GET','HEAD'])assert.equal(run({server:{REQUEST_METHOD:method,REQUEST_URI:'/staging/'}}).unchanged,false);
}));

test('missing, duplicate, commented or malformed dependencies reject atomically',async()=>fixture(async run=>{
 const before=run().input,link=before.match(/<link rel="stylesheet"[^>]+>/)[0],script=before.match(/<script src="[^"]+" defer><\/script>/)[0];
 const mutations=[before.replace(link,''),before.replace(link,link+link),before.replace(link,'<!--'+link+'-->'),before.replace(script,'<!--'+script+'-->'),before.replace('<script id="ktk-consent-bootstrap">','<script id="wrong-bootstrap">'),before.replace('id="ktk-consent-bootstrap"','id="ktk-consent-recovery"'),before.replace('<meta name="viewport" content="width=device-width, initial-scale=1">',''),before.replace('</head>','</head></head>')];
 for(const html of mutations)assert.equal(run({html}).unchanged,true,sha(html));
}));

test('every current input/output binding refuses changed or missing files before any document edit',async()=>fixture(async(run,owned)=>{
 for(const name of files.filter(name=>name.startsWith('staging/')&&!name.endsWith('performance-delivery.php'))){
  const path=join(owned,name),raw=await readFile(path);
  try{
   await writeFile(path,Buffer.concat([raw,Buffer.from('changed')]));assert.equal(run().unchanged,true,name+' changed');
   await rename(path,path+'.unavailable');assert.equal(run().unchanged,true,name+' missing');
  }finally{
   try{await rename(path+'.unavailable',path);}catch(error){if(error.code!=='ENOENT')throw error;}
   await writeFile(path,raw);
  }
 }
 assert.equal(run().unchanged,false,'Original dependency restoration recovers');
}));
