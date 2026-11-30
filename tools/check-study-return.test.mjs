import test from 'node:test';
import assert from 'node:assert/strict';
import {completionDestination} from '../i  a m/study/app-return.js';
const base='https://staging.universalmind.tv/vogue/iam/';
const target=matches=>({closest:selector=>selector.split(', ').some(s=>matches.includes(s))?{}:null});
for(const [selector,query] of [
 ['[data-nav-open]','nav=home'],['.brand','nav=home'],
 ['[data-reaction-wallet]','study_return=wallet'],['[data-wallet-home]','study_return=wallet'],
 ['[data-program-open]','study_return=program'],['[data-sex-ed-link]','study_return=sex-ed'],
 ['[data-television-live-pill]','study_return=community'],['.iam-realtime-voice','study_return=voice'],
])test(`Completed study hands ${selector} to the regular app`,()=>{
 assert.equal(completionDestination(target([selector]),base),base+'index.html?'+query);
});
test('A direct global link keeps its own destination',()=>{
 const anchor={getAttribute:()=>'/iam/impact/'};
 assert.equal(completionDestination({closest:s=>s==='a[href]'?anchor:null},base),'https://staging.universalmind.tv/iam/impact/');
});
test('Other page interactions and external links are left alone',()=>{
 assert.equal(completionDestination(target([]),base),null);
 assert.equal(completionDestination({closest:s=>s==='a[href]'?{getAttribute:()=> 'https://example.com/'}:null},base),null);
});
