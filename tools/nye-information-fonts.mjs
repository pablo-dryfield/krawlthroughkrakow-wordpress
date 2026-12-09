import {readFile,writeFile,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {selectHowToJoinFonts} from './how-to-join-fonts.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');

export function nyeInformationFontManifest(inputs,environment){
 if(!['staging','production'].includes(environment)||inputs?.version!==1||inputs.page?.key!=='new-years-eve'||inputs.page?.route!=='/new-years-eve/'
  ||inputs.page.main_file!=='content/new-years-eve.html'||!/^shells\/[a-f0-9]{20}\.html$/.test(inputs.page.shell_file)||!/^styles\/[a-f0-9]{20}\.css$/.test(inputs.page.css))throw Error('Reviewed NYE information page required');
 const expected=['pages/new-years-eve.php',inputs.page.main_file,inputs.page.shell_file,inputs.page.css,'runtime.css','runtime.js','variable-fonts.php','font-resilience.css','nye-inline-styles.php'];
 for(const name of ['staging','production']){
  const row=inputs[name],names=Object.keys(row?.sources||{}),extra=names.filter(n=>!expected.includes(n));
  if(row?.home!==`https://krawlthroughkrakow.com/${name==='staging'?'staging/':''}`||names.length!==10||expected.some(n=>!names.includes(n))||extra.length!==1||!/^styles\/nye-deferred-[a-f0-9]{20}\.css$/.test(extra[0])||Object.values(row.sources).some(h=>!/^[a-f0-9]{64}$/.test(h)))throw Error('Complete reviewed NYE source identities required');
 }
 if(JSON.stringify(Object.keys(inputs.staging.sources))!==JSON.stringify(Object.keys(inputs.production.sources))||inputs.stylesheet?.file!=='styles/how-to-join-passion-400-bb49e67cc03b.css'||inputs.stylesheet.sha256!=='bb49e67cc03b83995f74fa6a9393adaa00e12733721d92e46ae5522167588439')throw Error('Existing complete original400 stylesheet required');
 return{home:inputs[environment].home,key:inputs.page.key,route:inputs.page.route,sources:{...inputs[environment].sources},stylesheet:{...inputs.stylesheet}};
}

export async function buildNyeInformationFonts(assets){
 const inputs=JSON.parse(await readFile(new URL('./nye-information-font-sources.json',import.meta.url),'utf8'));
 const manifest=nyeInformationFontManifest(inputs,'staging');
 for(const[name,hash]of Object.entries(manifest.sources))if((await lstat(path.join(assets,name))).isSymbolicLink()||sha(await readFile(path.join(assets,name)))!==hash)throw Error('Review changed NYE font source: '+name);
 const stylesheet=await readFile(path.join(assets,manifest.stylesheet.file));
 if((await lstat(path.join(assets,manifest.stylesheet.file))).isSymbolicLink()||sha(stylesheet)!==manifest.stylesheet.sha256||!stylesheet.equals(Buffer.from(selectHowToJoinFonts(await readFile(path.join(assets,'font-resilience.css'),'utf8')))))throw Error('Exact existing400 faces required');
 const bytes=JSON.stringify(manifest,null,2)+'\n';
 await writeFile(path.join(assets,'nye-information-fonts.json'),bytes);
 return{sha256:sha(bytes),bytes:Buffer.byteLength(bytes),stylesheet:manifest.stylesheet.file,stylesheetBytes:stylesheet.length};
}
