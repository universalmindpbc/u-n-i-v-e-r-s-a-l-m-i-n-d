'use strict';
// Shared calculations for the reader, filters and downloadable records.
(() => {
  const journalKey = value => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/^the\s+/,'').replace(/\([^)]*\)|\s*[:=].*$/g,'').replace(/[^a-z0-9]/g,'');
  // Current journal families. A DOI registrant alone also matches legacy titles
  // that have moved to other publishers. Preserve explicitly reviewed assignments.
  const familyJournals = {
    nature: new Set(["celldiscovery", "communicationsphysics", "eye", "internationaljournaloforalscience", "journalofhumanhypertension", "lightscienceandapplications", "molecularpsychiatry", "nature", "naturecommunications", "naturegenetics", "naturehumanbehaviour", "naturemethods", "naturenanotechnology", "natureneuroscience", "naturephotonics", "naturephysics", "naturereviewsneuroscience", "neuropsychopharmacology", "npjagingandmechanismsofdisease", "npjmentalhealthresearch", "npjquantuminformation", "npjsystemsbiologyandapplications", "scientificreports", "translationalpsychiatry"]),
    frontiers: new Set(["frontiersinagingneuroscience", "frontiersinbehavioralneuroscience", "frontiersindigitalhealth", "frontiersingenetics", "frontiersinhumanneuroscience", "frontiersinimmunology", "frontiersinmolecularbiosciences", "frontiersinmolecularneuroscience", "frontiersinneuroscience", "frontiersinpediatrics", "frontiersinpharmacology", "frontiersinphysiology", "frontiersinpsychiatry", "frontiersinpsychology", "frontiersinpublichealth", "frontiersinvirtualreality"]),
  };
  function assignPublisherFamily(record) {
    if (record.publisherFamily) return record;
    const key = record.journalKey || journalKey(record.journalLabel || record.journal);
    const doi = String(record.doi || '').trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,'');
    if (familyJournals.frontiers.has(key) && doi.startsWith('10.3389/')) {
      record.publisherFamily = 'frontiers';
      record.publisherFamilyLabel = 'Frontiers';
    } else if (familyJournals.nature.has(key) && doi.startsWith('10.1038/')) {
      record.publisherFamily = 'nature';
      record.publisherFamilyLabel = 'Nature Portfolio';
    }
    return record;
  }
  const citationNumber = value => {
    if (Number.isInteger(value) && value >= 0) return value;
    const match = String(value || '').match(/citations:\s*(\d[\d,]*)/i);
    return match ? Number(match[1].replace(/,/g,'')) : null;
  };
  const maximumCount = values => { const known = values.map(citationNumber).filter(Number.isInteger); return known.length ? Math.max(...known) : null; };
  const identity = record => record.identityConflict ? 'unresolved:'+(record.recordId || record.id) : record.doi ? 'doi:'+record.doi.toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'').trim() : record.pmid ? 'pmid:'+record.pmid : record.publicationKey || 'id:'+(record.recordId || record.id);
  const uniqueCount = papers => new Set(papers.map(identity)).size;
  function deduplicate(records) {
    const grouped = new Map();
    for (const record of records) {
      const id = identity(record), existing = grouped.get(id);
      if (!existing) { grouped.set(id,record); continue; }
      existing.aliases = [...new Set([...existing.aliases,record.id,...record.aliases])];
      for (const field of ['collections','categories','targets','quotes','topicScores']) existing[field] = [...new Set([...existing[field],...record[field]])];
      for (const field of ['topics','soundEntries','chapterEntries','sourceReferences','relatedVersions']) if(existing[field] || record[field]) existing[field] = [...(existing[field] || []),...(record[field] || [])];
      for (const [collection,count] of Object.entries(record.citationsByCollection)) existing.citationsByCollection[collection] = maximumCount([existing.citationsByCollection[collection],count]);
      existing.citationCount = maximumCount(Object.values(existing.citationsByCollection));
      if (record.studyDesignAssessment && !existing.studyDesignAssessment) {
        for (const field of ['studyDesignAssessment','citationSnapshot','design']) existing[field] = record[field];
      }
      if (!existing.paperTrustAssessment && record.paperTrustAssessment) existing.paperTrustAssessment=record.paperTrustAssessment;
      if (jadadStatus(existing).status==='unassessed' && jadadStatus(record).status!=='unassessed') existing.jadad=record.jadad;
      existing._search += ' '+record._search;
      if (!existing.journalKey && record.journalKey) { existing.journalKey = record.journalKey; existing.journalLabel = record.journalLabel; }
    }
    return [...grouped.values()];
  }
  function statistics(records, collection) {
    const unique = new Map();
    for (const record of records.filter(r => collection === 'all' || r.collections.includes(collection))) {
      const key = identity(record), previous = unique.get(key);
      const count = maximumCount(Object.entries(record.citationsByCollection || {}).filter(([c]) => collection === 'all' || c === collection).map(([,n])=>n));
      unique.set(key,{journalKey:record.journalKey || previous?.journalKey,citations:maximumCount([previous?.citations,count])});
    }
    const entries = [...unique.values()];
    return {papers:entries.length,journals:new Set(entries.map(r=>r.journalKey).filter(Boolean)).size,citations:entries.reduce((sum,r)=>sum+(r.citations || 0),0),citationCoverage:entries.filter(r=>r.citations!==null).length};
  }
  function paperTrustScore(record) {
    const value=record.paperTrustAssessment;
    return value?.scope==='Paper' && value.status==='assessed' && [1,2,3].includes(value.score) ? value.score : null;
  }
  function matchesPaperTrust(record, score) { return !score || paperTrustScore(record)===score; }
  function matchesStudy(record, kind) {
    const text = [record.title,record.design,record.kind].join(' ').toLowerCase().replace(/[‐‑–—-]/g,' ');
    const assessment=record.paperTrustAssessment;
    const metaAnalysis = /\bmeta\s*analy(?:sis|ses|tic(?:al)?)\b/.test(text);
    const review = /\breviews?\b|\bsynthesis\b/.test(text) || metaAnalysis;
    const trial = assessment ? assessment.randomizedControlledTrial===true : !review && !/\bnon\s*randomi[sz]ed\b/.test(text) && /randomi[sz](?:ed|ation)/.test(text);
    const blind = assessment?.blinding;
    return !kind || kind === 'trial' && trial || kind === 'double-blind' && trial && (assessment ? blind==='double' : /double\s+(?:blind|mask)/.test(text)) || kind === 'single-blind' && (assessment ? blind==='single' : /single\s+(?:blind|mask)/.test(text)) || kind === 'meta-analysis' && metaAnalysis || kind === 'review' && review || kind === 'animal' && /mouse|mice|\brats?\b|\bcells?\b|in vitro|animal|fibroblast|rhesus/.test(text);
  }
  function matchesTopicTrust(record, score, collection = 'all', topic = '') {
    return !score || record.topics.some(t => (collection === 'all' || t.collection === collection) && (!topic || t.key === topic) && t.trustScore === score);
  }
  function jadadStatus(record) {
    const value = record.jadad;
    if (value?.status==='assessed' && Number.isInteger(value.score) && value.score>=0 && value.score<=5) return value;
    if (value?.status==='not-applicable') return {...value,score:null};
    return {status:'unassessed',score:null};
  }
  function matchesJadad(record, selected) {
    const value=jadadStatus(record);
    return !selected || selected===value.status || /^[0-5]$/.test(selected) && value.status==='assessed' && value.score===Number(selected);
  }
  globalThis.UniversalResearchModel = {journalKey,assignPublisherFamily,citationNumber,maximumCount,identity,uniqueCount,deduplicate,statistics,matchesStudy,paperTrustScore,matchesPaperTrust,matchesTopicTrust,jadadStatus,matchesJadad};
})();
