import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';
import{loadNyePerformanceImages,verifyNyePerformanceImages,reviseNyePerformanceImages,reviseNyeHeroPicture}from'../nye-performance-images.mjs';
const base=new URL('../../staging/wp-content/mu-plugins/ktk-code-pages-assets/',import.meta.url);
const manifest=await loadNyePerformanceImages();

test('reviewed image graph keeps originals and matching intrinsic AVIF dimensions',async()=>{
  assert.equal(manifest.images.reduce((n,image)=>n+image.expectedCount,0),5);
  for(const record of [...manifest.files,...manifest.background]){
    const raw=await readFile(new URL(record.file,base));assert.equal(raw.length,record.bytes);
    if(record.file.endsWith('.avif')){
      assert.equal(raw.subarray(4,8).toString(),'ftyp');const at=raw.indexOf(Buffer.from('ispe'));assert(at>0);
      assert.equal(raw.readUInt32BE(at+8),record.width);assert.equal(raw.readUInt32BE(at+12),record.height);
    }else{assert.equal(raw.subarray(0,4).toString(),'RIFF');assert.equal(raw.subarray(8,12).toString(),'WEBP');}
  }
});

test('changed original photo is rejected without modifying application files',async()=>{
  const original=manifest.files[0].source;
  await assert.rejects(verifyNyePerformanceImages(manifest,file=>file===original?Buffer.from('changed source'):readFile(new URL(file,base))),/Reviewed NYE image changed/);
});

test('unknown route does not inspect or change DOM',()=>{
  assert.deepEqual(reviseNyePerformanceImages({key:'home',images:null}),[]);
  assert.deepEqual(reviseNyePerformanceImages({key:'post-krakow-new-years-eve',images:null}),[]);
  assert.deepEqual(reviseNyeHeroPicture({key:'home',background:null}),[]);
  assert.deepEqual(reviseNyeHeroPicture({key:'post-new-years-eve-in-krakow',background:null}),[]);
});

test('hero transformation refuses changed geometry/content or variant identity before any write',()=>{
  const old=globalThis.document;let writes=0;
  const hero={hasAttribute:()=>false,children:[{}],firstElementChild:{matches:()=>true},querySelector:()=>null,set outerHTML(v){writes++;}};
  globalThis.document={querySelectorAll:()=>[hero],createElement(){writes++;throw Error('Unexpected mutation');}};
  try{
    assert.throws(()=>reviseNyeHeroPicture({key:'new-years-eve',background:manifest.background.slice(1)}),/Exact reviewed/);
    hero.hasAttribute=()=>true;
    assert.throws(()=>reviseNyeHeroPicture({key:'new-years-eve',background:manifest.background}),/Review changed/);
    assert.equal(writes,0);
  }finally{globalThis.document=old;}
});

test('a late photo mismatch rejects the whole DOM operation before any mutation',()=>{
  const old=globalThis.document;let mutations=0;
  globalThis.document={querySelectorAll(selector){
    const image=manifest.images.find(row=>selector.endsWith(row.className));
    const attrs={src:image.originalSrc,srcset:image.originalSrcset,sizes:image.originalSizes,width:image.originalWidth,height:image.originalHeight,loading:image.originalLoading,fetchpriority:image.originalPriority};
    if(image.className==='wp-image-9097')attrs.src='unreviewed.jpg';
    return Array.from({length:image.expectedCount},()=>({getAttribute:attr=>attrs[attr],closest:()=>null,outerHTML:'<img>',replaceWith(){mutations++;}}));
  }};
  try{assert.throws(()=>reviseNyePerformanceImages({key:'new-years-eve',images:manifest.images}),/NYE photo source changed/);assert.equal(mutations,0);}finally{globalThis.document=old;}
});

test('missing or duplicate photo identities cannot widen the operation',()=>{
  const old=globalThis.document;globalThis.document={querySelectorAll:()=>[]};
  try{
    assert.throws(()=>reviseNyePerformanceImages({key:'new-years-eve',images:manifest.images}),/NYE photo count changed/);
    assert.throws(()=>reviseNyePerformanceImages({key:'new-years-eve',images:[manifest.images[0],manifest.images[0]]}),/Distinct NYE photo identities/);
  }finally{globalThis.document=old;}
});
