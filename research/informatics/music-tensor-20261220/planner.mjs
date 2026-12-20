// Run offline with Node 24 --experimental-test-module-mocks. No account or job.
import {mock} from 'node:test';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGraph} from '../../../cloudflare/informatics-graph.js';
import {quantumEvidence} from '../../../cloudflare/informatics-quantum-ontology.js';
import {atlasGraph} from '../../../cloudflare/informatics-atlas-graph.js';

const origin='https://staging.universalmind.tv';
const calls=[];
const old=Array.from({length:6},(_,i)=>({id:'review-'+i,kind:i?'record':'mission',revision:'r1',source_sha256:'test',data:{ordinal:i}}));
const query=async sql=>{
 assert(!/\b(?:insert|update|delete|drop)\b/i.test(sql));
 if(sql.includes('research.agent_memory')){calls.push('reviewed');return old;}
 if(sql.includes('research.passages')){calls.push('passages');return [{text:'one'},{text:'two'}];}
 if(sql.includes('nature-fibonacci-')){calls.push('stimulus');return [{id:'original'}];}
 throw Error('Unexpected database call');
};
const req=createRequire(new URL('../../../cloudflare/informatics-astra-memory.js',import.meta.url));
mock.module(req.resolve('@neondatabase/serverless').replace(/index[.]js$/,'index.mjs'),{exports:{neon:()=>({query})}});
globalThis.fetch=async url=>{
 assert.equal(url,'https://api.openai.com/v1/embeddings');calls.push('mock embedding');
 return Response.json({data:[{embedding:Array(512).fill(0)}]});
};
const {astraRoute}=await import('../../../cloudflare/informatics-astra.js');
const token=crypto.randomUUID();
const env={ASTRA_ENABLED:'true',ASTRA_WORKER_TOKEN:token,ALLOWED_ORIGIN:origin};
const ask=auth=>astraRoute(new Request('https://test.invalid/agent/memory',{method:'POST',headers:auth?{Authorization:'Bearer '+token}:{},
 body:JSON.stringify({query:'Compare Calm and Recovery in the music tensor kernel. OXTR, M9, M18 and M1001. Private question marker QAZQAZ.'})}),env);
assert.equal((await ask(false)).status,401);assert.equal(calls.length,0);
const response=await ask(true);assert.equal(response.status,200);
const packet=await response.json();
assert.deepEqual(calls,['mock embedding','reviewed','passages','stimulus']);
assert.deepEqual(packet.memories,old);
assert(!JSON.stringify(packet.stimulus).includes('QAZQAZ'));
// Import only the pure excerpt function. Do not initialise the worker or its clients.
const distilled=JSON.parse(execFileSync('python3',['-c',`import ast,json,sys
from pathlib import Path
runner=Path('research/informatics/astra-service/runner.py')
entry=next(n for n in ast.parse(runner.read_text()).body if isinstance(n,ast.FunctionDef) and n.name=='memory_excerpt')
ns={'json':json}
exec(compile(ast.Module(body=[entry],type_ignores=[]),str(runner),'exec'),ns)
print(json.dumps(ns['memory_excerpt'](json.load(sys.stdin))))`],{input:JSON.stringify(packet),encoding:'utf8'}));
assert.deepEqual(distilled.stimulus,packet.stimulus);
assert.deepEqual(distilled.memories.map(m=>m.id),old.map(m=>m.id));
assert.equal(distilled.literature.length,2);
assert.equal(distilled.stimulus[0].id,'original');
const evidence=distilled.stimulus[1].evidence;
const {atlas,experiment,publications}=evidence;
assert.equal(publications.library,1621);assert.equal(publications.total,71);
assert(publications.examples.every(p=>p.targets.includes('OXTR')));
assert.equal(atlas.records,1001);assert.equal(atlas.geometry[0].e8.root_count,240);
assert.deepEqual(atlas.geometry.map(r=>r.period),[24,24,560]);
assert.deepEqual(atlas.nativeShapeExamples.Chevron,[9,18]);
assert.deepEqual(atlas.nativeShapeExamples['Unicursal hexagram'],[9]);
assert.equal(atlas.geometry[0].periodMatches,10);
assert.equal(atlas.geometry[2].e8,undefined);
assert.equal(atlas.geometry[1].nativeShapes['Unicursal hexagram'],0);
assert.equal(experiment.id,'oxtr-qrc-01');assert.match(experiment.sha256,/^[0-9a-f]{64}$/);
assert.match(evidence.interpretation,/hypothesis/);
assert.equal(quantumEvidence('M1002',origin).atlas.geometry[0].status,'outside_atlas');
assert.equal(quantumEvidence('M5 DRD2',origin).publications.filters.target[0],'DRD2');
assert.equal(quantumEvidence('General evidence',origin).publications.total,1621);
assert.throws(()=>quantumEvidence('M9',origin,createGraph({filters:{target:['OXTR']}})),/selected/);
assert.equal(atlasGraph({modulus:1002},origin).records,undefined);
const tensor=evidence.musicTensor;
assert.equal(tensor.indexed,68);assert.equal(tensor.approved,45);
assert.deepEqual(tensor.editorialComparison.groups,[{medium:'djSet',n:30,r:0.924},{medium:'radioStation',n:8,r:0.977}]);
assert.deepEqual(tensor.musicAtlas.phraseRotation,[4,8,7,5,1,2]);
assert.deepEqual(tensor.relatedResearch.map(g=>g.total),[132,7,18]);
assert.equal(tensor.researchVersion,publications.version);
assert.equal(tensor.musicAtlas.atlasId,atlas.geometry[0].id);
assert.doesNotMatch(JSON.stringify(tensor),/notion[.]|stream_url|source_record|selected_track|[.]mp4|youtube|[.]m3u8|tensor_profile/i);
const report={music:{version:tensor.version,indexed:tensor.indexed,approved:tensor.approved,scoringFields:tensor.scoreDimensions,
 comparison:tensor.editorialComparison,geometry:tensor.musicAtlas.relationship,links:tensor.relatedResearch},scope:'Offline route with synthetic access, embeddings and database responses. Real publication and geometry index, real runner excerpt function. No study or hardware request.',
 preservedMemories:distilled.memories.length,preservedPassages:distilled.literature.length,originalStimulus:true,
 protected:true,publications:publications.library,oxtr:publications.total,moduli:atlas.records,periods:atlas.periodGroups,
 recordsWithNativeShape:atlas.recordsWithNativeShape,nativeShapeExamples:atlas.nativeShapeExamples,
 sample:atlas.geometry.map(r=>({modulus:r.modulus,period:r.period,shapes:r.nativeShapes})),experiment:experiment.id,
 bytes:Buffer.byteLength(JSON.stringify(evidence)),passed:true};
fs.writeFileSync(new URL('planner.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(report);
