import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

// G-C06 changes only the shared copyright text, outside each article body.
export function reviseOwnerCopyright(){
 const nodes=document.querySelectorAll('#footer-info');
 if(nodes.length!==1||nodes[0].children.length||nodes[0].textContent!=='Copyright © 2018 Krawl Through Krakow Events')throw Error('Exact shared copyright source required');
 nodes[0].textContent='Copyright © 2026 Krawl Through Krakow Events';
}

// G-C01: use the existing two navigation lists and existing disclosure controls.
// Links, their order, attribution and click handlers are not replaced or cloned.
export function initializeOwnerNavigation(){
 function initialize(){
  if(window.__KTK_OWNER_NAVIGATION__)return;
  const header=document.querySelector('#main-header'),container=header?.querySelector(':scope > .container'),logo=header?.querySelector('#logo'),nav=header?.querySelector('#et-top-navigation'),top=nav?.querySelector('#top-menu'),menu=nav?.querySelector('#mobile_menu'),toggle=nav?.querySelector('.mobile_menu_bar');
  if(!header||!container||!logo||!nav||!top||!menu||!toggle)return;
  const items=[...top.children],overflow=[...menu.children];
  if(!items.length||items.length!==overflow.length||items.some((n,i)=>n.querySelector(':scope > a')?.textContent.trim()!==overflow[i].querySelector(':scope > a')?.textContent.trim()))return;
  window.__KTK_OWNER_NAVIGATION__=true;
  const mobile=matchMedia('(max-width: 980px)');let scheduled=false,previous=-1;
  const close=()=>{if(toggle.getAttribute('aria-expanded')==='true')toggle.click();};
  function update(){
   scheduled=false;
   // Phones always expose the complete overflow list. Repeated font/resize
   // notifications cannot change that partition and need no layout probe.
   if(mobile.matches&&previous===0)return;
   const active=document.activeElement,topIndex=items.findIndex(n=>n.contains(active)),menuIndex=overflow.findIndex(n=>n.contains(active));
   let count=0;
   if(!mobile.matches){
    for(const n of [...items,...overflow])n.hidden=false;
    // Only desktop fitting uses the original namespace/breakpoint height.
    delete nav.dataset.ktkProgressiveNav;
    nav.style.setProperty('--ktk-owner-header-height',container.getBoundingClientRect().height+'px');
    const rect=container.getBoundingClientRect(),logoRight=logo.getBoundingClientRect().right;
    nav.style.setProperty('--ktk-owner-logo-space',Math.ceil(logoRight-rect.left+24)+'px');
    nav.dataset.ktkProgressiveNav='true';nav.dataset.ktkNavOverflow='true';
    const style=getComputedStyle(nav),space=nav.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),gap=parseFloat(getComputedStyle(top).columnGap)||0,widths=items.map(n=>n.getBoundingClientRect().width);
    const full=widths.reduce((a,b)=>a+b,0)+gap*(items.length-1);
    if(full<=space)count=items.length;
    else{const allowance=space-44-16;let used=0;for(const width of widths){const next=used+(count?gap:0)+width;if(next>allowance)break;used=next;count++;}}
   }else nav.dataset.ktkProgressiveNav='true';
   items.forEach((n,i)=>n.hidden=i>=count);overflow.forEach((n,i)=>n.hidden=i<count);
   nav.dataset.ktkNavOverflow=String(count<items.length);nav.dataset.ktkVisibleLinks=String(count);
   toggle.setAttribute('aria-label',toggle.getAttribute('aria-expanded')==='true'?'Close menu':count?'More navigation options':'Open menu');
   if(previous!==count){
    close();
    if(topIndex>=count&&topIndex!==-1)toggle.focus({preventScroll:true});
    else if(menuIndex!==-1&&menuIndex<count)(items[menuIndex].querySelector('a[href]')||toggle).focus({preventScroll:true});
    else if(active===toggle&&count===items.length)items.at(-1).querySelector('a[href]')?.focus({preventScroll:true});
   }
   previous=count;
  }
  const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update);}};
  // The old ArrowDown handler selected the first item even when it was hidden.
  toggle.addEventListener('keydown',event=>{if(event.key!=='ArrowDown')return;event.preventDefault();event.stopImmediatePropagation();if(toggle.getAttribute('aria-expanded')!=='true')toggle.click();menu.querySelector(':scope > li:not([hidden]) a[href]')?.focus();},true);
  toggle.addEventListener('click',()=>{if(toggle.getAttribute('aria-expanded')!=='true')toggle.setAttribute('aria-label',Number(nav.dataset.ktkVisibleLinks)?'More navigation options':'Open menu');});
  addEventListener('resize',schedule);mobile.addEventListener('change',schedule);
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(schedule);observer.observe(container);observer.observe(logo);}
  document.fonts?.ready.then(schedule);document.fonts?.addEventListener('loadingdone',schedule);
  update();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
}

export async function buildGlobalOwnerAssets(directory,{homepage=false}={}){
 const cssFile=path.join(directory,homepage?'parity-runtime.css':'runtime.css'),jsFile=path.join(directory,homepage?'parity.js':'runtime.js');
 const css=await readFile(new URL('./global-owner-review.css',import.meta.url),'utf8');
 const start='/* BEGIN global owner review */',end='/* END global owner review */',anchor=homepage?'/* BEGIN homepage offer clearance */':'/* BEGIN compact menu keyboard focus */';
 const scriptStart='/* BEGIN owner progressive navigation */',scriptEnd='/* END owner progressive navigation */',scriptAnchor='/* BEGIN shared event promotion runtime */';
 const replace=(source,first,last,following,block)=>{
  if(source.split(following).length!==2)throw Error('Unique global owner insertion boundary required');
  const has=source.includes(first)||source.includes(last);
  if(has){if(source.split(first).length!==2||source.split(last).length!==2||source.indexOf(last)<source.indexOf(first)||source.slice(source.indexOf(last)+last.length,source.indexOf(following)).trim())throw Error('Global owner block boundary drift');source=source.slice(0,source.indexOf(first))+source.slice(source.indexOf(last)+last.length).trimStart();}
  return source.replace(following,block+'\n\n'+following);
 };
 const beforeCss=await readFile(cssFile,'utf8'),beforeJs=await readFile(jsFile,'utf8');
 const nextCss=replace(beforeCss,start,end,anchor,start+'\n'+css.trim()+'\n'+end),nextJs=replace(beforeJs,scriptStart,scriptEnd,scriptAnchor,scriptStart+'\n('+initializeOwnerNavigation.toString()+')();\n'+scriptEnd);
 if(beforeCss!==nextCss)await writeFile(cssFile,nextCss);
 if(beforeJs!==nextJs)await writeFile(jsFile,nextJs);
}

// Font builders reposition their blocks relative to the offer anchor. Remove
// only our exact style block before that pipeline, then reinstall it last.
export async function prepareGlobalOwnerStyles(file){
 const source=await readFile(file,'utf8'),start='/* BEGIN global owner review */',end='/* END global owner review */';
 if(!source.includes(start)&&!source.includes(end))return;
 const block=start+'\n'+(await readFile(new URL('./global-owner-review.css',import.meta.url),'utf8')).trim()+'\n'+end+'\n\n';
 if(source.split(start).length!==2||source.split(end).length!==2||source.split(block).length!==2)throw Error('Exact global owner style block required before rebuild');
 await writeFile(file,source.replace(block,''));
}
