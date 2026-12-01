import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../staging/wp-content/plugins/ktk-storefront/frontend/package.json',import.meta.url));
const {optimize}=require('svgo');
const assets=new URL('../staging/wp-content/mu-plugins/ktk-homepage-assets/',import.meta.url);
const originals={regular:'95ae7ee6a4c5fc951a20493c159427598d3f28b810a95191ca846f72548e4c7c',seasonal:'a6071047938e6dc52afd0fadb026d85496f7d3d744b602b9a27a798567e07aa7'};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

// Retain the original Illustrator assets and their existing negotiated endpoint.
// Compact derivatives round path coordinates, not the artwork's dimensions,
// colours, clipping, opacity or viewBox. Visual comparisons cover normal/2x sizes.
export async function buildHomepageCompactSvg({check=false}={}){
 const output={};
 for(const [stem,digest]of Object.entries(originals)){
  const original=await readFile(new URL('hero-statue-'+stem+'.svg',assets));
  if(sha(original)!==digest)throw Error('Review changed original hero artwork');
  const result=Buffer.from(optimize(original.toString('utf8'),{multipass:false,plugins:[{name:'convertPathData',params:{floatPrecision:1}},{name:'cleanupNumericValues',params:{floatPrecision:1}}]}).data);
  const name='hero-statue-'+stem+'-compact.svg';
  if(check){if(!result.equals(await readFile(new URL(name,assets))))throw Error('Rebuild compact hero artwork: '+name);}
  else await writeFile(new URL(name,assets),result);
  output[name]={originalSHA256:digest,sha256:sha(result),originalBytes:original.length,bytes:result.length};
 }
 return output;
}
if(process.argv[1]&&new URL(import.meta.url).pathname.replace(/^\/(\w:)/,'$1').toLowerCase()===process.argv[1].replaceAll('\\','/').toLowerCase())console.log(JSON.stringify(await buildHomepageCompactSvg({check:process.argv.includes('--check')})));
