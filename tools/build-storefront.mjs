/** Compile in an owned temporary directory; preserve committed static catalogue assets. */
import {readFile,readdir,mkdtemp,mkdir,writeFile,rename,rm} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import {tmpdir} from 'node:os';
import {resolve,dirname,join,relative,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),plugin=join(root,'staging/wp-content/plugins/ktk-storefront'),frontend=join(plugin,'frontend'),assets=join(plugin,'assets');
const sha=b=>createHash('sha256').update(b).digest('hex');
async function files(dir){const out=[];for(const entry of await readdir(dir,{withFileTypes:true})){if(entry.isSymbolicLink())throw Error('Asset symlinks require review');const path=join(dir,entry.name);if(entry.isDirectory())out.push(...await files(path));else if(entry.isFile())out.push(path);else throw Error('Unsupported asset type')}return out;}
const before=new Map(await Promise.all((await files(assets)).map(async p=>[relative(assets,p),sha(await readFile(p))])));
// These committed image derivatives are build inputs, not Vite emissions.
const manifest=JSON.parse(await readFile(join(plugin,'includes/catalog-image-sizes.json'),'utf8'));
for(const image of Object.values(manifest.images))for(const variant of image.variants){
 if(!/^(?:catalog|product)-images\/[a-zA-Z0-9._-]+$/.test(variant.path)||before.get(variant.path.split('/').join(sep))!==variant.sha256)throw Error('Current catalogue image witness missing or changed: '+variant.path);
}
const temporary=await mkdtemp(join(tmpdir(),'ktk-storefront-build-'));
try{
 const output=join(temporary,'generated');
 execFileSync(process.execPath,[join(frontend,'node_modules/vite/bin/vite.js'),'build','--outDir',output],{cwd:frontend,stdio:'inherit'});
 const emitted=await files(output),names=new Set();
 for(const path of emitted){
  const name=relative(output,path),portable=name.split(sep).join('/');
  if(!/^(?:storefront(?:-[a-zA-Z0-9._-]+)?\.(?:js|css|woff2)|product-images\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|webp|avif|png))$/.test(portable))throw Error('Review new generated asset: '+portable);
  names.add(name);
 }
 if(!names.has('storefront.js')||!names.has('storefront.css'))throw Error('Complete client and stylesheet required');
 for(const path of emitted){const name=relative(output,path),target=join(assets,name);await mkdir(dirname(target),{recursive:true});const own=target+'.build-'+randomBytes(8).toString('hex')+'.tmp';const raw=await readFile(path);let created=false;try{await writeFile(own,raw,{flag:'wx'});created=true;await rename(own,target);}finally{if(created)await rm(own,{force:true})}if(sha(await readFile(target))!==sha(raw))throw Error('Generated asset copy differs: '+name);}
 for(const [name,hash]of before)if(!names.has(name)&&sha(await readFile(join(assets,name)))!==hash)throw Error('Static asset changed during build: '+name);
 console.log(JSON.stringify({passed:true,generated:emitted.length,preservedStatic:[...before.keys()].filter(n=>!names.has(n)).length,scope:'Local build only; no static asset deletion or hosting operation'}));
}finally{
 if(dirname(resolve(temporary))!==resolve(tmpdir())||!basename(temporary).startsWith('ktk-storefront-build-'))throw Error('Owned build cleanup boundary');
 await rm(temporary,{recursive:true,force:true});
}
