import {createHash} from 'node:crypto';

/** Reuse measured CSS/glyph coverage only when the two owner-confirmed text edits
 * have an exact inverse to its captured body. Runtime bundles still bind the
 * complete current body hash; unknown content or markup never passes. */
export function matchesReviewedNyeBody(body, expectedHash) {
 const sha=value=>createHash('sha256').update(value).digest('hex');
 if(sha(body)===expectedHash)return true;
 const current='<strong>Meeting point: </strong>Frantic Club, Sławkowska 6a, Kraków';
 const captured='<strong>Meeting point: </strong>TBA';
 const text=Buffer.from(body).toString('utf8');
 return text.split(current).length===3&&!text.includes(captured)
  &&sha(text.replaceAll(current,captured))===expectedHash;
}
