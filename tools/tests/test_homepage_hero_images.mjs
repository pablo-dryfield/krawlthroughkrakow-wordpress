import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {buildHomepageHeroImages,heroImageVariants} from '../homepage-hero-images.mjs';

const assets=new URL('../../staging/wp-content/mu-plugins/ktk-homepage-assets/',import.meta.url);
test('all reviewed transparent AVIF derivatives retain their source identities and dimensions',async()=>{
 assert.deepEqual(await buildHomepageHeroImages(),heroImageVariants);
 assert.equal(heroImageVariants.length,7);
 for(const item of heroImageVariants){
  const body=await readFile(new URL(item.name,assets));
  assert.equal(body.subarray(4,8).toString(),'ftyp');
  assert.ok(body.subarray(8,40).includes(Buffer.from('avif')));
  assert.ok(body.includes(Buffer.from('urn:mpeg:mpegB:cicp:systems:auxiliary:alpha')),'The original transparent silhouette must remain');
  let count=0;
  for(let i=body.indexOf('ispe');i>=0;i=body.indexOf('ispe',i+4)){
   assert.equal(body.readUInt32BE(i+8),item.width);assert.equal(body.readUInt32BE(i+12),item.height);count++;
  }
  assert.ok(count>=1,'The colour/alpha items must retain their reviewed extent property');
 }
});

test('reproduction requires an explicit pinned encoder and does not silently fetch packages',async()=>{
 await assert.rejects(()=>buildHomepageHeroImages({write:true}),/Explicit pinned Sharp/);
});

const php=`define('ABSPATH',__DIR__);define('KTK_HERO_ASSETS',dirname($argv[1]));function esc_attr($v){return htmlspecialchars($v,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}function esc_html($v){return esc_attr($v);}function esc_url($v){return esc_attr($v);}function ktk_homepage_asset($v){return '/staging/wp-content/mu-plugins/ktk-homepage-assets/'.$v.'?v='.substr(hash_file('sha256',KTK_HERO_ASSETS.'/'.$v),0,12);}require $argv[1];echo ktk_homepage_hero_art($argv[2]);`;
for(const theme of ['regular','nye','halloween'])test(theme+': responsive source and decorative vector fallback preserve loading/accessibility',()=>{
 const html=execFileSync('php',['-r',php,new URL('hero.php',assets).pathname.replace(/^\/(\w:)/,'$1'),theme],{encoding:'utf8'});
 const source=html.match(/<source\b[^>]*>/g),imgs=html.match(/<img\b[^>]*>/g),regular=theme==='regular';
 assert.equal(source.length,1);assert.equal(imgs.length,1);assert.equal(html.match(/<picture>/g).length,1);
 assert.ok(html.includes('aria-hidden="true"'));
 assert.ok(source[0].includes('type="image/avif"'));assert.ok(source[0].includes('media="(max-width:1099px) and (max-resolution:3dppx)"'));
 for(const item of heroImageVariants.filter(i=>i.stem===(regular?'regular':'seasonal')))assert.ok(source[0].includes(item.name+'?v='+item.sha256.slice(0,12)+' '+item.width+'w'));
 assert.ok(imgs[0].includes('hero-statue-'+(regular?'regular':'seasonal')+'-compact.svg?v='));
 assert.ok(imgs[0].includes('alt=""'));assert.ok(imgs[0].includes('width="'+(regular?490:296)+'"'));assert.ok(imgs[0].includes('height="'+(regular?613:617)+'"'));
 assert.ok(imgs[0].includes('loading="'+(regular?'eager':'lazy')+'"'));assert.ok(imgs[0].includes('fetchpriority="'+(regular?'high':'low')+'"'));
 assert.ok(html.indexOf('<source')<html.indexOf('<img'));
 assert.ok(source[0].includes(regular?'68vw':theme==='nye'?'39vw':'46vw'));
});
