// Offline evidence audit. Supply the earlier answer audit directory as argv[2].
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {cases} from '../../../tools/research-graph-cases.mjs';
import {createGraph} from '../../../cloudflare/informatics-graph.js';
const local=path=>fs.readFileSync(new URL('./'+path,import.meta.url),'utf8');
const reports=JSON.parse(local('staging.json'));
const journal=JSON.parse(local('reader.json'));
const previous=JSON.parse(fs.readFileSync(process.argv[2]+'/review.json')).rows.filter(x=>x.arm==='current');
const briefs=local('answers.txt').trim().split('\n');
assert(reports.passed&&journal.passed&&reports.checks.length===50&&briefs.length===50);
const rows=[];const lines=['# Universal One and Informatics MCP · 50-question audit','',
 'The staging client submitted all 50 questions with their research reader filters. Each check compared the complete ordered list of publication IDs against the reader and inspected the top six results or every result in a smaller selection. Across all questions 279 returned citations matched their publication identities and indexed evidence.','',
 'The answers below are short summaries written from the MCP results. The comparison uses 48 saved Universal One answers with unchanged selections and two new staging replies for Frontiers and Nature. The earlier two publisher counts predate the corrected journal families. This checks record counts, scope and citation membership. A different AI client may select different sources or phrase its conclusions differently. No independent clinical review was performed.','',
 'The number beside each question counts distinct publications. Several publications can describe one study. The source links open the underlying records.',''];
for(const {id,question,library} of cases){
 const check=reports.checks[id-1],g=createGraph(library,question);
 const digest=createHash('sha256').update(JSON.stringify(g.rows.map(p=>p.id))).digest('hex').slice(0,16);
 assert.equal(check.question,question);assert.equal(check.digest,digest);
 let base;
 if(id===23||id===24){
  const entry=journal.checks[id-23];
  assert(entry.rendered&&entry.response.provider.includes('completed'));
  assert(entry.response.answer.includes(String(check.total)));
  base={total:entry.response.graph.total,cited:entry.response.sources,origin:'publisher retest'};
 }else{
  const prior=previous.find(r=>r.id===id);
  const saved=JSON.parse(fs.readFileSync(process.argv[2]+'/responses/'+String(id).padStart(2,'0')+'-current.json'));
  assert(saved.packet.question.startsWith(question)&&prior.pass&&prior.exact);
  assert.deepEqual(createGraph(saved.packet.context.library).rows.map(p=>p.id),g.rows.map(p=>p.id));
  base={total:prior.stated,cited:prior.cited,origin:'archived full-filter answer'};
 }
 assert.equal(base.total,check.total,'count '+id);
 for(const key of base.cited)assert(g.lookup(key),'out of scope '+id+' '+key);
 const [picks,answer]=briefs[id-1].split('|');
 const sources=picks==='-'?[]:picks==='first'?[g.rows[0].id]:picks.split(',').map(n=>check.sources[+n]);
 assert(sources.every(k=>g.lookup(k)),String(id));
 if(id===17){
  assert.equal(g.rows.length-reports.checks[15].total,36);assert.equal(g.query({groupBy:'community'}).groupCount,6);
 }
 if(id===48)assert(g.rows[0].title.startsWith('A meta-analysis of blood cytokine network alterations'));
 rows.push({id,comparison:base.origin,count:check.total,matched:true,universalOneReferences:base.cited,briefReferences:sources});
 const evidence=sources.map(key=>'['+key+'](https://staging.universalmind.tv/informatics/research/?collection=all&record='+encodeURIComponent(key)+')').join(' · ');
 lines.push('## '+id+'. '+question,'','**'+check.total+(check.total===1?' publication':' publications')+'**','',answer,'');
 if(evidence)lines.push(evidence,'');
}
const summary={matched:rows.length,saved:48,newPublisherChecks:2,universalOneCitations:rows.reduce((n,r)=>n+r.universalOneReferences.length,0),briefCitations:rows.reduce((n,r)=>n+r.briefReferences.length,0),resultIdentities:reports.checks.reduce((n,r)=>n+r.sources.length,0)};
console.log(summary);
fs.writeFileSync(new URL('answers.md',import.meta.url),lines.join('\n').trim()+'\n');
fs.writeFileSync(new URL('comparison.json',import.meta.url),JSON.stringify({summary,rows},null,2)+'\n');
