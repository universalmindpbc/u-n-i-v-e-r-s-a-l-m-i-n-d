import test from "node:test";
import assert from "node:assert/strict";
import app,{candidate,phaseFor,sync} from "./index.mjs";
const syn={id:"10.7303/syn123.3",attributes:{state:"findable",titles:[{title:"Universal Mind · Phase 0"}]}};
const published={dpid:"123",is_retracted:false,title:"Universal Mind Phase 2",publication_date:"2026-12-10",versionIdx:1};
test("public, project-labelled, single phase only",()=>{
  for(const x of ["Somebody else · phase 1","Universal Mind","Universal Mind Phase 3 draft","Universal Mind phase 1–2","Universal Mind phase 2 and phase 3"])assert.equal(phaseFor(x),null);
  assert.equal(phaseFor("Universal Mind · Phase 1 computer vision"),4);
  assert.equal(candidate("synapse",syn).phase,0);
  assert.equal(candidate("synapse",{...syn,id:"10.7303/syn123"}),null);
  assert.equal(candidate("synapse",{...syn,attributes:{...syn.attributes,state:"draft"}}),null);
  assert.equal(candidate("desci",{...published,isPublished:false}),null);
  assert.equal(candidate("desci",{...published,is_retracted:true}),null);
});
test("published metadata goes only to review and outages remain distinct",async()=>{
  const rows=new Map();
  const db=async (q,params)=>{
    if(q.startsWith("SELECT"))return [];
    assert.match(q,/research_gate\.records\(phase,kind,link,revision\)/);assert.match(q,/ON CONFLICT DO NOTHING/);
    assert.doesNotMatch(q,/shared_at|decisions|verified|participant|reviewer/);
    rows.set(params[1],JSON.parse(params[2]));
  };
  const result=await sync("2026-12-21",db,async url=>Response.json(url.includes("datacite")?{data:[syn]}:{data:{data:[published]}}));
  assert.deepEqual(result,["complete","complete"]);
  assert.equal(rows.get("desci")[0].phase,2);assert.equal(rows.get("synapse")[0].revision,"v3");
  assert.deepEqual(await sync("2026-12-22",db,async()=>new Response('',{status:503})),["unavailable","unavailable"]);
  assert.equal((await app.fetch(new Request("https://test.invalid/daily"))).status,403);
});
