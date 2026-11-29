import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import test from 'node:test';
const source=await readFile(new URL('../i  a m/adaptive-environment-television.js',import.meta.url),'utf8');
const switchFunction=source.slice(source.indexOf('  async function switchMusicTrack('),source.indexOf('  function stationForId('));
for(const buffered of [false,true])for(const mix of [0,27,50,100])test(`music handoff retains ${mix}% music, ${buffered?'buffered':'fallback'}`,async()=>{
 const visualChanges=[];
 const video={dataset:{},pause(){},setAttribute(){},currentTime:0,paused:false,readyState:3};
 const nextTrack={id:'next-music',artist:'Artist',title:'Next',localVideoSrc:'next.mp4'};
 const noop=()=>{};
 const context=vm.createContext({
  document:{body:{dataset:{},classList:{contains:()=>false,remove:noop}}},
  window:{localStorage:{setItem:noop},IAMBroadcastClock:{stateAt:()=>({trackId:nextTrack.id,offsetSeconds:5})},IAMStreamController:{detach:noop,setPriority:noop}},
  HTMLMediaElement:{HAVE_CURRENT_DATA:2},
  musicSwitching:false,broadcastChannelId:'videos',activeRadioStationId:'',musicChannelMode:'videos',musicModeManuallySelected:false,
  localVideo:video,track:{id:'previous-music'},requestedVideoBlend:mix,voiceAssistantDuckActive:false,
  beginChannelLoading:()=>1,stopBroadcastPlayback:noop,stopContinuationAudioImmediately:noop,stopRadioVisualBroadcastPlayback:noop,
  setVideoBlend(value){visualChanges.push(value);context.requestedVideoBlend=value;},
  applyVideoBlend(value){visualChanges.push(value);},
  activateBufferedMusicHandoff:async()=>buffered?video:null,
  mountPlayer:()=>video,setVoiceAssistantProgramVolume:noop,attachAdaptiveStream:async()=>{},syncSelectedTrackCopy:noop,setMusicTelevisionMetadata:noop,
  seekBroadcastVideo:async()=>{},finishChannelLoading:noop,playLocalVideo:noop,updateMusicSelector:noop,renderMusicShelf:noop,failChannelLoading:noop,
 });
 vm.runInContext(switchFunction,context);
 await context.switchMusicTrack(nextTrack,{broadcastChannelId:'videos',source:'broadcast_rollover'});
 assert.equal(context.requestedVideoBlend,mix);
 assert.deepEqual(visualChanges,[mix],'No intermediate music-only reset or Fashion release');
 assert.equal(context.track.id,nextTrack.id);
 assert.equal(context.musicSwitching,false);
});
test('a crossfader change made during buffering remains the final mix',async()=>{
 // Reuse the production switch with a pending incoming-video promise.
 const noop=()=>{};const video={dataset:{},paused:false,readyState:3};let release;
 const context=vm.createContext({document:{body:{dataset:{},classList:{contains:()=>false,remove:noop}}},window:{localStorage:{setItem:noop}},HTMLMediaElement:{HAVE_CURRENT_DATA:2},musicSwitching:false,localVideo:video,requestedVideoBlend:50,
 beginChannelLoading:()=>1,stopContinuationAudioImmediately:noop,stopRadioVisualBroadcastPlayback:noop,
 activateBufferedMusicHandoff:()=>new Promise(resolve=>{release=()=>resolve(video);}),
 setVideoBlend(value){context.requestedVideoBlend=value;},applyVideoBlend(value){context.finalMix=value;},syncSelectedTrackCopy:noop,setMusicTelevisionMetadata:noop,finishChannelLoading:noop,updateMusicSelector:noop,renderMusicShelf:noop,failChannelLoading:noop});
 vm.runInContext(switchFunction,context);
 const switched=context.switchMusicTrack({id:'next'},{broadcastChannelId:'videos',source:'broadcast_rollover'});
 context.requestedVideoBlend=27;release();await switched;
 assert.equal(context.finalMix,27);
});
