import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

// Typography only. Exact hashes pin the independently reviewed current bodies;
// this stylesheet builder does not edit their copy or markup.
export const preservedReadingTargets=Object.freeze([
  {
    "key": "about-us",
    "selector": ".et_pb_text_7 .et_pb_text_inner",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "c0f332b948495f496bf5dc9199d803c8ce8874e47bec44076fd166db1cb35096"
  },
  {
    "key": "blog",
    "selector": "[data-ktk-blog-teaser-review]",
    "roots": 8,
    "align": "preserve",
    "bodySHA256": "95b563e1466e4fa5e325d8859224c5f8d2f49abf051782f95c99db6dbcf02351"
  },
  {
    "key": "how-to-join",
    "selector": ".et_pb_cta_0 .et_pb_promo_description",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "fee36b073476b73b671718ddb5cfb0a373f67bd4febb64acf9961879d48c753d"
  },
  {
    "key": "krakow-hen-do",
    "selector": ":is(.et_pb_text_0,.et_pb_text_1,.et_pb_text_2,.et_pb_text_3,.et_pb_text_4,.et_pb_text_5,.et_pb_text_6) .et_pb_text_inner",
    "roots": 7,
    "align": "preserve",
    "bodySHA256": "23f125205c74b4b4debf1f69c64f28e769126ee879ee04ac5cc1db85e559ba41"
  },
  {
    "key": "other-tours",
    "selector": ":is(.et_pb_text_0,.et_pb_text_1) .et_pb_text_inner",
    "roots": 2,
    "align": "preserve",
    "bodySHA256": "b8c7494d267cfb2c94cd544a7a464d870a3b27a94ac828418aeea071c3b06a02"
  },
  {
    "key": "otherbarcrawls",
    "selector": ".et_pb_text_0 .et_pb_text_inner",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "2a3b998b36638271e036dc37e3fed330016650c6c257c86f08b94338abd4fb22"
  },
  {
    "key": "pub-crawl-jobs",
    "selector": ".et_pb_text_1 .et_pb_text_inner",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "e6cb7a9454d046c655976a0a12c9e1d0012b1ce4bae846081506abeb394cf0a6"
  },
  {
    "key": "student-trips-poland",
    "selector": ".et_pb_text_2 [data-ktk-group-planning-review=\"2026-11-14\"]",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "125a6d9409b81496d9f8ede404aa75bbe6e7deff411b2228b7bf09104ba31924"
  },
  {
    "key": "tour-service-disclaimer",
    "selector": ".et_pb_text_1 .et_pb_text_inner",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "33b8b23de032da77c260f85df9a55425e39d94e9c32f1d4fac2b4bcb28e20c2a"
  }
].map(Object.freeze));
export const preservedReadingScope=':is('+preservedReadingTargets.map(t=>'body.ktk-code-page[data-ktk-page="'+t.key+'"] #main-content '+t.selector).join(',')+')';
// Preserve original alignment, including the source's inline declarations.
export const preservedReadingClearanceTargets=Object.freeze([
  {key:'about-us',selector:'.et_pb_text_7 .et_pb_text_inner,.et_pb_text_6 h3',roots:2},
  {key:'krakow-hen-do',selector:':is(.et_pb_text_2,.et_pb_text_3,.et_pb_text_4,.et_pb_text_5,.et_pb_text_6) .et_pb_text_inner,:is(.et_pb_heading_1,.et_pb_heading_2,.et_pb_heading_3,.et_pb_heading_7) h2',roots:9},
  {key:'other-tours',selector:':is(.et_pb_text_0,.et_pb_text_1) .et_pb_text_inner',roots:2},
  {key:'otherbarcrawls',selector:'.et_pb_text_0 .et_pb_text_inner,:is(.et_pb_blurb_3,.et_pb_blurb_4) h3',roots:3},
  {key:'student-trips-poland',selector:':is(.et_pb_text_4,.et_pb_text_5) h2',roots:2},
  {key:'tour-service-disclaimer',selector:'.et_pb_text_1 .et_pb_text_inner',roots:1}
].map(Object.freeze));
export const preservedReadingClearanceScope=':is('+preservedReadingClearanceTargets.map(t=>'body.ktk-code-page[data-ktk-page="'+t.key+'"] #main-content :is('+t.selector+')').join(',')+')';
// This single source paragraph has inline justification. The bounded override
// removes large phone word gaps; no other original alignment changes.
export const preservedReadingAlignmentScope='body.ktk-code-page[data-ktk-page="krakow-hen-do"] #main-content .et_pb_text_2 .et_pb_text_inner > p[style="text-align: justify;"]';
export const preservedReadingStyles='/* BEGIN Preserved reading text */\n@media (max-width: 980px) {\n  '+preservedReadingScope+',\n  '+preservedReadingScope+' :is(p,li) { font-size: 16px; line-height: 1.65; }\n  '+preservedReadingAlignmentScope+' { text-align: left !important; }\n}\n@media (max-width: 600px) {\n  '+preservedReadingClearanceScope+' { padding-right: 24px; }\n}\n/* END Preserved reading text */\n';
const anchor='/* END Reviewed site reading text */\n';

export async function buildPreservedReadingTextStyles(file){
  const source=await readFile(file,'utf8');
  if(source.split(anchor).length!==2)throw Error('Exact prior site reading boundary required');
  const exists=source.includes('/* BEGIN Preserved reading text */')||source.includes('/* END Preserved reading text */');
  if(exists&&(source.split('/* BEGIN Preserved reading text */').length!==2||source.split('/* END Preserved reading text */').length!==2||!source.includes(anchor+preservedReadingStyles)))throw Error('Preserved reading style drift');
  // Run after the complete page loop, against finished generated bodies.
  for(const target of preservedReadingTargets){
    const bytes=await readFile(path.join(path.dirname(file),'content',target.key+'.html'));
    if(createHash('sha256').update(bytes).digest('hex')!==target.bodySHA256)throw Error('Preserved reading body source changed: '+target.key);
  }
  if(!exists)await writeFile(file,source.replace(anchor,anchor+preservedReadingStyles));
}
