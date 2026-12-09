import {readFile,writeFile,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import postcss from '../staging/wp-content/plugins/ktk-storefront/frontend/node_modules/postcss/lib/postcss.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function selectHowToJoinFonts(css){
 const root=postcss.parse(css),faces=[];
 root.walkAtRules('font-face',face=>{
  const values=Object.fromEntries(face.nodes.filter(n=>n.type==='decl').map(n=>[n.prop,n.value]));
  if(values['font-family']!=='"Passion One"'||!['400','700','900'].includes(values['font-weight'])||values['font-style']!=='normal'||values['font-display']!=='swap')throw Error('Review changed Passion One declaration');
  if(values['font-weight']==='400')faces.push(face.toString());
 });
 if(root.nodes.filter(n=>n.type==='atrule').length!==6||faces.length!==2)throw Error('Exact six original faces required');
 const css400='/* Exact existing Passion One400 Latin and Latin-ext faces for current How to Join. */\n'+faces.join('\n')+'\n';
 if(sha(css400)!=='bb49e67cc03b83995f74fa6a9393adaa00e12733721d92e46ae5522167588439')throw Error('Review complete original400 faces after any font change');
 return css400;
}
export async function buildHowToJoinFonts(assets){
 const sources=JSON.parse(await readFile(new URL('./how-to-join-font-sources.json',import.meta.url),'utf8'));
 for(const[name,hash]of Object.entries(sources))if((await lstat(path.join(assets,name))).isSymbolicLink()||sha(await readFile(path.join(assets,name)))!==hash)throw Error('Review How to Join source: '+name);
 const css=selectHowToJoinFonts(await readFile(path.join(assets,'font-resilience.css'),'utf8'));
 const file='styles/how-to-join-passion-400-'+sha(css).slice(0,12)+'.css';
 await writeFile(path.join(assets,file),css);
 const manifest={home:'https://krawlthroughkrakow.com/staging/',sources,stylesheet:{file,sha256:sha(css)}};
 const bytes=JSON.stringify(manifest,null,2)+'\n';
 await writeFile(path.join(assets,'how-to-join-fonts.json'),bytes);
 return{sha256:sha(bytes),file,bytes:Buffer.byteLength(css)};
}
