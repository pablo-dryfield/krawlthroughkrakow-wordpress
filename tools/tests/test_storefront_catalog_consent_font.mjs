import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,mkdtemp,copyFile,writeFile,rm,rename,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,dirname,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),P='staging/wp-content/plugins/ktk-storefront/',M='staging/wp-content/mu-plugins/';
test('changed or missing font, consent, stylesheet and manifest sources preserve the original Store response',async()=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-store-optional-font-'));
 const files=['tools/catalog-style-inputs.json','tools/tests/storefront-public-stubs.php','tools/tests/storefront-style-processor-stub.php','tools/tests/test_storefront_catalog_consent_font.php'];
 for(const part of['includes','assets'])for(const e of await readdir(join(root,P,part),{withFileTypes:true})){assert(!e.isSymbolicLink());if(e.isFile()&&(part==='includes'||/\.(?:js|css|woff2)$/.test(e.name)))files.push(P+part+'/'+e.name);}
 const consent=['ktk-consent.php','ktk-consent-assets/notice.html','ktk-consent-assets/consent.css','ktk-homepage-assets/montserrat-variable-latin.woff2'];
 files.push(...consent.map(n=>M+n));
 try{
  for(const name of files){await mkdir(dirname(join(owned,name)),{recursive:true});await copyFile(join(root,name),join(owned,name));}
  const run=(disabled=false,label='baseline')=>{try{return execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/test_storefront_catalog_consent_font.php'),...(disabled?['--expect-disabled']:[])],{encoding:'utf8'});}catch(e){throw Error(label+': '+e.stdout+' '+e.stderr);}};
  assert.match(run(),/87\/87 passed/);
  for(const name of[...consent.map(n=>M+n),P+'assets/storefront-montserrat-latin.woff2',P+'assets/storefront.css',P+'assets/storefront.js',P+'includes/catalog-view-manifest.php',P+'includes/catalog-font-template.php',P+'includes/catalog-initial-styles-template.php']){
   const path=join(owned,name),before=await readFile(path),changed=name.endsWith('/catalog-view-manifest.php')?Buffer.from(before.toString().replace('"version":1','"version":999')):Buffer.concat([before,Buffer.from(' ')]);assert(!changed.equals(before));await writeFile(path,changed);assert.match(run(true,name+' changed'),/retained exactly/,name+' changed bytes');await writeFile(path,before);
   await rename(path,path+'.missing');assert.match(run(true,name+' missing'),/retained exactly/,name+' missing');await rename(path+'.missing',path);
  }
  // Windows symlinks require an external OS privilege; test the supported POSIX scope.
  if(process.platform!=='win32')for(const name of[...consent.map(n=>M+n),P+'assets/storefront-montserrat-latin.woff2']){const path=join(owned,name);await rename(path,path+'.target');await symlink(path+'.target',path);assert.match(run(true),/retained exactly/,name+' symlink');await rm(path);await rename(path+'.target',path);}
  assert.match(run(),/87\/87 passed/);
 }finally{const absolute=resolve(owned),base=resolve(tmpdir());assert(absolute.startsWith(base+sep)&&absolute.slice(base.length+1).startsWith('ktk-store-optional-font-'));await rm(absolute,{recursive:true,force:true});}
});
