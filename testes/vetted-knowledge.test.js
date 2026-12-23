'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {loadVettedKnowledge,isPlaceholderRecord}=require('../src/knowledge/vetted/loader');
const retrieve=require('../src/knowledge/vetted/retrieval');
const {DEFAULT_SYSTEM_PROMPT}=require('../src/llm/conversation-session');

function fixture(){return {
  id:'first-aid-bleeding-001',topic:'bleeding',title:'PLACEHOLDER — bleeding retrieval fixture',
  content:'PLACEHOLDER — replace with vetted text from an approved source. NOT MEDICAL ADVICE. DO NOT USE FOR CARE.',
  source:{title:'PLACEHOLDER — license review required',publisher:'PLACEHOLDER — license review required',
    date:'PLACEHOLDER — not a source publication date',url:'PLACEHOLDER — no source URL',license:'PLACEHOLDER — license review required'},
  jurisdiction:'international',emergencyNumber:'112 (PLACEHOLDER ONLY — NOT VERIFIED FOR ANY JURISDICTION)',
  disclaimer:'PLACEHOLDER — NOT MEDICAL ADVICE. 112 is a placeholder only.',
  verifiedBy:'PLACEHOLDER — no human curator review',verifiedAt:'PLACEHOLDER — not verified'
};}
async function tempDir(t,files){const d=await fs.mkdtemp(path.join(os.tmpdir(),'kapuna-vetted-'));t.after(()=>fs.rm(d,{recursive:true,force:true}));for(const [n,c] of Object.entries(files))await fs.writeFile(path.join(d,n),c);return d;}

test('loader reads the bundled placeholder and marks it unusable as guidance',async()=>{
  const rows=await loadVettedKnowledge();assert.equal(rows.length,1);assert.equal(rows[0].id,'first-aid-bleeding-001');
  assert.equal(isPlaceholderRecord(rows[0]),true);assert.match(rows[0].content,/^PLACEHOLDER/);
  assert.match(rows[0].disclaimer,/NOT MEDICAL ADVICE/);assert.match(rows[0].source.license,/^PLACEHOLDER/);
});
test('loader rejects missing source, disclaimer, verifiedBy, and verifiedAt',async t=>{
  for(const field of ['source','disclaimer','verifiedBy','verifiedAt']){
    const row=fixture();delete row[field];const d=await tempDir(t,{'record.json':JSON.stringify(row)});
    await assert.rejects(loadVettedKnowledge({directory:d}),new RegExp('missing required fields:.*'+field));
  }
});
test('loader rejects unknown fields at record and source levels',async t=>{
  const a=fixture();a.unreviewedFlag=true;const d1=await tempDir(t,{'record.json':JSON.stringify(a)});
  await assert.rejects(loadVettedKnowledge({directory:d1}),/unknown fields: unreviewedFlag/);
  const b=fixture();b.source.licenseStatus='approved';const d2=await tempDir(t,{'record.json':JSON.stringify(b)});
  await assert.rejects(loadVettedKnowledge({directory:d2}),/source unknown fields: licenseStatus/);
});
test('loader supports the constrained local YAML mapping format',async t=>{
  const yaml=[
    'id: "first-aid-bleeding-001"','topic: "bleeding"','title: "PLACEHOLDER — YAML fixture"',
    'content: "PLACEHOLDER — NOT MEDICAL ADVICE"','source:',
    '  title: "PLACEHOLDER — license review required"','  publisher: "PLACEHOLDER — license review required"',
    '  date: "PLACEHOLDER — not a source publication date"','  url: "PLACEHOLDER — no source URL"',
    '  license: "PLACEHOLDER — license review required"','jurisdiction: "international"',
    'emergencyNumber: "112 (PLACEHOLDER ONLY)"','disclaimer: "PLACEHOLDER — NOT MEDICAL ADVICE"',
    'verifiedBy: "PLACEHOLDER — no human curator review"','verifiedAt: "PLACEHOLDER — not verified"'
  ].join('\n');
  const d=await tempDir(t,{'record.yaml':yaml});const rows=await loadVettedKnowledge({directory:d});
  assert.equal(rows.length,1);assert.equal(rows[0].source.license,'PLACEHOLDER — license review required');
});
test('retrieval matches by topic and query and returns exact source metadata',async()=>{
  const rows=await loadVettedKnowledge();const a=retrieve(rows,{topic:'bleeding'});const b=retrieve(rows,{query:'bleeding'});
  for(const result of [a,b]){assert.equal(result.records.length,1);assert.equal(result.records[0].placeholder,true);
    assert.equal(result.sources.length,1);assert.equal(result.sources[0].recordId,rows[0].id);
    assert.equal(result.sources[0].title,rows[0].source.title);assert.equal(result.metadata.strategy,'lexical');
    assert.equal(result.metadata.semanticSearch,false);assert.equal(result.metadata.networkAccess,false);}
});
test('retrieval fails closed for unknown and empty queries',async()=>{
  const rows=await loadVettedKnowledge();const a=retrieve(rows,{query:'unrelated unknown subject'});const b=retrieve(rows,{query:'   '});
  assert.deepEqual(a.records,[]);assert.deepEqual(a.sources,[]);assert.deepEqual(b.records,[]);assert.deepEqual(b.sources,[]);
});
test('retrieval limit is bounded and invalid options are rejected',async()=>{
  const rows=await loadVettedKnowledge();assert.throws(()=>retrieve(rows,{topic:'bleeding',limit:11}),/from 1 to 10/);
  assert.throws(()=>retrieve(rows,{topic:'bleeding',unexpected:true}),/unknown retrieval options/);
});
test('module performs no network calls and imports no network client',async()=>{
  const original=global.fetch;let calls=0;global.fetch=async()=>{calls++;throw new Error('network forbidden');};
  try{const rows=await loadVettedKnowledge();retrieve(rows,{topic:'bleeding'});assert.equal(calls,0);}finally{global.fetch=original;}
  for(const p of ['../src/knowledge/vetted/loader.js','../src/knowledge/vetted/retrieval.js','../src/knowledge/vetted/index.js']){
    const source=await fs.readFile(path.join(__dirname,p),'utf8');
    assert.doesNotMatch(source,/require\(['"]node:(?:http|https|net|tls)['"]\)/);
    assert.doesNotMatch(source,/from ['"]node:(?:http|https|net|tls)['"]/);
    assert.doesNotMatch(source,/\bfetch\s*\(/);
  }
});
test('system prompt requires source citations, disclaimers, jurisdiction checks, and fail-closed behaviour',()=>{
  assert.match(DEFAULT_SYSTEM_PROMPT,/курируемые записи первой помощи/);
  assert.match(DEFAULT_SYSTEM_PROMPT,/Цитируй точный источник/);
  assert.match(DEFAULT_SYSTEM_PROMPT,/дисклеймер/);assert.match(DEFAULT_SYSTEM_PROMPT,/юрисдикц/);
  assert.match(DEFAULT_SYSTEM_PROMPT,/PLACEHOLDER/);assert.match(DEFAULT_SYSTEM_PROMPT,/не придумывай номер/);
  assert.match(DEFAULT_SYSTEM_PROMPT,/не заменяет врача или спасателей/);
});
