import {musicReference} from './informatics-music-graph.js';
import {atlasGraph,atlasArgs,atlasDescription,atlasLinks} from './informatics-atlas-graph.js';
// Public research only. This module has no account, media, credential or model bindings.
import {createGraph,conceptLabels,graphRecord,inventory,options,patternFields} from './informatics-graph.js';

export class RepositoryError extends Error {
 constructor(message,status=400){super(message);this.status=status;}
}
export const aliases={collections:'collection',targets:'target',conditions:'condition',journals:'journal'};
const fold=s=>s.normalize('NFKC').trim().toLowerCase();
const codeBooks=new Map();
for(const [field,labels] of Object.entries(conceptLabels)){
 const byName=new Map();
 for(const [id,name] of Object.entries(labels)){
  for(const key of [fold(id),fold(name)]){
   if(!byName.has(key))byName.set(key,id);
   else if(byName.get(key)!==id)byName.set(key,null);
  }
 }
 codeBooks.set(field,byName);
}
function code(field,value){
 const book=codeBooks.get(field);
 if(!book||typeof value!=='string'||!value.trim()||value.length>250)throw new RepositoryError('Invalid filter. Check graph_vocabulary.');
 if(Object.hasOwn(conceptLabels[field],value))return value;
 const key=book.get(fold(value));
 if(!key)throw new RepositoryError('Unknown or ambiguous '+field+' value. Use graph_vocabulary for an exact ID.');
 return key;
}
export function selection(args={}){
 const filters={};let count=0;
 function add(key,values){
  const field=Object.hasOwn(aliases,key)?aliases[key]:key;
  if(!patternFields.includes(field)||!Array.isArray(values)||values.length>700||(count+=values.length)>900)
   throw new RepositoryError('Invalid research filters.');
  if(values.length)filters[field]=[...new Set([...(filters[field]||[]),...values.map(v=>code(field,v))])];
 }
 if(args.collection&&args.collection!=='all')add('collection',[args.collection]);
 for(const [k,v] of Object.entries(args.filters||{}))add(k,v);
 for(const {field,value} of args.where||[])add(field,[value]);
 if(args.collection&&args.collection!=='all'&&filters.collection.length>1)throw new RepositoryError('Conflicting collection selections.');
 return createGraph({view:'search',filters,query:args.query?.trim()||'',includeRelated:args.includeRelated===true,sort:args.sort||'genomics'});
}
export const guidance='Counts are distinct publications. A paper may have several placements or share a study family. Mentions and shared indexing are discovery links only. Verify study design, findings and limitations before drawing conclusions.';
export const reviewURL=(p,origin)=>origin+'/informatics/research/?collection=all&record='+encodeURIComponent(p.id);
export function citation(p,origin){
 const reader=reviewURL(p,origin);
 return {id:p.id,title:p.title,authors:p.authors,year:p.year,journal:p.journal,doi:p.doi,pmid:p.pmid,
  url:/^https?:\/\//i.test(p.url)?p.url:reader,reader};
}
export function describe(p,origin,path){
 return {...graphRecord(p),citation:citation(p,origin),atlasLinks:atlasLinks(p.id),path};
}
export function graphCall(name,args,origin){
 if(name==='graph_atlas'){
  const result=atlasGraph(args,origin);
  if(result.error)throw new RepositoryError(result.error);
  return result;
 }
 const {offset=0}=args;
 if(name==='graph_vocabulary'){
  const result=options(args.field,args.text,offset);
  return {version:inventory.version,...result,nextOffset:offset+40<result.total?offset+40:null};
 }
 const g=selection(args);
 const meta={selection:g.info,guidance};
 if(name==='graph_patterns'){
  const pairs=g.patterns(args.left,args.right,offset);
  return {...meta,...pairs,nextOffset:offset+12<pairs.pairs?offset+12:null};
 }
 if(name==='graph_publication'){
  const p=g.lookup(args.id.replace(/^publication:/,''));
  if(!p)throw new RepositoryError('No matching paper in this selection.',404);
  const music=musicReference(p);
  return {...meta,record:{...describe(p,origin),...(music?{musicTensor:music}:{})}};
 }
 if(name!=='graph_search')throw new RepositoryError('Unknown operation.',404);
 const {hits,...stats}=g.query({text:args.text||'',order:args.order||(args.text?'relevance':'reader'),groupBy:args.groupBy,offset});
 return {...meta,...stats,records:hits.map(({p,path})=>describe(p,origin,path)),nextOffset:offset+6<stats.total?offset+6:null};
}
export function graphDefinitions(define,str,id,page){
 const dimension={type:'string',enum:patternFields};
 const values={type:'array',maxItems:700,items:{type:'string',maxLength:250}};
 const filters={type:'object',additionalProperties:false,properties:Object.fromEntries([...patternFields,...Object.keys(aliases)].map(k=>[k,values]))};
 const scope={filters,collection:{type:'string',enum:['all','sound','language','vision','general']},query:str,
  includeRelated:{type:'boolean'},sort:{type:'string',enum:['newest','title','genomics']},
  where:{type:'array',maxItems:48,items:{type:'object',additionalProperties:false,properties:{field:dimension,value:id},required:['field','value']}}};
 const {offset}=page;
 return [
  define('search_publications','Search the full reader by exact filters or query. Use format ids to page through ordered publication IDs. Existing plural filters remain valid.',{...scope,...page,format:{type:'string',enum:['records','ids']}}),
  define('graph_vocabulary','Look up field codes and labels. Use journal IDs family:frontiers or family:nature for publisher families. Page with nextOffset.',{field:dimension,text:str,offset},['field']),
  define('graph_search','Search Universal One’s public research graph. Use text for question relevance and shared paths. Use query for a strict reader text match. Filter values within a field are alternatives, fields intersect. Get distinct totals, group counts, six cited examples and nextOffset. Use order reader for the reader sort. Use graph_vocabulary for codes.',{...scope,text:str,groupBy:dimension,order:{type:'string',enum:['reader','relevance']},offset}),
  define('graph_atlas',atlasDescription,atlasArgs),
  define('graph_patterns','Count unique publications linking two fields within the selection. Includes marginal counts, joint counts and example IDs. Intervention, measurement and mechanism are mentions. Verify examples with graph_publication. Shared indexing alone cannot establish causation.',{...scope,left:dimension,right:dimension,offset},['left','right']),
  define('graph_publication','Inspect a paper by ID, DOI or PMID. Repeat the selection to enforce its boundaries. Returns provenance, assessments, contexts, limitations and a link.',{...scope,id},['id'])
 ];
}
