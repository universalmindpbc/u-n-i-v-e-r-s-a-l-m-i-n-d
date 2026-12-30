// Use the interactive reader's approved merge and rendering code for every export.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export function researchCorpus(){
  const site=path.join(root,'Informatics'),read=p=>fs.readFileSync(path.join(site,p),'utf8');
  const source=read('library.js');
  const slice=(a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start);assert(start>=0&&end>start,a);return source.slice(start,end);};
  const names=['sound-edition','library','publication-access','language-edition','general-edition','mindfulness-expansion','vision-edition','vision-expansion','clinical-conditions','nature-expansion','fulltext-availability','fibonacci-expansion','hyperspectral-expansion','domestic-violence-expansion','youth-expansion','community-index','age-index','masked-language-expansion','frisson-expansion'];
  const inputs=names.map(n=>JSON.parse(read('library-data/'+n+'.json')));
  const element={innerHTML:'',value:'',checked:false};
  const context=vm.createContext({inputs,URL,URLSearchParams,location:new URL('https://universalmind.tv/informatics/library.html'),document:{querySelector:()=>element,addEventListener:()=>{}},history:{},console});
  vm.runInContext(read('library-model.js'),context);
  vm.runInContext(read('library-communities.js'),context);
  vm.runInContext(`
    const $=s=>document.querySelector(s);
    const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const safeURL=value=>{try{const u=new URL(value,location.href);return ['https:','http:'].includes(u.protocol)?u.href:'#';}catch{return '#';}};
    ${slice('  const normalize =','  const model =')}
    const model=globalThis.UniversalResearchModel,communityModel=globalThis.UniversalResearchCommunities;
    const multi={values:()=>[]};
    const fields=['query','topic','journal','category','physiology','target','condition','community','age','kind','period','trust','jadad','sort'];
    let collection='sound',chapterNumber=0,view='chapters',edition,editions={},records=[],papers=[],publicationAccess={},clinicalConditions={};
    let approvedDV,approvedYouth,ageData,communityData;
    const [sound,data,access,language,general,expansion,vision,visionExpansion,conditions,natureExpansion,fulltexts,fibonacciExpansion,hyperspectralExpansion,dvExpansion,youthExpansion,communities,ages,maskedLanguage,frisson]=inputs;
    ageData=ages;communityData=communities;approvedDV=dvExpansion;approvedYouth=youthExpansion;
    ${slice('  function crosses(','  function filter()')}
    ${slice('  function buildRecords(data) {','  function search()')}
    ${slice('      publicationAccess =',"      $('#condition')")}
    ${slice('      editions = {sound,language,general,vision};','      const allTargets=')}
    records=buildRecords(data);
    ${slice('      const ageById=', '      populateFilters(); loading = false; render();')}
    globalThis.corpus={books:editions,records,score:r=>model.paperTrustScore(r),model,
      chapter:(name,number)=>{collection=name;edition=editions[name];chapterNumber=number;return renderChapter();},
      contents:name=>{collection=name;edition=editions[name];chapterNumber=0;return renderContents();},
      crosses,
      paper:r=>paperMarkup({...r,id:r.id,recordId:r.id,quotes:(r.quotes||[]).map(text=>[{text,emphasis:false}])},'h2')};
  `,context,{timeout:30000});
  const corpus=context.corpus;
  assert.equal(new Set(corpus.records.map(r=>r.id)).size,corpus.records.length);
  return corpus;
}
