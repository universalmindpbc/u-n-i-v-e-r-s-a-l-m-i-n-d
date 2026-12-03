import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const index=JSON.parse(fs.readFileSync(path.join(root,'Informatics/exports/research/index-map.json'),'utf8'));
const canonical={href:''};
const context={URL,URLSearchParams,Map,Set,location:new URL('https://staging.universalmind.tv/informatics/research/'),document:{baseURI:'https://staging.universalmind.tv/informatics/',querySelector:()=>canonical},history:{state:null,pushState(){},replaceState(){}}};
context.window=context;context.parent=context;context.addEventListener=()=>{};
vm.runInNewContext(fs.readFileSync(path.join(root,'site-navigation/routes.js'),'utf8'),context);
let chapters=0,records=0;
const check=(input,expected)=>{
  assert.equal(context.PortalRoutes.commit(input),true,input);
  assert.equal(canonical.href,'https://universalmind.tv'+expected,input);
};
for(const book of index.collections) {
  const collection='/informatics/research/?collection='+book.id;
  check(collection,collection);
  for(const chapter of book.chapters) {
    const url=collection+'&chapter='+chapter.number;
    check(url+'&utm_source=qa&embedded=1#topic-ii',url);
    chapters++;
  }
}
for(const id of new Set(Object.values(index.records).map(record=>record.id))) {
  const url='/informatics/research/?collection=all&record='+encodeURIComponent(id);
  check(url+'&reading=1#paper',url);
  records++;
}
const firstRecord=Object.values(index.records)[0].id;
check('/informatics/library.html?collection=vision&record='+firstRecord,'/informatics/research/?collection=all&record='+firstRecord);
check('/informatics/?area=research&section='+encodeURIComponent(JSON.stringify({search:'?collection=language&chapter=2',hash:'#topic-i'})),'/informatics/research/?collection=language&chapter=2');
const filtered='/informatics/research/?collection=all&view=search&gene=OXTR&trust=2&trust=3&sort=newest';
check(filtered+'&format=json&utm_campaign=qa',filtered);
check('/informatics/research/?utm_source=qa#top','/informatics/research/');
check('/informatics/geometry/?record=fibonacci-m9-p24#beta','/informatics/geometry/');
check('/iam/tv/?full=1#player','/iam/tv/');
console.log(JSON.stringify({passed:true,chapters,records,collections:index.collections.length,legacyRoutes:true,filteredResearch:true,otherPortalCanonicalsUnchanged:true}));
