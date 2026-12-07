import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const out=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(out,'../../..'),base='https://staging.universalmind.tv';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const assets=['research/learning/music/index.html','research/learning/music/music.js','research/learning/music/music.css','research/learning/music/needs.html','research/learning/music/needs.js','research/learning/music/needs.css','research/learning/music/iam/technology-citizen-needs.js','research/learning/music/iam/technology-citizen-needs.css','research/learning/index.html','library-learning.js','llms.txt','read/data.html','library-data/learning/music.json','library-data/learning/music-studies.csv','library-data/learning/music-outcomes.csv','library-data/learning/index.json','exports/manifest.json'];
const verified=[];
for(const rel of assets){
 const res=await fetch(base+'/informatics/'+rel+'?embedded=1&qa=music-revision-20261207',{signal:AbortSignal.timeout(30000)});
 assert.equal(res.status,200,rel);const body=Buffer.from(await res.arrayBuffer());
 assert.equal(sha(body),sha(await fs.readFile(path.join(root,'Informatics',rel))),rel);verified.push({path:rel,sha256:sha(body)});
}
const library=await fetch(base+'/informatics/library.html?embedded=1',{signal:AbortSignal.timeout(30000)});
assert.equal(library.status,200);const renderedLibrary=await library.text();
assert.ok(renderedLibrary.includes('library-learning.js?v=20261207-music-2'));
assert.ok(renderedLibrary.includes('library-learning.css?v=20261207-music-2'));
const response=await fetch(base+'/informatics/research/learning/music/',{signal:AbortSignal.timeout(30000)});
assert.equal(response.status,200);const html=await response.text();
assert.ok(html.includes('id="learning-readable"'));
assert.ok(html.includes('study-simcock2008'));assert.ok(html.includes('study-conrad2007'));
assert.ok(response.headers.get('x-robots-tag')?.includes('noindex'));
const manifest=JSON.parse(await fs.readFile(path.join(root,'Informatics/exports/manifest.json'),'utf8'));
const parts=[];
for(const d of Object.values(manifest.downloads))for(const p of d.parts){
 const r=await fetch(base+'/informatics/exports/'+p.file,{method:'HEAD',signal:AbortSignal.timeout(30000)});
 assert.equal(r.status,200);assert.equal(Number(r.headers.get('content-length')),p.bytes);parts.push({file:p.file,bytes:p.bytes,http200:true});
}
const report={passed:true,sourceParity:verified,serverRenderedLibraryUsesCurrentAssets:true,canonicalHTTP200:true,crawlableStudyText:true,stagingNoindex:true,completeExportParts:parts,datasetVersion:manifest.dataset_version};
await fs.writeFile(path.join(out,'staging-source-and-route.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,sourceAssets:verified.length,canonicalReadable:true,stagingNoindex:true,exportParts:parts.length}));
