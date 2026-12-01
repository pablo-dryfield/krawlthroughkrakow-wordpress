import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pruneUnusedHomepageDiviCss} from '../homepage-css-pruning.mjs';
import {buildHomepageCompactSvg} from '../build-homepage-compact-svg.mjs';
const inventory={markup:'<div id="page-container"><div id="et-present" class="et_pb_present ktk-content"></div></div>',runtime:'window.__ktkHomepageParityInitialized=true; node.classList.add("et_dynamic");'};

test('only impossible Divi selector branches are removed; runtime and non-Divi identities remain',()=>{
 const next=pruneUnusedHomepageDiviCss('.et_pb_absent{color:red}.et_pb_present,.et_pb_absent{color:pink}.et_dynamic{color:white}#et-present{color:black}.other-provider{color:blue}',inventory);
 assert.deepEqual(next.removed,['.et_pb_absent','.et_pb_absent']);
 assert.equal(next.css,'.et_pb_present{color:pink}.et_dynamic{color:white}#et-present{color:black}.other-provider{color:blue}');
});

test('negative and alternative selectors, font faces and animation frames are retained',()=>{
 const css='body:not(.et_pb_absent){color:red}:is(.et_pb_present,.et_pb_absent){color:pink}:where(.et_pb_absent,body){color:black}:has(.et_pb_absent){color:blue}@font-face{font-family:icon;src:url(icon.woff2)}@keyframes spin{from{opacity:0}to{opacity:1}}';
 assert.equal(pruneUnusedHomepageDiviCss(css,inventory).css,css);
 const next=pruneUnusedHomepageDiviCss('@media(min-width:1000px){.et_pb_absent{color:red}}@media(max-width:980px){.et_pb_present{color:black}}',inventory);
 assert.equal(next.css,'@media(max-width:980px){.et_pb_present{color:black}}');
});

test('incomplete source inventory fails closed; newly added content restores its selectors on rebuild',()=>{
 for(const wrong of [{...inventory,markup:''},{...inventory,runtime:''}])assert.throws(()=>pruneUnusedHomepageDiviCss('.et_pb_absent{display:none}',wrong));
 const css='.et_pb_new{color:pink}';
 assert.equal(pruneUnusedHomepageDiviCss(css,inventory).css,'');
 assert.equal(pruneUnusedHomepageDiviCss(css,{...inventory,markup:inventory.markup+'<div class="et_pb_new">new</div>'}).css,css);
});

test('compact derivatives reproduce from pinned originals and preserve non-path SVG attributes',async()=>{
 const manifest=await buildHomepageCompactSvg({check:true});
 for(const stem of ['regular','seasonal']){
  const load=n=>readFile(new URL('../../staging/wp-content/mu-plugins/ktk-homepage-assets/'+n,import.meta.url),'utf8');
  const before=await load('hero-statue-'+stem+'.svg'),after=await load('hero-statue-'+stem+'-compact.svg');
  // All tags/attributes except the path instructions are exact, including
  // colours, transparency, clipping, viewBox, dimensions and silhouette offsets.
  assert.equal(after.replace(/\bd="[^"]*"/g,'d="PATH"'),before.replace(/\bd="[^"]*"/g,'d="PATH"'));
  assert.ok(manifest['hero-statue-'+stem+'-compact.svg'].bytes<manifest['hero-statue-'+stem+'-compact.svg'].originalBytes*.65);
 }
});
