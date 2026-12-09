/** Offline, exact production environment variants. No hosting or account client. */
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from './consent/node_modules/esbuild/lib/main.js';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const sha=value=>createHash('sha256').update(value).digest('hex');
export function exact(source,before,after,count=1){
 if(!before||source.split(before).length-1!==count||before===after)throw Error('Reviewed production environment anchor changed: '+before.slice(0,100));
 const result=source.split(before).join(after);
 if(result.split(after).join(before)!==source)throw Error('Production environment inverse failed');
 return result;
}
export function productionConsentPHP(source){
 source=exact(source,'/** Plugin Name: KTK First-Party Consent (staging pilot) */','/** Plugin Name: KTK First-Party Consent (reviewed production environment) */');
 source=exact(source,'/** Activation is explicit and cannot enable production, APIs, admin or another host. */','/** Explicit production variant; staging, APIs, admin and other hosts remain excluded. */');
 source=exact(source,"home_url('/') !== 'https://krawlthroughkrakow.com/staging/' || site_url('/') !== 'https://krawlthroughkrakow.com/staging/'","home_url('/') !== 'https://krawlthroughkrakow.com/' || site_url('/') !== 'https://krawlthroughkrakow.com/'");
 source=exact(source,"!str_starts_with($path, '/staging/')","!str_starts_with($path, '/') || str_starts_with($path, '/staging/')");
 source=exact(source,"~^/staging/(?:wp-admin","~^/(?:wp-admin");
 source=exact(source,"https://krawlthroughkrakow.com/staging/wp-content/mu-plugins/ktk-consent-assets/","https://krawlthroughkrakow.com/wp-content/mu-plugins/ktk-consent-assets/");
 source=exact(source,"'path' => '/staging/'","'path' => '/'");
 source=exact(source,'krawlthroughkrakow\\.com/staging/wp-content/','krawlthroughkrakow\\.com/wp-content/',2);
 source=exact(source,'cache/min/1/staging/wp-content/','cache/min/1/wp-content/');
 // The initializer changes only its production AJAX URL. The two observed
 // cached WordPress agent versions have identical pixel/configuration values.
 // Accept their exact complete bodies, rather than a permissive JS pattern.
 source=exact(source,'de332de462c2f02f6db63e5951badcd3d07cc0f348f75ffa648d48cc670dd34f','bb5375a4cf0840a1cc319aa4dc0b78f58009bb459de4c4765381b9a590716df7');
 // The reviewed WP7.2 body also changes only its production AJAX URL.
 source=exact(source,'84afe61b99dd3817add137c24a30c88d25aef62514410a4e559b52da57f986d6','494a1d354374260fc1bbd6597188ff9eaede92d4bf9224101357f948ec41fbc7');
 source=exact(source,'ddfa62be6283f197674657fbf14fb9c44deef063041c9898fc3f2eb1c9886953','882e19fdcc3057bab19b7c01ac8564ef3646b8b1148ec8b80b2091ae998601dc');
 source=exact(source,"$index = array_search(hash('sha256', $match[2]), $bodies, true);","$index = hash('sha256', $match[2]) === '1615bbfc4ff12ea6f519fd073c07e7653117f998c2d482c30168c0ec4c458f74' ? 1 : array_search(hash('sha256', $match[2]), $bodies, true);");
 const clarity=String.raw`    $clarityLoader='~<script\b(?=[^>]*\bid=["\']ktk-clarity-loader["\'])([^>]*)>(.*?)</script\s*>~is';
    if(preg_match_all($clarityLoader,$candidate,$loaders)!==1 || hash('sha256',$loaders[2][0])!=='eb3575bdd6a325645e2318aeb096616861bd758f80ad0ef40f5b8f3e7db54098' || preg_match('~\b(?:src|data-src|data-rocket-src|on[a-z]+)\s*=~i',$loaders[1][0])) { return ktk_consent_recovery_html($html); }
    $candidate=preg_replace_callback($clarityLoader,static function($m){$attrs=preg_replace('~\s*\btype\s*=\s*(["\']).*?\1~i','',$m[1]);return '<script type="text/plain" data-ktk-purpose="4"'.$attrs.'>'.$m[2].'</script>';},$candidate,1);
`;
 source=exact(source,"    $helper='~<script",clarity+"    $helper='~<script");
 const google=String.raw`    $ownedGTM='~<script\b(?=[^>]*\bid=["\']ktk-gtm-loader["\'])([^>]*)>(.*?)</script\s*>~is';
    $bridgeFile=__DIR__.'/ktk-homepage-assets/google-direct.js';
    if(preg_match_all($ownedGTM,$candidate,$gtm)===1 && hash('sha256',$gtm[2][0])==='a74f2a41b475f5ab398bc5bc6e40be05a92932b1df2981d62aba285ff0278d44' && !preg_match('~\b(?:src|data-src|data-rocket-src|on[a-z]+)\s*=~i',$gtm[1][0]) && is_file($bridgeFile) && hash_file('sha256',$bridgeFile)==='__GOOGLE_BRIDGE_SHA__') {
        $ads=substr_count($candidate,'id="ktk-google-ads-loader"');$config=substr_count($candidate,'id="ktk-google-ads-config"');
        $knownAds=$ads===0&&$config===0;
        if($ads===1&&$config===1 && preg_match_all('~<script\b(?=[^>]*\bid=["\']ktk-google-ads-loader["\'])([^>]*)>(.*?)</script\s*>~is',$candidate,$aw)===1 && preg_match_all('~<script\b(?=[^>]*\bid=["\']ktk-google-ads-config["\'])([^>]*)>(.*?)</script\s*>~is',$candidate,$awConfig)===1 && hash('sha256',$awConfig[2][0])==='520ee2c4da037eb0ce03a81a26f5955b22a54749fbf13caaa0948b998e0b9338' && !preg_match('~\b(?:src|data-src|data-rocket-src|on[a-z]+)\s*=~i',$awConfig[1][0]) && !preg_match('~\bon[a-z]+\s*=~i',$aw[1][0])) {
            $knownAds=(hash('sha256',$aw[2][0])==='e8702fb3e16dc9abee75e2392a2f8c739839654541fcf328f1bed290d063aa73' && !preg_match('~\b(?:src|data-src|data-rocket-src|data-suppressedsrc)\s*=~i',$aw[1][0])) || ($aw[2][0]==='' && preg_match_all('~\b(?:src|data-src|data-rocket-src)\s*=~i',$aw[1][0])===1 && preg_match('~\bsrc=["\']https://www\.googletagmanager\.com/gtag/js\?id=AW-956184209["\']~D',$aw[1][0]));
        }
        if($knownAds) {
            $bootstrap=$ads===0?'<script id="ktk-google-ads-loader" class="_iub_cs_skip" nowprocket data-cfasync="false" async src="https://www.googletagmanager.com/gtag/js?id=AW-956184209"></script><script id="ktk-google-ads-config" class="_iub_cs_skip" nowprocket data-cfasync="false">window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};window.gtag("js",new Date());window.gtag("config","AW-956184209");</script>':'';
            $replacement=$bootstrap.'<script id="ktk-google-bridge" class="_iub_cs_skip" nowprocket data-cfasync="false">'.file_get_contents($bridgeFile).'</script>';
            $candidate=preg_replace_callback($ownedGTM,static fn()=>$replacement,$candidate,1);
        }
    }
`;
 source=exact(source,"    $helper='~<script",google.replace('__GOOGLE_BRIDGE_SHA__',sha(readFileSync(root+'/staging/wp-content/mu-plugins/ktk-homepage-assets/google-direct.js')))+"    $helper='~<script");
 const recovery=String.raw`        if(preg_match('~\bid=["\']ktk-clarity-loader["\']~i',$m[1])) {$attrs=preg_replace('~\s*\btype\s*=\s*(["\']).*?\1~i','',$m[1]);return '<script type="text/plain" data-ktk-purpose="4"'.$attrs.'>'.$m[2].'</script>';}
`;
 source=exact(source,"        if(preg_match('~\\b(?:fbq|FacebookSignal)\\b~',$m[2])) {",recovery+"        if(preg_match('~\\b(?:fbq|FacebookSignal)\\b~',$m[2])) {");
 return source;
}
export function productionConsentActivation(source){
 source=exact(source,'/** Staging-only activation. Load this file last during the bounded release. */','/** Explicit production activation. Install last after dependencies and schema verify. */');
 source=exact(source,"home_url('/') === 'https://krawlthroughkrakow.com/staging/'","home_url('/') === 'https://krawlthroughkrakow.com/'");
 return exact(source,"site_url('/') === 'https://krawlthroughkrakow.com/staging/'","site_url('/') === 'https://krawlthroughkrakow.com/'");
}
export function productionConsentJS(source){
 source=exact(source,"config.path !== '/staging/'","(config.path !== '/' || w.location.pathname.startsWith('/staging/'))");
 source=exact(source,"'ktk_consent_staging_v1'","'ktk_consent_production_v1'");
 return exact(source,'ktk_consent_staging_choice_v1','ktk_consent_production_choice_v1',2);
}
export function productionReceiptJS(source){
 source=exact(source,"'ktk_consent_staging_receipts_v1'","'ktk_consent_production_receipts_v1'");
 source=exact(source,'ktk_consent_staging_receipt_v1','ktk_consent_production_receipt_v1',2);
 source=exact(source,"'/staging/wp-admin/admin-ajax.php?action=ktk_consent_receipt'","'/wp-admin/admin-ajax.php?action=ktk_consent_receipt'");
 return exact(source,'; Path=/staging/;','; Path=/;');
}
export function productionStorefront(source){
 function region(start,end,transform){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);if(a<0||b<0||source.indexOf(start,a+1)>=0)throw Error('Unique storefront environment region required');const before=source.slice(a,b),after=transform(before);source=source.slice(0,a)+after+source.slice(b);}
 region('\tpublic static function retired_staging_store_destination(', '\n\tpublic static function redirect_retired_staging_store()',value=>{
  value=exact(value,"home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'","home_url( '/' ) !== 'https://krawlthroughkrakow.com/'");
  value=exact(value,"site_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'","site_url( '/' ) !== 'https://krawlthroughkrakow.com/'");
  return exact(value,'#^/staging/store(?:/|\\?|$)#D','#^/store(?:/|\\?|$)#D');
 });
 // Zoom follows public_html_enabled(); retain that pilot and its existing
 // staging identity here. There is no independent zoom hostname guard.
 return source;
}

/** Promote the separately verified public GET renderer; utility routes retain their exclusions. */
export function productionPublicHTML(source){
 const start=source.indexOf('\tpublic static function public_html_enabled() {'),end=source.indexOf('\n\tpublic static function public_not_found()',start);
 if(start<0||end<0)throw Error('Unique public renderer identity required');
 const before=source.slice(start,end);
 let after=exact(before,"home_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'","home_url( '/' ) === 'https://krawlthroughkrakow.com/'");
 after=exact(after,"site_url( '/' ) === 'https://krawlthroughkrakow.com/staging/'","site_url( '/' ) === 'https://krawlthroughkrakow.com/'");
 return source.slice(0,start)+after+source.slice(end);
}

/** Use the source-reviewed single Google bridge at the production identity. */
export function productionTagLoading(source){
 source=exact(source,'/** Staging pilot: the existing Google tag owns Ads/linking; retain the exact event mapping. */','/** Reviewed production variant: the existing Google tag owns Ads/linking and the unchanged event mapping. */');
 return exact(source,"home_url( '/' ) !== 'https://krawlthroughkrakow.com/staging/'","home_url( '/' ) !== 'https://krawlthroughkrakow.com/'");
}

/** Only the two catalog-path checks change; payment/confirmation and GA4 code stay exact. */
export function productionLegacyJS(source){
 // The unchanged legacy mapper has different local names in the two reviewed builds.
 const anchors=[
  String.raw`if(c.origin!=="https://krawlthroughkrakow.com"||d.origin!==c.origin||d.pathname.replace(/\/+$/,"")!=="/staging/store2"||c.pathname.replace(/\/+$/,"")!=="/staging/store2"||!c.hash.startsWith("#!"))return null;`,
  String.raw`if(r.origin!=="https://krawlthroughkrakow.com"||n.origin!==r.origin||n.pathname.replace(/\/+$/,"")!=="/staging/store2"||r.pathname.replace(/\/+$/,"")!=="/staging/store2"||!r.hash.startsWith("#!"))return null;`,
 ];
 const matches=anchors.filter(anchor=>source.includes(anchor));
 if(matches.length!==1)throw Error('One reviewed legacy mapper required');
 const before=matches[0];
 return exact(source,before,before.replaceAll('"/staging/store2"','"/store2"'));
}

export async function buildProductionConsent(destination){
 const original=root+'/staging/wp-content/mu-plugins/',dir=path.resolve(destination);
 await mkdir(dir,{recursive:false});await mkdir(dir+'/ktk-consent-assets');
 await mkdir(dir+'/ktk-homepage-assets');await writeFile(dir+'/ktk-homepage-assets/google-direct.js',await readFile(original+'ktk-homepage-assets/google-direct.js'));
 const variants={};
 for(const name of ['consent.js','consent-ui.js','consent.min.js','consent-ui.min.js','consent.css','notice.html','receipts.js','receipts.min.js','receipts.php','gpp.js','gpp-stub.js','gpp-LICENSE.txt','manifest.json']){
  let value=await readFile(original+'ktk-consent-assets/'+name);
  if(name==='consent.js')value=Buffer.from(productionConsentJS(value.toString()));
  if(name==='receipts.js')value=Buffer.from(productionReceiptJS(value.toString()));
  if(name==='receipts.php')value=Buffer.from(exact(value.toString(),'/** A new, separate staging table. Installation requires the bounded release helper. */','/** A separate production table. Installation requires the bounded release helper. */'));
  await writeFile(dir+'/ktk-consent-assets/'+name,value);
 }
 for(const name of ['consent','receipts']){
  const contents=await readFile(dir+'/ktk-consent-assets/'+name+'.js','utf8');const result=await build({stdin:{contents,sourcefile:name+'.js'},bundle:true,minify:true,format:'iife',target:'es2020',platform:'browser',write:false,legalComments:'inline'});
  await writeFile(dir+'/ktk-consent-assets/'+name+'.min.js',result.outputFiles[0].contents);
 }
 const manifest={};for(const name of ['consent.js','consent-ui.js','consent.min.js','consent-ui.min.js','consent.css','notice.html','receipts.js','receipts.min.js','gpp.js','gpp-stub.js']){const body=await readFile(dir+'/ktk-consent-assets/'+name);manifest[name]={bytes:body.length,sha256:sha(body)};}
 await writeFile(dir+'/ktk-consent-assets/manifest.json',JSON.stringify(manifest,null,2)+'\n');
 for(const[name,transform]of[['ktk-consent.php',productionConsentPHP],['ktk-consent-activation.php',productionConsentActivation]])await writeFile(dir+'/'+name,transform(await readFile(original+name,'utf8')));
 for(const name of ['ktk-consent.php','ktk-consent-activation.php',...['consent.js','consent-ui.js','consent.min.js','consent-ui.min.js','consent.css','notice.html','receipts.js','receipts.min.js','receipts.php','gpp.js','gpp-stub.js','gpp-LICENSE.txt','manifest.json'].map(n=>'ktk-consent-assets/'+n)]){const body=await readFile(dir+'/'+name);variants[name]={source:dir+'/'+name,sha256:sha(body)};}
 return variants;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv[2]!=='--output'||!process.argv[3]||process.argv.length!==4)throw Error('Offline use: --output fresh-directory');
 console.log(JSON.stringify(await buildProductionConsent(process.argv[3]),null,2));
}
