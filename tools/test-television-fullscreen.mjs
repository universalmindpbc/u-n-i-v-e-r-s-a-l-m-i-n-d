import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import test from 'node:test';

const source=await readFile(new URL('../i  a m/adaptive-environment-television.js',import.meta.url),'utf8');
const fullscreen=source.slice(source.indexOf('  function requestViewingFullscreen('),source.indexOf('  function postShopFullscreenStatus('));
for(const mode of ['music','comedy','sex-ed','radio','fashion','editorial','ethics']) {
 for(const api of ['standard','prefixed','video']) test(`${mode}: ${api} fullscreen uses the current presentation`,()=>{
  const calls=[];
  const media=name=>({webkitEnterFullscreen(){calls.push(name);}});
  const classes=new Set({comedy:['television-comedy-active'],'sex-ed':['television-sex-ed-active'],radio:['television-radio-continuation'],editorial:['television-emdr-jbh-editorial-active'],ethics:['jbh-ethics-open']}[mode]||[]);
  const root={};
  if(api==='standard')root.requestFullscreen=options=>{calls.push(['root',options.navigationUI]);return Promise.resolve();};
  if(api==='prefixed')root.webkitRequestFullscreen=()=>calls.push('root');
  const context=vm.createContext({studyExperienceRequested:false,siteShell:root,window:{},
   document:{body:{classList:{contains:name=>classes.has(name)}},querySelector:()=>media('comedy')},
   playerMount:{dataset:{videoBlend:mode==='fashion'?'fashion':'music'}},
   jbhEthicsVideo:media('ethics'),emdrJbhForeground:media('editorial'),sexEdEpisodeVideo:media('sex-ed'),fashionVideo:media('fashion'),radioVisualVideo:media('radio'),fallback:media('music')});
  vm.runInContext(fullscreen+'\nrequestViewingFullscreen(fallback);',context);
  assert.equal(JSON.stringify(calls),JSON.stringify(api==='video'?[mode]:api==='standard'?[['root','hide']]:['root']));
 });
}
test('study embedding requests its parent fullscreen owner',()=>{
 let called=0;
 const parentRoot={requestFullscreen(){called++;return Promise.resolve();}};
 vm.runInNewContext(fullscreen+'\nrequestViewingFullscreen(null);',{studyExperienceRequested:true,window:{parent:{document:{documentElement:parentRoot}}},document:{body:{classList:{contains:()=>false}}},playerMount:{dataset:{}}});
 assert.equal(called,1);
});
test('missing media and unavailable native fullscreen leave playback untouched',()=>{
 assert.doesNotThrow(()=>vm.runInNewContext(fullscreen+'\nrequestViewingFullscreen(null);',{studyExperienceRequested:false,siteShell:{},window:{},document:{body:{classList:{contains:()=>false}}},playerMount:{dataset:{}}}));
});
