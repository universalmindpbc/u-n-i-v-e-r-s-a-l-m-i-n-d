// Only public publication metadata enters the review queue. Never download a paper or participant file.
const day=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Sydney'}).format(d);
export const sources={
  synapse:'https://api.datacite.org/dois?prefix=10.7303&query=titles.title%3A%22Universal%20Mind%22&page%5Bsize%5D=100',
  desci:'https://nodes-api.desci.com/v1/search/library'
};
export function phaseFor(title){
  if(typeof title!=='string'||!/\buniversal[ -]mind\b/i.test(title)||/\b(draft|withdrawn|retracted|unpublished)\b/i.test(title))return null;
  if(/\b(computer vision|hyperspectral imaging)\b/i.test(title))return 4;
  if(/\bphase[s]?\s*\d+\s*(?:[-–—/&]|and|to)\s*\d/i.test(title))return null;
  const ids=Array.from(title.matchAll(/\bphase[\s:–-]*0?([0-3])\b/ig));
  return ids.length===1?Number(ids[0][1]):null;
}
export function candidate(provider,work){
  if(provider==='synapse'){
    const a=work?.attributes, id=/^10\.7303\/(syn[0-9]+)(?:\.([0-9]+))?$/i.exec(work?.id);
    if(!id||a?.state!=='findable'||a?.isActive===false)return null;
    const phase=phaseFor(a.titles?.[0]?.title);
    const version=id[2]||(/^\d+$/.test(String(a.version))?a.version:null);
    if(phase==null||!version||String(version).length>20)return null;
    return {phase,kind:'synapse',link:'https://www.synapse.org/Synapse:'+id[1].toLowerCase()+'.'+version,revision:'v'+version};
  }
  if(provider!=='desci'||!work||work.is_retracted!==false||work.isPublished===false||!/^[1-9]\d{0,18}$/.test(work.dpid))return null;
  const phase=phaseFor(work.title);
  if(phase==null||!work.publication_date||!Number.isFinite(Date.parse(work.publication_date)))return null;
  const revision=Number.isInteger(work.versionIdx)&&work.versionIdx>=0?'index-'+work.versionIdx:'published-'+Date.parse(work.publication_date);
  return {phase,kind:'publication',link:'https://publish.desci.com/dpid/'+work.dpid,revision};
}
export async function catalogue(provider,request=fetch){
  const opts=provider==='desci'?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pagination:{page:1,perPage:100}})}:{};
  const r=await request(sources[provider],{...opts,redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('Public catalogue unavailable');
  const body=await r.json(), feed=provider==='desci'?(body.data?.data?body.data:body):body;
  if(!Array.isArray(feed.data))throw Error('Publication metadata unavailable');
  const eligible=feed.data.map(d=>candidate(provider,d)).filter(Boolean);
  return {eligible,status:(feed.meta?.total??feed.total)>feed.data.length?'partial':'complete'};
}
async function query(query,params){
  const url=process.env.REVIEW_DB,db=new URL(url);
  if(db.username!=='um_research_sync'||db.pathname!=='/matrix'||!db.hostname.endsWith('.neon.tech'))throw Error('Review configuration');
  const r=await fetch('https://'+db.hostname.replace('-pooler.','.')+'/sql',{method:'POST',redirect:'error',
    headers:{'Content-Type':'application/json','Neon-Connection-String':url},signal:AbortSignal.timeout(15000),body:JSON.stringify({query,params})});
  if(!r.ok)throw Error('Queue unavailable');
  return (await r.json()).rows;
}
export async function sync(today,run=query,request=fetch){
  const tasks=Object.keys(sources).map(async provider=>{
    const prior=await run('SELECT status FROM research_ingest.checks WHERE day=$1::date AND provider=$2',[today,provider]);
    if(prior[0]?.status==='complete')return 'already checked';
    const {eligible,status}=await catalogue(provider,request).catch(()=>({eligible:[],status:'unavailable'}));
    await run(
      'WITH candidates AS (INSERT INTO research_gate.records(phase,kind,link,revision) '+
      'SELECT phase,kind,link,revision FROM jsonb_to_recordset($3::jsonb) AS x(phase smallint,kind text,link text,revision text) ON CONFLICT DO NOTHING) '+
      'INSERT INTO research_ingest.checks AS c(day,provider,status,eligible) VALUES ($1::date,$2,$4,jsonb_array_length($3::jsonb)) '+
      "ON CONFLICT(day,provider) DO UPDATE SET checked_at=now(),status=excluded.status,eligible=excluded.eligible WHERE c.status<>'complete'",
      [today,provider,JSON.stringify(eligible),status]);
    return status;
  });
  return Promise.all(tasks);
}
export default {async fetch(request){
  const id=request.headers.get('x-neon-trigger-invocation-id');
  if(!id||request.method!=='POST'||new URL(request.url).pathname!=='/daily')return new Response(null,{status:403});
  const body=await request.json().catch(()=>null),stamp=new Date(body?.data?.scheduled_at);
  if(body?.version!==1||!body.trigger?.id||body.invocation_id!==id||body.trigger.type!=='schedule'||body.trigger.name!=='published-evidence-review'||
    !Number.isFinite(stamp.getTime())||day(stamp)!==day(new Date()))return new Response(null,{status:403});
  try{return Response.json(await sync(day(stamp)))}catch{return new Response(null,{status:503})}
}};
