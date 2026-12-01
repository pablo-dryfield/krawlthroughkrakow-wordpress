import {build} from './consent/node_modules/esbuild/lib/main.js';
import {writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out=root+'/staging/wp-content/mu-plugins/ktk-consent-assets/';
const check=process.argv.includes('--check'),generated=new Map();
async function bundle(name,options){
 const result=await build({...options,bundle:true,minify:true,format:'iife',target:'es2020',platform:'browser',outfile:out+name,write:false,legalComments:'inline'});
 const body=Buffer.from(result.outputFiles[0].contents);generated.set(name,body);
 if(check){if(!(await readFile(out+name)).equals(body))throw Error('Generated consent asset differs: '+name);}else await writeFile(out+name,body);
}
await bundle('gpp.js',{entryPoints:[root+'/tools/consent/gpp.mjs'],banner:{js:'/*! IAB GPP @iabgpp/cmpapi 3.2.0, Apache-2.0. Bundled with KTK integration; see gpp-LICENSE.txt. */'}});
await bundle('gpp-stub.js',{stdin:{contents:"import '@iabgpp/stub';",resolveDir:root+'/tools/consent',sourcefile:'ktk-gpp-stub.mjs'},banner:{js:'/*! IAB GPP @iabgpp/stub 3.2.0, Apache-2.0; see gpp-LICENSE.txt. */'}});
for(const name of ['consent','consent-ui','receipts'])await bundle(name+'.min.js',{entryPoints:[out+name+'.js']});
const manifest={};
for(const name of ['consent.js','consent-ui.js','consent.min.js','consent-ui.min.js','consent.css','notice.html','receipts.js','receipts.min.js','gpp.js','gpp-stub.js']){
 const body=await readFile(out+name);manifest[name]={bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')};
}
const encoded=JSON.stringify(manifest,null,2)+'\n';
if(check){if(await readFile(out+'manifest.json','utf8')!==encoded)throw Error('Consent manifest differs');}else await writeFile(out+'manifest.json',encoded);
console.log(JSON.stringify({checked:check,gppBytes:manifest['gpp.js'].bytes,assets:Object.keys(manifest).length}));
