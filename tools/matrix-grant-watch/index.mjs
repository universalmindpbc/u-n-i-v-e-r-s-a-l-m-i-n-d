// Matrix staging only. One daily search, with no outbound messaging or access to contacts.
const zone = 'Australia/Sydney';
export const sources = {
  AU: 'https://www.nhmrc.gov.au/funding/calendar',
  EU: 'https://hadea.ec.europa.eu/calls-proposals_en',
  Wellcome: 'https://wellcome.org/research-funding/schemes',
  US: 'https://api.grants.gov/v1/api/search2'
};
const plain = s => String(s ?? '').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ')
  .replace(/&amp;/gi,'&').replace(/&#(?:039|39);|&apos;/gi,"'").replace(/&quot;/gi,'"')
  .replace(/\s+/g,' ').trim();
function dateOf(s) {
  const us = /^(\d\d?)\/(\d\d?)\/(\d{4})$/.exec(s);
  const rest = /^(\d\d?) ([A-Za-z]{3,9}) (\d{2}|\d{4})$/.exec(s);
  if (!us && !rest) return '';
  const [y,m,d] = us ? [us[3], +us[1], +us[2]] :
    [rest[3].padStart(4,'20'),1+'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(rest[2].slice(0,3).toLowerCase()),+rest[1]];
  const iso = [y,String(m).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
  return Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso) ? iso : '';
}
export function parseFeed(region, body) {
  if (region === 'US') {
    const data = JSON.parse(body);
    if (data.errorcode !== 0 || !Array.isArray(data.data?.oppHits)) throw Error('US source unavailable');
    return data.data.oppHits.filter(x => /^\d+$/.test(x.id) && x.title && /^(posted|forecasted)$/i.test(x.oppStatus))
      .map(x => ({title:plain(x.title).slice(0,230),url:'https://www.grants.gov/search-results-detail/'+x.id,
        status:x.oppStatus,close:dateOf(x.closeDate),region}));
  }
  const au = region === 'AU', eu = region === 'EU';
  const blocks = body.match(au ? /<tr\b[^>]*>[\s\S]*?<\/tr>/gi : /<article\b[^>]*>[\s\S]*?<\/article>/gi) || [];
  const results = [];
  for (const block of blocks) {
    const link = block.match(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!link) continue;
    const u = new URL(link[1].replace(/&amp;/g,'&'),sources[region]);
    if (u.origin !== (new URL(sources[region]).origin) ||
        !u.pathname.startsWith(au ? '/funding/find-funding/' : eu ? '/calls-proposals/' : '/research-funding/schemes/') ||
        u.username || u.password || u.href.length>800) continue;
    const cells = Array.from(block.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>plain(m[1]));
    const summary = plain(block);
    const status = au ? (cells.length===4 ? 'listed' : '') : eu ? summary.match(/Call status:\s*(Open|Closed|Forthcoming)/i)?.[1] :
      summary.match(/\b(Apply anytime|Applications closed|Open for applications|Closed)\b/i)?.[1] || 'listed';
    const close = dateOf(au ? cells[3]?.split(' - ')[0] : summary.match(/(?:Deadline date|Application deadline)\s*:?\s*(\d{1,2} [A-Za-z]+ \d{4})/i)?.[1]);
    const title = plain(link[2]).slice(0,230);
    if (title && status) results.push({title,url:u.href,status:status.slice(0,45),close,region});
  }
  if (!results.length) throw Error('Check source markup');
  return results;
}
export const mrff='https://www.health.gov.au/our-work/mrff/grant-opportunities-calendar';
export function australianCalls(html) {
  const list=[];
  for (const row of html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[]) {
    const cells=Array.from(row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi),m=>plain(m[1]));
    const url=row.match(/href="(https:\/\/www\.grants\.gov\.au\/Go\/Show\?GoUuid=[0-9a-f-]{36})"/i)?.[1];
    if (!url || cells.length!==6 || !cells[0] || !/^(Open|Closed|Forthcoming)$/i.test(cells[4])) continue;
    list.push({region:'AU',title:cells[0].slice(0,230),url,status:cells[4],close:dateOf(cells[3])});
  }
  if (!list.length) throw Error('Check MRFF format');
  return list;
}
export async function regionalCalendar(request) {
  const r=await request("https://staging.universalmind.tv/invest/matrix/au-calendar.php",{signal:AbortSignal.timeout(16000),redirect:'error'});
  if(!r.ok)throw Error("Regional calendar unavailable");
  const rows=await r.json();
  const calls=rows.filter(([id,title,,status])=>/^[0-9a-f-]{36}$/i.test(id)&&title&&/^(Open|Closed|Forthcoming)$/i.test(status))
    .map(([id,title,close,status])=>({region:'AU',title:plain(title).slice(0,230),url:'https://www.grants.gov.au/Go/Show?GoUuid='+id,status,close:dateOf(close)}));
  if(!calls.length)throw Error("No dated calls");
  return calls;
}
async function search(region, request, backup=false) {
  const opts = region==='US' ? {method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({keyword:'mental health',oppStatuses:'posted|forecasted',rows:100})} : {};
  const response = await request(backup?mrff:sources[region],{...opts,signal:AbortSignal.timeout(region==='AU'?10000:16000)});
  if (!response.ok) throw Error('Source unavailable');
  const body = await response.text();
  if (body.length>3000000) throw Error('Oversized source');
  return backup?australianCalls(body):parseFeed(region,body);
}
const focus = [
  [8,/\b(mental (health|illness)|ptsd|trauma(tic)?|anxiety|depression|music|post[- ]traumatic|veterans?)\b/i],
  [5,/\b(genomics?|gene expression|neuroscience|digital health|brain health|phd|doctoral|neuropsychiatric)\b/i],
  [3,/\b(youth|young people|young adults|adolescents?|wellbeing|well-being|early-career|clinical trials?|research data|artificial intelligence)\b/i]
];
export async function collect(day, previous={}, request=fetch, regions=Object.keys(sources)) {
  const settled=await Promise.allSettled(regions.map(async region=>{
    try { return await search(region,request); }
    catch(e) {
      if (region==='AU') {
        try {return await search(region,request,true)} catch {return regionalCalendar(request)}
      }
      if (!['TimeoutError','TypeError'].includes(e.name)) throw e;
      return search(region,request);
    }
  }));
  const successes=[], failures=[], inventory={...previous}, changes=[];
  settled.forEach((result,i)=>{
    const region=regions[i];
    if (result.status==='rejected') { failures.push(region); return; }
    successes.push(region==='AU'&&result.value[0]?.url.startsWith('https://www.grants.gov.au/')?mrff:sources[region]);
    for (const item of result.value) {
      const {url,title,status,close}=item;
      const prior=previous[url];
      const matches=focus.filter(([,key])=>key.test(title));
      if (!matches.length && !prior) continue;
      inventory[url]={...item,seen:day};
      const closed=/closed|withdrawn/i.test(status) || !!(close && close<day);
      const days=close ? (Date.parse(close)-Date.parse(day))/86400000 : null;
      const changed=prior && (title!==prior.title || status!==prior.status || close!==prior.close);
      const kind=closed ? (prior && !/closed|withdrawn/i.test(prior.status) && (!prior.close || prior.close>=prior.seen) ? 'Closed' : '') :
        !prior ? 'New' : changed ? 'Changed' : [30,14,7,1,0].includes(days) ? 'Deadline' : '';
      if (!kind) continue;
      const priority = /\b(ptsd|music|veterans?|post[- ]traumatic|young adults|adolescents?|youth|trauma|phd|anxiety)\b/i.test(title) ? 8 : 0;
      const rank=priority+(region==='AU'?3:0)+matches.reduce((v,[n])=>v+n,0)+(kind==='New'?0:10)+(days!==null && days>=0 && days<=14?4:0);
      const why=matches.length ? ' Title mentions '+matches.map(([,re])=>title.match(re)[0].toLowerCase()).join(' and ')+'.' : '';
      const note=region+' · '+status+'. '+(close?'Listed deadline '+close+'.':'Verify the closing date.')+
        (changed && prior.close && close!==prior.close?' Previously '+prior.close+'.':'')+why;
      const action=closed?'Check for an extension or the next round before allocating time.':
        /forecast|forthcoming/i.test(status)?'Check when applications open and confirm the lead institution.':
        region==='US'?'Confirm overseas eligibility and a US partner before preparing an application.':
        region==='EU'?'Check the consortium and country rules before seeking an introduction.':
        'Check the eligible applicant, project scope and dates with the research lead.';
      changes.push({rank,kind,title,url,note,action});
    }
  });
  // Keep last known records across outages. A disappearing listing alone never means closed.
  for(const [key,row] of Object.entries(inventory)) if (Date.parse(day)-Date.parse(row.seen)>180*86400000) delete inventory[key];
  const findings=Array.from(new Map(changes.sort((a,b)=>b.rank-a.rank || a.title.localeCompare(b.title))
    .map(({rank,...x})=>[x.url,x])).values());
  const first=Array.from(new Set(findings.map(x=>inventory[x.url].region))).map(region=>findings.find(x=>inventory[x.url].region===region));
  const shortlist=[...first,...findings.filter(x=>!first.includes(x))].slice(0,4);
  return {inventory,failures,findings:shortlist,sources:successes,status:!successes.length?'failed':failures.length?'partial':'complete'};
}

async function sql(query,params) {
  const connection=process.env.WATCH_DB;
  const db=new URL(connection);
  if (db.username!=='um_grants' || db.pathname!=='/matrix' || !db.hostname.endsWith('.neon.tech')) throw Error('Incorrect watch identity');
  const response=await fetch('https://'+db.hostname.replace('-pooler.','.')+'/sql',{
    method:'POST',signal:AbortSignal.timeout(12000),redirect:'error',
    headers:{'Content-Type':'application/json','Neon-Connection-String':connection},body:JSON.stringify({query,params})
  });
  if (!response.ok) throw Error('Grant storage unavailable');
  return (await response.json()).rows;
}
export async function review(day, run=sql, request=fetch, monitor=null) {
  const [last]=await run(`SELECT s.scan_day::text AS day,s.inventory::text AS items,s.failures::text AS failed,
      r.sources::text AS links,r.findings::text AS notes FROM grant_watch.scans s
      LEFT JOIN grant_watch.reviews r ON r.review_day=s.scan_day ORDER BY s.scan_day DESC LIMIT 1`,[]);
  const retry=last?.day===day;
  const missing=retry ? JSON.parse(last.failed||'[]').filter(k=>Object.hasOwn(sources,k)) : undefined;
  if (last?.day>day) return {duplicate:true};
  if (retry && !missing.length) {
    // First scheduled delivery after a manual repair verifies availability without changing Jo's notes.
    if (monitor) await monitor(await collect(day,{},request));
    return {duplicate:true};
  }
  const d=await collect(day,JSON.parse(last?.items||'{}'),request,missing);
  if (monitor) await monitor(d);
  if (retry) {
    // Retry only missing feeds. Keep the original human review and all other source results.
    if (d.failures.length===missing.length) return {unchanged:true};
    const links=Array.from(new Set([...JSON.parse(last.links),...d.sources]));
    const notes=JSON.parse(last.notes);
    const seen=new Set(notes.map(x=>x.url));
    const room=Math.max(0,4-notes.filter(x=>!x.profile).length);
    const added=d.findings.filter(x=>!seen.has(x.url)).slice(0,room);
    const rows=await run(`WITH repaired AS (
        UPDATE grant_watch.scans SET checked_at=now(),inventory=$2::jsonb,failures=$3::jsonb
        WHERE scan_day=$1::date AND failures=$7::jsonb RETURNING scan_day
      )
      UPDATE grant_watch.reviews r SET checked_at=now(),status=$4::text,sources=$5::jsonb,findings=$6::jsonb
        FROM repaired WHERE r.review_day=repaired.scan_day
        RETURNING r.review_day::text AS day,r.status`,
      [day,JSON.stringify(d.inventory),JSON.stringify(d.failures),d.status,JSON.stringify(links),
        JSON.stringify([...notes,...added].slice(0,8)),last.failed]);
    return rows[0]||{duplicate:true};
  }
  // The two hand-checked items on the initial day stay visible. One atomic claim per Sydney day.
  const rows=await run(`
    WITH scan AS (
      INSERT INTO grant_watch.scans(scan_day,inventory,failures)
      VALUES ($1::date,$2::jsonb,$3::jsonb)
      ON CONFLICT (scan_day) DO NOTHING RETURNING scan_day
    )
    INSERT INTO grant_watch.reviews AS prior(review_day,status,sources,findings)
      SELECT scan_day,$4::text,$5::jsonb,$6::jsonb FROM scan
    ON CONFLICT (review_day) DO UPDATE SET
      checked_at=now(),status=excluded.status,
      sources=prior.sources || excluded.sources, findings=prior.findings || excluded.findings
      WHERE prior.status='baseline'
    RETURNING review_day::text AS day,status`,
    [day,JSON.stringify(d.inventory),JSON.stringify(d.failures),d.status,JSON.stringify(d.sources),JSON.stringify(d.findings)]);
  return rows[0]||{duplicate:true};
}
const sydneyDay=date=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export function scheduledDay(request,body,now=new Date()) {
  const id=request.headers.get('x-neon-trigger-invocation-id');
  const stamp=new Date(body?.data?.scheduled_at);
  if (new URL(request.url).pathname!=='/daily'||request.method!=='POST'||!id||body?.version!==1||
      body.invocation_id!==id||body.trigger?.name!=='daily-grant-review'||!body.trigger?.id||
      body.trigger.type!=='schedule'||!Number.isFinite(stamp.getTime())||sydneyDay(stamp)!==sydneyDay(now)) return null;
  return sydneyDay(stamp);
}
export async function deliver(day,run=sql,request=fetch) {
  const acquired=await run(`INSERT INTO grant_watch.deliveries AS d(day) VALUES ($1::date)
    ON CONFLICT(day) DO UPDATE SET started_at=now(),checked_at=NULL
    WHERE d.started_at<now()-interval '3 minutes' AND (d.checked_at IS NULL OR d.failed<>'[]'::jsonb)
    RETURNING day`,[day]);
  if (!acquired.length) return {duplicate:true};
  let report;
  const result=await review(day,run,request,d=>{report=d;});
  if (report) await run(`UPDATE grant_watch.deliveries SET checked_at=now(),
    successful=$2::jsonb,failed=$3::jsonb WHERE day=$1::date`,
    [day,JSON.stringify(report.sources),JSON.stringify(report.failures)]);
  return result;
}
export default {
  async fetch(request) {
    if (!request.headers.get('x-neon-trigger-invocation-id')) return new Response(null,{status:403});
    const day=scheduledDay(request,await request.json().catch(()=>null));
    if (!day) return new Response(null,{status:403});
    try { return Response.json(await deliver(day)); }
    catch { return new Response('Review unavailable',{status:503}); }
  }
};
