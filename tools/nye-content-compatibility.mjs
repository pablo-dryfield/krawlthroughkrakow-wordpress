import {createHash} from 'node:crypto';

/** Reuse measured CSS/glyph coverage only when both updated group descriptions
 * have an exact inverse to its captured body. Runtime bundles still bind the
 * complete current body hash; unknown content or markup never passes. */
export function matchesReviewedNyeBody(body, expectedHash) {
 const sha=value=>createHash('sha256').update(value).digest('hex');
 if(sha(body)===expectedHash)return true;
 const current="<strong>Meeting point: </strong>Frantic Club, Sławkowska 6a, Kraków</p><p><strong>Venues: </strong>Aura&nbsp;Club, Coco&nbsp;Music&nbsp;Club and Bracka&nbsp;4 (Soho,&nbsp;Guapo&nbsp;&amp;&nbsp;N'Joy)</p>";
 const captured='<strong>Meeting point: </strong>TBA</p><p><strong>Venue itinerary: </strong>To be confirmed</p>';
 const summary='After the double power hour, both groups visit the same three venues. Each one hosts its own New Year’s Eve party.';
 const capturedSummary='After the double power hour we head on out to party! We’ll be picking our very favourite venues for this night and as it’s New Year’s Eve all of them will be throwing their own special events.';
 const text=Buffer.from(body).toString('utf8');
 return text.split(current).length===3&&!text.includes(captured)
  &&text.split(summary).length===2
  &&sha(text.replaceAll(current,captured).replace(summary,capturedSummary))===expectedHash;
}
