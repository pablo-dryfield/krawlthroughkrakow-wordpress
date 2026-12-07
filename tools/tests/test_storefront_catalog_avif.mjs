import {inverseNYEResolverBinding} from '../nye-thumbnail-source-inverse.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,mkdtemp,copyFile,writeFile,rm,rename,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';import{resolve,dirname,join,sep}from'node:path';import{fileURLToPath}from'node:url';import{execFileSync}from'node:child_process';import{createHash}from'node:crypto';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),P='staging/wp-content/plugins/ktk-storefront/',sha=b=>createHash('sha256').update(b).digest('hex');
test('all seven AVIF files, manifests and optional method availability fail back together without writes',async()=>{
 const owned=await mkdtemp(join(tmpdir(),'ktk-store-catalog-avif-'));
 const files=['tools/tests/storefront-public-stubs.php','tools/tests/test_storefront_catalog_avif.php'];
 for(const part of['includes','assets'])for(const e of await readdir(join(root,P,part),{withFileTypes:true})){assert(!e.isSymbolicLink());if(e.isFile()&&(part==='includes'||/\.(?:js|css|woff2)$/.test(e.name)))files.push(P+part+'/'+e.name);}
 const manifest=JSON.parse(await readFile(join(root,P,'includes/catalog-avif-images.json'))),images=Object.values(manifest.images).flatMap(image=>image.variants.map(v=>P+'assets/'+v.path));assert.equal(images.length,7);files.push(...images);
 try{
  for(const name of files){await mkdir(dirname(join(owned,name)),{recursive:true});await copyFile(join(root,name),join(owned,name));}
  const run=(disabled=false,label='baseline')=>{try{return execFileSync(process.env.PHP_BINARY||'php',[join(owned,'tools/tests/test_storefront_catalog_avif.php'),...(disabled?['--expect-disabled']:[])],{encoding:'utf8'});}catch(e){throw Error(label+': '+e.stdout+' '+e.stderr);}};
  assert.match(run(),/50\/50 passed/);
  const optional=[P+'includes/class-ktk-storefront-catalog-avif.php',P+'includes/catalog-avif-images.json',P+'includes/catalog-image-sizes.json',...images];
  for(const name of optional){const path=join(owned,name),original=await readFile(path);try{await writeFile(path,Buffer.concat([original,Buffer.from(' ')]));assert.match(run(true,name+' changed'),/retained exactly/);await writeFile(path,original);await rename(path,path+'.missing');assert.match(run(true,name+' missing'),/retained exactly/);await rename(path+'.missing',path);}finally{await writeFile(path,original);}}
  const shared=join(owned,P,'includes/class-ktk-storefront-public-content.php'),original=await readFile(shared),preceding=Buffer.from(await inverseNYEResolverBinding(root,original.toString('utf8'))),a=preceding.indexOf(Buffer.from('\tpublic static function catalog_avif_configuration()')),b=preceding.indexOf(Buffer.from('\tpublic static function catalog_image_attributes('),a);assert(a>=0&&b>a);const legacy=Buffer.concat([preceding.subarray(0,a),preceding.subarray(b)]);assert.equal(sha(legacy),'679117ef80787e2344d7ab2c6a620ff4da7b7852435f4fce2a0332134b849214');try{await writeFile(shared,legacy);assert.match(run(true,'older shared class without optional methods'),/retained exactly/);}finally{await writeFile(shared,original);}
  // Native Windows symlinks require an external OS privilege; CI covers POSIX.
  if(process.platform!=='win32'){
   for(const name of optional){const path=join(owned,name);await rename(path,path+'.target');try{await symlink(path+'.target',path);assert.match(run(true,name+' symlink'),/retained exactly/);}finally{await rm(path,{force:true});await rename(path+'.target',path);}}
   const path=join(owned,P,'assets/catalog-images');await rename(path,path+'.target');try{await symlink(path+'.target',path,'dir');assert.match(run(true,'catalogue directory symlink'),/retained exactly/);}finally{await rm(path,{force:true});await rename(path+'.target',path);}
  }
  assert.match(run(),/50\/50 passed/);
 }finally{const absolute=resolve(owned),base=resolve(tmpdir());assert(absolute.startsWith(base+sep)&&absolute.slice(base.length+1).startsWith('ktk-store-catalog-avif-'));await rm(absolute,{recursive:true,force:true});}
});
