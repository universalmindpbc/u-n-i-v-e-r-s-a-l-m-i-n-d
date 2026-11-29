import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../i  a m/programme-guide.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('  function activeTelevisionWindow()'),source.indexOf('  function exploreChannels('));
function fixture(mode,{embedded=true,fail=false}={}) {
 const trace=[];
 const tv={document:{body:{classList:{contains:()=>true}}},IAMTelevisionRoom:{returnToProgramme(){trace.push('return');}},IAMMusicChannels:{setMode(m){trace.push(['mode',m]);},async joinBroadcast(id){trace.push(['music',id]);if(fail)throw Error('Unavailable');return true;}},IAMComedyChannel:{async joinBroadcast(id){trace.push(['comedy',id]);return true;}}};tv.parent=tv;
 const win={location:{assign:url=>trace.push(['navigate',url])},document:{body:{classList:{contains:()=>false}}}};win.parent=embedded?tv:win;
 const context=vm.createContext({window:win,document:{body:{dataset:{},classList:{contains:()=>false}}},standalone:true,activeMode:mode,channelForRoom:()=>({id:mode+'-safety-cushion'}),enterLiveButton:{},MODE_LABELS:{videos:'VIDEOS',parties:'PARTIES',radio:'RADIO',comedy:'COMEDY'},closeProgram(){},setTimeout(){}});win.setTimeout=()=>{};
 vm.runInContext(code,context);
 return {trace,context,run:()=>vm.runInContext('enterLive({preventDefault(){},stopPropagation(){}})',context)};
}
for(const mode of ['videos','parties','radio','comedy'])test(`embedded ${mode} selection uses the active TV and never restarts check-in`,async()=>{
 const f=fixture(mode);await f.run();
 assert.deepEqual(f.trace,mode==='comedy'?[['comedy',mode+'-safety-cushion'],'return']:[['mode',mode],['music',mode+'-safety-cushion'],'return']);
 assert.equal(f.context.document.body.dataset.programLiveState,'joined');
});
test('failed channel switch keeps the Program page and exposes retry',async()=>{
 const f=fixture('videos',{fail:true});await f.run();
 assert.equal(f.trace.includes('return'),false);
 assert.equal(f.trace.some(t=>Array.isArray(t)&&t[0]==='navigate'),false);
 assert.equal(f.context.document.body.dataset.programLiveState,'error');
});
test('standalone Program retains the existing entry journey',async()=>{
 const f=fixture('videos',{embedded:false});await f.run();assert.deepEqual(f.trace,[['navigate','induction.html']]);
});
