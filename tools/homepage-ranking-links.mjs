// Wrap existing owner-approved words only. Booking links and all visible prose stay intact.
export function reviseHomepageRankingLinks({key}) {
 const rules={
  'about-us':{prefix:'Krawl Through Krakow has been bringing travellers together',text:'pub crawl'},
  faqs:{prefix:'The Pub Crawl co-operates with well over 20 bars and clubs',text:'The Pub Crawl'},
 };
 if(!Object.hasOwn(rules,key))return [];
 const {prefix,text}=rules[key],root=document.querySelector('#main-content');
 if(!root)throw Error('Homepage contextual-link main content missing: '+key);
 const paragraphs=[...root.querySelectorAll('p')].filter(p=>p.textContent.trim().startsWith(prefix));
 if(paragraphs.length!==1)throw Error('Homepage contextual-link source changed: '+key);
 const paragraph=paragraphs[0],existing=paragraph.querySelector('a[data-ktk-homepage-ranking-link]');
 if(existing){
  if(existing.getAttribute('href')!=='__KTK_HOME_URL__'||existing.textContent!==text||existing.dataset.ktkHomepageRankingLink!==key)throw Error('Homepage contextual-link destination changed: '+key);
  return [];
 }
 const walker=document.createTreeWalker(paragraph,NodeFilter.SHOW_TEXT),matches=[];
 while(walker.nextNode())if(walker.currentNode.textContent.includes(text))matches.push(walker.currentNode);
 if(matches.length!==1||matches[0].parentElement.closest('a'))throw Error('One unlinked contextual phrase required: '+key);
 const node=matches[0],before=paragraph.textContent,index=node.textContent.indexOf(text);
 if(node.textContent.indexOf(text,index+text.length)!==-1)throw Error('Ambiguous contextual phrase: '+key);
 const link=document.createElement('a');link.setAttribute('href','__KTK_HOME_URL__');link.dataset.ktkHomepageRankingLink=key;link.textContent=text;
 node.replaceWith(document.createTextNode(node.textContent.slice(0,index)),link,document.createTextNode(node.textContent.slice(index+text.length)));
 if(paragraph.textContent!==before)throw Error('Contextual link changed approved wording: '+key);
 return [{type:'homepage-ranking-contextual-link',key,route:'/',text}];
}
