import{readFile,writeFile}from'node:fs/promises';import{createHash}from'node:crypto';import path from'node:path';
import postcss from'../staging/wp-content/plugins/ktk-storefront/frontend/node_modules/postcss/lib/postcss.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function rebaseNyeStyle(css,name){
 if(!/^(?:styles\/[a-f0-9]{20}\.css|font-resilience\.css|runtime\.css)$/.test(name)||/<\/style|<\?php|@import\b/i.test(css))throw Error('Explicit complete local stylesheet required');
 return css.replace(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/g,(_,quote,raw)=>{
  if(/^(?:data:|https?:|\/\/|#)/i.test(raw))return 'url('+JSON.stringify(raw)+')';
  const resolved=new URL(raw,'https://nye-assets.invalid/'+name);
  if(resolved.origin!=='https://nye-assets.invalid'||!resolved.pathname.startsWith('/media/')&&!resolved.pathname.startsWith('/fonts/'))throw Error('Review relative NYE CSS URL: '+raw);
  return 'url('+JSON.stringify('__KTK_PAGE_ASSETS__'+resolved.pathname.slice(1)+resolved.search+resolved.hash)+')';
 });
}
export function criticalNyeStyle(css,witness){
 if(sha(css)!==witness.sourceSHA256||witness.views.length!==18||witness.forwardedWrites!==0||witness.views.some(v=>v.forms!==0)||!witness.ranges.every(r=>Number.isInteger(r.start)&&Number.isInteger(r.end)&&r.start>=0&&r.end>r.start&&r.end<=css.length))throw Error('Exact reviewed CSS coverage required');
 const root=postcss.parse(css),used=node=>witness.ranges.some(r=>r.start<=node.source.end.offset&&r.end>node.source.start.offset);
 function prune(container){for(const node of[...container.nodes||[]]){
  if(node.type==='comment'||node.type==='atrule'&&node.name==='font-face'){node.remove();continue;}
  if(node.type==='atrule'&&/keyframes$/.test(node.name))continue;
  if(node.type==='rule'&&!used(node)){node.remove();continue;}
  if(node.type==='atrule'&&node.nodes){prune(node);if(!node.nodes.length)node.remove();}
 }}
 prune(root);return root.toString();
}
export async function buildNyeInlineStyles(assets){
 const php=await readFile(path.join(assets,'pages/new-years-eve.php'),'utf8'),name=php.match(/"css":"(styles\/[a-f0-9]{20}\.css)"/)?.[1];if(!name)throw Error('Registered NYE CSS required');
 const witness=JSON.parse(await readFile(new URL('./nye-critical-style-coverage.json',import.meta.url),'utf8'));
 const body=await readFile(path.join(assets,'content/new-years-eve.html')),runtime=await readFile(path.join(assets,'runtime.js'),'utf8');
 if(witness.source!==name||witness.bodySHA256!==sha(body)||witness.runtimeSHA256!==sha(await readFile(path.join(assets,'runtime.css'))))throw Error('Refresh reviewed NYE coverage after source changes');
 const names=[name,'font-resilience.css','runtime.css'],sources={},blocks=[];
 for(const item of names){const bytes=await readFile(path.join(assets,item));sources[item]=sha(bytes);blocks.push(rebaseNyeStyle(item===name?criticalNyeStyle(bytes.toString('utf8'),witness):bytes.toString('utf8'),item));}
 const css=blocks.join('\n');if(css.includes('\nKTK_NYE_INLINE_CSS'))throw Error('Reserved delimiter');
 const marker="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();";
 const section=runtime.split('/* BEGIN owner progressive navigation */')[1]?.split('/* END owner progressive navigation */')[0];if(!section||section.split(marker).length!==2)throw Error('Exact existing navigation initializer required');
 const navigation=section.replace(marker,'initialize();');if(/<\/script|\nKTK_NYE_NAVIGATION/i.test(navigation))throw Error('Reserved navigation delimiter');
 const source=`<?php\n/** Generated NYE initial styles and unchanged early navigation; full captured CSS remains available. */\nif (!defined('ABSPATH')) { exit; }\nreturn array('mode'=>'critical', 'body_sha256'=>'${sha(body)}', 'runtime_sha256'=>'${sha(runtime)}', 'stylesheet' => '${name}', 'sources' => json_decode('${JSON.stringify(sources)}', true), 'css' => <<<'KTK_NYE_INLINE_CSS'\n${css}\nKTK_NYE_INLINE_CSS\n, 'navigation' => <<<'KTK_NYE_NAVIGATION'\n${navigation}\nKTK_NYE_NAVIGATION\n);\n`;
 await writeFile(path.join(assets,'nye-inline-styles.php'),source);return{sources,inlineBytes:Buffer.byteLength(css)};
}
