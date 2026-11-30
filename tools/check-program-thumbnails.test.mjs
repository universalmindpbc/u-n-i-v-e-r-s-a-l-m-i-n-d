import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../i  a m/programme-guide.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('  function renderCards()'),source.indexOf('  function renderSchedule()'));
function fixture(){
 let items=[{broadcastChannelId:'room',artist:'Artist',title:'Programme',previewVideoSrc:'programme.mp4',thumbnailUrl:''}],renders=[];
 const context=vm.createContext({serverNow:()=>0,liveProgrammeItems:()=>items,channelsForMode:()=>[{id:'room'}],activeMode:'videos',activeRoom:()=>'room',programmeCardsSignature:'',programmeItems:[],stopCardPreview(){},createChannelCard:(_,item)=>({...item}),cardRail:{replaceChildren(...cards){renders.push(cards);},style:{setProperty(){}}}});
 vm.runInContext(code,context);
 return {renders,render:()=>vm.runInContext('renderCards()',context),set:image=>{items=[{...items[0],...image}];}};
}
test('Program replaces an empty placeholder when thumbnail metadata arrives',()=>{
 const f=fixture();f.render();f.set({thumbnailUrl:'https://media.example/uid/thumbnails/thumbnail.jpg?time=8s'});f.render();
 assert.equal(f.renders.length,2);assert.match(f.renders[1][0].thumbnailUrl,/thumbnail.jpg/);
});
test('Live thumbnail time changes preserve the card and its preview',()=>{
 const f=fixture();f.set({thumbnailUrl:'https://media.example/uid/thumbnails/thumbnail.jpg?time=8s'});f.render();f.set({thumbnailUrl:'https://media.example/uid/thumbnails/thumbnail.jpg?time=38s'});f.render();
 assert.equal(f.renders.length,1);
});
test('Late radio logos replace their placeholders',()=>{
 const f=fixture();f.render();f.set({radioLogoSrc:'station.svg'});f.render();assert.equal(f.renders.length,2);assert.equal(f.renders[1][0].radioLogoSrc,'station.svg');
});
