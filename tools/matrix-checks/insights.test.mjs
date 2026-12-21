import test from "node:test";
import assert from "node:assert/strict";
import insights from "../../invest/matrix/insights.js";
const row=(metric,outcome,rest={})=>({phase:2,metric,outcome,link:"fixture",revision:"v1",assessed:"2026-12-20",...rest});
const status=rows=>insights.performance(rows,2).status;
test("Only reviewed results from one version can summarise intervention efficacy",()=>{
 const stress=row("stress","success"),connection=row("connection","success");
 assert.equal(status([]),"unknown");
 assert.equal(status(null),"offline");
 assert.equal(status([stress]),"unknown");
 assert.equal(status([stress,{...connection,assessed:null}]),"unknown");
 assert.equal(status([stress,{...connection,revision:"v2"}]),"unknown");
 assert.equal(status([stress,connection]),"success");
 assert.equal(status([stress,{...connection,outcome:"failure"}]),"mixed");
 assert.equal(status([{...stress,outcome:"failure"},{...connection,outcome:"failure"}]),"failure");
 assert.equal(status([stress,{...connection,outcome:"mixed"}]),"mixed");
});
test("Technology outcomes never imply intervention or replication success",()=>{
 const records=[row("prototype","success",{phase:0}),row("vision","failure",{phase:4}),row("validation","mixed",{phase:1})];
 assert.deepEqual([0,1,2,3,4].map(i=>insights.performance(records,i).status),["success","mixed","unknown","unknown","failure"]);
});
test("Connections are reversible, distinguish shared inboxes and never infer an introduction from sector",()=>{
 const make=key=>({key,raw:key,addresses:[],sources:[],brief:{},sector:"music"});
 const a=make("A"),b=make("B"),c=make("C"),d=make("D");
 a.addresses=[["shared@example.invalid","Bookings",false]];
 b.sources=[{email:"SHARED@example.invalid"}];
 b.brief.connections={A:"Artist foundation"};
 c.via="A";c.relationship="Introduction requested";
 const routes=insights.connections([a,b,c,d],a,()=>true);
 assert.deepEqual(routes.map(x=>x.id),["C","B"]);
 assert.deepEqual(routes[1].links.map(x=>x.type),["Affiliations","Shared inboxes"]);
 assert.equal(JSON.stringify(routes).includes("@"),false);
 b.sources[0].stop=true;
 assert.deepEqual(insights.connections([a,b,c,d],a,p=>p!==c).map(x=>x.links.length),[1]);
 assert.equal(insights.connections([a,b],a,p=>p!==a).length,0);
});

const targets=[33000,22000,52000,99000,31000];
test("Only earmarked commitments fund a phase, with receipts included once",()=>{
 const plan=insights.capital([
   {amount:90000,committed:1000,received:500},
   {committed:14000,received:3000,phaseAmounts:[[13000,3000]]},
   {committed:20000,received:15000,phaseAmounts:[[20000,15000]]}
 ],targets);
 assert.equal(plan.unassigned,2000);
 assert.deepEqual(plan.focus,{index:0,target:33000,committed:33000,received:18000,gap:0,covered:true,paid:false});
 assert.equal(plan.stages[1].gap,22000);
});
test("Funding focus advances on receipts and keeps optional research separate",()=>{
 const plan=insights.capital([{committed:40000,received:34000,phaseAmounts:[[34000,34000],[6000,0]]}],targets);
 assert.equal(plan.stages[0].gap,0);
 assert.equal(plan.focus.index,1);
 assert.equal(plan.focus.gap,16000);
 const paid=targets.slice(0,4).reduce((sum,n)=>sum+n,0);
 const all=insights.capital([{committed:paid,received:paid,phaseAmounts:targets.slice(0,4).map(n=>[n,n])}],targets);
 assert.equal(all.focus.index,3);
 assert.equal(all.stages[4].committed,0);
 assert.equal(insights.performance([],0).status,"unknown");
});
