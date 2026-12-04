import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

export async function loadNyePerformanceImages() {
  const manifest=JSON.parse(await readFile(new URL('./nye-performance-images.json',import.meta.url),'utf8'));
  const base=new URL('../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url);
  return verifyNyePerformanceImages(manifest,file=>readFile(new URL(file,base)));
}

export async function verifyNyePerformanceImages(manifest,readAsset) {
  if(manifest.version!==1||manifest.key!=='new-years-eve'||manifest.images.length!==3||manifest.background.length!==4
    ||manifest.images.map(row=>row.className).sort().join(',')!=='wp-image-8471,wp-image-9095,wp-image-9097'||manifest.phoneCrop?.length!==2
    ||manifest.phoneCrop.some(v=>v.width!==824||v.height!==686||v.maxViewport!==480||JSON.stringify(v.sourceScaled)!=='[1280,686]'||JSON.stringify(v.crop)!=='[228,0,1052,686]'))throw Error('Reviewed NYE image manifest required');
  const checks=new Map();
  for(const record of manifest.files){checks.set(record.source,record.sourceSHA256);checks.set(record.file,record.sha256);}
  for(const record of manifest.background)checks.set(record.file,record.sha256);
  for(const record of manifest.phoneCrop)checks.set(record.file,record.sha256);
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
    const mobile=image.className==='wp-image-9095'?'min(80vw, 712px)':'80vw';
    if(!Array.isArray(image.displaySizes)||image.displaySizes.length!==image.expectedCount||image.displaySizes.some((sizes,index)=>sizes!==`(max-width: 980px) ${mobile}, ${index===0?'min(23.74vw, 569.6px)':image.className==='wp-image-9095'?'min(37.8vw, 712px)':'min(37.8vw, 907.2px)'}`))throw Error('Measured NYE image slot sizes required');
    for(const[index,element]of matches.entries()){
      for(const[attr,expected]of Object.entries({src:image.originalSrc,srcset:image.originalSrcset,sizes:image.originalSizes,width:image.originalWidth,height:image.originalHeight,loading:image.originalLoading,fetchpriority:image.originalPriority})){
        if(element.getAttribute(attr)!==expected)throw Error('NYE photo source changed: '+image.className+' '+attr);
      }
      if(element.closest('picture'))throw Error('NYE photo already has a picture wrapper');
      changes.push({element,image,candidates,sizes:image.displaySizes[index],before:element.outerHTML});
    }
  }
  return changes.map(({element,image,candidates,sizes,before})=>{
    const picture=document.createElement('picture');picture.dataset.ktkNyeImage=image.className;picture.style.display='contents';
    for(const format of ['avif','webp']){
      const source=document.createElement('source');source.type='image/'+format;
      source.srcset=candidates.map(([width,formats])=>'__KTK_PAGE_ASSETS__'+formats[format].file+' '+width+'w').join(', ');
      source.sizes=sizes;picture.append(source);
    }
    element.loading='lazy';element.removeAttribute('fetchpriority');element.sizes=sizes;element.replaceWith(picture);picture.append(element);
    return {type:'nye-responsive-photo',className:image.className,before,after:picture.outerHTML};
  });
}

/** Preserve the existing cover photograph while exposing it directly to the HTML scanner. */
export function reviseNyeHeroPicture({key,background,phoneCrop}) {
  if(key!=='new-years-eve')return [];
  const heroes=[...document.querySelectorAll('#main-content .et_pb_section_0')];
  if(heroes.length!==1)throw Error('One existing NYE hero required');
  const hero=heroes[0];
  if(hero.hasAttribute('style')||hero.children.length!==1||!hero.firstElementChild.matches('.et_pb_top_inside_divider')||hero.querySelector('picture,img,form,a,button'))throw Error('Review changed NYE hero before replacing decorative background');
  const formats=['avif','webp'];
  if(!Array.isArray(background)||background.length!==4||formats.some(format=>[1280,1916].some(width=>background.filter(v=>v.width===width&&new RegExp('^media/nye-fireworks-'+width+'-[a-f0-9]{12}\\.'+format+'$').test(v.file)).length!==1)))throw Error('Exact reviewed NYE hero variants required');
  if(!Array.isArray(phoneCrop)||phoneCrop.length!==2||formats.some(format=>phoneCrop.filter(v=>v.width===824&&v.height===686&&v.maxViewport===480&&new RegExp('^media/nye-fireworks-phone-824-[a-f0-9]{12}\\.'+format+'$').test(v.file)).length!==1))throw Error('Exact center-preserving NYE phone crop required');
  const before=hero.outerHTML,picture=document.createElement('picture');
  picture.dataset.ktkNyeHero='';picture.setAttribute('aria-hidden','true');
  picture.style.cssText='position: absolute; inset: 0px; display: block; z-index: 0; pointer-events: none;';
  for(const format of formats){
    const phone=phoneCrop.find(v=>v.file.endsWith('.'+format)),small=document.createElement('source');small.type='image/'+format;small.srcset='__KTK_PAGE_ASSETS__'+phone.file;small.media='(max-width: 480px)';picture.append(small);
    for(const width of[1280,1916]){
    const variant=background.find(v=>v.width===width&&v.file.endsWith('.'+format));
    const source=document.createElement('source');source.type='image/'+format;source.srcset='__KTK_PAGE_ASSETS__'+variant.file;
    if(width===1280)source.media='(max-width: 767px)';picture.append(source);
  }}
  const image=document.createElement('img');image.alt='';image.setAttribute('aria-hidden','true');image.width=1916;image.height=1027;image.loading='eager';image.setAttribute('fetchpriority','high');image.decoding='async';
  image.style.cssText='position: absolute; inset: 0px; display: block; width: 100%; height: 100%; object-fit: cover; object-position: 50% 50%;';
  image.src='__KTK_PAGE_ASSETS__media/c3ba6f2526c9-edited-header.jpg';picture.append(image);
  hero.style.setProperty('background-image','none','important');hero.append(picture);
  return[{type:'nye-decorative-hero-picture',before,after:hero.outerHTML}];
}
