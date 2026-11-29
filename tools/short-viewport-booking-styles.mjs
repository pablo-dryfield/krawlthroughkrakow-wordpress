import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

export const shortViewportBookingScope='body.ktk-code-page #ktk-cta';
export const shortViewportBookingHeadingBodySHA256='fee36b073476b73b671718ddb5cfb0a373f67bd4febb64acf9961879d48c753d';
export const shortViewportBookingHeadingTargets=Object.freeze([
  {key:'how-to-join',selector:'.et_pb_blurb_4 .et_pb_module_header',bodySHA256:shortViewportBookingHeadingBodySHA256},
  {key:'contact',selector:'.et_pb_text_3 .et_pb_text_inner > h2',bodySHA256:'8a7de2cae5d2195272ac63b41534967967b6ae4ef1064874281c53295060e649'},
  {key:'faqs',selector:'.et_pb_text_3 .et_pb_text_inner > h2',bodySHA256:'3b57a98ab69fb3582e70a0903d57f8e9d564d8fc3fcfc7915425ead93ad88ca4'},
  {key:'krakow-nightlife',selector:'.et_pb_text_9 .et_pb_text_inner > h2',bodySHA256:'773eccde5d0eb77c7a49f340056c0ab768fb91405a6a44e73c677ecb57918e39'},
  {key:'blog',selector:'.et_pb_text_0 .et_pb_text_inner > h2',bodySHA256:'0d55825365fe3d8b341cf28861af9000d9c8f9057ce0c912bd2f0d497036b728'},
  {key:'tour-service-disclaimer',selector:'.et_pb_text_2 .et_pb_text_inner > h2',bodySHA256:'be87f32a94a7d51172e3ce06a557652633988ac41bbb178132a425073304270c'}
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
