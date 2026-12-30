// Script-free directories. Each result describes one frozen revision.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const helper=fileURLToPath(new URL('./informatics_links.py',import.meta.url));
export const quick=JSON.parse(execFileSync('python3',[helper],{encoding:'utf8'}));
const wikiHeader=`<header class="wiki-header"><p class="eyebrow">Universal Informatics · Wiki for AI / LLMs</p>${quick.html}
<nav class="reference-links" aria-label="Research navigation"><a href="#atlas-topic-directory">Atlas</a><a href="publications/index.html">Publications</a><a href="data.html">Data &amp; methods</a><a href="access.html">AI access &amp; reuse</a><a href="/informatics/connect/">Connect your AI</a><a href="/informatics/sitemap/">Sitemap</a></nav></header>`;

export const resultTitle='Experiments and Results';
export function resultIndex(experiments,link) {
  const featured=new Map([
    ['oxtr-agent-follow-through-pilot-r1',{
      name:'Classical bioinformatics',status:'Inconclusive',
      question:'Do Fibonacci patterns help predict where a protein binds near OXTR?',
      outcome:'We kept the OXTR region separate while training and selecting the model. Adding Fibonacci and Phi Ratio features raised average precision from 0.0719 to 0.0739. The evidence was insufficient to establish an improvement.'
    }],
    ['oxtr-qrc-01-qualification-r1',{
      name:'Quantum bioinformatics',status:'Measurement checks complete',
      question:'Can a quantum processor measure different representations of the same DNA?',
      outcome:'We tested eight representations of each of two DNA samples. All 16 programs ran on Aquila. A separate test is needed to find out whether the measurements improve predictions of protein binding.'
    }]
  ]);
  const rows=experiments.map(e=>({...e,key:e.id+'-'+e.revision}));
  const sections=[...featured].flatMap(([key,summary])=>{
    const e=rows.find(row=>row.key===key);
    if(!e)return [];
    const files=['json','csv'].map(format=>link('../../'+e[format],format.toUpperCase())).join(' · ');
    return [`<section><p class="eyebrow">${summary.name}</p><h2>${summary.question}</h2><p><strong>${summary.status}.</strong> ${summary.outcome}</p>
      <p class="record-links">${link(key+'.html','Read the '+summary.name.split(' ')[0].toLowerCase()+' experiment')} · ${e.revision} · ${files}</p></section>`];
  });
  const more=rows.filter(row=>!featured.has(row.key));
  if(more.length)sections.push('<section><h2>Other experiment records</h2><ul>'+more.map(e=>'<li>'+link(e.key+'.html',e.title+' · '+e.revision)+'</li>').join('')+'</ul></section>');
  return sections.join('\n');
}
export function directoryPage(rel,html) {
  if (!['index.html','experiments/index.html'].includes(rel)) return html;
  const directory=rel==='index.html';
  const sheet=directory?'directory.css':'../directory.css';
  const revised=html.replace('</head>','<link rel="stylesheet" href="'+sheet+'"></head>')
    .replace('Research snapshot · 27 October 2026.','Directory updated 31 December 2026.');
  return directory ? revised.replace(/<header>[\s\S]*?<\/header>/,()=>wikiHeader) :
    revised.replace('<main>','<main class="experiment-index">').replace('>Experiments</a>','>Experiments and Results</a>');
}
