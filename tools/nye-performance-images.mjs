import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

export async function loadNyePerformanceImages() {
  const manifest=JSON.parse(await readFile(new URL('./nye-performance-images.json',import.meta.url),'utf8'));
  const base=new URL('../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url);
  return verifyNyePerformanceImages(manifest,file=>readFile(new URL(file,base)));
}

export async function verifyNyePerformanceImages(manifest,readAsset) {
  if(manifest.version!==1||manifest.key!=='new-years-eve'||manifest.images.length!==3||manifest.background.length!==4
    ||manifest.images.map(row=>row.className).sort().join(',')!=='wp-image-8471,wp-image-9095,wp-image-9097')throw Error('Reviewed NYE image manifest required');
  const checks=new Map();
  for(const record of manifest.files){checks.set(record.source,record.sourceSHA256);checks.set(record.file,record.sha256);}
  for(const record of manifest.background)checks.set(record.file,record.sha256);
  for(const[file,expected]of checks){
    if(!/^media\/[a-zA-Z0-9._-]+$/.test(file)||!/^[a-f0-9]{64}$/.test(expected))throw Error('Bounded NYE image identity required');
    if(createHash('sha256').update(await readAsset(file)).digest('hex')!==expected)throw Error('Reviewed NYE image changed: '+file);
  }
  return manifest;
}

/** Only this page's reviewed photos; validate the complete operation before changing DOM. */
export function reviseNyePerformanceImages({key,images}) {
  if(key!=='new-years-eve')return [];
  if(new Set(images.map(image=>image.className)).size!==images.length)throw Error('Distinct NYE photo identities required');
  const changes=[];
  for(const image of images){
    if(!/^wp-image-\d+$/.test(image.className))throw Error('Known NYE photo class required');
    const matches=[...document.querySelectorAll('#main-content img.'+image.className)];
    if(matches.length!==image.expectedCount)throw Error('NYE photo count changed: '+image.className);
    const candidates=Object.entries(image.sources).sort((a,b)=>Number(a[0])-Number(b[0]));
    if(!candidates.length||candidates.some(([width,formats])=>!/^\d+$/.test(width)||!['avif','webp'].every(format=>new RegExp('^media/nye-photo-'+image.className.slice(9)+'-'+width+'-[a-f0-9]{12}\\.'+format+'$').test(formats[format]?.file||''))))throw Error('Complete NYE responsive photo required');
    for(const element of matches){
      for(const[attr,expected]of Object.entries({src:image.originalSrc,srcset:image.originalSrcset,sizes:image.originalSizes,width:image.originalWidth,height:image.originalHeight,loading:image.originalLoading,fetchpriority:image.originalPriority})){
        if(element.getAttribute(attr)!==expected)throw Error('NYE photo source changed: '+image.className+' '+attr);
      }
      if(element.closest('picture'))throw Error('NYE photo already has a picture wrapper');
      changes.push({element,image,candidates,before:element.outerHTML});
    }
  }
  return changes.map(({element,image,candidates,before})=>{
    const picture=document.createElement('picture');picture.dataset.ktkNyeImage=image.className;picture.style.display='contents';
    for(const format of ['avif','webp']){
      const source=document.createElement('source');source.type='image/'+format;
      source.srcset=candidates.map(([width,formats])=>'__KTK_PAGE_ASSETS__'+formats[format].file+' '+width+'w').join(', ');
      source.sizes=image.originalSizes;picture.append(source);
    }
    element.loading='lazy';element.removeAttribute('fetchpriority');element.replaceWith(picture);picture.append(element);
    return {type:'nye-responsive-photo',className:image.className,before,after:picture.outerHTML};
  });
}
