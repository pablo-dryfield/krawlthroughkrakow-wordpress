import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildReviewedHomepageCss} from './homepage-reviewed-css.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(root+'/staging/wp-content/plugins/ktk-storefront/frontend/package.json');
const esbuild=require('esbuild'),postcss=require('postcss'),values=require('postcss-value-parser');
const assets='staging/wp-content/mu-plugins/ktk-homepage-assets/';
const sha=raw=>createHash('sha256').update(raw).digest('hex');
const marker='__KTK_MU_BASE__';
// Current complete JS/no-JS, menu and consent views use Passion One at 500,
// which selects its 400 face. Keep both Unicode ranges and all original faces.
// Copy changes must be reviewed before regenerating this font selection.
const reviewedFontSources={
 'ktk-homepage-shortcode.php':'090a4c1dded108e025151e0c777b9f22eeb0fbf5d562d090c146f330bdbe96a5',
 'ktk-homepage-assets/parity-seasonal-content.php':'e050e78df680b5256be16d5c788d39f378f00cc935020a7f79a139d1c52781c9',
 'ktk-homepage-assets/hero.php':'df9fd1f150ea237ce9ddbaddea1f0b438159d39f24d93c0e8394251d518eed57',
 'ktk-homepage-assets/hero-motion.php':'195d6ade7c08e5d2e495b0d036cf2cb86dda0851099afd709d2417b1e05ff439',
 'ktk-homepage-assets/hero-motion.css':'289abade1d02e6af487e9518a777b4cb1754cc34a6f8099857f04f65f124287a',
 'ktk-homepage-assets/hero-motion.js':'1d1f58dd05c1003f70f57c46a34869f5b241389689fe10c6cd91c4ead6ff29fa',
 'ktk-homepage-assets/reviews.php':'56e3f3e6b1fcdc6c4270756698056e2e1f3cfec81403bdcd8db66baa22581b98',
};

function portableCSS(css,source){
 const base=new URL(source,'https://ktk.invalid/mu/');
 const tree=postcss.parse(css);
 tree.walkDecls(declaration=>{
  const parsed=values(declaration.value);
  parsed.walk(node=>{
   if(node.type!=='function'||node.value.toLowerCase()!=='url')return;
   if(node.nodes.length!==1||!['word','string'].includes(node.nodes[0].type))throw Error('One literal CSS URL required');
   const url=node.nodes[0].value;
   if(/^(?:data:|https?:|\/\/|#)/i.test(url))return;
   const resolved=new URL(url,base);
   if(resolved.origin!==base.origin||!resolved.pathname.startsWith('/mu/'))throw Error('Unexpected relative CSS URL');
   node.nodes=[{type:'string',quote:'"',value:marker+resolved.pathname.slice(4)+resolved.search+resolved.hash}];
  });
  declaration.value=parsed.toString();
 });
 const result=tree.toString();
 if(/<\/?style\b|<script\b/i.test(result))throw Error('Unsafe inline stylesheet boundary');
 return result;
}

export async function buildHomepageCriticalDelivery({write=false}={}){
 if(esbuild.version!=='0.28.1')throw Error('Reviewed locked minifier required');
 const outputs=new Map(),inputs={},members={},styles={};
 for(const name of['parity.css','parity-runtime.css','hero.css','font-resilience.css','parity.js']){
  const raw=await readFile(root+'/'+assets+name);
  inputs['ktk-homepage-assets/'+name]={bytes:raw.length,sha256:sha(raw)};
  const source=name==='parity.css'?(await buildReviewedHomepageCss(raw.toString('utf8'))).css:raw.toString('utf8');
  const result=await esbuild.transform(source,{loader:name.endsWith('.css')?'css':'js',minify:true,legalComments:'inline',target:'esnext',charset:'utf8'});
  if(result.warnings.length)throw Error('Review minifier diagnostics');
  const min=Buffer.from(result.code),file=name.replace(/\.(css|js)$/,'.min.$1');
  outputs.set(assets+file,min);members[file]={bytes:min.length,sha256:sha(min)};
  if(name==='font-resilience.css'){
   const tree=postcss.parse(raw.toString('utf8')),faces=[];
   const fontFiles=['9a85f9dd83f8-normal.woff2','5ce9de1245a2-normal.woff2','439b984dd637-normal.woff2','4a7c7715e061-normal.woff2','cc2d52198935-normal.woff2','d9102ba86e67-normal.woff2'];
   const binaries=new Map();
   for(const font of fontFiles){
    const file='ktk-homepage-assets/parity/'+font,bytes=await readFile(root+'/staging/wp-content/mu-plugins/'+file);
    inputs[file]={bytes:bytes.length,sha256:sha(bytes)};binaries.set(bytes.toString('base64'),font);
   }
   tree.walkAtRules('font-face',face=>{
    const weight=face.nodes.find(n=>n.prop==='font-weight')?.value;
    const src=face.nodes.find(n=>n.prop==='src'),encoded=src?.value.match(/^url\("data:font\/woff2;base64,([^"]+)"\) format\("woff2"\)$/)?.[1];
    if(!encoded||!binaries.has(encoded))throw Error('Exact original licensed font required');
    // Keep every original face under its actual family name. Unused weights
    // reference their existing files rather than downloading embedded copies.
    if(weight!=='400')src.value='url("parity/'+binaries.get(encoded)+'") format("woff2")';
    faces.push(face.toString());
   });
   if(faces.length!==6||faces.filter(s=>/font-weight:\s*400;/.test(s)).length!==2)throw Error('Complete reviewed font coverage required');
   const used=await esbuild.transform(faces.join('\n'),{loader:'css',minify:true,target:'esnext',charset:'utf8'});
   if(used.warnings.length)throw Error('Review font diagnostics');
   styles[name]=portableCSS(used.code,'ktk-homepage-assets/'+name);
  }
 }
 for(const [file,expected]of Object.entries(reviewedFontSources)){
  const raw=await readFile(root+'/staging/wp-content/mu-plugins/'+file);
  if(sha(raw)!==expected)throw Error('Review homepage font usage before rebuilding: '+file);
  inputs[file]={bytes:raw.length,sha256:sha(raw)};
 }
 for(const file of['ktk-consent-assets/consent.css','ktk-homepage-assets/montserrat-variable-latin.woff2','ktk-homepage-assets/homepage-icons-critical-2418ec749d4d.woff2','ktk-homepage-assets/social-icons-homepage.woff2','ktk-homepage-assets/journey.js','ktk-homepage-assets/nojs-navigation.php','ktk-homepage-assets/integrations.php','ktk-homepage-assets/tag-loading.php','ktk-consent-assets/consent.js']){
  const raw=await readFile(root+'/staging/wp-content/mu-plugins/'+file);
  inputs[file]={bytes:raw.length,sha256:sha(raw)};
  if(file.endsWith('consent.css')){
   const result=await esbuild.transform(raw.toString('utf8'),{loader:'css',minify:true,legalComments:'inline',target:'esnext',charset:'utf8'});
   if(result.warnings.length)throw Error('Review consent stylesheet diagnostics');
   styles['consent.css']=portableCSS(result.code,file);
  }
 }
 const manifest=Buffer.from(JSON.stringify({version:1,minifier:'esbuild0.28.1',inputs,members,styles,scope:'Staging homepage CSS/script delivery only; original files and complete font coverage remain.'})+'\n');
 outputs.set(assets+'performance-manifest.json',manifest);
 const template=await readFile(root+'/tools/homepage-critical-delivery-template.php','utf8');
 if(template.split('__MANIFEST_SHA256__').length!==2)throw Error('One manifest binding required');
 outputs.set(assets+'performance-delivery.php',Buffer.from(template.replace('__MANIFEST_SHA256__',sha(manifest))));
 if(write){for(const [file,raw]of outputs)await writeFile(root+'/'+file,raw);}
 else for(const [file,raw]of outputs){if(!(await readFile(root+'/'+file)).equals(raw))throw Error('Rebuild homepage delivery: '+file);}
 return{passed:true,files:outputs.size,inputs:Object.keys(inputs).length,manifestBytes:manifest.length,manifestSHA256:sha(manifest)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await buildHomepageCriticalDelivery({write:process.argv.includes('--write')})));
