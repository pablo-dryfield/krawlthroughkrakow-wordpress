import {readFile} from 'node:fs/promises';

export function offerTime(value){
 if(typeof value!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))throw Error('Explicit valid Warsaw local time required');
 const [hour,minute]=value.split(':').map(Number);
 return (hour%12||12)+(minute?':'+String(minute).padStart(2,'0'):'')+(hour>=12?' PM':' AM');
}

export function validateOfferFacts(data){
 const keys=(value,expected)=>{if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!==expected.split(',').sort().join(','))throw Error('Explicit reviewed offer-fact fields required');};
 keys(data,'schemaVersion,reviewedOn,operator,regular,nye,evidence');
 keys(data.operator,'name,since');keys(data.regular,'productId,slug,startTime,price,openBarMinutes,minimumAge,idAdvice,repeatVisit,venueCount,meeting');
 keys(data.regular.price,'amount,currency,reviewedOn');
 keys(data.regular.repeatVisit,'cashProof,onlineProof,onlineDiscountDelivery,amount');
 keys(data.regular.venueCount,'minimum,maximum');keys(data.regular.meeting,'name,shortName,place,lookFor');keys(data.nye,'productId,slug,date,promotionEndsAt,startTimes,meetingStatus');
 if(data.schemaVersion!==1||data.reviewedOn!=='2026-11-13'||data.operator.name!=='Krawl Through Krakow'||data.operator.since!==2008
  ||data.regular.productId!==28||data.regular.slug!=='pub-crawl-28'||data.regular.startTime!=='21:00'||data.regular.openBarMinutes!==60
  ||data.regular.price.amount!==120||data.regular.price.currency!=='PLN'||data.regular.price.reviewedOn!=='2026-11-27'
  ||data.regular.minimumAge!==18||data.regular.idAdvice!=='bring-valid-id'
  ||data.regular.repeatVisit.cashProof!=='participation-confirmed-with-leader'||data.regular.repeatVisit.onlineProof!=='previous-booking-confirmation-to-leader'||data.regular.repeatVisit.onlineDiscountDelivery!=='leader-code-or-previous-day-whatsapp-group'||data.regular.repeatVisit.amount!=='not-specified'
  ||data.regular.venueCount.minimum!==4||data.regular.venueCount.maximum!==5
  ||data.nye.productId!==32||data.nye.slug!=='nye-pub-crawl-32'||data.nye.date!=='2026-12-31'||data.nye.promotionEndsAt!=='2027-01-01T12:00:00+01:00'||data.nye.meetingStatus!=='to-be-announced'
  ||JSON.stringify(data.nye.startTimes)!==JSON.stringify(['17:00','19:30']))throw Error('Confirmed offer identity/facts changed; review the policy before rebuilding');
 for(const value of Object.values(data.regular.meeting))if(typeof value!=='string'||!value.trim()||value!==value.trim()||/[<>\u0000-\u001f]/.test(value))throw Error('Plain reviewed meeting facts required');
 if(!Array.isArray(data.evidence)||!data.evidence.length||data.evidence.some(value=>typeof value!=='string'||!value.trim()||/[<>\u0000-\u001f]/.test(value)))throw Error('Offer evidence required');
 return data;
}

export async function loadOfferFacts(){return validateOfferFacts(JSON.parse(await readFile(new URL('./site-offer-facts.json',import.meta.url),'utf8')));}

export function campaignTemplateValues(data){
 validateOfferFacts(data);
 if(data.regular.meeting.shortName.split(' ').length!==2)throw Error('Review the two-line hero meeting label before rebuilding');
 const date=new Date(data.nye.date+'T12:00:00Z'),year=date.getUTCFullYear(),welcomeYear=year+1;
 const midnight=`${welcomeYear}-01-01T00:00:00+01:00`;
 const minutes=value=>{const display=offerTime(value);return value.endsWith(':00')?display.replace(' ',':00 '):display;};
 return {brand:data.operator.name,regularProductId:data.regular.productId,regularSlug:data.regular.slug,
  regularTime:offerTime(data.regular.startTime),regularMeetingShort:data.regular.meeting.shortName,
  nyeProductId:data.nye.productId,nyeSlug:data.nye.slug,nyeDate:data.nye.date,
  nyeDateLabel:new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Warsaw'}).format(date),
  nyeYear:String(year),welcomeYear:String(welcomeYear),nyeEarly:minutes(data.nye.startTimes[0]),nyeLate:minutes(data.nye.startTimes[1]),
  midnight,midnightTimestamp:String(Date.parse(midnight)/1000),nyePromotionEndsAt:data.nye.promotionEndsAt,nyePromotionEndsTimestamp:String(Date.parse(data.nye.promotionEndsAt)/1000)};
}

export function offerCampaignReviewStatus(data,instant){
 validateOfferFacts(data);
 if(!(instant instanceof Date)||!Number.isFinite(instant.getTime()))throw Error('Explicit valid review instant required');
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant);
 const part=type=>parts.find(p=>p.type===type).value,localDate=part('year')+'-'+part('month')+'-'+part('day');
 return {timeZone:'Europe/Warsaw',localDate,eventDate:data.nye.date,state:localDate<data.nye.date?'upcoming':localDate===data.nye.date?'event-date':'review-required',
  nextDatesConfirmed:false,changesBookingAvailability:false};
}

export function validateNyeCatalogFacts(data,product){
 validateOfferFacts(data);
 const config=product?.config,meeting=config?.content?.meetingPoint;
 if(product?.id!==data.nye.productId||product?.slug!==data.nye.slug||config?.availability?.dateMode!=='fixed'
  ||config.availability.fixedDate!==data.nye.date||JSON.stringify(config.startTimes)!==JSON.stringify(data.nye.startTimes)
  ||meeting?.name!=='TBA'||meeting.address!==''||meeting.instructions!=='')throw Error('Public NYE product differs from reviewed event facts; review before publishing');
 return {id:product.id,slug:product.slug,date:config.availability.fixedDate,startTimes:[...config.startTimes],meetingPoint:meeting.name};
}

const metadataRoutes=['/about-us/how-to-join/','/meeting-point/','/new-years-eve/'];
export function expandOfferMetadata(data,facts){
 const values={...offerTemplateValues(facts),...campaignTemplateValues(facts)},result=structuredClone(data);
 for(const [route,page] of Object.entries(result.pages||{})){
  if(typeof page.description!=='string')continue;
 const tokens=[...page.description.matchAll(/\{\{([A-Za-z]+)\}\}/g)];
  if(tokens.length&&!metadataRoutes.includes(route))throw Error('Offer metadata tokens require an explicit reviewed route');
  page.description=page.description.replace(/\{\{([A-Za-z]+)\}\}/g,(_,name)=>{
   if(!['regularTime','meetingShort','lookFor','nyeDateLabel','nyeEarly','nyeLate'].includes(name))throw Error('Unknown offer metadata token: '+name);
   return name==='nyeEarly'||name==='nyeLate'?offerTime(facts.nye.startTimes[name==='nyeEarly'?0:1]):values[name];
  });
  if(/[{}]/.test(page.description))throw Error('Unresolved offer metadata token');
 }
 return result;
}

export function offerTemplateValues(data){
 validateOfferFacts(data);
 return {brand:data.operator.name,since:String(data.operator.since),regularTime:offerTime(data.regular.startTime),regularPrice:data.regular.price.amount+' '+data.regular.price.currency,regularPriceBadge:data.regular.price.amount+' zł',openBarHours:String(data.regular.openBarMinutes/60),venueRange:data.regular.venueCount.minimum+'-'+data.regular.venueCount.maximum,
  minimumAge:String(data.regular.minimumAge),meetingName:data.regular.meeting.name,meetingShort:data.regular.meeting.shortName,meetingPlace:data.regular.meeting.place,lookFor:data.regular.meeting.lookFor,nyeEarly:offerTime(data.nye.startTimes[0]),nyeLate:offerTime(data.nye.startTimes[1]),
  cashReturnInstructions:'Coming back for another night? For a cash return booking, speak with the pub crawl leader to confirm you joined a previous crawl.',
  onlineReturnInstructions:"For online return bookings, show your previous booking confirmation to the leader to receive a discount code, or use the code shared in the previous day's WhatsApp group."};
}
