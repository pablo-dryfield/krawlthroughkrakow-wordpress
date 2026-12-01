import test from 'node:test';
import assert from 'node:assert/strict';
import {canonicalDestination,canonicalLinkPolicy,canonicalAliases,validateLinkPolicy,ownedSnapshotDestination,validateReviewedAliasResponse} from '../canonical-links.mjs';

test('known aliases go directly to their existing canonical path without dropping attribution or fragments',()=>{
 assert.equal(canonicalDestination('__KTK_HOME_URL__2017/12/13/the-ultimate-guide-to-the-best-bars-and-clubs-in-krakow/?utm_source=newsletter#clubs'),'__KTK_HOME_URL__krakow-nightclubs/?utm_source=newsletter#clubs');
 assert.equal(canonicalDestination('https://www.krawlthroughkrakow.com/staging/student-trips-and-parties/?gclid=example#group'),'__KTK_HOME_URL__student-trips-poland/?gclid=example#group');
 assert.equal(canonicalDestination('/krakow-pub-crawl/'),'__KTK_HOME_URL__');
 assert.equal(canonicalDestination('/2019/09/05/2681/'),'__KTK_HOME_URL__all-you-need-to-know-about-visiting-auschwitz/');
 for(const target of Object.values(canonicalAliases))assert.ok(!canonicalAliases[target],'No alias chains or cycles');
});

test('a published reviewed alias accepts its exact approved redirect while retaining the historical 404 observation',()=>{
 const alias=canonicalLinkPolicy.redirects[0],target='https://krawlthroughkrakow.com'+alias.target;
 assert.equal(validateReviewedAliasResponse(alias,new Response(null,{status:404})),true);
 for(const location of [target,alias.target])assert.equal(validateReviewedAliasResponse(alias,new Response(null,{status:301,headers:{location}})),true);
 for(const [status,location]of [[200,target],[302,target],[301,'https://foreign.test'+alias.target],[301,target+'?unexpected=1'],[301,target+'#changed'],[301,null],[500,target]])assert.throws(()=>validateReviewedAliasResponse(alias,new Response(null,{status,headers:location?{location}:{}})));
 assert.equal(alias.sourceStatus,404);
});

test('foreign origins, private routes and protected legacy store are not rewritten',()=>{
 for(const value of ['#contact','https://example.com/how-to-join/','https://krawlthroughkrakow.com:444/how-to-join/','javascript:alert(1)','/store/Bottomless-Brunch-p661114244','/store2/cart/','/wp-admin/','/unknown/'])assert.equal(canonicalDestination(value),null);
});

test('only the observed slashless public booking destination is normalized, preserving all query and fragment values',()=>{
 assert.equal(canonicalDestination('https://krawlthroughkrakow.com/staging/store2/pub-crawl-28?utm_source=partner&gclid=click#book'),'__KTK_HOME_URL__store2/pub-crawl-28/?utm_source=partner&gclid=click#book');
 for(const value of ['/store2/pub-crawl-28/','/store2/unknown-999','/store2/cart','https://foreign.test/store2/pub-crawl-28','https://user:password@krawlthroughkrakow.com/store2/pub-crawl-28'])assert.equal(canonicalDestination(value),null);
});

test('reviewed broken aliases cannot shadow current routes or silently cross commerce boundaries',()=>{
 const known=['/student-trips-poland/','/all-you-need-to-know-about-visiting-auschwitz/'];
 assert.equal(validateLinkPolicy(canonicalLinkPolicy,known,[]),true);
 for(const update of [{from:'/store/old/'},{from:'/student-trips-poland/'},{target:'https://example.com/'},{sourceStatus:200},{status:302},{reason:''}]){
  const broken=structuredClone(canonicalLinkPolicy);Object.assign(broken.redirects[0],update);
  assert.throws(()=>validateLinkPolicy(broken,known,[]));
 }
});

test('owned archive snapshots return registered current content, retaining query and fragment',()=>{
 for(const stamp of ['20230927053349','20231021131712','20231021131712id_'])assert.equal(ownedSnapshotDestination('https://web.archive.org/web/'+stamp+'/https://krawlthroughkrakow.com/krakow-new-years-eve/'),'__KTK_HOME_URL__krakow-new-years-eve/');
 assert.equal(ownedSnapshotDestination('https://web.archive.org/web/2023/http://www.krawlthroughkrakow.com/staging/how-to-join/?utm_source=guide#meeting'),'__KTK_HOME_URL__about-us/how-to-join/?utm_source=guide#meeting');
 assert.equal(ownedSnapshotDestination('https://web.archive.org/web/2023/https://krawlthroughkrakow.com/'),'__KTK_HOME_URL__');
});

test('snapshot rewriting cannot leave owned public content or cross protected boundaries',()=>{
 for(const value of [
  'https://krawlthroughkrakow.com/krakow-new-years-eve/',
  'https://web.archive.org/web/2023/https://example.com/krakow-new-years-eve/',
  'https://web.archive.org.evil.test/web/2023/https://krawlthroughkrakow.com/krakow-new-years-eve/',
  'https://user:password@web.archive.org/web/2023/https://krawlthroughkrakow.com/krakow-new-years-eve/',
  'https://web.archive.org:444/web/2023/https://krawlthroughkrakow.com/krakow-new-years-eve/',
  'https://web.archive.org/web/2023/https://user:password@krawlthroughkrakow.com/krakow-new-years-eve/',
  'https://web.archive.org/web/2023/https://krawlthroughkrakow.com:444/krakow-new-years-eve/',
  'https://web.archive.org/web/*/https://krawlthroughkrakow.com/krakow-new-years-eve/',
  ...['store/old-offer','store2/cart/','store2/pub-crawl-28/','wp-admin/','wp-json/','unknown/'].map(route=>'https://web.archive.org/web/2023/https://krawlthroughkrakow.com/'+route)
 ])assert.equal(ownedSnapshotDestination(value),null,value);
});
