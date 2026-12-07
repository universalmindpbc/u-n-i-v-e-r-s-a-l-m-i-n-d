import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const out=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(out,'../../..'),base='https://staging.universalmind.tv';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const assets=['research/learning/index.html','research/learning/music/index.html','research/learning/music/music.js','research/learning/music/music.css','research/learning/music/needs.html','research/learning/music/needs.js','research/learning/music/needs.css'];
const verified=[];
for(const rel of assets){
 const res=await fetch(base+'/informatics/'+rel+'?embedded=1&qa=music-polish-20261207',{signal:AbortSignal.timeout(30000)});
 assert.equal(res.status,200,rel);const body=Buffer.from(await res.arrayBuffer());
 assert.equal(sha(body),sha(await fs.readFile(path.join(root,'Informatics',rel))),rel);verified.push({path:rel,sha256:sha(body)});
}
const response=await fetch(base+'/informatics/research/learning/music/',{signal:AbortSignal.timeout(30000)});
assert.equal(response.status,200);const html=await response.text();
assert.ok(html.includes('id="learning-readable"'));
assert.ok(html.includes('data-research-category="gene-expression"'));
assert.ok(html.includes('network-outline'));
assert.ok(response.headers.get('x-robots-tag')?.includes('noindex'));
const report={passed:true,sourceParity:verified,canonicalHTTP200:true,crawlableUpdatedContent:true,stagingNoindex:true};
await fs.writeFile(path.join(out,'staging-source.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,sourceAssets:verified.length,canonicalReadable:true,stagingNoindex:true}));
