import { createJourneyQueue, journeyEnvironment } from '../staging/wp-content/plugins/ktk-storefront/frontend/src/journey-queue.js';
const videoTypes = ['video_impression','video_click','video_start','video_progress','video_pause','video_resume','video_complete','video_exit','video_replay','video_error'];
const placements = new Set(['home_cover','nye_cover','pub_gallery','pub_booking','nye_gallery','nye_booking','product_gallery','product_booking']);
const videoDuration = 57408;
function createVideoJourney({media,queue,environment,permitted,pageId,productId,assetId='ktk-highlights-v1',durationMs=videoDuration,locations=placements}) {
  let activity=null;
  const allowed=()=>permitted()===true;
  const bound=value=>Math.max(0,Math.min(durationMs,Math.round((Number.isFinite(value)?value:0)*1000)));
  function capture(){
    const a=activity;
    if(!a||!a.started||a.finished||a.failed||a.switching)return;
    const ranges=a.ranges.slice();
    if(a.replay){
      // HTMLMediaElement.played also contains the previous play. Count continuous spans on replays.
      const at=bound(media.currentTime);
      if(a.anchor!==null&&!media.seeking&&at>a.anchor)ranges.push([a.anchor,at]);
      a.anchor=media.seeking||media.paused?null:at;
    }else{
      const played=media.played;
      for(let i=0;i<played.length;i++)ranges.push([bound(played.start(i)),bound(played.end(i))]);
    }
    ranges.sort((x,y)=>x[0]-y[0]);
    const merged=[];
    for(const [from,to] of ranges){
      if(to<=from)continue;
      const previous=merged[merged.length-1];
      if(previous&&previous[1]>=from)previous[1]=Math.max(to,previous[1]);
      else merged.push([from,to]);
    }
    a.ranges=merged;
    a.watchedMs=merged.reduce((total,[from,to])=>total+to-from,0);
    a.positionMs=bound(media.currentTime);
  }
  function emit(type,a,extra={}){
    if(!allowed()||!a||!locations.has(a.placement))return;
    queue.record(type,{videoId:assetId,environment,placement:a.placement,durationMs,watchedMs:a.watchedMs,positionMs:a.positionMs,quality:a.quality,...(productId ? {productId} : {}),...extra},pageId());
  }
  function progress(){
    const a=activity;
    if(!a||!a.started||a.finished||a.failed||a.switching)return;
    capture();
    for(const milestone of [10,25,50,75,90]){
      if(a.watchedMs*100>=durationMs*milestone&&!a.milestones.has(milestone)){
        a.milestones.add(milestone);emit('video_progress',a,{milestone});
      }
    }
  }
  const blank=(placement,quality)=>({placement,quality,ranges:[],watchedMs:0,positionMs:0,milestones:new Set(),paused:false,finished:false,started:false,failed:false,switching:false});
  const safe=fn=>(...args)=>{try{return fn(...args)}catch{ /* Measurement must not interrupt playback or booking. */ }};
  function end(reason='close'){
    if(!activity)return;
    const a=activity;
    if(!a.finished&&!a.failed){
      if(media.ended&&a.started&&!a.switching)finish();
      else {progress();emit('video_exit',a,{reason})}
    }
    activity=null;
  }
  function finish(){
    const a=activity;
    if(!a||!a.started||a.finished||a.failed||a.switching)return;
    progress();a.finished=true;a.paused=false;
    emit('video_complete',a);
  }
  const handlers={
    playing(){
      const a=activity;
      if(!a||a.failed||media.paused||media.ended||media.seeking)return;
      if(a.finished){
        activity=blank(a.placement,a.quality);activity.started=true;activity.positionMs=bound(media.currentTime);
        activity.replay=true;activity.anchor=activity.positionMs;
        emit('video_replay',activity);return;
      }
      a.switching=false;
      if(!a.started){a.started=true;capture();emit('video_start',a)}
      else if(a.paused){a.paused=false;capture();emit('video_resume',a)}
    },
    timeupdate(){if(!media.seeking)progress()},
    seeking(){if(activity?.replay)activity.anchor=null},
    seeked(){if(activity?.replay&&!media.paused)activity.anchor=bound(media.currentTime)},
    pause(){
      const a=activity;
      if(!a||!a.started||a.failed||a.paused||a.finished||a.switching||media.ended||media.seeking||media.error)return;
      progress();a.paused=true;emit('video_pause',a);
    },
    ended:finish,
    error(){
      const a=activity;if(!a||a.finished||a.failed||!media.error)return;
      progress();a.failed=true;emit('video_error',a);
    }
  };
  const clean=[];
  for(const name of Object.keys(handlers)){
    const cb=safe(handlers[name]);media.addEventListener(name,cb);clean.push(()=>media.removeEventListener(name,cb));
  }
  return {
    open:safe((placement,quality)=>{
      if(!allowed()||!locations.has(placement))return;
      end();activity=blank(placement,quality);
      emit('video_click',activity);
    }),
    switchQuality:safe(quality=>{
      if(!activity||activity.failed)return;
      progress();activity.quality=quality;activity.switching=true;activity.anchor=null;
    }),
    close:safe(end),
    destroy:safe(()=>{activity=null;for(const cb of clean)cb()})
  };
}


if (!window.KTKVideoJourney) {
  const queue = createJourneyQueue();
  const environment = journeyEnvironment(location.pathname);
  const permitted = () => window.KTK_ANALYTICS_CONSENT === true;
  const seen = new Set();
  let active, id;
  const pageId = () => id ||= queue.createId();

  function close(reason = 'close') {
    active?.close(reason);
    active?.destroy();
    active = null;
  }

  window.KTKVideoJourney = {
    impression({ assetId, productId, durationMs = videoDuration, placement, quality }) {
      if (!permitted() || !placements.has(placement)) return;
      const key = [assetId, productId, placement].join('/');
      if (seen.has(key)) return;
      seen.add(key);
      queue.record('video_impression', {
        videoId: assetId, environment, placement, durationMs, quality,
        ...(productId ? {productId} : {}), watchedMs: 0, positionMs: 0,
      }, pageId());
    },
    open(media, { assetId, productId, durationMs, placement, quality }) {
      close();
      if (!permitted() || !placements.has(placement)) return;
      active = createVideoJourney({media, queue, environment, permitted, pageId, assetId, productId, durationMs});
      active.open(placement, quality);
    },
    switchQuality(quality) { active?.switchQuality(quality); },
    close,
  };
  window.addEventListener('ktk:analytics-consent', () => {
    if (permitted()) return;
    active?.destroy();
    active = null;
    seen.clear();
    id = null;
    if (queue.read().some(event => videoTypes.includes(event.type))) queue.removeTypes(videoTypes);
  });
  window.addEventListener('pagehide', event => { if (!event.persisted) close('pagehide'); });
}
