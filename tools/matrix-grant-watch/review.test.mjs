import test from 'node:test';
import assert from 'node:assert/strict';
import app,{mrff,collect,scheduledDay,parseFeed,review,sources} from './index.mjs';

const now = new Date('2026-12-20T21:00:00Z');
const body = {version:1,invocation_id:'example',trigger:{id:'t',name:'daily-grant-review',type:'schedule'},data:{scheduled_at:now.toISOString()}};
const request=new Request('https://example.org/daily',{method:'POST',headers:{'x-neon-trigger-invocation-id':'example'}});
test('requires the platform invocation, expected schedule and current Sydney day',async()=>{
  assert.equal((await app.fetch(new Request(request.url,{method:'POST',body:JSON.stringify(body)}))).status,403);
  assert.equal(scheduledDay(request,body,now),'2026-12-21');
  assert.equal(scheduledDay(request,{...body,invocation_id:'unknown'},now),null);
  assert.equal(scheduledDay(request,{...body,trigger:{...body.trigger,type:'other'}},now),null);
  assert.equal(scheduledDay(request,body,new Date('2026-12-22T10:20:00Z')),null);
});
const us=closeDate=>JSON.stringify({errorcode:0,data:{oppHits:[{id:122,title:'Music and mental health',oppStatus:'posted',closeDate}]}});
const au='<tr><td><a href="https://www.nhmrc.gov.au/funding/find-funding/test">Mental health</a></td><td></td><td></td><td>12 Feb 27 - 5:00pm</td></tr>';
const page=(host,title)=>'<article>Call status: Open <a href="'+host+'test">'+title+'</a> Deadline date 1 March 2027</article>';
const feeds={[sources.US]:us('01/20/2027'),[sources.AU]:au,[sources.Wellcome]:page('/research-funding/schemes/','PhD'),[sources.EU]:page('/calls-proposals/','Youth')};
const fake=async url=>new Response(feeds[url]);
test('limits official links, normalises deadlines and ignores unavailable or changed markup',()=>{
  assert.equal(parseFeed('AU',au)[0].close,'2027-02-12');
  assert.equal(parseFeed('EU',feeds[sources.EU])[0].close,'2027-03-01');
  assert.throws(()=>parseFeed('AU',au.replace('www.nhmrc.gov.au','example.org')));
  assert.throws(()=>parseFeed('US','{"errorcode":1}'));
});
test('new, unchanged, changed, outage, deadline and closure are distinct',async()=>{
  const a=await collect('2026-12-21',{},fake);
  assert.equal(a.status,'complete');assert.equal(a.findings.length,4);
  const b=await collect('2026-12-22',a.inventory,fake);
  assert.equal(b.findings.length,0);
  const partial=await collect('2026-12-23',b.inventory,async url=>url===sources.US?new Response('',{status:403}):fake(url));
  assert.equal(partial.status,'partial');assert.deepEqual(partial.failures,['US']);
  assert.equal(Object.keys(partial.inventory).length,4);
  const failure=await collect('2026-12-24',partial.inventory,async()=>{throw Error()});
  assert.equal(failure.status,'failed'); assert.equal(failure.findings.length,0);
  const change=await collect('2026-12-25',failure.inventory,async url=>url===sources.US?new Response(us('01/19/2027')):fake(url));
  assert.equal(change.findings[0].kind,'Changed');
  const due=await collect('2027-01-13',b.inventory,fake);
  assert.equal(due.findings[0].kind,'Deadline');
  const closed=await collect('2027-01-21',due.inventory,fake);
  assert.equal(closed.findings[0].kind,'Closed');
  assert.equal((await collect('2027-01-22',closed.inventory,fake)).findings.length,0);
});
test('a repeat delivery stops before any source search or second write',async()=>{
  let count=0;
  const result=await review('2026-12-21',async()=>{ count++;return [{day:'2026-12-21'}] },()=>assert.fail());
  assert.equal(result.duplicate,true);assert.equal(count,1);
});
test('repair touches only missing sources, keeps earlier findings and claims a partial run once',async()=>{
  const calls=[], day='2026-12-21';
  const original=await collect(day,{},fake,['US','EU','Wellcome']);
  const last={day,items:JSON.stringify(original.inventory),failed:'["AU"]',
    links:JSON.stringify(original.sources),notes:JSON.stringify(original.findings)};
  const run=async(query,params)=>{
    if(!params.length) return [last];
    assert.equal(params[3],'complete');assert.equal(params[6],last.failed);
    assert.deepEqual(JSON.parse(params[5]).slice(0,3),original.findings);
    assert.equal(JSON.parse(params[5]).length,4);
    assert.equal(JSON.parse(params[4]).length,4);
    return [{day,status:'complete'}];
  };
  const r=await review(day,run,async url=>{calls.push(url);if(calls.length===1)throw new TypeError('connection failed');if(url.includes('au-calendar'))return Response.json([['12345678-1234-1234-1234-123456789012','Mental health','22 Jan 27','Open']]);return fake(url)});
  assert.deepEqual(calls,[sources.AU,mrff,"https://staging.universalmind.tv/invest/matrix/au-calendar.php"]);
  assert.equal(r.status,'complete');
});
test('one scheduled receipt even after a manual run, no duplicate brief',async()=>{
  const {deliver}=await import('./index.mjs');
  let count=0,paid=false,verified=0;
  const day='2026-12-21';
  const run=async(q,p)=>{
    if(q.includes('INSERT INTO grant_watch.deliveries'))return count++ ? []:[{day}];
    if(q.includes('UPDATE grant_watch.deliveries')) {
      assert.equal(JSON.parse(p[1]).length,4);assert.equal(p[2],'[]');verified++;return [];
    }
    if(!p.length)return [{day,failed:'[]'}];
    paid=true;return [];
  };
  await deliver(day,run,fake);await deliver(day,run,()=>assert.fail());
  assert.equal(verified,1);assert.equal(paid,false);
});

test('AU fallback requires a GrantConnect call and reports the actual source',async()=>{
 const body='<tr><td><a href="https://www.grants.gov.au/Go/Show?GoUuid=12345678-1234-1234-1234-123456789012">Mental health</a></td><td>Date</td><td>Date</td><td>10 Jan 27</td><td>Open</td><td></td></tr>';
 const d=await collect('2026-12-22',{},async url=>new Response(url===mrff?body:'bad'),['AU']);
 assert.deepEqual(d.sources,[mrff]);assert.equal(d.findings.length,1);
 assert.equal(Object.values(d.inventory)[0].close,'2027-01-10');
});
