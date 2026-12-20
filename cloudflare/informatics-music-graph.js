// The same two versioned JSON inputs as I AM. Resolve the station IDs from the
// catalogue and never join the DJ sets a second time from their editorial export.
import catalogue from '../i  a m/adaptive-music-video-catalogue-v1.11.json' with {type:'json'};
import stations from '../i  a m/radio-station-tensor-notion-export-v1.0.json' with {type:'json'};
import musicAtlas from '../Informatics/music-atlas/music-atlas.json' with {type:'json'};
import m9 from '../Informatics/pilot-v1/m9.json' with {type:'json'};
import {createHash} from 'node:crypto';
import {createGraph,inventory} from './informatics-graph.js';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const dimensions=catalogue.tensor_field_bible.views.find(v=>v.view.startsWith('02 ')).fields
 .filter(name=>!['Track','Artist','Status','Priority','Top 4 Needs'].includes(name));
const media=['musicVideo','djSet','radioStation'];
const groups=['human_review_flow','citizen_needs_scores','meditative_values_applied','monomyth_hero_journey',
 'dadirri_mindfulness','musicianship_emotion','memory','gold_standard','runtime_delivery'];
const present=value=>value!=null&&value!==''&&(!Array.isArray(value)||value.length>0);
const hasData=group=>Object.values(group||{}).some(present);

// No record IDs, URLs, titles, free text, playback data or individual score vectors leave this module.
function compile(){
 const nodes=new Map();
 function add(id,medium,status,profile,scores){
  if(!id||nodes.has(id))throw Error('Missing or duplicate music tensor identity');
  const approved=status==='Approved';
  const values={};
  if(approved)for(const field of dimensions){
   const value=scores?.[field];
   if(Number.isFinite(value)&&value>=0&&value<=1)values[field]=value;
  }
  nodes.set(id,{identity:digest([medium,id]),medium,approved,values,groups:groups.filter(key=>hasData(profile[key]))});
 }
 for(const item of catalogue.tracks){
  const profile=item.tensor_profile;
  add(item.id,item.presentation==='live_dj_set'?'djSet':'musicVideo',
   profile.human_review_flow?.Status,profile,profile.citizen_needs_scores);
 }
 const radio=new Map(stations.records.map(row=>[row.id,row]));
 if(radio.size!==stations.records.length)throw Error('Duplicate radio station');
 for(const id of catalogue.radio_stations.station_ids){
  const row=radio.get(id);
  if(!row)throw Error('Missing station referenced by the music tensor');
  add(id,'radioStation',row.status,{citizen_needs_scores:row.need_scores},row.need_scores);
 }
 return [...nodes.values()];
}
const items=compile();
const approved=items.filter(row=>row.approved);
const byMedium=rows=>Object.fromEntries(media.map(type=>[type,rows.filter(row=>row.medium===type).length]));
const graphVersion=digest([catalogue.schema_version,stations.schema_version,dimensions,items]);
// The published Music Atlas is a model of musical structure. Its phrase rotation
// can be checked against M9 directly. No feature of a recording is presumed.
const geometry=musicAtlas.geometry;
const verified=geometry.modulus===m9.modulus&&geometry.pisano_period===m9.pisano_period&&
 JSON.stringify(geometry.phrase_rotation)===JSON.stringify(m9.beta.display_cycle);
const musicGeometry={version:musicAtlas.version,models:musicAtlas.models.map(model=>model.id),
 relationship:verified?'published_phrase_model_matches_m9':'unverified',
 ...(verified?{atlasId:m9.id,modulus:m9.modulus,period:m9.pisano_period,phraseRotation:geometry.phrase_rotation}:{}),
 interpretation:'The six Music Atlas models describe mathematical structures. No audio analysis or track-level match is implied.'};
const base={
 schema:'universal-informatics/music-tensor/v1',version:graphVersion,
 sources:[catalogue.schema_version,stations.schema_version],sourceType:'I AM music JSON, bundled at release. Notion is an editorial view.',
 indexed:items.length,byMedium:byMedium(items),approved:approved.length,approvedByMedium:byMedium(approved),
 scoreDimensions:dimensions.length,observedScores:approved.reduce((n,r)=>n+Object.keys(r.values).length,0),
 interpretation:'Approval is a catalogue status. Field coverage varies. Only approved entries contribute observed scores. These editorial assessments measure no listener outcomes and establish no biological or geometric effect.'
};
const musicRx=/\b(?:music(?:al)?|songs?|playlists?|dj\s*sets?|radio stations?|tensor[ -]?kernel|song tensor)\b/i;
export const musicRelevant=question=>musicRx.test(question);
export const musicRules='Use music tensor evidence for catalogue questions only. Distinguish indexed items, approved status, measured listener outcomes and research mentions. Missing scores are unknown. No catalogue item was tested by a publication or linked to an Atlas modulus by this index. Never infer a treatment effect or disclose raw catalogue fields.';

// Each link is a reproducible search in the Sound collection, independent of the catalogue.
// Resolve the publication IDs from the active research release rather than copying counts.
const concepts=[
 ['music',{},'music'],
 ['musicAndHrv',{measurement:['hrv']},'music heart rate variability'],
 ['musicAndAnxiety',{condition:['anxiety']},'music anxiety']
];
let links;
function researchLinks(){
 return links??=concepts.map(([name,extra,text])=>{
  const filters={intervention:['music'],...extra};
  const g=createGraph({view:'search',collection:'sound',filters});
  const {total,hits}=g.query({text});
  return {name,relationship:'research_topic_only',collection:'sound',filters,total,
   examples:hits.slice(0,2).map(({p})=>p.id)};
 });
}
export function musicReference(p){
 if(!p.edges.collection.includes('sound')||!p.edges.intervention.includes('music'))return null;
 return {index:'get_inventory.musicTensor',version:base.version,relationship:'research_topic_only'};
}
export function musicInventory(){
 return {...base,dimensions,musicAtlas:musicGeometry,profileCoverage:Object.fromEntries(groups.map(group=>[group,items.filter(r=>r.groups.includes(group)).length])),
  researchVersion:inventory.version,relatedResearch:researchLinks()};
}
export function musicEvidence(question,{planning=false}={}){
 // Keep the index discoverable even in a non-music planning request.
 if(!musicRelevant(question))return {schema:base.schema,version:base.version,indexed:base.indexed};
 const terms=' '+question.toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ';
 const requested=dimensions.filter(field=>terms.includes(' '+field.toLowerCase().replaceAll('-',' ')+' ')).slice(0,4);
 const fields=requested.map(name=>({name,observed:approved.filter(r=>Object.hasOwn(r.values,name)).length}));
 const evidence={...base,fields,musicAtlas:musicGeometry,researchVersion:inventory.version,relatedResearch:researchLinks()};
 if(/fields?|dimensions?|schema|profile/i.test(question))Object.assign(evidence,musicInventory());
 if(planning&&requested.length===2){
  // Aggregates only. Different media and unreviewed entries never pool into a correlation.
  const [a,b]=requested;
  evidence.editorialComparison={fields:requested,method:'Pearson correlation within each medium. Minimum eight complete pairs with variation. Exploratory only.',
   groups:media.flatMap(medium=>{
    const pairs=approved.filter(r=>r.medium===medium&&Object.hasOwn(r.values,a)&&Object.hasOwn(r.values,b)).map(r=>r.values);
    if(pairs.length<8)return [];
    const mean=k=>pairs.reduce((s,r)=>s+r[k],0)/pairs.length;
    const x=mean(a),y=mean(b);
    let xx=0,yy=0,xy=0;
    for(const p of pairs){xx+=(p[a]-x)**2;yy+=(p[b]-y)**2;xy+=(p[a]-x)*(p[b]-y);}
    if(new Set(pairs.map(p=>p[a])).size<2||new Set(pairs.map(p=>p[b])).size<2)return [];
    return [{medium,n:pairs.length,r:Number((xy/Math.sqrt(xx*yy)).toFixed(3))}];
   })};
 }
 return evidence;
}
