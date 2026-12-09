/** Build data-only product presentation fragments from the shared React tree. */
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {pathToFileURL} from 'node:url';

const sha=b=>createHash('sha256').update(b).digest('hex');
function once(value,old,next){
 if(value.split(old).length!==2)throw Error('One exact generated fragment required: '+old.slice(0,100));
 return value.replace(old,next);
}
function element(value,tag,className){
 const openings=[...value.matchAll(new RegExp('<'+tag+'\\b[^>]*>','g'))].filter(m=>(m[0].match(/\bclass="([^"]*)"/)?.[1]||'').split(' ').includes(className));
 if(openings.length!==1)throw Error('One source element required: '+tag+'.'+className);
 const start=openings[0].index,pattern=new RegExp('<\\/?'+tag+'\\b[^>]*>','g');pattern.lastIndex=start;
 let depth=0,match;
 while((match=pattern.exec(value))){depth+=match[0].startsWith('</')?-1:1;if(depth===0)return value.slice(start,pattern.lastIndex);}
 throw Error('Unclosed generated source element: '+className);
}
function inner(value){return value.slice(value.indexOf('>')+1,value.lastIndexOf('</'));}

export async function buildProductViewTemplates({root,productId=28}){
 if(![28,32].includes(productId))throw Error('Only reviewed public products are supported');
 const plugin=join(root,'staging/wp-content/plugins/ktk-storefront'),frontend=join(plugin,'frontend');
 const require=createRequire(join(frontend,'package.json'));
 process.env.NODE_ENV='production';
 const React=require('react'),{renderToString}=require('react-dom/server'),esbuild=require('esbuild');
 const source=await readFile(join(frontend,'src/ProductView.jsx'),'utf8');
 const temporary=await mkdtemp(join(tmpdir(),'ktk-product-view-build-'));
 let bound;
 try{
  const sharedReact={name:'one-shared-server-react',setup(build){build.onResolve({filter:/^react(?:-dom)?$/},args=>({path:pathToFileURL(require.resolve(args.path)).href,external:true}));}};
  const input=source+"\nexport { default as BoundProductImage } from './ProductImage';\n";
  const compiled=await esbuild.build({stdin:{contents:input,loader:'jsx',resolveDir:join(frontend,'src'),sourcefile:'product-view-generator.jsx'},bundle:true,platform:'node',format:'esm',write:false,plugins:[sharedReact],define:{'process.env.NODE_ENV':'"production"'},logLevel:'silent'});
  const file=join(temporary,'view.mjs');await writeFile(file,compiled.outputFiles[0].text);
  try{bound=await import(pathToFileURL(file));}catch(error){throw Error('Shared product view import failed: '+error.message);}
 }finally{
  if(dirname(resolve(temporary))!==resolve(tmpdir())||!basename(temporary).startsWith('ktk-product-view-build-'))throw Error('Owned product build cleanup boundary');
  await rm(temporary,{recursive:true,force:true});
 }
 const originals=JSON.parse(await readFile(join(plugin,'includes/product-image-sizes.json'),'utf8'));
 const thumbnails=JSON.parse(await readFile(join(plugin,'includes/product-thumbnail-images.json'),'utf8'));
 const nativeMedia=productId===32?JSON.parse(await readFile(join(plugin,'includes/product-responsive-32.json'),'utf8')):null;
 if(nativeMedia){delete nativeMedia.files;if(nativeMedia.productId!==32||Object.keys(nativeMedia.images).length!==14)throw Error('Reviewed NYE media required');}
 const urls=Object.keys((nativeMedia||originals).images);
 if(originals.productId!==28||urls.length!==(productId===32?14:8)||thumbnails.productId!==28)throw Error('Review changed product media registry');
 const config={assetBaseUrl:'https://krawlthroughkrakow.com/staging/wp-content/plugins/ktk-storefront/assets/',publicGalleryAvif:true,publicGalleryThumbnails:thumbnails,publicProductMedia:nativeMedia};
 const noop=()=>{},product={id:productId,name:'__KTK_PRODUCT_NAME__',slug:productId===32?'nye-pub-crawl-32':'pub-crawl-28'};
 const probeContent={gallery:urls.slice(0,2),summary:'__KTK_SUMMARY__',description:'__KTK_DESCRIPTION__',highlights:['__KTK_HIGHLIGHT__'],meetingPoint:{name:'__KTK_MEETING_NAME__',address:'__KTK_MEETING_ADDRESS__',instructions:'__KTK_MEETING_INSTRUCTIONS__',mapUrl:'__KTK_MAP_URL__'},importantInformation:['__KTK_IMPORTANT_ITEM__'],pastCampaign:null};
 const policy={title:'__KTK_POLICY_TITLE__',summary:'__KTK_POLICY_SUMMARY__',items:[{title:'__KTK_POLICY_ITEM_TITLE__',description:'__KTK_POLICY_ITEM_DESCRIPTION__'}]};
 function Link({path='',navigate,children,...props}){if(path)throw Error('Unexpected public view link');return React.createElement('a',{...props,href:'__KTK_STORE_URL__'},children);}
 function view(content=probeContent,cancellationPolicy=policy){
  return React.createElement(bound.default,{product,content,basePrice:10001,cancellationPolicy,activeImage:0,setActiveImage:noop,navigate:noop,money:{format:n=>{if(n!==10001)throw Error('Unexpected generated price');return '__KTK_PRICE__';}},config,StorefrontLink:Link,ProductArt:()=>{throw Error('Unsupported art fallback in generated public product');},booking:React.createElement(bound.PublicProductBooking,{contactUrl:'__KTK_CONTACT_URL__'}),semanticHeadings:true,bookingClassName:'ktk-public-booking'});
 }
 let body=renderToString(React.createElement('div',{className:'ktk-app'},React.createElement('button',{className:'ktk-cart-link',type:'button',disabled:true},'Cart ',React.createElement('span',null,0)),view()));
 const templates={};
 // Every optional subtree comes from the real component, rather than a second
 // independently maintained copy of its HTML.
 const description=element(body,'section','ktk-product-story');
 templates.description=description;body=once(body,description,'__KTK_DESCRIPTION_SECTION__');
 const inclusions=element(body,'section','ktk-inclusions');
 const highlightMatches=inclusions.match(/<article\b[^>]*>[\s\S]*?<\/article>/g);
 if(highlightMatches?.length!==1)throw Error('One generated inclusion item required');
 templates.highlight=once(highlightMatches[0],'01','__KTK_HIGHLIGHT_INDEX__');
 templates.inclusions=once(inclusions,highlightMatches[0],'__KTK_HIGHLIGHTS__');
 body=once(body,inclusions,'__KTK_INCLUSIONS_SECTION__');
 const practical=element(body,'section','ktk-practical-info');
 let meeting=element(practical,'div','ktk-practical-info__section--meeting');
 for(const [name,markup]of Object.entries({meetingHeading:'<h2>__KTK_MEETING_NAME__</h2>',meetingAddress:'<p>__KTK_MEETING_ADDRESS__</p>',meetingInstructions:'<strong>__KTK_MEETING_INSTRUCTIONS__</strong>'})){
  templates[name]=markup;meeting=once(meeting,markup,'__KTK_'+name.replace(/^meeting/,'MEETING_').toUpperCase()+'__');
 }
 const map=meeting.match(/<a\b[^>]*href="__KTK_MAP_URL__"[^>]*>[\s\S]*?<\/a>/g);
 if(map?.length!==1)throw Error('One generated meeting map required');
 templates.meetingMap=map[0];meeting=once(meeting,map[0],'__KTK_MEETING_MAP__');templates.meeting=meeting;
 const important=element(practical,'div','ktk-practical-info__section--important');
 const item='<li>__KTK_IMPORTANT_ITEM__</li>';templates.importantItem=item;templates.important=once(important,item,'__KTK_IMPORTANT_ITEMS__');
 templates.practical=once(once(practical,element(practical,'div','ktk-practical-info__section--meeting'),'__KTK_MEETING_SECTION__'),important,'__KTK_IMPORTANT_SECTION__');
 body=once(body,practical,'__KTK_PRACTICAL_SECTION__');
 const cancellation=element(body,'section','ktk-cancellation-policy');
 const policyItem=cancellation.match(/<article\b[^>]*>[\s\S]*?<\/article>/g);
 if(policyItem?.length!==1)throw Error('One generated policy item required');
 templates.policyItem=policyItem[0];
 const policyItems=element(cancellation,'div','ktk-cancellation-policy__items');
 templates.policyItems=once(policyItems,policyItem[0],'__KTK_POLICY_ITEMS__');
 const summary='<p>__KTK_POLICY_SUMMARY__</p>';templates.policySummary=summary;
 templates.policy=once(once(cancellation,policyItems,'__KTK_POLICY_ITEMS_SECTION__'),summary,'__KTK_POLICY_SUMMARY_SECTION__');
 body=once(body,cancellation,'__KTK_POLICY_SECTION__');
 const gallery=element(body,'section','ktk-gallery');
 const stage=element(gallery,'div','ktk-gallery__stage'),stageInner=inner(stage),counter='<span>01<!-- --> / <!-- -->02</span>';
 if(!stageInner.endsWith(counter))throw Error('Review changed gallery count serialization');
 const stageImage=stageInner.slice(0,-counter.length);
 templates.gallery=once(once(gallery,stageImage,'__KTK_STAGE_IMAGE__'),counter,'<span>01<!-- --> / <!-- -->__KTK_GALLERY_COUNT__</span>');
 const thumbs=element(templates.gallery,'div','ktk-gallery__thumbs'),buttons=thumbs.match(/<button\b[^>]*>[\s\S]*?<\/button>/g);
 if(buttons?.length!==2)throw Error('Two generated thumbnail probes required');
 templates.thumbnailButton=once(once(once(once(buttons[0],inner(buttons[0]),'__KTK_THUMB_IMAGE__'),'class="is-active"','class="__KTK_THUMB_CLASS__"'),'aria-pressed="true"','aria-pressed="__KTK_THUMB_PRESSED__"'),'Show image 1','Show image __KTK_THUMB_INDEX__');
 templates.thumbnails=once(thumbs,buttons.join(''),'__KTK_THUMB_BUTTONS__');
 templates.gallery=once(templates.gallery,thumbs,'__KTK_THUMBNAILS__');
 body=once(body,gallery,'__KTK_GALLERY__');templates.view=body;
 function image(url,role){
  const props={productId,imageUrl:url,role,assetBaseUrl:config.assetBaseUrl,modernEnabled:true,nativeMedia,thumbnailImages:thumbnails,alt:role==='stage'?'__KTK_IMAGE_ALT__':''};
  if(role==='thumbnail')props.loading='lazy';
  // The original NYE public cover bypasses Rocket's JavaScript lazy loader.
  // Retain that delivery hint when the same images become hydrated markup;
  // thumbnails still use their original native loading="lazy" behavior.
  if(productId===32)props['data-no-lazy']='1';
  props.decoding='async';props.fetchPriority=role==='stage'?'high':'low';
  // React's optional resource hints are hoisted outside the element tree.
  // The existing source-owned head hint retains discovery/format ownership.
  return renderToString(React.createElement(bound.BoundProductImage,props)).replace(/^(?:<link\b[^>]*\/>)+/,'');
 }
 const media=Object.fromEntries(urls.map(url=>[url,{stage:image(url,'stage'),thumbnail:image(url,'thumbnail')}]));
 const fallback={stage:image('__KTK_IMAGE_URL__','stage'),thumbnail:image('__KTK_IMAGE_URL__','thumbnail')};
 const sources=['frontend/src/ProductView.jsx','frontend/src/ProductImage.jsx','frontend/src/responsive-product-images.js','frontend/src/responsive-product-avif.js','frontend/src/responsive-product-thumbnails.js','frontend/src/responsive-product-media.js','includes/product-image-sizes.json','includes/product-avif-images.json','includes/product-thumbnail-images.json'];
 if(productId===32)sources.push('includes/product-responsive-32.json');
 const sourceHashes=Object.fromEntries(await Promise.all(sources.map(async file=>[file,sha(await readFile(join(plugin,file)))])));
 for(const text of [...Object.values(templates),...Object.values(media).flatMap(Object.values),...Object.values(fallback)]){
  if(typeof text!=='string'||/<script\b|\bon[a-z]+\s*=/i.test(text))throw Error('Generated product fragments must contain no executable code');
 }
 return{version:1,productId,reactVersion:require('react/package.json').version,assetBaseUrl:config.assetBaseUrl,sourceHashes,templates,media,fallback};
}
