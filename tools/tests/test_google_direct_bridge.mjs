import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../../staging/wp-content/mu-plugins/ktk-homepage-assets/',import.meta.url);
const source=await readFile(new URL('google-direct.js',root),'utf8');
function run(initial=[]){const window={dataLayer:initial};vm.runInNewContext(source,{window});return window;}
const commands=w=>w.dataLayer.filter(i=>Object.prototype.toString.call(i)==='[object Arguments]').map(i=>JSON.parse(JSON.stringify([...i])));
test('queued and later order events keep destination, value, currency and transaction ID; unrelated events stay untouched',()=>{
 const original={event:'orderComplete',orderId:'ISOLATED-1',orderTotalValue:120};
 const w=run([original]);assert.equal(w.dataLayer[0],original);
 assert.deepEqual(commands(w),[['event','conversion',{send_to:'AW-956184209/M7k2CJWjnvobEJHt-McD',value:120,currency:'PLN',transaction_id:'ISOLATED-1'}]]);
 w.dataLayer.push({orderId:'ISOLATED-2',orderTotalValue:240});w.dataLayer.push({event:'unrelated'});assert.equal(commands(w).length,1);
 w.dataLayer.push({event:'orderComplete'});assert.equal(commands(w)[1][2].transaction_id,'ISOLATED-2');assert.equal(commands(w)[1][2].value,240);
 vm.runInNewContext(source,{window:w});w.dataLayer.push({event:'orderComplete',orderId:'ISOLATED-3',orderTotalValue:0});assert.equal(commands(w).length,3);
});
test('existing gtag and queue consumers retain their call context, commands and return values',()=>{
 const initial=[],consumed=[],calls=[];initial.push=function(...items){consumed.push(...items);return Array.prototype.push.apply(this,items);};
 const window={dataLayer:initial,gtag:function(...args){calls.push(args);}};vm.runInNewContext(source,{window});
 const result=window.dataLayer.push({event:'orderComplete',orderId:'ISOLATED',orderTotalValue:12});assert.equal(result,2);assert.equal(consumed.length,2);assert.equal(calls.length,1);
 window.dataLayer.push(['consent','update',{}],null,{event:'other'});assert.equal(calls.length,1);
});
test('only the exact owned bootstrap is replaced on the exact staging site; other hosts, production and drift are unchanged',()=>{
 const file=fileURLToPath(new URL('tag-loading.php',root));
 const transform=(head,home)=>execFileSync('php',['-r','define("ABSPATH",__DIR__);function home_url($p){return $GLOBALS["home"];} $GLOBALS["home"]=$argv[2];require $argv[1];echo ktk_homepage_single_google_head(stream_get_contents(STDIN));',file,home],{input:head,encoding:'utf8'});
 const phpSource=execFileSync('php',['-r','echo file_get_contents($argv[1]);',file],{encoding:'utf8'});
 const original=phpSource.match(/<script id="ktk-gtm-loader"[^\n]+<\/script>/)[0],head='before'+original+'after';
 const next=transform(head,'https://krawlthroughkrakow.com/staging/');assert.ok(next.startsWith('before<script id="ktk-google-bridge"'));assert.ok(next.endsWith('</script>after'));assert.ok(next.includes(source));
 for(const home of ['https://krawlthroughkrakow.com/','https://other.invalid/staging/','http://krawlthroughkrakow.com/staging/'])assert.equal(transform(head,home),head);
 for(const changed of [head+original,head.replace('GTM-PHXGRZ','GTM-OTHER'),head.replace('j.async=true','j.async=false'),'unrelated'])assert.equal(transform(changed,'https://krawlthroughkrakow.com/staging/'),changed);
});
