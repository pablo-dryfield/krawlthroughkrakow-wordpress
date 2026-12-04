import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {productionNyeConsentBuffer,productionNyeRuntimeBinding} from '../nye-production-variant.mjs';
import {createHash} from 'node:crypto';

const source=readFileSync(new URL('../../staging/wp-content/mu-plugins/ktk-code-pages.php',import.meta.url),'utf8');
test('runtime binding changes one hash and rejects every unrelated runtime difference',()=>{
 const hash=value=>createHash('sha256').update(value).digest('hex');
 const canonical="(function(){\n/* Navigation stays exact */\n  document.querySelectorAll('form[data-ktk-form]').forEach(function(form){\n    form.staging = true;\n  });\n})();\n/* Later modules stay exact */\n";
 const production=canonical.replace('form.staging = true','form.production = true');
 const bundle="return array('runtime_sha256'=>'"+hash(canonical)+"','other'=>'exact');";
 const result=productionNyeRuntimeBinding(bundle,canonical,production);
 assert.equal(result.replace(hash(production),hash(canonical)),bundle);
 assert.equal(productionNyeRuntimeBinding(bundle,canonical,canonical),bundle);
 assert.throws(()=>productionNyeRuntimeBinding(bundle,canonical,production.replace('Navigation stays exact','Navigation changed')),/Only the existing production form initializer/);
 assert.throws(()=>productionNyeRuntimeBinding(bundle,canonical,production+'changed'),/Only the existing production form initializer/);
 assert.throws(()=>productionNyeRuntimeBinding(bundle,canonical,production.replace("form[data-ktk-form]","form[data-other]")),/One existing form initializer/);
 assert.throws(()=>productionNyeRuntimeBinding(bundle+bundle,canonical,production),/anchor changed/);
 assert.throws(()=>productionNyeRuntimeBinding(bundle.replace(hash(canonical),'0'.repeat(64)),canonical,production),/anchor changed/);
});
test('NYE production variant has a complete two-anchor inverse',()=>{
 const production=productionNyeConsentBuffer(source);
 const inverse=production.replace("home_url('/') !== 'https://krawlthroughkrakow.com/' ||\n        site_url('/') !== 'https://krawlthroughkrakow.com/' ||","home_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||")
  .replace("PHP_URL_PATH) !== '/new-years-eve/'","PHP_URL_PATH) !== '/staging/new-years-eve/'");
 assert.equal(inverse,source);
 assert.throws(()=>productionNyeConsentBuffer(production),/anchor changed/);
 assert.throws(()=>productionNyeConsentBuffer(source.replace('// The consent buffer starts at -10000.','// changed')),/exact NYE consent/);
 assert.throws(()=>productionNyeConsentBuffer(source+'\n// The consent buffer starts at -10000.'),/exact NYE consent/);
});

test('actual production callback is restricted to public GET/HEAD NYE with both site identities',()=>{
 const production=productionNyeConsentBuffer(source);
 const begin=production.indexOf('// The consent buffer starts at -10000.'),end=production.indexOf('\nfunction ktk_pages_definition(',begin);
 const script=String.raw`
$callback=null;$priority=null;
function add_action($name,$fn,$order){$GLOBALS['callback']=$fn;$GLOBALS['priority']=$order;}
function ktk_consent_enabled(){return $GLOBALS['enabled'];}
function home_url($path){return $GLOBALS['home'];}
function site_url($path){return $GLOBALS['site'];}
function ktk_pages_nye_inline_consent_css($value){return$value;}
eval(base64_decode($argv[1],true));
$cases=array(
array('GET','/new-years-eve/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',true),
array('HEAD','/new-years-eve/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',true),
array('POST','/new-years-eve/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',false),
array('GET','/staging/new-years-eve/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',false),
array('GET','/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',false),
array('GET','/contact/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',false),
array('GET','/wp-json/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',false),
array('GET','/new-years-eve/','other.example',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',false),
array('GET','/new-years-eve/','krawlthroughkrakow.com',false,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/',false),
array('GET','/new-years-eve/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/staging/','https://krawlthroughkrakow.com/',false),
array('GET','/new-years-eve/','krawlthroughkrakow.com',true,'https://krawlthroughkrakow.com/','https://krawlthroughkrakow.com/staging/',false));
foreach($cases as[$method,$path,$host,$enabled,$home,$site,$expected]){
 $_SERVER['REQUEST_METHOD']=$method;$_SERVER['REQUEST_URI']=$path;$_SERVER['HTTP_HOST']=$host;
 $GLOBALS['enabled']=$enabled;$GLOBALS['home']=$home;$GLOBALS['site']=$site;
 $before=ob_get_level();$callback();$actual=ob_get_level()===$before+1;if($actual)ob_end_clean();
 if($actual!==$expected)throw new RuntimeException('Unexpected callback activation');
}
echo json_encode(array('passed'=>true,'cases'=>count($cases),'priority'=>$priority));`;
 const result=JSON.parse(execFileSync('php',['-r',script,Buffer.from(production.slice(begin,end)).toString('base64')],{encoding:'utf8'}));
 assert.equal(result.passed,true);assert.equal(result.cases,11);assert.equal(result.priority,-10001);
});
