import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const assets=new URL('../staging/wp-content/mu-plugins/ktk-homepage-assets/',import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
export const heroImageSources={
 regular:{width:490,height:613,sha256:'17a394c691694f2bce0d3379b43ad4188d62b77959a0f83f8216c2d4a52200d9'},
 seasonal:{width:296,height:617,sha256:'182a5c8cb9e8d9d9ebbdc29dca8ee5abfa94d1c1fe7f448885d9e77e09760bab'},
};
export const heroImageVariants=[
 ['regular',560,701,39316,'fcfd7f7c17a4ee5228db55e881267069da338a5b4a2ca99263b33f9a97920bce'],
 ['regular',840,1051,63248,'fbd7427f3170a725c50919279c61712d9e160a323654cf6c5355f55055e351dd'],
 ['regular',1120,1401,86382,'06aefd1efa0b07b90b2f7d7d76626f5387fbb2ed2d2b951726f2254916a661e3'],
 ['regular',1680,2102,130194,'50c35133648178b2c58bacc90f0d8a4e675ee4673d8516156e3c30f3e7191566'],
 ['seasonal',320,667,21907,'b680938e4f694bc4a02dca17a99b793f62feb79caa66559afce78a39803cc3f5'],
 ['seasonal',640,1334,47121,'9563e730da5fcdb3fb0a0ce6355b98d5f9425132def2a539e75cff74c6a07b87'],
 ['seasonal',960,2001,74085,'dbd4daf7ccc6d226da5cd36eeb3411aa55a128b1080d67ad5dba1c7512d8effc'],
].map(([stem,width,height,bytes,sha256])=>({stem,width,height,bytes,sha256,name:`hero-statue-${stem}-${width}.avif`}));

// The ordinary offline build verifies the committed derivatives, without loading
// an encoder or fetching packages. Optional reproduction requires Sharp 0.35.5.
// Original SVGs and the browser's vector fallback remain untouched.
export async function buildHomepageHeroImages({write=false,sharpModule}={}){
 const inputs={};
 for(const [stem,source]of Object.entries(heroImageSources)){
  const body=await readFile(new URL(`hero-statue-${stem}-compact.svg`,assets));
  if(sha(body)!==source.sha256)throw Error('Review changed hero source: '+stem);
  inputs[stem]=body;
 }
 let sharp;
 if(write){
  if(!sharpModule)throw Error('Explicit pinned Sharp module path required for reproduction');
  sharp=createRequire(import.meta.url)(path.resolve(sharpModule));
  for(const [name,version]of Object.entries({sharp:'0.35.5',vips:'8.18.7',rsvg:'2.63.2',aom:'3.15.1',heif:'1.23.5'}))if(sharp.versions[name]!==version)throw Error('Review changed hero encoder: '+name);
 }
 const output=[];
 for(const item of heroImageVariants){
  const source=heroImageSources[item.stem];
  const body=write?await sharp(inputs[item.stem],{density:72*item.width/source.width}).resize(item.width,item.height).ensureAlpha().raw().toBuffer({resolveWithObject:true}).then(raw=>sharp(raw.data,{raw:raw.info}).avif({quality:75,chromaSubsampling:'4:4:4',effort:6}).toBuffer()):await readFile(new URL(item.name,assets));
  if(body.length!==item.bytes||sha(body)!==item.sha256)throw Error('Review changed hero derivative: '+item.name);
  output.push({item,body});
 }
 // Validate every member before any write, including optional reproduction.
 if(write)for(const {item,body}of output)await writeFile(new URL(item.name,assets),body);
 return output.map(({item})=>item);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const i=process.argv.indexOf('--sharp-module');
 console.log(JSON.stringify(await buildHomepageHeroImages({write:process.argv.includes('--write'),sharpModule:i<0?undefined:process.argv[i+1]})));
}
