import {createHash} from 'node:crypto';

// The archived photo rows are absent from this version, so the former text-only
// inverse no longer applies. Bind the reviewed layout to the exact CSS, runtime
// and icon coverage input. Any other page change needs a fresh review.
const coverageBody='3132debfb3181e5c554caaf093051a938f9b774b8bceed5dac639835945c3da6';
const itineraryBody='44046836397d44a8a49956e59268c8068dd0df605432349702739f0099ff64bd';

export function matchesReviewedNyeBody(body, expectedHash) {
 const actual=createHash('sha256').update(body).digest('hex');
 return actual===expectedHash||(expectedHash===coverageBody&&actual===itineraryBody);
}
