import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {researchCorpus} from './research-corpus.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),site=path.join(root,'Informatics');
const corpus=researchCorpus(),read=p=>fs.readFileSync(path.join(site,p),'utf8');
const index=JSON.parse(read('exports/research/index-map.json'));
const all=JSON.parse(read('exports/research/index.json'));
assert.equal(all.records.length,corpus.records.length);
assert.equal(index.chapterCount,Object.values(corpus.books).reduce((n,b)=>n+b.chapters.length,0));
let chapters=0,papers=0;
for(const collection of index.collections)for(const entry of collection.chapters){
  const chapter=corpus.books[collection.id].chapters.find(c=>c.number===entry.number);
  const pack=JSON.parse(read('exports/research/'+entry.key+'.json'));
  assert.deepEqual(pack.chapters,[JSON.parse(JSON.stringify(chapter))]);
  const html=read('exports/research/'+entry.key+'.fragment.html');
  for(const topic of chapter.topics)for(const paper of topic.papers){
    assert(html.includes('data-paper="'+paper.recordId.replaceAll('&','&amp;').replaceAll('"','&quot;')+'"'),paper.recordId);
    if(paper.paperTrustAssessment?.score)assert(html.includes('Paper Trust Factor: '+paper.paperTrustAssessment.score+' of 3'));
    papers++;
  }
  for(const extension of ['json','csv','txt'])assert(fs.statSync(path.join(site,'exports/research',entry.key+'.'+extension)).size>100);
  assert(!html.includes('/research/library-data/'),entry.key);
  chapters++;
}
for(const record of corpus.records){
  const entry=index.records[record.id];assert(entry,record.id);
  const pack=JSON.parse(read('exports/research/'+entry.key+'.json'));
  assert.equal(pack.records[0].summary,record.summary);
  assert.deepEqual(pack.records[0].paperTrustAssessment,JSON.parse(JSON.stringify(record.paperTrustAssessment??null))??undefined);
  const page=read(entry.reading.replace('/informatics/',''));
  if(corpus.score(record))assert(page.includes('Paper Trust Factor: '+corpus.score(record)+' of 3'),record.id);
}
const connect=read('connect.html');assert(!connect.includes('<button data-download="publications.'));
assert(connect.includes('href="exports/research/index.json"'));
for(const file of ['chapters/connect.html','chapters/research.html'])assert(!read(file).includes('/informatics/read/read/'));
assert(read('read/index.html').includes('research-access'));assert(read('llms.txt').includes('37 chapters'));
console.log(JSON.stringify({passed:true,chapters,publicationRecords:corpus.records.length,chapterPublicationEntries:papers,directFormats:3,preservedEditorialText:true}));
