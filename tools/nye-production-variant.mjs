/** Offline environment variant for the separately verified NYE stylesheet buffer. */
import {exact,sha} from './production-performance-variants.mjs';

export function productionNyeConsentBuffer(source) {
  const start='// The consent buffer starts at -10000.';
  const stop='\nfunction ktk_pages_definition(';
  const a=source.indexOf(start),b=source.indexOf(stop,a);
  if(a<0||b<0||source.indexOf(start,a+1)>=0)throw new Error('One exact NYE consent buffer region required');
  const before=source.slice(a,b);
  let after=exact(before,"home_url('/') !== 'https://krawlthroughkrakow.com/staging/' ||","home_url('/') !== 'https://krawlthroughkrakow.com/' ||\n        site_url('/') !== 'https://krawlthroughkrakow.com/' ||");
  after=exact(after,"PHP_URL_PATH) !== '/staging/new-years-eve/'","PHP_URL_PATH) !== '/new-years-eve/'");
  return source.slice(0,a)+after+source.slice(b);
}

/** Preserve the existing production form initializer; all other runtime code must match. */
export function productionNyeRuntimeBinding(bundle,canonicalRuntime,productionRuntime) {
  const marker="  document.querySelectorAll('form[data-ktk-form]').forEach(";
  function parts(value) {
    const begin=value.indexOf(marker);
    if(begin<0||value.indexOf(marker,begin+1)>=0)throw new Error('One existing form initializer required');
    const end=value.slice(begin).match(/^\}\)\(\);\s*$/m);
    if(!end||!value.slice(begin,begin+end.index).endsWith('  });\n'))throw new Error('Exact final main-runtime form boundary required');
    return [value.slice(0,begin),value.slice(begin+end.index)];
  }
  const a=parts(canonicalRuntime),b=parts(productionRuntime);
  if(a[0]!==b[0]||a[1]!==b[1])throw new Error('Only the existing production form initializer may differ');
  const before="'runtime_sha256'=>'"+sha(canonicalRuntime)+"'",after="'runtime_sha256'=>'"+sha(productionRuntime)+"'";
  if(before===after){if(bundle.split(before).length!==2)throw new Error('One exact runtime binding required');return bundle;}
  return exact(bundle,before,after);
}
