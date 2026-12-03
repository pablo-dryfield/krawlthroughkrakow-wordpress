import{readFile,writeFile}from'node:fs/promises';import{createHash}from'node:crypto';import path from'node:path';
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
export async function buildNyeInlineStyles(assets){
 const php=await readFile(path.join(assets,'pages/new-years-eve.php'),'utf8'),name=php.match(/"css":"(styles\/[a-f0-9]{20}\.css)"/)?.[1];if(!name)throw Error('Registered NYE CSS required');
 const names=[name,'font-resilience.css','runtime.css'],sources={},blocks=[];
 for(const name of names){const bytes=await readFile(path.join(assets,name));sources[name]=sha(bytes);blocks.push(rebaseNyeStyle(bytes.toString('utf8'),name));}
 const css=blocks.join('\n');if(css.includes('\nKTK_NYE_INLINE_CSS'))throw Error('Reserved delimiter');
 const source=`<?php\n/** Generated complete NYE-only styles. Original files remain the fallback and source of truth. */\nif (!defined('ABSPATH')) { exit; }\nreturn array('stylesheet' => '${name}', 'sources' => json_decode('${JSON.stringify(sources)}', true), 'css' => <<<'KTK_NYE_INLINE_CSS'\n${css}\nKTK_NYE_INLINE_CSS\n);\n`;
 await writeFile(path.join(assets,'nye-inline-styles.php'),source);return{sources,inlineBytes:Buffer.byteLength(css)};
}
