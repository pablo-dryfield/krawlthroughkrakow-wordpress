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
    "bodySHA256": "5fe325ba99908e303801389d0e7f52d9a6ec4e73d1eb9a9bce2c9f92e8b0129a"
  },
  {
    "key": "blog",
    "selector": "[data-ktk-blog-teaser-review]",
    "roots": 8,
    "align": "preserve",
    "bodySHA256": "0d55825365fe3d8b341cf28861af9000d9c8f9057ce0c912bd2f0d497036b728"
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
    "bodySHA256": "0e5d5bb7c6f29fdcc577835574fe78f1780f10b344121bfa35a4e5ab40c7ad69"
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
    "bodySHA256": "7bcf3ffaa8ac8af40a2b0d512a9b3309884b852460c80b8371852b3ba02747e7"
  },
  {
    "key": "student-trips-poland",
    "selector": ".et_pb_text_2 [data-ktk-group-planning-review=\"2026-11-14\"]",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "43910802cf6207c2ff269fa349dc83746d4417230bd8af17cc95373128536cd3"
  },
  {
    "key": "tour-service-disclaimer",
    "selector": ".et_pb_text_1 .et_pb_text_inner",
    "roots": 1,
    "align": "preserve",
    "bodySHA256": "be87f32a94a7d51172e3ce06a557652633988ac41bbb178132a425073304270c"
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
