// Only published JSON enters the Atlas index. A period is a mathematical attribute.
import atlas from '../Informatics/pilot-v1/m1-m1001.json' with {type:'json'};
import native from './informatics-native-geometry.json' with {type:'json'};
import m9 from '../Informatics/pilot-v1/m9.json' with {type:'json'};
import register from '../Informatics/pilot-v1/research-register.json' with {type:'json'};
import {resolve,inventory,publicationDigest} from './informatics-graph.js';
const index=new Map(atlas.records.map(row=>[row.modulus,row]));
if(native.version!==atlas.version||index.size!==Object.keys(native.counts).length)throw Error('Rebuild the native geometry index.');
const shapeCounts=modulus=>Object.fromEntries(native.names.map((name,i)=>[name,native.counts[modulus][i]]));
export function atlasFocus(modulus,origin){
 const row=index.get(modulus);
 if(!row)return null;
 const {id,pisano_period,sha256,m9_family,file}=row;
 return {id,modulus,period:pisano_period,m9_family,sha256,url:origin+'/informatics/'+file,
  nativeShapes:shapeCounts(modulus),...(modulus===9?{e8:{version:m9.e8_geometry.version,...m9.e8_geometry.definitions,scope:m9.e8_geometry.scope}}:{})};
}
const periods=new Set(atlas.records.map(row=>row.pisano_period));
const links=register.publications.flatMap(item=>{
 const p=item.doi&&resolve(item.doi);
 return p&&p.doi?.trim().toLowerCase()===item.doi.trim().toLowerCase()
  ?[{registerId:item.id,publicationId:p.id,doi:p.doi,relationship:'background_context'}]:[];
});
export const atlasInfo={records:index.size,periodGroups:periods.size,version:atlas.version,register:register.id,registerVersion:register.version,exactDoiLinks:links.length};
export function atlasLinks(id){return links.filter(link=>link.publicationId===id);}
// The published M9 file includes the geometry supplement absent from the older database copy.
export function publishedAtlas(row){
 if(row.id!==m9.id||row.modulus!==m9.modulus)return row;
 const entry=index.get(m9.modulus);
 return {...row,sha256:entry.sha256,...(Object.hasOwn(row,'data')?{data:m9}:{period:entry.pisano_period})};
}
export const atlasDescription='Find M1–M1001 records sharing a Fibonacci Pisano period. Set modulus to use its period or supply period directly. Zero means unrestricted. Filter by M9 family independently. Native shape counts use each original modulus. Geometry totals count distinct records with each shape in the selected group. Use the exact DOI links to retrieve shared background papers with graph_publication. Shared periods and background references cannot establish biological effects.';
export const atlasArgs={modulus:{type:'integer',minimum:0,maximum:1001},period:{type:'integer',minimum:0,maximum:Math.max(...periods)},family:{type:'string',enum:['all','m9']},offset:{type:'integer',minimum:0,maximum:1001}};
export function atlasGraph({modulus=0,period=0,family='all',offset=0},origin){
 if(!Number.isInteger(modulus)||modulus<0||modulus>1001)return {error:'Choose a modulus from M1 through M1001.'};
 const seed=index.get(modulus);
 if(seed&&period&&period!==seed.pisano_period)return {error:'The specified modulus has a different period.'};
 const group=seed?.pisano_period||period;
 const rows=atlas.records.filter(r=>(!group||r.pisano_period===group)&&(family!=='m9'||r.m9_family));
 const matchingShapes=native.names.map((name,i)=>[name,rows.filter(r=>native.counts[r.modulus][i]>0)]);
 const root=origin+'/informatics/';
 return {atlas:atlasInfo,modulus,period:group,family,total:rows.length,offset,nextOffset:offset+30<rows.length?offset+30:null,
  recordsWithNativeShape:Object.fromEntries(matchingShapes.map(([name,matches])=>[name,matches.length])),
  nativeShapeExamples:Object.fromEntries(matchingShapes.map(([name,matches])=>[name,matches.slice(0,5).map(r=>r.modulus)])),
  records:rows.slice(offset,offset+30).map(({id,modulus,pisano_period,m9_family,file,sha256})=>({id,modulus,pisano_period,m9_family,url:root+file,sha256,nativeShapes:shapeCounts(modulus)})),
  register:{id:register.id,version:register.version,relationship:'background_context',focus:register.initial_biological_focus,
   status:register.modulus_relevance_status,references:register.publications.length,scope:register.scope,
   interpretation:register.interpretation,exactDoiLinks:links},
  snapshot:{version:inventory.version,publications:inventory.records,research:root+'exports/research/index.json',researchSHA256:publicationDigest,
   atlasManifest:root+'pilot-v1/m1-m1001.json',atlasArchive:root+'pilot-v1/'+atlas.bundle,
   register:root+'pilot-v1/research-register.json',usage:'Fetch once per snapshot. Verify the research and Atlas hashes and use shared local copies for parallel analysis.'}};
}
