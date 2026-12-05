import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

export const shortViewportBookingScope='body.ktk-code-page #ktk-cta';
export const shortViewportBookingHeadingBodySHA256='fee36b073476b73b671718ddb5cfb0a373f67bd4febb64acf9961879d48c753d';
export const shortViewportBookingHeadingTargets=Object.freeze([
  {key:'how-to-join',selector:'.et_pb_blurb_4 .et_pb_module_header',bodySHA256:shortViewportBookingHeadingBodySHA256},
  {key:'contact',selector:'.et_pb_text_3 .et_pb_text_inner > h2',bodySHA256:'31c53eeb7bc99933b996f666fb9947f88c9887f9af81a0d4f65aab3bec44a8c0'},
  {key:'faqs',selector:'.et_pb_text_3 .et_pb_text_inner > h2',bodySHA256:'2479564b9f3bdc92ffd3e3185fe8c700955069cd6565c91aed01938e01dc7f35'},
  {key:'krakow-nightlife',selector:'.et_pb_text_9 .et_pb_text_inner > h2',bodySHA256:'718ae69d1ed97570a93d196cd6e2f70c1c4afe27e2d510fdfbcfb22682cb6d7c'},
  {key:'blog',selector:'.et_pb_text_0 .et_pb_text_inner > h2',bodySHA256:'95b563e1466e4fa5e325d8859224c5f8d2f49abf051782f95c99db6dbcf02351'},
  {key:'tour-service-disclaimer',selector:'.et_pb_text_2 .et_pb_text_inner > h2',bodySHA256:'33b8b23de032da77c260f85df9a55425e39d94e9c32f1d4fac2b4bcb28e20c2a'}
].map(Object.freeze));
export const shortViewportBookingHeadingScope=':is('+shortViewportBookingHeadingTargets.map(t=>'body.ktk-code-page[data-ktk-page="'+t.key+'"] #main-content '+t.selector).join(',')+')';
export const shortViewportBookingStyles='/* BEGIN Short viewport booking control */\n'+shortViewportBookingScope+' { right: 26px; }\n@media (max-height: 300px) {\n  '+shortViewportBookingScope+' { top: 8px; right: 23px; font-size: clamp(10px, 10vh, 20px); line-height: 20px; padding: 12px; }\n}\n@media (max-height: 300px) and (max-width: 600px) {\n  '+shortViewportBookingHeadingScope+' { padding-right: 32px; }\n}\n'+shortViewportBookingScope+':focus-visible { outline: 3px solid #fff; outline-offset: -3px; }\n/* END Short viewport booking control */\n';
const anchor='/* END Preserved reading text */\n';

export async function buildShortViewportBookingStyles(file){
  const source=await readFile(file,'utf8');
  if(source.split(anchor).length!==2)throw Error('Exact preserved reading boundary required');
  const exists=source.includes('/* BEGIN Short viewport booking control */')||source.includes('/* END Short viewport booking control */');
  if(exists&&(source.split('/* BEGIN Short viewport booking control */').length!==2||source.split('/* END Short viewport booking control */').length!==2||!source.includes(anchor+shortViewportBookingStyles)))throw Error('Short viewport booking style drift');
  for(const target of shortViewportBookingHeadingTargets){
    const body=await readFile(path.join(path.dirname(file),'content',target.key+'.html'));
    if(createHash('sha256').update(body).digest('hex')!==target.bodySHA256)throw Error('Exact short viewport heading body source required: '+target.key);
  }
  if(!exists)await writeFile(file,source.replace(anchor,anchor+shortViewportBookingStyles));
}
