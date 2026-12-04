/** Offline environment variant for the separately verified NYE stylesheet buffer. */
import {exact} from './production-performance-variants.mjs';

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
